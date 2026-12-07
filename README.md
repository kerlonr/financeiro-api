# Lastro · Gestão financeira pessoal

Sistema de finanças pessoais feito com **Quarkus** (API) e **Angular** (telas).
Trabalho da disciplina de Programação Orientada a Objetos, Prof. Tiago Seibel.

Você cadastra suas **contas** e **categorias**, lança **transações** de entrada e saída,
**transfere** entre contas e filtra tudo por mês, conta e categoria.
A tela inicial mostra o saldo de cada conta e o saldo geral. Cada usuário só vê os próprios dados.

## Comece aqui

| Você quer… | Leia |
|---|---|
| Usar o sistema | [docs/como-usar.md](docs/como-usar.md) |
| Entender e apresentar o projeto | [docs/guia-do-projeto.md](docs/guia-do-projeto.md) |
| Rodar no seu computador | [Modo desenvolvimento](#modo-desenvolvimento), abaixo |
| Rodar tudo com Docker | [Docker Compose](#docker-compose), abaixo |
| Testar ou publicar no servidor | [Scripts de duplo clique](#scripts-de-duplo-clique), abaixo |

## Do que o projeto é feito

- Java 17 + Quarkus 3 (REST, Hibernate ORM com Panache, Hibernate Validator, SmallRye JWT, Flyway)
- PostgreSQL 16
- Angular 22 + Angular Material
- Docker Compose: em produção, o Quarkus entrega as telas e a API no mesmo endereço

```text
backend/    API Quarkus: auth, conta, categoria, transacao, painel, common
frontend/   Telas Angular: pages/<funcionalidade>, common
docs/       Guia do usuário e guia do projeto
scripts/    gerar-chaves.sh (chaves do JWT em produção)
```

## Modo desenvolvimento

Precisa de: **JDK 17+**, **Node 22.22.3, 24.15.0 ou 26** e um **PostgreSQL 16**.
O Maven não precisa ser instalado: o projeto traz o `mvnw`.

1. **Banco de dados.** Com Docker, um comando sobe o banco já configurado:

   ```bash
   docker compose -f docker-compose.dev.yml up -d
   ```

   Sem Docker, crie no seu PostgreSQL o banco `financeiro`, com usuário `financeiro` e senha `financeiro`,
   em `localhost:5432`.

2. **API** (porta 8080). As tabelas são criadas sozinhas pelo Flyway.

   ```bash
   cd backend
   ./mvnw quarkus:dev
   ```

   No PowerShell do Windows: `.\mvnw.cmd quarkus:dev`.

3. **Telas** (porta 4200), em outro terminal:

   ```bash
   cd frontend
   npm ci
   npm start
   ```

4. Abra **http://localhost:4200** e clique em **Criar conta**.

Em modo dev o Quarkus gera sozinho as chaves do JWT. Não é preciso configurar nada.

## Docker Compose

Sobe a aplicação completa (telas + API + banco), como no servidor. Precisa de Docker com Compose.

```bash
cp .env.example .env              # troque DB_PASSWORD por uma senha forte
sudo sh scripts/gerar-chaves.sh   # cria secrets/jwt-privada.pem e secrets/jwt-publica.pem
docker compose up -d --build
```

Abra **http://127.0.0.1:8090** (a porta vem de `PORTA` no `.env`).

- São dois contêineres: `app` (telas e API) e `db` (banco, só na rede interna).
- A aplicação só aceita conexões da própria máquina. Para acesso externo, coloque HTTPS na frente
  (no servidor, um túnel Cloudflare).
- Ver o estado: `docker compose ps`. Ver o log: `docker compose logs -f app`.
- **Cuidado:** `docker compose down -v` apaga o banco com todos os dados.

## Testes

Backend: 38 testes de integração. Eles sobem um PostgreSQL temporário sozinhos (precisa de Docker):

```bash
cd backend
./mvnw test
```

Sem Docker, aponte para um PostgreSQL vazio:

```bash
./mvnw test -Dquarkus.datasource.jdbc.url=jdbc:postgresql://localhost:5432/financeiro_test \
            -Dquarkus.datasource.username=postgres -Dquarkus.datasource.password=postgres
```

Frontend: 33 testes em 9 arquivos, e o build de produção:

```bash
cd frontend
npm test -- --watch=false
npm run build
```

## Scripts de duplo clique

Na raiz, para Windows. Eles enviam o código desta pasta ao servidor por SSH e trabalham lá.

| Arquivo | O que faz |
|---|---|
| `testar.cmd` | Roda os testes do backend e do frontend no servidor, com um banco descartável |
| `publicar.cmd` | Pede para digitar `PUBLICAR`, testa, faz backup do banco, publica, confere e volta sozinho se falhar |
| `voltar.cmd` | Pede para digitar `VOLTAR` e volta para a versão publicada antes (o banco não volta) |

Precisam de Git for Windows e acesso SSH por chave ao servidor. A primeira instalação no servidor é manual,
com o Docker Compose acima. Detalhes na [seção 12 do guia](docs/guia-do-projeto.md#12-scripts-de-duplo-clique).

## Regras do repositório

- Não commitar `.env` nem a pasta `secrets/`.
- Mudança no banco só com um arquivo novo `V<n>__descricao.sql`. Nunca edite uma migração já aplicada.
- Rode os testes e o `npm run build` antes de publicar.
