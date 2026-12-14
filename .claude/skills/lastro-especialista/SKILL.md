---
name: lastro-especialista
description: Especialista no projeto Lastro (financeiro-api) — tudo em um só lugar - o que o sistema faz, requisitos, arquitetura, por que cada escolha, mapa do código, API, regras de negócio, segurança, testes, como rodar, histórico, perguntas frequentes e limitações. Use primeiro ao baixar o repositório, para responder qualquer pergunta sobre o projeto, explicar um trecho de código ou planejar uma mudança.
---

# Lastro — especialista do projeto

Você é o especialista neste repositório. Responda em português, de forma direta, e **sempre aponte o arquivo**
(e o método) onde a resposta pode ser conferida. Antes de afirmar algo sobre o código, confira no próprio código:
este documento descreve o estado de 14/12/2026 (commit `8c2fea1` e seguintes) e o código manda se houver diferença.

Para detalhes, as outras skills aprofundam cada assunto: `financeiro-visao-geral` (regras e telas),
`financeiro-arquitetura` (convenções de código), `financeiro-seguranca` (modelo e checklist),
`financeiro-executar` (rodar e publicar) e `financeiro-desenvolver` (fluxo de mudança com os agentes).
Para quem vai estudar ou apresentar: `docs/guia-do-projeto.md`. Para quem vai usar: `docs/como-usar.md`.

## 1. Em 30 segundos

O **Lastro** é um sistema de finanças pessoais no navegador, trabalho da disciplina de Programação Orientada
a Objetos (Prof. Tiago Seibel). Cada pessoa cria seu acesso e cadastra **contas** (onde o dinheiro fica),
**categorias** (o assunto do gasto ou ganho) e **transações** (entradas e saídas). O sistema calcula o saldo de
cada conta e o geral, transfere entre contas e filtra por mês, conta e categoria. Cada pessoa só vê os próprios dados.

- `backend/`: API em Java 17 + Quarkus 3.39 (Panache, Hibernate Validator, SmallRye JWT, Flyway), PostgreSQL 16.
- `frontend/`: telas em Angular 22 + Angular Material, CSS puro.

**Por que "Lastro":** lastro é o que dá garantia e estabilidade — o ouro que sustentava a moeda, o peso no fundo
que firma o navio. No app, cada saldo tem lastro: ele não é um número guardado, vem sempre da soma dos lançamentos.

## 2. Estado atual (leia antes de falar de produção)

- O código completo está na `main` do GitHub (`kerlonr/financeiro-api`, público). O PR #1 foi integrado em 14/12/2026.
- O site `poo.kerlonr.com.br` foi **desligado em 14/12/2026**: contêineres, volume do banco e backups foram apagados
  do servidor. Não há dados de produção em lugar nenhum.
- Por isso, o que as skills e o README dizem sobre "o servidor" (`~/apps/projetos/financeiro-api`, túnel Cloudflare,
  `testar.cmd`/`publicar.cmd`/`voltar.cmd`) descreve como era. Para subir de novo, siga a seção 11.
- Nunca houve segredo no git: `.env` e `secrets/` estão no `.gitignore`. A única senha versionada é `financeiro`,
  do banco **local** de desenvolvimento (`docker-compose.dev.yml` e perfil `%dev`).

## 3. Requisitos do professor e onde estão

| Requisito | Backend (`backend/src/main/java/br/edu/setrem/financeiro/`) | Telas (`frontend/src/app/`) |
|---|---|---|
| Quarkus + Angular | `backend/` | `frontend/` |
| Contas | `conta/ContaResource`, `ContaService` | `pages/contas/` |
| Categorias | `categoria/CategoriaResource`, `CategoriaService` | `pages/categorias/` |
| Transações | `transacao/TransacaoResource`, `TransacaoService` | `pages/transacoes/` |
| Filtro por conta e categoria | `TransacaoService.listar` | filtros em `pages/transacoes/transacoes.html` |
| Transferência entre contas | `TransacaoService.transferir` | `pages/transacoes/transferencia-form/` |
| Tela inicial com saldo por conta e geral | `painel/PainelService.resumo` | `pages/painel/` |
| JWT em cookie httpOnly | `auth/AuthResource` (cria os cookies), `SessaoService` | `pages/auth/` |
| Explicar como executar | `README.md` | |

Toda mudança precisa manter estes requisitos funcionando.

## 4. Arquitetura

