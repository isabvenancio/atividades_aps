# Backend — Node.js + Express

API do VazaApp. Módulos por funcionalidade, com as camadas dentro de cada um (`domain`, `service`, `repository`, `controller`).

## Como rodar

Requer Node 20 ou superior. A partir da raiz do repositório:

```bash
cd "Trabalho Final/backend"
npm install
npm run seed
npm run dev
```

- `npm run seed` prepara o SQLite com dados de desenvolvimento.
- `npm run dev` sobe a API em http://localhost:3000.
- `npm test` roda os testes (Jest + Supertest), e `npm run lint` roda o ESLint.

Copie só os comandos: no `cmd` do Windows, um comentário com `#` na mesma linha vai junto como argumento.

Teste rápido: `curl http://localhost:3000/api/saude` deve responder `{"status":"ok"}`.

## Estrutura

```
backend/
├── src/
│   ├── app.js        # monta o Express (usado também nos testes)
│   ├── server.js     # sobe o servidor
│   └── pedidos/      # UC-013 (P01 a P06)
└── tests/            # testes unitários e de integração (Supertest)
```

`app.js` exporta `criarApp()` para os testes subirem a API sem abrir porta.

## Dados de desenvolvimento
O backend usa SQLite com `better-sqlite3`. Por padrão, o arquivo fica em `backend/vazaapp.sqlite`. Defina `SQLITE_PATH` para usar outro arquivo ou passe `:memory:` a `abrirBanco` nos testes.

`npm run seed` prepara duas categorias ativas, Trabalho e Família, e uma arquivada. A conta de desenvolvimento `conta-dev` tem a destinatária Rita (`dest-rita`). A segunda conta, `conta-outra`, tem Caio (`dest-caio`). A carga pode ser repetida e preserva os dados já gravados.

Em desenvolvimento e nos testes, o cabeçalho `Authorization: Bearer dev:conta-dev` identifica a sessão. Em produção esse mecanismo fica desativado. O rascunho pertence à conta identificada pelo cabeçalho.

## Contrato da API — UC-013

Especificação completa: [`../docs/uc-013-especificacao.md`](../docs/uc-013-especificacao.md), seção 5.

Autenticação provisória: todas as rotas exigem `Authorization: Bearer dev:<contaId>`. Sem ele ou com valor inválido, a resposta é 401.

### `POST /api/pedidos` — Criar rascunho de pedido

**Request — com destinatário cadastrado (A2)**

```bash
curl -X POST http://localhost:3000/api/pedidos \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer dev:conta-dev" \
  -d '{
    "titulo": "Atraso na reunião",
    "situacao": "Cheguei 30 minutos atrasado na reunião de segunda.",
    "categoriaId": "cat-trabalho",
    "contexto": "Foi a terceira vez neste mês.",
    "destinatarioId": "dest-rita"
  }'
```

**Request — com destinatário direto (A3)**

```bash
curl -X POST http://localhost:3000/api/pedidos \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer dev:conta-dev" \
  -d '{
    "titulo": "Atraso na reunião",
    "destinatario": { "nome": "Rita", "tipo": "superior", "proximidade": "baixa" }
  }'
```

**Request — apenas título (A1)**

```bash
curl -X POST http://localhost:3000/api/pedidos \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer dev:conta-dev" \
  -d '{ "titulo": "Atraso na reunião" }'
```

**Response 201 Created**

```json
{
  "id": "5d0c1f90-3a1b-4e55-8b8a-7a6a0c9e1b21",
  "titulo": "Atraso na reunião",
  "estado": "rascunho",
  "situacao": null,
  "categoria": null,
  "destinatario": null,
  "contexto": null,
  "dadosFaltantesParaGerar": ["situacao", "categoria", "destinatario"],
  "criadoEm": "2026-11-23T14:03:11.000Z"
}
```

Com destinatário e categoria, `destinatario` vem como `{ "nome": "Rita", "tipo": "superior", "proximidade": "baixa", "origem": "direto" }` e `categoria` como `{ "id": "cat-trabalho", "nome": "Trabalho" }`.

**Response 400 Bad Request**

```json
{
  "erro": "DADOS_INVALIDOS",
  "mensagem": "Corrija os campos indicados e tente novamente.",
  "campos": [
    { "campo": "titulo", "mensagem": "Informe um título para o pedido." },
    { "campo": "destinatario.tipo", "mensagem": "Escolha um tipo de destinatário válido." }
  ]
}
```

**Response 401 Unauthorized**

```json
{
  "erro": "SESSAO_INVALIDA",
  "mensagem": "Entre na sua conta para continuar."
}
```

**Response 404 Not Found** — destinatário de outra conta ou inexistente

```json
{
  "erro": "DESTINATARIO_NAO_ENCONTRADO",
  "mensagem": "Destinatário não encontrado."
}
```

**Response 500 Internal Server Error**

```json
{
  "erro": "FALHA_AO_SALVAR",
  "mensagem": "Não foi possível salvar o pedido. Tente novamente."
}
```

### `GET /api/categorias` — Listar categorias ativas

**Request**

```bash
curl http://localhost:3000/api/categorias \
  -H "Authorization: Bearer dev:conta-dev"
```

**Response 200 OK**

```json
[
  { "id": "cat-familia", "nome": "Família", "descricao": "Situações em família." },
  { "id": "cat-trabalho", "nome": "Trabalho", "descricao": "Situações do trabalho." }
]
```

### `GET /api/destinatarios` — Listar destinatários da conta

**Request**

```bash
curl http://localhost:3000/api/destinatarios \
  -H "Authorization: Bearer dev:conta-dev"
```

**Response 200 OK**

```json
[
  {
    "id": "dest-rita",
    "nome": "Rita",
    "tipo": "colega",
    "proximidade": "media"
  }
]
```

As rotas de apoio retornam 401 para sessão inválida e, em falhas de consulta, 500 com o código `FALHA_AO_CONSULTAR`.

## Testes de integração — P12

Os testes em [`tests/pedidos/rotaPedidos.test.js`](tests/pedidos/rotaPedidos.test.js) usam Supertest e SQLite em memória para verificar criação de rascunhos, fotografia do destinatário, isolamento entre contas e respostas de erro. Os testes das rotas de apoio também estão em [`tests/pedidos/rotasApoio.test.js`](tests/pedidos/rotasApoio.test.js).

Em 30/11/2026, `npm test -- --runInBand` passou com 80 testes e `npm run lint` passou. A execução usou Node 24, compatível com a versão de `better-sqlite3` do projeto.
