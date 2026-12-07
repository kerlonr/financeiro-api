# Guia do projeto Lastro

Material para estudar e apresentar o trabalho. Descreve o branch `melhorias/ux-validacoes`.
Cada afirmação aponta para o arquivo (e, quando ajuda, a linha) onde ela pode ser conferida.
Os números de linha valem para este branch; se o código mudar, procure pelo nome do método.

Para usar o sistema como usuário, veja [como-usar.md](como-usar.md).
Para instalar e rodar, veja o [README](../README.md).

## Sumário

1. [O que é](#1-o-que-é)
2. [Requisitos do professor](#2-requisitos-do-professor)
3. [Arquitetura](#3-arquitetura)
4. [Por que cada escolha](#4-por-que-cada-escolha)
5. [Organização do código](#5-organização-do-código)
6. [Conceitos de POO no código](#6-conceitos-de-poo-no-código)
7. [Caminho de uma requisição](#7-caminho-de-uma-requisição)
8. [Regras de negócio](#8-regras-de-negócio)
9. [Segurança](#9-segurança)
10. [Validações e erros](#10-validações-e-erros)
11. [Testes](#11-testes)
12. [Scripts de duplo clique](#12-scripts-de-duplo-clique)
13. [Roteiro de apresentação](#13-roteiro-de-apresentação)
14. [Perguntas prováveis do professor](#14-perguntas-prováveis-do-professor)
15. [Limitações](#15-limitações)
16. [Glossário](#16-glossário)

## 1. O que é

O Lastro é um sistema de finanças pessoais que roda no navegador.
Cada pessoa cria seu acesso e cadastra:

- **contas**: onde o dinheiro fica (conta corrente, poupança, carteira);
- **categorias**: o assunto de cada gasto ou ganho (mercado, salário);
- **transações**: cada entrada ou saída de dinheiro.

O sistema calcula o saldo de cada conta e o saldo geral. Também transfere dinheiro entre contas
e filtra as transações por mês, conta e categoria. Cada pessoa só vê os próprios dados.

São duas partes, no mesmo repositório:

- `backend/`: a **API**, feita em Java com Quarkus. Guarda os dados e aplica as regras.
- `frontend/`: as **telas**, feitas em Angular. Rodam no navegador e conversam com a API.

## 2. Requisitos do professor

| Pedido | Onde está no backend | Onde está nas telas |
|---|---|---|
| Quarkus + Angular | `backend/` | `frontend/` |
| Lançamento de contas | `conta/ContaResource.java` | `pages/contas/` |
| Categorias | `categoria/CategoriaResource.java` | `pages/categorias/` |
| Transações | `transacao/TransacaoResource.java` | `pages/transacoes/` |
| Filtro por conta e categoria | `TransacaoService.listar` (`TransacaoService.java:39`) | filtros em `pages/transacoes/transacoes.html` |
| Transferência entre contas | `TransacaoService.transferir` (`TransacaoService.java:115`) | `pages/transacoes/transferencia-form/` |
| Tela inicial com saldo por conta e geral | `PainelService.resumo` (`PainelService.java:29`) | `pages/painel/` |
| JWT em cookie httpOnly | `AuthResource.java:91` (cria os cookies) | `pages/auth/` |
| Explicação de como executar | [README](../README.md) | |

Os caminhos Java partem de `backend/src/main/java/br/edu/setrem/financeiro/`.
Os caminhos Angular partem de `frontend/src/app/`.

## 3. Arquitetura

### Em produção (site publicado)

```text
┌────────────┐  HTTPS   ┌────────────┐  túnel   ┌──────────────────────────┐        ┌────────────┐
│ Navegador  │ ───────► │ Cloudflare │ ───────► │ Quarkus (porta 8090)     │ ─────► │ PostgreSQL │
│ (Angular)  │ ◄─────── │            │ ◄─────── │  • entrega as telas      │ ◄───── │  (dados)   │
└────────────┘          └────────────┘          │  • responde em /api      │        └────────────┘
                                                └──────────────────────────┘
                                                 contêiner Docker           contêiner Docker
```

1. O **navegador** abre o endereço do site.
2. A **Cloudflare** recebe a conexão em HTTPS (cadeado) e a repassa ao servidor por um túnel.
   Assim o servidor não precisa abrir porta para a internet: a aplicação só escuta em `127.0.0.1`
   (`docker-compose.yml`, linha `ports`).
3. O **Quarkus** faz dois papéis:
   - entrega as **telas**: o Angular já compilado vai para dentro da aplicação (`Dockerfile`, etapa `interface`);
   - responde à **API** em `/api` (`application.properties:2`).
4. O **PostgreSQL** guarda os dados. Ele fica só na rede interna do Docker, sem porta publicada.

Quando alguém abre um endereço como `/transacoes` direto, o Quarkus devolve a página inicial
e o Angular mostra a tela certa (`common/RotasDaInterface.java`).

### Em desenvolvimento (no computador)

```text
Navegador ──► ng serve (porta 4200) ──► /api ──► Quarkus dev (porta 8080) ──► PostgreSQL (porta 5432)
```

O servidor do Angular repassa tudo que começa com `/api` para a porta 8080 (`frontend/proxy.conf.json`).
Assim telas e API continuam parecendo um só endereço para o navegador.

## 4. Por que cada escolha

| Escolha | Motivo | O que custa |
|---|---|---|
| Telas e API no mesmo endereço | O cookie `SameSite=Strict` funciona e não é preciso liberar acesso de outro site (CORS) | O build do Angular vai dentro do Quarkus |
| Um repositório só (monorepo) | Uma entrega, um histórico; telas e API sempre na mesma versão | Dois builds no mesmo repositório |
| Quarkus | Pedido do professor; sobe rápido e tem validação, JWT e banco prontos | |
| Angular + Angular Material | Pedido do professor; componentes prontos e acessíveis (diálogo, menu, calendário) | Pacote inicial maior |
| PostgreSQL | Tipo `NUMERIC` exato para dinheiro, `CHECK` e chaves estrangeiras compostas | Precisa de um servidor de banco |
| Flyway | A estrutura do banco fica em arquivos SQL versionados, igual em qualquer máquina | Mudança exige um arquivo novo (`V3__...sql`) |
| JWT sem sessão no servidor | Cada requisição se identifica sozinha, sem consultar o banco | O token vale até vencer (15 min) |
| Refresh token no banco | Permite derrubar uma sessão roubada | Uma tabela a mais (`sessao`) |
| Docker Compose | Sobe banco e aplicação com um comando | Exige Docker instalado |
| Cloudflare na frente | HTTPS e proteção sem abrir porta no servidor | Depende de um serviço externo |
| Organização por funcionalidade | Tudo de "conta" fica na pasta `conta/` | Menos familiar que pastas por camada |

## 5. Organização do código

### Backend

Cada pasta reúne um assunto: `auth`, `conta`, `categoria`, `transacao`, `painel` e `common`
(peças usadas por todos). Dentro de cada pasta, as classes seguem o mesmo padrão:

| Classe | Papel | Exemplo |
|---|---|---|
| `XResource` | Recebe o pedido HTTP, valida e chama o service | `TransacaoResource` |
| `XService` | Regras de negócio e transações do banco | `TransacaoService` |
| `X` | Entidade: representa uma tabela | `Transacao` |
| `XRequest` | Dados que chegam (com as validações) | `TransacaoRequest` |
| `XResponse` | Dados que saem (sem campos internos) | `TransacaoResponse` |

O banco é criado pelos scripts em `backend/src/main/resources/db/migration/`:

- `V1__schema_inicial.sql`: tabelas, chaves e regras (`CHECK`);
- `V2__nomes_unicos_sem_maiusculas.sql`: nomes únicos sem diferenciar maiúsculas.

### Frontend

| Pasta | Conteúdo |
|---|---|
| `pages/<funcionalidade>/` | Telas, com subpastas `model` (formato dos dados) e `services` (chamadas à API) |
| `common/` | Peças reutilizadas: `CrudApi`, `EnvioFormulario`, `DialogosService`, datas, validadores, layout |
| `app.routes.ts` | Endereços das telas; cada tela só é baixada quando aberta |
| `app.config.ts` | Configuração geral: idioma pt-BR, moeda real, interceptor de sessão |

## 6. Conceitos de POO no código

| Conceito | Onde ver | O que mostrar |
|---|---|---|
| Classe abstrata | `common/EntidadeBase.java:10` | Não pode ser instanciada; só define o `id` comum |
| Herança | `auth/Usuario.java:13`, `conta/Conta.java:10`, `categoria/Categoria.java:8`, `transacao/Transacao.java:19`, `auth/Sessao.java:13` | Todas estendem `EntidadeBase` e herdam o `id` e os métodos do Panache (`persist`, `find`, `delete`) |
| Encapsulamento de comportamento | `auth/Usuario.java:35` (`estaBloqueado`), `:39` (`registrarFalha`), `:47` (`registrarSucesso`) | A regra de bloqueio fica junto do dado; `AuthService.java:66-75` só pede ao objeto |
| Interface | `auth/AuthConfig.java:9` | Declara o que a configuração oferece; o Quarkus cria a implementação |
| Implementação de interface e sobrescrita | `common/DataNoIntervalo.java:26` e `:31`; `auth/SenhaNoLimite.java:29` e `:31` | Cada validador implementa `ConstraintValidator` e sobrescreve `isValid` (`@Override`) |
| Implementação de interface do framework | `common/ConfiguracaoJson.java:10` e `:13` | Implementa `ObjectMapperCustomizer`; o Quarkus chama `customize` ao montar o leitor de JSON |
| Herança com sobrescrita (TypeScript) | `common/calendario-pt.ts:31-32` | `DatasPt` estende o `NativeDateAdapter` do Angular e sobrescreve só `parse`, para ler `dd/mm/aaaa` |
| Polimorfismo | Os mesmos validadores | O Bean Validation chama `isValid` sem saber qual classe concreta está do outro lado |
| Herança de exceção | `common/RegraNegocioException.java:4`, `auth/AutenticacaoException.java:4` | Exceções próprias que estendem `RuntimeException` |
| Tratamento por tipo | `common/TratadorErros.java:23-75` | Cada tipo de exceção vira um status HTTP diferente |
| Sobrecarga de construtor | `common/ErroResponse.java:10` | Construtor curto (só a mensagem) chama o completo |
| Associação | `transacao/Transacao.java:24-31` | Uma transação aponta para uma `Conta` e uma `Categoria` (`@ManyToOne`) |
| Enum | `transacao/TipoTransacao.java:3` | Só existem `ENTRADA` e `SAIDA`; gravado como texto (`Transacao.java:33`) |
| Objeto imutável (`record`) | `transacao/TransacaoRequest.java:12` | Dados de entrada que não mudam depois de criados |
| Método fábrica estático | `transacao/TransacaoResponse.java:20` (`de`) | Converte a entidade em resposta num só lugar |
| Membro estático × de instância | `auth/Usuario.java:31` (`porEmail`, estático) × `:35` (`estaBloqueado`, de instância) | Buscar é assunto da classe; estar bloqueado é assunto de cada objeto |
| Injeção de dependência | `transacao/TransacaoService.java:29-36` (`@Inject`) | Ninguém faz `new ContaService()`: o Quarkus entrega a instância |
| Classe abstrata genérica (TypeScript) | `common/crud-api.ts:9` | `CrudApi<Item, Dados>` tem listar, criar, atualizar e excluir |
| Membro abstrato e protegido | `common/crud-api.ts:10-11` | `url` é abstrata (cada filho define); `http` é `protected` |
| Herança e extensão (TypeScript) | `pages/contas/services/conta.service.ts:6`, `pages/transacoes/services/transacao.service.ts:13` | `ContaService` só informa a URL; `TransacaoService` ainda acrescenta `filtrar` e `transferir` |
| Encapsulamento (TypeScript) | `common/envio-formulario.ts:10` e `:41` | O fluxo de envio é público; o tratamento de erro (`mostrarErro`) é `private` |

**Pergunta provável:** "Por que os atributos das entidades são públicos? Isso não quebra o encapsulamento?"

É o padrão *active record* do Panache. No build, o Quarkus troca cada acesso a `conta.nome`
por uma chamada a um método de leitura ou escrita gerado. Por isso o código fica curto sem perder
o ponto de controle. O comportamento importante fica em métodos (`registrarFalha`, `revogar`).
A alternativa clássica é o padrão *repository*, com campos privados e getters/setters escritos à mão.

## 7. Caminho de uma requisição

Exemplo: o usuário lança uma saída de R$ 50,00 no mercado.

| # | Onde | O que acontece |
|---|---|---|
| 1 | `common/layout/layout.ts:34` | O botão **Nova transação** abre o diálogo `TransacaoForm` |
| 2 | `pages/transacoes/transacao-form/transacao-form.ts:120` | `salvar` monta o `TransacaoRequest` com valor, conta, categoria e data |
| 3 | `common/envio-formulario.ts:15` | `enviar` confere o formulário; se algo estiver errado, marca os campos e para |
| 4 | `common/crud-api.ts:17` | `criar` faz `POST /api/transacoes`; o navegador anexa o cookie sozinho |
| 5 | Cloudflare (produção) ou `proxy.conf.json` (dev) | O pedido chega ao Quarkus |
| 6 | `application.properties:47-48` e `:66-67` | O Quarkus lê o JWT do cookie e exige login em `/api/*` |
| 7 | `transacao/TransacaoResource.java:38` | `@Valid` confere os campos com as regras de `TransacaoRequest.java` |
| 8 | `transacao/TransacaoService.java:86` | `criar` pega o id do usuário em `UsuarioLogado.id()` (`common/UsuarioLogado.java:17`) |
| 9 | `conta/ContaService.java:42` | `buscar` só acha a conta se ela for **deste** usuário; senão, 404 |
| 10 | `V1__schema_inicial.sql:52-59` | O banco confere de novo: valor positivo, tipo válido, conta do mesmo usuário |
| 11 | `TransacaoResource.java:37` | A API responde `201 Created` |
| 12 | `common/dialogos.service.ts:28` e `:23` | O diálogo fecha, aparece "Salvo." e as telas abertas recarregam |

Editar segue o mesmo caminho com `PUT /api/transacoes/{id}`. Na tela **Transações**, clicar na linha
(ou apertar Enter nela) abre o formulário de edição; a linha de uma transferência não abre
(`pages/transacoes/transacoes.ts:111-116`).

Se algo falhar, `TratadorErros` devolve `{ "mensagem": "...", "campos": { ... } }`
e `EnvioFormulario.mostrarErro` (`envio-formulario.ts:41`) coloca cada erro no campo certo.

Se o JWT venceu (15 min), a API responde 401. O `sessaoInterceptor`
(`pages/auth/services/sessao.interceptor.ts:10`) pede um token novo em `/api/auth/refresh`
e repete o pedido, sem o usuário perceber.

### Endereços da API

Todos começam com `/api`. Só login, cadastro, refresh e logout funcionam sem estar logado.

| Método | Rota | Para quê |
|---|---|---|
| `POST` | `/auth/cadastro` | Cria o usuário, a conta Carteira e as categorias, e já entra |
| `POST` | `/auth/login` | Entra com e-mail e senha |
| `POST` | `/auth/refresh` | Troca o refresh token por um novo par de tokens |
| `POST` | `/auth/logout` | Encerra a sessão |
| `GET` | `/auth/me` | Diz quem está logado |
| `GET` | `/painel` | Dados da tela inicial |
| `GET` `POST` | `/contas` | Lista (com saldo) / cria |
| `PUT` `DELETE` | `/contas/{id}` | Altera / exclui |
| `GET` `POST` | `/categorias` | Lista / cria |
| `PUT` `DELETE` | `/categorias/{id}` | Altera / exclui |
| `GET` | `/transacoes?inicio=&fim=&contaId=&categoriaId=` | Lista do período (obrigatório, até 1 ano); conta e categoria opcionais |
| `POST` | `/transacoes` | Lança entrada ou saída |
| `PUT` `DELETE` | `/transacoes/{id}` | Altera / exclui |
| `POST` | `/transacoes/transferencia` | Transfere entre duas contas |

## 8. Regras de negócio

- **Saldo da conta = saldo inicial + entradas − saídas.** Ele nunca é gravado: é calculado na consulta
  (`ContaService.java:20-28`). Assim não existe saldo "desatualizado". Lançamentos com data futura também contam.
- **Saldo geral** é a soma dos saldos das contas (`PainelService.java:31-33`).
- **Entradas e saídas do mês** usam o horário de Brasília (`PainelService.java:21`) e ignoram
  transferências (`TransacaoService.java:75`), porque o dinheiro só mudou de conta.
  A tela **Transações** avisa isso logo abaixo dos totais (`pages/transacoes/transacoes.html:71`).
- **Transferência** vira duas transações: saída na origem e entrada no destino, com o mesmo
  `transferenciaId` e sem categoria (`TransacaoService.java:115-128`). As duas são gravadas na mesma
  transação do banco (`@Transactional`): ou entram as duas, ou nenhuma.
- Transferência não pode ser editada (`TransacaoService.java:96`). Excluir um lado exclui os dois (`:106-107`).
- O banco garante: ou a transação tem categoria, ou é transferência
  (`CHECK ((transferencia_id IS NULL) = (categoria_id IS NOT NULL))`, `V1__schema_inicial.sql:57`).
- Conta ou categoria com transações não pode ser excluída (`ContaService.java:74`).
- Nomes de conta e de categoria não se repetem para o mesmo usuário, sem diferenciar maiúsculas
  (`ContaService.java:82` e índice único em `V2__nomes_unicos_sem_maiusculas.sql:19-20`).
- Contas e categorias são listadas em ordem alfabética sem diferenciar maiúsculas
  (`order by lower(nome)` em `ContaService.java:27` e `CategoriaService.java:23`).
- A listagem exige um período de no máximo um ano (`TransacaoService.java:135-142`).
- A descrição é opcional (até 120 caracteres); em branco, vira o nome da categoria (`TransacaoService.java:155`).
- No cadastro, o usuário ganha a conta `Carteira` e oito categorias, na mesma transação do banco
  (`AuthService.java:51-52`).
- Dinheiro usa `BigDecimal` no Java e `NUMERIC(14,2)` no banco. `double` erraria centavos
  (ex.: `0.1 + 0.2` dá `0.30000000000000004`). Nas telas, os totais são somados em centavos inteiros
  (`pages/transacoes/transacoes.ts:130`).

## 9. Segurança

### Login e sessão

1. O usuário envia e-mail e senha.
2. A senha é conferida com **bcrypt** custo 12 (`AuthService.java:18`). O banco guarda só o hash, nunca a senha.
3. Se o e-mail não existe, a conferência roda contra um hash fictício (`AuthService.java:27`).
   Assim a resposta leva o mesmo tempo e tem a mesma mensagem: ninguém descobre quais e-mails existem.
4. A API devolve dois cookies (`AuthResource.java:84-100`), ambos `HttpOnly`, `Secure` e `SameSite=Strict`:
   - `access_token`: JWT assinado com RS256, vale 15 minutos, enviado em `/api`;
   - `refresh_token`: valor aleatório de 32 bytes, vale 8 horas, enviado só em `/api/auth`.
5. O banco guarda só o SHA-256 do refresh token (`SessaoService.java:95-102`).
6. A cada renovação o refresh token é trocado por outro (`SessaoService.java:44-56`).
   Se um token já usado aparecer de novo, alguém copiou o cookie: todas as sessões daquele login
   (a "família") são derrubadas (`Sessao.java:41`).
7. Cinco senhas erradas bloqueiam o acesso por 15 minutos (`Usuario.java:39-45`, `application.properties:58-59`).
   A mensagem informa o prazo: "A conta fica bloqueada por 15 minutos." (`AuthService.java:67-68`).
   A linha do usuário é travada durante o login (`Usuario.java:31-33`), então tentativas simultâneas
   não escapam da contagem.

### Dados de cada usuário

- `UsuarioLogado.id()` lê o usuário do JWT (`common/UsuarioLogado.java:17`). Toda consulta filtra por ele.
- Pedir o id de um registro de outro usuário responde **404**, como se não existisse (`ContaService.java:42-46`).
  Responder 403 confirmaria que o registro existe.
- O banco reforça com chaves estrangeiras compostas: a conta e a categoria da transação precisam ser
  do mesmo usuário da transação (`V1__schema_inicial.sql:58-59`).

### Navegador e servidor

- Cabeçalhos de segurança em `application.properties:15-23`: CSP restrita, `X-Frame-Options: DENY`,
  HSTS, `nosniff`, `Referrer-Policy` e outros.
- Corpo de requisição limitado a 64 KB (`application.properties:3`).
- Os logs não guardam valores digitados. O log do Hibernate com a mensagem completa do banco foi desligado
  (`application.properties:39-40`). O log do gerenciador de transações (Arjuna) só registra erros, porque
  o aviso `ARJUNA012125` trazia o valor recusado pelo banco (`application.properties:41-42`).
  O `TratadorErros` registra só o nome da restrição violada (`TratadorErros.java:32`).
- Contêiner da aplicação sem root (`Dockerfile`, `USER 1000`), com sistema de arquivos somente leitura
  e sem capabilities (`docker-compose.yml`: `read_only`, `cap_drop: ALL`).
- Chaves do JWT e senha do banco ficam fora do git (`secrets/` e `.env`, ambos no `.gitignore`).
- O limite de tentativas por IP é uma regra de rate limit configurada na Cloudflare, fora deste repositório.

## 10. Validações e erros

A mesma regra é conferida em três camadas:

1. **Tela:** avisa cedo, enquanto o usuário digita (`common/validadores.ts`, `pages/auth/senha.ts`).
2. **API:** recusa o que chegar errado, mesmo que alguém pule a tela (`@Valid` + anotações nos `Request`).
3. **Banco:** `CHECK`, `NOT NULL`, chaves estrangeiras e índices únicos. Funciona mesmo se o código falhar.

| Regra | Onde |
|---|---|
| Datas entre 01/01/2000 e 31/12/2100 | Anotação própria `@DataNoIntervalo` (`common/DataNoIntervalo.java`) |
| Senha de 8 a 72 caracteres e até 72 bytes | `CadastroRequest.java:17-20` e `@SenhaNoLimite`; o bcrypt ignora o que passa de 72 bytes. A tela só mostra "Senha longa demais" quando passa do limite (`pages/auth/senha.ts:15-17`) |
| Data digitada como `dd/mm/aaaa` | `DatasPt.parse` (`common/calendario-pt.ts:32`); data impossível ou fora de 2000–2100 vira erro no campo |
| Valor maior que zero, até 2 casas | `TransacaoRequest.java:22-25` e `CHECK (valor > 0)` |
| `tipo` só como texto (`"ENTRADA"` ou `"SAIDA"`) | `ConfiguracaoJson.java:15`: número (`"tipo": 0`) responde 400 e nada é gravado |
| Nome único sem diferenciar maiúsculas | Service + índice único da `V2` |
| Período de no máximo um ano | `TransacaoService.java:135` |

Formato dos erros: `{ "mensagem": "...", "campos": { "campo": "..." } }`.
`campos` só aparece em erros de validação.

| Status | Quando |
|---|---|
| `400` | Campo inválido, JSON mal formado, tipo errado, parâmetro de URL inválido |
| `401` | Login incorreto, ou sessão ausente ou vencida |
| `404` | Registro inexistente ou de outro usuário |
| `415` | Corpo que não é JSON |
| `422` | Regra de negócio, ou o banco recusou uma operação simultânea |

O `401` de rota protegida sem sessão e o `413` (corpo acima de 64 KB) vêm sem corpo.

A migração `V2` não apaga nada: nomes repetidos antigos ganham o sufixo ` [dup id]` (`V2__nomes_unicos_sem_maiusculas.sql:1-17`).

## 11. Testes

Os testes do backend são **de integração**: sobem a aplicação de verdade com um PostgreSQL
e fazem pedidos HTTP, como o navegador faria. Ficam em `backend/src/test/java/br/edu/setrem/financeiro/`.

| Arquivo | Testes | O que cobre |
|---|---|---|
| `AuthTest.java` | 10 | Login obrigatório, token falsificado, cookies httpOnly, mesma mensagem para e-mail e senha errados, bloqueio, rotação e reuso do refresh token, logout, validação do cadastro e da senha de 72 bytes, Carteira e categorias iniciais |
| `TransacaoTest.java` | 11 | Saldo, transferência, filtros, exclusões bloqueadas, valores e datas inválidos, período de um ano, nome repetido, painel |
| `ErroTest.java` | 10 | Respostas 400, 404 e 415 com mensagem; `"tipo"` numérico responde 400 sem gravar; log do commit só registra erros; criações e edições simultâneas com o mesmo nome gravam só uma |
| `IsolamentoTest.java` | 3 | Um usuário não vê, não altera e não transfere para dados de outro |
| `InterfaceTest.java` | 2 | Endereços de tela devolvem a página inicial; `/api` e arquivos inexistentes não |
| `MigracaoTest.java` | 1 | A `V2` renomeia nomes repetidos sem apagar |
| `OrdenacaoTest.java` | 1 | Contas e categorias vêm em ordem sem diferenciar maiúsculas |

Total: **38 testes no backend**.

No frontend são **33 testes** em 9 arquivos `*.spec.ts`, junto do código testado:
datas (incluindo `dd/mm/aaaa`), leitura de valores em reais, regras da senha, erros da API,
envio de formulário, formulários de transação e de transferência, clique na linha da lista
de transações e fim da sessão (`AuthService.encerrarLocalmente`).

Última execução, em 03/12/2026: backend **38 de 38** e frontend com todos os testes dos 9 arquivos passando.

Além dos testes automáticos, em 03/12/2026 uma validação manual numa cópia de teste do sistema
percorreu todos os requisitos do professor pela interface e pela API, com saldos conferidos à mão.
Todos passaram e não houve achado de segurança alto ou médio.

Comandos no [README](../README.md#testes).

## 12. Scripts de duplo clique

Na raiz do projeto ficam três arquivos para Windows: `testar.cmd`, `publicar.cmd` e `voltar.cmd`.
Cada um só abre o Git Bash e chama `scripts/lastro.sh` com a ação certa. A janela fica aberta no fim
para você ler o resultado.

### Antes do primeiro uso

- Git for Windows instalado no lugar padrão (`C:\Program Files\Git`).
- Acesso SSH ao servidor **por chave**, sem senha (o script usa `BatchMode=yes`).
- O servidor e a pasta vêm das variáveis `LASTRO_SERVIDOR` e `LASTRO_PASTA`.
  Sem elas, valem os padrões escritos em `scripts/lastro.sh:14-16`.
- Para publicar ou voltar, a pasta no servidor já precisa ter `.env`, `secrets/` e a aplicação rodando.
  A primeira instalação é manual (seção [Docker Compose do README](../README.md#docker-compose)).

### O que cada um faz

Os três começam igual: empacotam o código da **pasta do seu computador** e enviam ao servidor por SSH.
Vai o que está na pasta, mesmo sem commit. `.env`, `secrets/`, `node_modules` e pastas de build ficam de fora
(`lastro.sh:31-32`).

**`testar.cmd`** (não pede confirmação; não muda nada no ar)

1. Cria no servidor uma rede e um PostgreSQL descartáveis (`lastro.sh:51-55`).
2. Roda os testes do backend num contêiner com Maven e Java 17 (`:56-60`).
3. Roda os testes do frontend num contêiner com Node 24 (`:62-64`).
4. Apaga a rede e o banco temporários no fim, passando ou não (`:43-47`).

**`publicar.cmd`**

1. Pede para você digitar `PUBLICAR`. Qualquer outra coisa cancela sem mudar nada (`lastro.sh:20-25`).
2. Impede duas publicações ao mesmo tempo (`:135-136`).
3. Roda todos os testes, como o `testar.cmd`. Se algum falhar, para.
4. Faz backup do banco com `pg_dump` em `~/backups/financeiro/` no servidor (`:103-107`).
   Se o backup falhar, para.
5. Guarda a versão no ar como "anterior" (`:109-110`).
6. Monta a nova versão. Se a montagem falhar, a versão no ar continua igual (`:114-115`).
7. Troca a versão e confere por até 60 segundos: a página precisa responder `200`
   e `/api/auth/me` precisa responder `401` (`:71-80`).
8. Se a conferência falhar, mostra as últimas 30 linhas do log e volta sozinho para a versão anterior (`:118-125`).

**`voltar.cmd`**

1. Pede para você digitar `VOLTAR`.
2. Restaura a imagem e o `docker-compose.yml` guardados na última publicação (`lastro.sh:82-90`).
3. Faz a mesma conferência de 60 segundos.

O `voltar` troca só a aplicação. O banco **não** volta: os dados lançados depois continuam lá.
Para restaurar o banco, use o backup do passo 4 de `publicar`, à mão.

## 13. Roteiro de apresentação

Cerca de 10 minutos. Deixe o site aberto e já logado em uma aba, e o código aberto no editor.

1. **O problema (1 min).** "Saber quanto dinheiro tenho em cada lugar e para onde ele vai."
   Mostre a tabela da [seção 2](#2-requisitos-do-professor).
2. **Demonstração (3 min).**
   - Crie um usuário novo: mostre que a Carteira e as categorias já vêm prontas.
   - Lance uma saída em 3 cliques: valor, categoria, Salvar.
   - Crie a conta "Banco" com saldo inicial e transfira para a Carteira.
   - Na tela **Transações**, filtre por conta e por categoria. Mostre que a transferência aparece nos dois lados
     e o aviso de que ela não entra nos totais.
   - Clique na linha de uma transação para editá-la.
   - Volte ao **Início**: saldo geral e saldo por conta.
3. **Arquitetura (1 min).** Desenhe o diagrama da [seção 3](#3-arquitetura).
4. **Código e POO (3 min).** Abra, nesta ordem:
   - `EntidadeBase.java` e `Usuario.java` (herança e encapsulamento de comportamento);
   - `TransacaoService.transferir` (regra de negócio e `@Transactional`);
   - `crud-api.ts` e `conta.service.ts` (classe abstrata genérica no Angular).
5. **Segurança (1 min).** No navegador, abra as ferramentas de desenvolvedor (F12) → **Application** → **Cookies**.
   Mostre `access_token` com **HttpOnly** marcado. No console, `document.cookie` não mostra o token.
6. **Testes e limitações (1 min).** Mostre a saída de um `testar.cmd` rodado antes da aula
   (ele leva alguns minutos) e a [seção 11](#11-testes),
   e cite duas limitações da [seção 15](#15-limitações).

## 14. Perguntas prováveis do professor

| Pergunta | Resposta curta |
|---|---|
| Onde está a herança? | `EntidadeBase` é abstrata e define o `id`; as cinco entidades a estendem. No Angular, `CrudApi` é estendida pelos services |
| E o polimorfismo? | Os validadores implementam `ConstraintValidator` e sobrescrevem `isValid`; o framework chama sem saber a classe concreta. Os services do Angular são usados pelos métodos herdados de `CrudApi` |
| Campos públicos não quebram o encapsulamento? | No Panache, o Quarkus troca o acesso direto por métodos no build. As regras ficam em métodos como `registrarFalha` |
| Por que cookie httpOnly e não `localStorage`? | JavaScript não lê cookie httpOnly. Um script malicioso (XSS) não consegue roubar o token |
| E o CSRF (outro site fazendo o pedido por você)? | `SameSite=Strict`: o navegador não manda o cookie em pedidos que partem de outro site |
| Por que dois tokens? | O de acesso é curto e não consulta o banco. O de renovação fica no banco e pode ser revogado |
| Por que RS256? | A chave privada só assina; a pública só confere. Quem só tem a pública não forja token |
| Por que não guardar o saldo numa coluna? | Seria preciso atualizá-lo a cada lançamento e ele poderia divergir. Calculado na consulta, está sempre certo |
| Por que `BigDecimal` e não `double`? | `double` tem erro de arredondamento em centavos |
| Por que 404 e não 403 para dados de outro usuário? | 403 confirmaria que o registro existe |
| Como a transferência não perde dinheiro? | As duas transações são gravadas na mesma transação do banco (`@Transactional`). Excluir um lado exclui os dois |
| E se dois pedidos chegarem ao mesmo tempo? | O índice único do banco recusa o segundo nome repetido (422). No login, a linha do usuário é travada (`PESSIMISTIC_WRITE`) |
| Por que `dontRollbackOn`? | A contagem de senhas erradas e a revogação de sessão precisam ser gravadas mesmo quando a resposta é 401 |
| Por que Flyway? | O banco é criado igual em qualquer máquina, a partir de arquivos SQL versionados |
| Por que o Quarkus entrega as telas? | Telas e API no mesmo endereço: o cookie funciona com `SameSite=Strict` e não precisa de CORS |
| O que é um `record`? | Uma classe imutável só de dados. Usada para o que entra (`Request`) e o que sai (`Response`) da API |
| Por que não devolver a entidade direto? | A entidade tem campos internos (como `senhaHash`). O `Response` escolhe o que sai |
| Para que injeção de dependência? | As classes não criam suas dependências; o Quarkus entrega. Fica fácil trocar e testar |
| O que acontece quando o token vence no meio do uso? | A API responde 401, o interceptor renova a sessão e repete o pedido |
| Como você testou? | 38 testes de integração no backend e 33 no frontend, todos passando, além de uma validação manual de todos os requisitos |
| Quem pode bloquear a conta de alguém? | Qualquer pessoa que erre a senha dela 5 vezes. É o custo do bloqueio por conta; o limite por IP fica na Cloudflare |
| Como roda o projeto? | Modo dev ou Docker Compose, passo a passo no README |

## 15. Limitações

- Não há recuperação de senha, gráficos nem tema claro (ficaram fora do escopo).
- Usuários criados antes desta versão não recebem a Carteira nem as categorias iniciais.
- Depois do logout, um JWT copiado antes continua válido até vencer (no máximo 15 minutos).
  O refresh token é revogado na hora.
- O cadastro revela que um e-mail já existe ("Já existe uma conta com este e-mail.").
  O login, ao contrário, não revela.
- Qualquer pessoa pode bloquear a conta de outra por 15 minutos errando a senha dela 5 vezes.
- O 5º erro de senha não avisa que a conta vai ser bloqueada; o aviso só vem na tentativa seguinte.
- Excluir uma transação ainda fica só no menu de três pontinhos. Editar já abre pelo clique na linha.
- O `413` (corpo acima de 64 KB) volta sem o corpo `{ "mensagem": ... }`: o servidor responde antes do
  `TratadorErros`. Só acontece chamando a API direto, nunca pela interface.
- A API não devolve o id do registro criado. O formulário descobre o novo item comparando a lista
  antes e depois (`transacao-form.ts:145`).
- Os testes do backend exigem Docker ou um PostgreSQL vazio. O `Dockerfile` não roda os testes
  (`-DskipTests`); quem garante isso na publicação é o `publicar.cmd`, que testa antes.
- O `voltar.cmd` guarda só **uma** versão anterior e não desfaz mudanças no banco.
  Restaurar o backup do banco é um passo manual.
- Os scripts `.cmd` só funcionam no Windows, com Git for Windows e acesso SSH por chave ao servidor.
- O limite de tentativas por IP depende de uma regra na Cloudflare, que não está no repositório.
- Não foram testadas a navegação só por teclado nem o uso com leitor de tela.
- Não foram conferidos na prática: o fim do bloqueio após 15 minutos, a renovação automática do token
  na interface, a validade de 8 horas do refresh token, dois logins ou renovações ao mesmo tempo,
  o rate limit da Cloudflare e o HTTPS de produção.
- O Angular 22 exige Node 22.22.3, 24.15.0 ou 26.

## 16. Glossário

| Termo | Explicação curta |
|---|---|
| API | Parte do sistema que recebe pedidos e devolve dados, sem tela |
| REST | Jeito de organizar a API por endereços (`/contas`) e verbos (`GET`, `POST`, `PUT`, `DELETE`) |
| JSON | Formato de texto usado para trocar dados entre tela e API |
| JWT | Token assinado que diz quem é o usuário; o servidor confere a assinatura |
| Cookie httpOnly | Cookie que o JavaScript da página não consegue ler |
| Hash | "Impressão digital" de um texto; não dá para voltar ao texto original |
| bcrypt | Hash próprio para senhas, lento de propósito para dificultar tentativas |
| ORM | Ferramenta que liga classes Java a tabelas (aqui, Hibernate com Panache) |
| Migração | Script SQL numerado que muda a estrutura do banco |
| DTO | Objeto só para transportar dados (aqui, os `record` `Request` e `Response`) |
| Contêiner | Programa empacotado com tudo que precisa para rodar, isolado do resto |
| XSS | Ataque que injeta um script malicioso na página |
| CSRF | Ataque em que outro site faz um pedido usando o seu login |
| CORS | Regra do navegador para pedidos entre endereços diferentes |
