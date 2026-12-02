# Backend — Node.js + Express

API do VazaApp. Módulos por funcionalidade, com as camadas dentro de cada um (`domain`, `service`, `repository`, `controller`).

## Como rodar

Requer Node 20.12 ou superior. Em desenvolvimento, a API escuta em `127.0.0.1` para que o acesso aos provedores de mídia fique restrito ao computador. A partir da raiz do repositório:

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

`npm run seed` prepara as categorias ativas Aula, Convites, Família, Outros e Trabalho, além de uma arquivada. A conta de desenvolvimento `conta-dev` tem a destinatária Rita (`dest-rita`). A segunda conta, `conta-outra`, tem Caio (`dest-caio`). A carga pode ser repetida e preserva os dados já gravados.

## Geração local de texto

`POST /api/pedidos/:id/sugestoes` usa o rascunho da conta autenticada. A situação, o título, o contexto e a categoria ajudam a identificar o compromisso. A relação e a proximidade com o destinatário orientam o tom. A composição funciona no processo Node e salva o primeiro texto no SQLite na mesma transação que marca o pedido como `com_sugestao`.

A primeira resposta é HTTP 201 com `id`, `pedidoId`, `formato`, `texto` e `criadoEm`. Repetir a operação recupera a mesma mensagem com HTTP 200. O cabeçalho opcional `Idempotency-Key` identifica a tentativa. Um rascunho incompleto retorna HTTP 422 com os campos pendentes. A rota também verifica se a categoria está ativa.

Em desenvolvimento e nos testes, o cabeçalho `Authorization: Bearer dev:conta-dev` identifica a sessão. Em produção esse mecanismo fica desativado. O rascunho pertence à conta identificada pelo cabeçalho.

## Áudio com ElevenLabs

Preencha `ELEVENLABS_API_KEY` no arquivo `backend/.env.local` com uma chave do seu workspace que tenha permissão para converter texto em fala. A chave é lida só pelo backend. A configuração usa primeiro as variáveis de ambiente do processo, depois `.env.local` e depois `.env`. O suporte a esses arquivos usa o Node 20.12 ou superior.

Depois de gerar a desculpa, escolha quem fala no recado. A prévia mostra o que essa pessoa diria ao usuário. A escolha automática considera o motivo do pedido. Na síntese, só o roteiro exibido segue ao ElevenLabs. O modelo padrão é o Eleven Flash v2.5 em português. Cada papel recebe uma voz Infinity da biblioteca do ElevenLabs. A chefia usa Elara, o parente usa Talia e o mecânico usa Eddie. `ELEVENLABS_VOICE_ID` permite usar a mesma voz para todos os papéis e `ELEVENLABS_MODEL_ID` muda o modelo. [Vozes da biblioteca](https://elevenlabs.io/docs/help-center/product/voices/my-voices/what-are-default-voices)

`GET /api/pedidos/:id/sugestoes/audio/roteiro?papel=automatico` devolve `{papel, texto}` com o papel resolvido e o roteiro local. A prévia funciona sem chave e sem consumir créditos. Os valores aceitos são `automatico`, `chefia`, `parente` e `mecanico`.

`POST /api/pedidos/:id/sugestoes/audio?papel=automatico` recebe a sessão e deve ser chamado sem corpo. A primeira síntese usa os créditos do workspace e responde HTTP 201 com `audio/mpeg`. O MP3 fica no SQLite. Pedidos repetidos do mesmo roteiro, papel e sugestão recuperam o áudio com HTTP 200, inclusive quando a escolha automática e a manual chegam ao mesmo papel. As duas rotas exigem que a sugestão de texto já exista. [Referência de conversão de texto em fala](https://elevenlabs.io/docs/api-reference/text-to-speech/convert)

## Imagem da situação

O backend usa a CLI oficial incluída nas dependências. Na pasta `backend`, execute `npx higgsfield auth login` e autorize a conta no navegador. Execute `npx higgsfield workspace list`, escolha o workspace com `npx higgsfield workspace set <id>` e confira o saldo com `npx higgsfield account status`. A sessão é mantida pela CLI no computador que executa o servidor. O botão **Gerar imagem** usa os créditos desse workspace. A consulta de cena e a recuperação de uma imagem salva são locais. [Documentação da CLI](https://github.com/higgsfield-ai/cli)

A prévia em `GET /api/pedidos/:id/sugestoes/imagem/cena?papel=automatico` devolve `papel` e `cena`. O papel automático acompanha o recado de voz. A cena pode ser consultada mesmo sem gerar áudio. Também é possível escolher `chefia`, `parente` ou `mecanico`.

`POST /api/pedidos/:id/sugestoes/imagem?papel=automatico` solicita uma imagem ao Z Image a partir da descrição da cena. As duas rotas usam a sessão do dono do pedido e dispensam corpo. O servidor responde com a imagem e o tipo de arquivo. A primeira geração retorna HTTP 201 e a cópia salva no SQLite retorna HTTP 200. Se a conexão cair depois de o provedor informar o identificador da geração, uma nova tentativa acompanha a mesma imagem.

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
