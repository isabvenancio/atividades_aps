# Frontend — React (Vite)

Interface do VazaApp. Cada funcionalidade fica em `src/features/<nome>/` com `components/`, `api/` e `pages/`.

## Como rodar

Requer Node 20 ou superior. Para chamar a API, suba também o [backend](../backend/README.md). A partir da raiz do repositório:

```bash
cd "Trabalho Final/frontend"
npm install
npm run dev      # http://localhost:5173 (as chamadas /api vão para http://localhost:3000)
npm test         # Vitest + Testing Library
npm run lint     # ESLint
npm run build    # build de produção em dist/
```

## Estrutura

```
frontend/src/
├── main.jsx
├── App.jsx
├── setupTests.js
└── features/
    └── criar-pedido/     # UC-013 (P07 a P11)
```

## Dependências que entram nas tasks

| Pacote | Task |
|---|---|
| `react-router-dom` | P11 (rota `/pedidos/novo`) |

## Contrato com o back

UC-013: [`../docs/uc-013-especificacao.md`](../docs/uc-013-especificacao.md), seção 5.

## P10 — Cliente da API e hook de criação

O cliente [`pedidoApi.js`](src/compartilhado/api/pedidoApi.js) chama `POST /api/pedidos`, `GET /api/categorias` e `GET /api/destinatarios`, usando a sessão provisória `Bearer dev:conta-dev`. O hook [`useCriarPedido.js`](src/compartilhado/hooks/useCriarPedido.js) expõe `criar`, `limpar`, `pedido`, `erros` e os estados `ocioso`, `carregando`, `sucesso` e `erro`. Ele trata respostas 400, 401, 404 e 500, além de falhas de conexão.

A P10 não inclui uma tela: a integração visual é responsabilidade da P11. Para verificar a P10 a partir de `frontend/`:

```bash
npm test -- src/compartilhado/api/pedidoApi.test.js src/compartilhado/hooks/useCriarPedido.test.js
npm run lint
```

Em 30/11/2026, os 20 testes desses arquivos e o lint passaram. O `npm test` completo do frontend também passou, com 21 testes.
