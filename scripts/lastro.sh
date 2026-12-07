#!/usr/bin/env bash
# Processos de um clique do Lastro: testar, publicar e voltar (veja os .cmd na raiz).
# Roda no Windows (Git Bash), envia o código ao servidor por SSH e se executa lá, onde está o Docker.
set -euo pipefail

# O que vai para o servidor. .env e secrets ficam de fora: os do servidor nunca são tocados.
ITENS="backend frontend scripts Dockerfile .dockerignore docker-compose.yml .env.example README.md"

falhar() { echo "ERRO: $*" >&2; exit 1; }

# ---------- No computador ----------
local_() {
  acao=$1
  servidor=${LASTRO_SERVIDOR:-server@192.168.1.150}
  # Pasta dentro da home do servidor. O nome dela é o nome do projeto no Docker Compose.
  pasta=${LASTRO_PASTA:-projects/financeiro-api}
  [[ $pasta =~ ^([A-Za-z0-9._-]+/)*[a-z0-9][a-z0-9_-]*$ ]] || falhar "LASTRO_PASTA inválida: $pasta"
  remoto() { ssh -o BatchMode=yes -o ConnectTimeout=10 "$servidor" "$@"; }

  if [ "$acao" != testar ]; then
    palavra=${acao^^}
    echo "Você vai $acao em $servidor:~/$pasta"
    read -r -p "Digite $palavra para continuar: " resposta || resposta=
    [ "$resposta" = "$palavra" ] || falhar "cancelado, nada foi alterado."
  fi

  cd "$(dirname "$0")/.."
  echo "Enviando o código para o servidor..."
  tmp=$(remoto 'mkdir -p tmp && mktemp -d "$HOME/tmp/lastro-envio.XXXXXX"') || falhar "sem acesso SSH a $servidor."
  trap 'remoto "rm -rf $tmp"' EXIT
  tar -czf - --exclude=node_modules --exclude=target --exclude=dist --exclude=.angular \
    --exclude=.env --exclude=secrets $ITENS | remoto "tar -xzf - -C $tmp"
  trap - EXIT
  # nohup: se a conexão cair, o servidor termina o serviço (e a volta automática) sozinho.
  remoto "nohup bash $tmp/scripts/lastro.sh remoto $acao $pasta $tmp > $tmp.log 2>&1 &
    p=\$!; tail -n +1 -f --pid=\$p $tmp.log; wait \$p; r=\$?; rm -f $tmp.log; exit \$r" ||
    falhar "não terminou com sucesso. Veja as mensagens acima."
}

# ---------- No servidor ----------
dc() { docker compose --project-directory "$destino" -p "$projeto" "$@"; }

limpar() {
  docker rm -fv "$rede-db" "$rede-teste" >/dev/null 2>&1 || true
  docker network rm "$rede" >/dev/null 2>&1 || true
  rm -rf "$envio"
}

testar() {
  echo "Testando o backend (leva alguns minutos)..."
  docker network create "$rede" >/dev/null
  # Banco descartável, sem senha, acessível só pela rede temporária dos testes.
  docker run -d --name "$rede-db" --network "$rede" -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16-alpine >/dev/null
  timeout 60 sh -c "until docker exec $rede-db pg_isready -q -h 127.0.0.1 -U postgres; do sleep 1; done" ||
    falhar "o banco de teste não subiu."
  docker run --rm --name "$rede-teste" --network "$rede" -v "$envio/backend:/codigo:ro" maven:3.9-eclipse-temurin-17 \
    sh -c "cp -r /codigo /tmp/app && cd /tmp/app && mvn -B -ntp test \
      -Dquarkus.datasource.jdbc.url=jdbc:postgresql://$rede-db:5432/postgres \
      -Dquarkus.datasource.username=postgres -Dquarkus.datasource.password=sem-senha" ||
    falhar "os testes do backend falharam."
  echo "Testando o frontend..."
  docker run --rm --name "$rede-teste" -v "$envio/frontend:/codigo:ro" node:24-alpine \
    sh -c "cp -r /codigo /tmp/app && cd /tmp/app && npm ci --no-audit --no-fund && npm test -- --watch=false" ||
    falhar "os testes do frontend falharam."
  echo "Todos os testes passaram."
}