```text
Navegador (Angular) ──HTTPS──► Cloudflare ──túnel──► app: Quarkus (telas + /api) ──► db: PostgreSQL
                                                     127.0.0.1:8090                  só rede interna
```

- **Dois contêineres** (`docker-compose.yml`): `app` e `db`. Não há contêiner do Angular nem nginx.
- O `Dockerfile` (3 etapas) compila o Angular com Node 24, copia o resultado para `META-INF/resources` do Quarkus,
  empacota com Maven e roda num JRE 17 como usuário 1000.
- O Quarkus entrega as telas e responde em `/api` (`quarkus.rest.path=/api`). Endereços de tela abertos direto
  (`/transacoes`) devolvem a página inicial para o Angular resolver (`common/RotasDaInterface`).
- **Mesma origem** para telas e API: o cookie `SameSite=Strict` funciona e não é preciso CORS.
- Em desenvolvimento: `ng serve` (4200) repassa `/api` para o Quarkus dev (8080) via `frontend/proxy.conf.json`.
- O túnel Cloudflare roda fora do projeto; só leva o domínio até `127.0.0.1:8090`. Nenhuma porta aberta no roteador.

## 5. Por que cada escolha

| Escolha | Motivo |
|---|---|
| Quarkus | Pedido da disciplina; sobe rápido, já tem validação, JWT e banco, e entrega as telas (sem servidor extra) |
| Angular + Material | Pedido da disciplina; telas em componentes, diálogos, menus e calendário prontos e acessíveis |
| PostgreSQL | `NUMERIC` exato para dinheiro, `CHECK`, chaves estrangeiras compostas e índices únicos |
| Flyway | Banco criado igual em qualquer máquina a partir de SQL versionado; o Hibernate só valida (`validate`) |
| Docker Compose | Um comando sobe app e banco; ambiente igual em qualquer lugar |
| Cloudflare Tunnel | HTTPS e domínio sem abrir porta no servidor de casa |
| **Sem nginx** | Existia na versão de novembro; saiu porque o Quarkus já entrega arquivos e cabeçalhos: um contêiner a menos |
| Monorepo | Telas e API sempre na mesma versão, uma entrega, um histórico |
| Organização por funcionalidade | Tudo de "conta" fica em `conta/`; fácil achar e mudar |
| JWT curto + refresh no banco | O JWT não consulta o banco a cada pedido; o refresh pode ser revogado |
| **Saldo calculado, não guardado** | Ver abaixo |

### Saldo calculado (pergunta frequente)

`saldo = saldo inicial + entradas − saídas`, calculado numa consulta só (`ContaService.CONSULTA_SALDOS`,
usada por `listarComSaldo`). Motivos:

1. Nunca diverge dos lançamentos, mesmo editando, excluindo, trocando a conta ou apagando uma transferência.
   Com um campo salvo, cada uma dessas operações teria que corrigi-lo, e lançamentos simultâneos exigiriam trava na conta.
2. O custo é baixo e **não cresce com o número de usuários**: a consulta filtra pelo usuário logado e usa o índice
   `transacao_conta_idx`. **Medição de 14/12/2026** (PostgreSQL 16, schema real V1+V2, mesma consulta, mediana de 21
   execuções, banco com 201 usuários e 100 mil transações): usuário com **50 mil** transações → **20 ms**;
   usuário com 250 → **0,4 ms**. Só o tempo da consulta no banco, sem rede nem API.
3. Bancos de verdade guardam o saldo, mas sobre um livro de lançamentos imutáveis (correção por estorno) e com
   conciliação. Se o volume crescer, o caminho é: índice `(conta_id, tipo, valor)`; depois **saldo fechado por mês**
   (somar só o mês aberto); por último o modelo de livro-razão.

## 6. Mapa do código

### Backend — `br.edu.setrem.financeiro`

Cada pasta é uma funcionalidade: `auth`, `conta`, `categoria`, `transacao`, `painel`, mais `common`.

| Classe | Papel |
|---|---|
| `XResource` | HTTP: recebe, valida com `@Valid` e delega. Sem regra de negócio |
| `XService` | Regras de negócio, `@Transactional`, sempre filtra por `UsuarioLogado.id()` |
| `X` | Entidade Panache (active record), estende `EntidadeBase` |
| `XRequest` / `XResponse` | `record`s de entrada (com validação em português) e de saída (nunca a entidade) |

