# Frontend — React (Vite)

Interface do VazaApp. Cada funcionalidade fica em `src/features/<nome>/` com `components/` e `pages/`; o cliente da API, os hooks e o layout ficam em `src/compartilhado/`.

## Identidade visual

O VazaApp cria mensagens para faltar ao trabalho, à aula ou recusar um convite. A andorinha que leva uma carta representa a ideia de dar o fora. A abertura usa a gravura como um selo postal e a confirmação mostra o envelope aberto. A assinatura curta do app e o ícone da aba usam o mesmo pássaro. [Marca](public/marca.svg) · [Ilustrações](src/assets/)

| Elemento | Aplicação |
| --- | --- |
| Verde-petróleo `#163F3B` | Capa, marca e ação principal sobre papel |
| Marfim `#FAF6ED` | Páginas e fundo de leitura |
| Vermelho-lacre `#AB3827` | Ícones de situação e detalhes da correspondência |
| Amarelo `#FFD179` | Ação principal sobre o fundo escuro |
| Bricolage Grotesque | Marca e títulos |
| Source Sans 3 | Instruções, navegação e formulário |

As duas fontes são servidas localmente junto de suas licenças. A capa tem uma entrada curta do selo e a confirmação usa um movimento de carimbo. A preferência de movimento reduzido exibe as composições estáticas. [Cores e fontes no código](src/estilos/tema.css)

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

Na página inicial, **Criar uma desculpa** abre o formulário. Os atalhos **Trabalho**, **Aula** e **Convites** oferecem exemplos editáveis. Para gerar, descreva a situação, indique quem vai receber a mensagem e clique em **Gerar desculpa**. O título e a categoria recebem valores automáticos quando ficam em branco. A página de resultado exibe a sugestão da API e oferece **Copiar texto**.

**Salvar rascunho** registra o pedido com apenas o título. Na confirmação, um rascunho completo também oferece **Gerar desculpa**. **Criar outra desculpa** abre um formulário vazio e **Voltar ao início** retorna à capa.

Em **Mensagem de voz**, o usuário confere um recado de chefia, parente ou mecânico que justifica a situação. A prévia do roteiro é local. O botão **Gerar áudio** solicita ao servidor uma gravação pelo ElevenLabs e **Ouvir áudio** abre os controles de reprodução.

**Imagem da situação** apresenta a cena correspondente ao mesmo recado. Ao clicar em **Gerar imagem**, o usuário solicita uma ilustração com Z Image e a vê logo abaixo do texto. A imagem pode ser gerada mesmo que o áudio ainda não tenha sido solicitado.

## P10 — Cliente da API e hook de criação

O cliente [`pedidoApi.js`](src/compartilhado/api/pedidoApi.js) chama `POST /api/pedidos`, `GET /api/categorias` e `GET /api/destinatarios`, usando a sessão provisória `Bearer dev:conta-dev`. O hook [`useCriarPedido.js`](src/compartilhado/hooks/useCriarPedido.js) expõe `criar`, `limpar`, `pedido`, `erros` e os estados `ocioso`, `carregando`, `sucesso` e `erro`. Ele trata respostas 400, 401, 404 e 500, além de falhas de conexão.

A P10 não inclui uma tela: a integração visual é responsabilidade da P11. Para verificar a P10 a partir de `frontend/`:

```bash
npm test -- src/compartilhado/api/pedidoApi.test.js src/compartilhado/hooks/useCriarPedido.test.js
npm run lint
```

Em 30/11/2026, os 20 testes desses arquivos e o lint passaram. O `npm test` completo do frontend também passou, com 21 testes.