status() { curl -s -m 5 -o /dev/null -w '%{http_code}' "http://$1" || true; }

# Até 60 s para a página responder 200 e a API recusar quem não entrou (401).
conferir() {
  for _ in $(seq 30); do
    if end=$(dc port app 8080 2>/dev/null) && [ "$(status "$end/")" = 200 ] &&
      [ "$(status "$end/api/auth/me")" = 401 ]; then
      return 0
    fi
    sleep 2
  done
  return 1
}

voltar() {
  docker image inspect "$projeto-app:anterior" >/dev/null 2>&1 || falhar "não há versão anterior guardada."
  echo "Voltando para a versão anterior..."
  cp "$destino/docker-compose.anterior.yml" "$destino/docker-compose.yml"
  docker tag "$projeto-app:anterior" "$projeto-app:latest"
  dc up -d --no-build --force-recreate app && conferir ||
    falhar "a versão anterior também não respondeu. Confira no servidor: docker compose logs app"
  echo "Versão anterior no ar. A volta não desfaz mudanças no banco; os backups ficam em ~/backups/financeiro."
}

enviar_arquivos() {
  for item in $ITENS; do
    rm -rf "${destino:?}/$item" && cp -a "$envio/$item" "$destino/$item" || return 1
  done
}

publicar() {
  app=$(dc ps -q app)
  [ -n "$app" ] || falhar "a aplicação não está rodando em $destino. A primeira instalação é manual."
  testar

  copia="$HOME/backups/financeiro/$projeto-$(date +%Y%m%d-%H%M%S).dump"
  (umask 077 && mkdir -p "${copia%/*}" &&
    dc exec -T db sh -c 'pg_dump -Fc -U "$POSTGRES_USER" "$POSTGRES_DB"' >"$copia") ||
    falhar "o backup do banco falhou. Nada foi publicado."
  echo "Backup do banco: $copia"

  docker tag "$(docker inspect -f '{{.Image}}' "$app")" "$projeto-app:anterior"
  cp "$destino/docker-compose.yml" "$destino/docker-compose.anterior.yml"

  echo "Montando a nova versão..."
  # Monta a partir da cópia enviada: se falhar, a pasta e a aplicação no ar continuam como estavam.
  docker compose -p "$projeto" -f "$envio/docker-compose.yml" --env-file "$destino/.env" build ||
    falhar "a montagem falhou. A versão no ar não mudou."

  echo "Publicando..."
  if enviar_arquivos && dc up -d --no-build && conferir; then
    echo "Publicado com sucesso."
  else
    echo "A nova versão não respondeu como esperado."
    dc logs --tail 30 app || true
    voltar
    falhar "a publicação falhou e a versão anterior foi restaurada."
  fi
}

no_servidor() {
  acao=$1 projeto=${2##*/} destino=$HOME/$2 envio=$3
  rede=lastro-testes-$$
  trap limpar EXIT
  if [ "$acao" != testar ]; then
    [ -f "$destino/.env" ] && [ -f "$destino/secrets/jwt-privada.pem" ] ||
      falhar "$destino não tem .env e secrets."
    exec 9>"$HOME/tmp/lastro-$projeto.lock"
    flock -n 9 || falhar "já há uma publicação ou volta em andamento."
  fi
  "$acao"
}

case ${1:-} in
  testar | publicar | voltar) local_ "$1" ;;
  remoto) no_servidor "$2" "$3" "$4" ;;
  *) falhar "uso: lastro.sh testar|publicar|voltar" ;;
esac