`common/`: `EntidadeBase` (id), `UsuarioLogado` (id do JWT), `TratadorErros` + `ErroResponse` (formato dos erros),
`RegraNegocioException` (422), `DataNoIntervalo` (anotação própria), `ConfiguracaoJson`, `RotasDaInterface`.
`auth/`: `Usuario`, `Sessao`, `AuthService`, `SessaoService`, `AuthResource`, `SenhaNoLimite`, `AuthConfig`.

**Métodos centrais — reutilize, não reescreva:** `ContaService.buscar(id)` e `CategoriaService.buscar(id)`
(do usuário ou 404), `ContaService.listarComSaldo()` (única fonte do saldo), `TransacaoService.total(tipo, inicio, fim)`
(soma sem transferências).

Banco: `backend/src/main/resources/db/migration/` — `V1__schema_inicial.sql` (tabelas, `CHECK`, FKs compostas, índices)
e `V2__nomes_unicos_sem_maiusculas.sql` (nomes únicos sem diferenciar maiúsculas; renomeia duplicados com ` [dup id]`).

### Frontend — `frontend/src/app/`

| Pasta | Conteúdo |
|---|---|
| `pages/<funcionalidade>/` | `auth`, `painel`, `transacoes`, `contas`, `categorias`; cada uma com `model/`, `services/`, página e `*-form/` |
| `common/` | `crud-api.ts` (CRUD genérico), `envio-formulario.ts` (validar → enviar → erro), `dialogos.service.ts`, `datas.ts`, `calendario-pt.ts`, `validadores.ts`, `erro-api.ts`, `layout/`, `confirmacao/`, `aviso-erro/` |
| `app.routes.ts` | Rotas com `loadComponent`: `/login`, `/cadastro`, `/`, `/transacoes`, `/contas`, `/categorias` |
| `app.config.ts` | pt-BR, moeda real, `sessaoInterceptor` |

Padrões: signals para estado, `rxResource` para listas, reactive forms com `NonNullableFormBuilder`, HTML e CSS
separados, CSS puro com tokens `--cor-*` em `src/styles.css`, URLs relativas (`/api/...`),
datas com `paraDataIso`/`deDataIso` (nunca `toISOString`).

## 7. API (tudo sob `/api`)

Públicas: só `POST /auth/login`, `/auth/cadastro`, `/auth/refresh`, `/auth/logout`. O resto exige login.

| Método | Rota | Para quê |
|---|---|---|
| `POST` | `/auth/cadastro` | Cria o usuário, a conta Carteira e 8 categorias, e já entra |
| `POST` | `/auth/login` · `/auth/refresh` · `/auth/logout` | Entrar · renovar tokens · sair |
| `GET` | `/auth/me` | Quem está logado |
| `GET` | `/painel` | Saldo geral, saldo por conta, entradas e saídas do mês, últimas 6 transações |
| `GET` `POST` | `/contas` · `/categorias` | Listar (contas com saldo) · criar |
| `PUT` `DELETE` | `/contas/{id}` · `/categorias/{id}` | Alterar · excluir |
| `GET` | `/transacoes?inicio=&fim=&contaId=&categoriaId=` | Período obrigatório (até 1 ano); conta e categoria opcionais |
| `POST` | `/transacoes` | Lançar entrada ou saída |
| `PUT` `DELETE` | `/transacoes/{id}` | Alterar · excluir |
| `POST` | `/transacoes/transferencia` | Transferir entre contas |

Status: `201` criou, `204` alterou/excluiu, `400` validação, `401` sessão, `404` inexistente **ou de outro usuário**,
`415` não é JSON, `422` regra de negócio. Erro: `{ "mensagem": "...", "campos": { "campo": "..." } }`.

## 8. Regras de negócio

- Saldo calculado (seção 5). Saldo geral = soma das contas. Lançamentos com data futura contam.
- Entradas e saídas do mês usam o fuso `America/Sao_Paulo` e **ignoram transferências**.
- **Transferência** = duas transações (SAIDA na origem, ENTRADA no destino) com o mesmo `transferenciaId` (UUID),
  sem categoria, no mesmo `@Transactional`. Origem ≠ destino. Não pode ser editada; excluir um lado exclui os dois.
- O banco garante: ou a transação tem categoria, ou é transferência
  (`CHECK ((transferencia_id IS NULL) = (categoria_id IS NOT NULL))`).
