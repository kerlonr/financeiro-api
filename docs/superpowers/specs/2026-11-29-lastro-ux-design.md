# Lastro: transação fácil, validações e tema escuro

## Objetivo

Lançar uma transação sem cadastrar nada antes, com interface simples, escura e validações claras.
Entrega final em 07/12/2026. O dono precisa conseguir explicar todo o código.

## Abordagens

| | O que é | Decisão |
|---|---|---|
| A | Evoluir o código atual sobre Angular Material | **Escolhida**: pouco risco e pouco código novo |
| B | A, com gráfico por categoria e atalhos de teclado | Descartada |
| C | Interface refeita sem Angular Material | Descartada pelo risco no prazo |

## Fora do escopo

Gráficos, atalhos de teclado, tema claro, recuperação de senha, dependências novas.
Os requisitos do professor continuam valendo, incluindo categoria obrigatória na transação.

## Fluxo fácil

1. O cadastro cria a conta `Carteira` (saldo inicial 0) e as categorias `Salário`, `Alimentação`,
   `Mercado`, `Transporte`, `Moradia`, `Saúde`, `Lazer` e `Outros`.
2. O formulário de transação pede, nesta ordem: tipo (Saída por padrão), valor em destaque,
   categoria em chips, conta em chips, data (hoje por padrão; atalhos `Hoje` e `Ontem`) e
   descrição opcional.
3. Chips de conta e categoria têm `+ Nova`, que cria o registro sem sair do formulário e já o seleciona.
4. A primeira conta vem selecionada. O caminho mínimo é valor, categoria e Salvar.
5. Um botão `Nova transação` fica disponível em todas as páginas internas.
6. Telas sem dados explicam o próximo passo e têm um botão para ele.

## Contrato da API

- `POST /api/auth/cadastro`: mesma resposta de hoje; cria os registros iniciais.
- `POST` e `PUT /api/transacoes`: `descricao` opcional (até 120). Em branco, vira o nome da categoria.
- Todo erro responde `{ "mensagem": string, "campos"?: { campo: mensagem } }`, inclusive corpo mal formado,
  tipo inválido e parâmetro de URL inválido (status 400).
- Datas de transação e transferência, e os filtros, aceitam de `2000-01-01` a `2100-12-31`.
  Fora disso: 400 com `campos.data`, `campos.inicio` ou `campos.fim`.
- Violação de restrição do banco por concorrência responde 422, nunca 500.
- No cadastro, senha com mais de 72 bytes: 400 com `campos.senha`. O login não muda, para não bloquear
  quem já tem senha longa.
- Nomes de conta e categoria são únicos por usuário sem diferenciar maiúsculas, também no banco
  (migração `V2`, com `UNIQUE INDEX` sobre `lower(nome)`).

## Validações na interface

- Erro junto do campo, em português, inclusive os `campos` devolvidos pela API.
- Valor em reais aceita vírgula, no máximo duas casas, maior que zero.
- Textos só com espaços contam como vazios.
- Transferência exige contas diferentes, avisando antes de enviar.
- Cadastro mostra os requisitos da senha enquanto o usuário digita.
- Erro geral aparece em um aviso com ícone dentro do formulário.

## Visual

Somente escuro. Inspiração no Maestri: fundo quase preto, três níveis de superfície, um acento violeta,
verde e vermelho apenas para dinheiro, títulos fortes, muito respiro, menu superior flutuante em formato
de pílula (barra inferior no celular). Contraste mínimo WCAG AA, foco visível, funciona em 360 px.
Estados de carregamento no lugar de telas em branco.

## Divisão do trabalho

| Quem | Pasta | Entrega |
|---|---|---|
| Backend | `backend/` | Contrato da API, migração `V2`, testes novos e ajustados |
| Interface | `frontend/` | Tema, menu, fluxo fácil, validações, testes das funções novas |
| Revisor | nenhuma (só leitura) | Revisão de segurança, código e teste no portal |

Ao final: corrigir `README.md` (Node 22.22.3, 24.15.0 ou 26) e atualizar `docs/guia-do-projeto.md`.

## Verificação

`./mvnw test` (exige Docker), `npm test -- --watch=false`, `npm run build` e teste manual no navegador.
