# Frontend — React (Vite)

Interface do VazaApp. Cada funcionalidade fica em `src/features/<nome>/` com `components/` e `pages/`; o cliente da API, os hooks e o layout ficam em `src/compartilhado/`.

## Como rodar

Requer Node 20 ou superior. Para chamar a API, suba também o [backend](../backend/README.md). A partir da raiz do repositório:

```bash
cd "Trabalho Final/frontend"
npm install
npm run dev
```

- `npm run dev` abre o front em http://localhost:5173; as chamadas `/api` vão para http://localhost:3000.
- `npm test` roda os testes (Vitest + Testing Library), `npm run lint` roda o ESLint e `npm run build` gera o build de produção em `dist/`.

Copie só os comandos: no `cmd` do Windows, um comentário com `#` na mesma linha vai junto como argumento, e o Vite passa a mostrar uma página em branco.

## Estrutura

```
frontend/src/
├── main.jsx
├── App.jsx               # Layout e rotas (/ e /pedidos/novo)
├── setupTests.js
├── estilos/
│   └── tema.css          # cores, tipografia e estilos base (variáveis CSS)
├── compartilhado/
│   ├── api/              # pedidoApi: chamadas à API (P10)
│   ├── hooks/            # useCriarPedido (P10)
│   └── layout/           # cabeçalho, conteúdo principal e rodapé
└── features/
    ├── inicio/           # página inicial (D02)
    └── criar-pedido/     # UC-013 (P07 a P11 e B03)
```

As cores e medidas ficam em variáveis no `tema.css` (por exemplo, `var(--cor-primaria)` e `var(--raio)`). Use essas variáveis nos componentes novos em vez de valores fixos.

## Dependências que entram nas tasks

| Pacote | Task |
|---|---|
| `react-router-dom` | P11 (rota `/pedidos/novo`) |

## Contrato com o back

UC-013: [`../docs/uc-013-especificacao.md`](../docs/uc-013-especificacao.md), seção 5.

## P11 — Página de criação de pedido

[`CriarPedidoPage`](src/features/criar-pedido/pages/CriarPedidoPage.jsx) carrega categorias e destinatários e usa o cliente e o hook da P10; [`RascunhoSalvo`](src/features/criar-pedido/components/RascunhoSalvo.jsx) apresenta os dados que faltam para gerar uma sugestão.

Na página inicial, selecione **Criar pedido de desculpa** para acessar `/pedidos/novo`. Com o backend em execução e os dados de desenvolvimento carregados, informe um título e selecione **Salvar rascunho**. A tela de confirmação exibe os dados que ainda faltam para gerar uma sugestão e oferece **Criar outro pedido** e **Voltar ao início** (B03). **Cancelar** descarta o formulário e retorna ao início.

Em 30/11/2026, o fluxo com apenas título foi verificado no navegador com o backend e um banco em memória.

## P10 — Cliente da API e hook de criação

O cliente [`pedidoApi.js`](src/compartilhado/api/pedidoApi.js) chama `POST /api/pedidos`, `GET /api/categorias` e `GET /api/destinatarios`, usando a sessão provisória `Bearer dev:conta-dev`. O hook [`useCriarPedido.js`](src/compartilhado/hooks/useCriarPedido.js) expõe `criar`, `limpar`, `pedido`, `erros` e os estados `ocioso`, `carregando`, `sucesso` e `erro`. Ele trata respostas 400, 401, 404 e 500, além de falhas de conexão.

A P10 não inclui uma tela: a integração visual é responsabilidade da P11. Para verificar a P10 a partir de `frontend/`:

```bash
npm test -- src/compartilhado/api/pedidoApi.test.js src/compartilhado/hooks/useCriarPedido.test.js
npm run lint
```

Em 30/11/2026, os 20 testes desses arquivos e o lint passaram. O `npm test` completo do frontend também passou, com 21 testes.