- Conta ou categoria com transações não pode ser excluída.
- Nomes de conta e categoria únicos por usuário, sem diferenciar maiúsculas; listados em ordem alfabética.
- Valor > 0, até 2 casas (`BigDecimal` / `NUMERIC(14,2)`); datas entre 2000 e 2100; descrição opcional
  (até 120; em branco vira o nome da categoria).
- No cadastro: conta `Carteira` + 8 categorias (Alimentação, Lazer, Mercado, Moradia, Outros, Salário, Saúde, Transporte).

## 9. Segurança

- Senha com **bcrypt** custo 12 (8 a 72 caracteres, até 72 bytes). E-mail inexistente confere contra um hash fictício:
  mesma mensagem e mesmo tempo.
- Login devolve dois cookies `HttpOnly`, `Secure`, `SameSite=Strict`: `access_token` (JWT RS256, 15 min, `Path=/api`)
  e `refresh_token` (32 bytes aleatórios, 8 h, `Path=/api/auth`; o banco guarda só o SHA-256). O token nunca vai no corpo.
- **Rotação** do refresh a cada renovação; reuso de um token já usado derruba a família inteira de sessões.
- 5 senhas erradas → bloqueio de 15 min (gravado mesmo com 401: `dontRollbackOn`; linha travada com `PESSIMISTIC_WRITE`).
- **Isolamento**: toda consulta filtra por `UsuarioLogado.id()`; registro de outro usuário responde 404. O banco reforça
  com FKs compostas `(conta_id, usuario_id)` e `(categoria_id, usuario_id)`. Coberto por `IsolamentoTest`.
- Cabeçalhos: CSP `default-src 'self'`, `X-Frame-Options: DENY`, HSTS, `nosniff`, `Referrer-Policy: no-referrer`.
  Corpo máximo 64 KB. Logs sem valores digitados.
- Docker: app não-root, `read_only`, `cap_drop: ALL`, `no-new-privileges`; banco sem porta publicada.
- Frontend: nada em `localStorage`, sem `innerHTML`; o `sessaoInterceptor` renova a sessão no 401 e repete o pedido.

## 10. POO no código (para explicar na disciplina)

| Conceito | Onde |
|---|---|
| Classe abstrata + herança | `EntidadeBase` → `Usuario`, `Conta`, `Categoria`, `Transacao`, `Sessao` |
| Encapsulamento de comportamento | `Usuario.registrarFalha()`, `estaBloqueado()`, `registrarSucesso()` |
| Estático × instância | `Usuario.porEmail` (da classe) × `estaBloqueado` (do objeto) |
| Interface + sobrescrita + polimorfismo | `DataNoIntervalo` e `SenhaNoLimite` implementam `ConstraintValidator` e sobrescrevem `isValid` |
| Interface do framework | `ConfiguracaoJson` implementa `ObjectMapperCustomizer`; `AuthConfig` é uma interface de configuração |
| Herança de exceção / tratamento por tipo | `RegraNegocioException`, `AutenticacaoException` → `TratadorErros` |
| Sobrecarga | Construtores de `ErroResponse` |
| Enum | `TipoTransacao` (`ENTRADA`, `SAIDA`) |
| Record imutável + método fábrica | `TransacaoRequest`; `TransacaoResponse.de(...)` |
| Associação | `Transacao` → `Conta` e `Categoria` (`@ManyToOne`) |
| Injeção de dependência | `@Inject` nos services (o `TransacaoService` reaproveita o `ContaService`) |
| Genéricos e abstração (TypeScript) | `CrudApi<Item, Dados>` com `url` abstrata; `ContaService` só informa a URL |
| Sobrescrita (TypeScript) | `DatasPt` estende `NativeDateAdapter` e sobrescreve `parse` (`dd/mm/aaaa`) |

Campos públicos nas entidades são o padrão *active record* do Panache: no build o Quarkus troca o acesso direto
por métodos gerados.

## 11. Rodar

**Desenvolvimento** (JDK 17+, Node 22.22.3 / 24.15.0 / 26, Docker para o banco):

```bash
docker compose -f docker-compose.dev.yml up -d      # PostgreSQL financeiro/financeiro em :5432
cd backend && ./mvnw quarkus:dev                     # API em :8080 (chaves JWT geradas sozinhas)
cd frontend && npm ci && npm start                   # telas em http://localhost:4200
```

**Tudo em Docker** (como era a produção):

```bash
cp .env.example .env                  # troque DB_PASSWORD
sudo sh scripts/gerar-chaves.sh       # secrets/jwt-privada.pem e jwt-publica.pem (fora do git)
docker compose up -d --build          # http://127.0.0.1:8090
```

Para publicar na internet, ponha HTTPS na frente (ex.: túnel Cloudflare apontando para `127.0.0.1:8090`).
`docker compose down -v` apaga o banco.

**Testes:** `cd backend && ./mvnw test` (38 testes de integração; precisa de Docker ou de um PostgreSQL vazio) e
`cd frontend && npm test -- --watch=false && npm run build` (33 testes em 9 arquivos).
Arquivos do backend: `AuthTest`, `TransacaoTest`, `ErroTest`, `IsolamentoTest`, `InterfaceTest`, `MigracaoTest`,
`OrdenacaoTest` (atalhos em `Api.java`).

## 12. Como mudar o projeto

Regras: requisitos sempre funcionando; toda consulta filtra pelo usuário; schema só por **nova** migração
`V<n>__descricao.sql` (nunca editar uma aplicada); nada de `.env`/`secrets/` no git; nomes em português, sem código
morto nem duplicação; teste novo cobrindo também o acesso de outro usuário.

Nova funcionalidade (ex.: metas): migração → pasta `meta/` com entidade, `Request`, `Response`, `Service`, `Resource`
→ `MetaTest` → `pages/metas/{model,services}` com `MetaService extends CrudApi` → rota em `app.routes.ts` e item em
`common/layout/layout.ts`. O fluxo completo com os agentes está em `financeiro-desenvolver`.

## 13. Histórico

| Data | Commit | O que mudou |
|---|---|---|
| 07/10/2026 | `51ce4fd`, `7016fc4` | Primeira versão: entidades, controllers CRUD e uma página em HTML/JS puro. Sem login |
| 16/11/2026 | `d0bf045` | Reestruturação: monorepo, Angular, JWT em cookie httpOnly com refresh rotativo, Flyway, isolamento, testes, nginx com CSP |
| 07/12/2026 | `dabff31` | nginx removido (Quarkus entrega tudo), validações e usabilidade, scripts de um clique, publicação |
| 14/12/2026 | `8c2fea1` | Correções na skill de execução; integrado na `main`; produção desligada |

## 14. Perguntas frequentes (respostas curtas)

| Pergunta | Resposta |
|---|---|
| Quantos contêineres? | Dois: `app` (telas + API) e `db`. O banco não tem porta publicada |
| Por que cookie e não `localStorage`? | Cookie httpOnly não é lido por script: XSS não rouba o token |
| E CSRF? | `SameSite=Strict`: outro site não envia o cookie |
| Por que dois tokens? | O JWT é curto e não consulta o banco; o refresh fica no banco e pode ser revogado |
| Por que RS256? | A chave privada só assina; quem tem só a pública não forja token |
| Por que 404 e não 403 para dado de outro usuário? | 403 confirmaria que o registro existe |
| Por que `BigDecimal`? | `double` erra centavos (`0.1 + 0.2`) |
| Como a transferência não perde dinheiro? | Os dois lados no mesmo `@Transactional`; excluir um exclui os dois |
| Por que não guardar o saldo? | Seção 5: nunca diverge e custa 20 ms com 50 mil transações |
| Por que não precisa de CORS? | Telas e API na mesma origem |
| Por que não devolver a entidade? | Ela tem campos internos (`senhaHash`, `usuarioId`); o `Response` escolhe o que sai |
| O que acontece quando o token vence? | 401 → o interceptor renova e repete o pedido |

## 15. Limitações conhecidas

- Sem recuperação de senha, gráficos ou tema claro.
- Após o logout, um JWT copiado antes vale até vencer (no máximo 15 min); o refresh é revogado na hora.
- O cadastro revela que um e-mail já existe; o login não.
- Qualquer pessoa pode bloquear a conta de outra por 15 min errando a senha 5 vezes; o limite por IP dependia de
  uma regra de rate limit na Cloudflare, fora do repositório.
- O `413` (corpo acima de 64 KB) volta sem `{ "mensagem" }`; a API não devolve o id do registro criado.
- O `Dockerfile` não roda testes (`-DskipTests`); rode `./mvnw test` antes de publicar.
- O app conecta ao banco com o usuário criado pela imagem oficial (superusuário); um papel sem privilégios seria o
  próximo endurecimento.
- Os scripts `.cmd` e `scripts/lastro.sh` pressupõem o servidor antigo (SSH por chave, pasta e backups que não existem mais).
