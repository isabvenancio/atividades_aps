# UC-013 — Rastreabilidade

Liga os requisitos e cenários do UC-013 aos testes automatizados, às tasks, ao Jira e aos PRs. Situação em 02/12/2026: P01 a P15, D01, D02 e B01 a B03 integradas, e o UC-013 está na `main` pelo PR final [#30](https://github.com/isabvenancio/atividades_aps/pull/30). 132 testes no back-end e 82 no front-end.

Este conteúdo preenche os campos "Tarefas relacionadas" e "Casos de teste relacionados" do UC-013, que estavam "A definir" no documento de casos de uso.

## 1. Requisitos e regras

| Item | Onde está garantido | Testes |
|---|---|---|
| RF-013 — criar pedido de desculpa | `PedidoService.criarRascunho`, `POST /api/pedidos`, `PedidoForm` | `PedidoService.test.js`, `rotaPedidos.test.js`, `PedidoForm.fluxos.test.jsx` |
| RN-003 — propriedade dos dados | `autenticar` (conta da sessão), `DestinatarioRepositorySqlite.buscarDaConta` e `listarDaConta` | `repositorios.test.js`, `rotasApoio.test.js`, CT-013.5 |
| RN-007 — destinatário válido | `PedidoPolicy.validar`, `SeletorDestinatario`, `validarRascunho` | `PedidoPolicy.test.js`, `PedidoForm.fluxos.test.jsx` |
| RN-008 — dados para gerar | `Pedido.dadosFaltantesParaGerar` | `Pedido.test.js`, CT-013.1 |
| RNF-003 — usabilidade e acessibilidade | rótulos e erros ligados aos campos, navegação por teclado, mensagens em português, link para pular ao conteúdo | `PedidoForm.test.jsx`, `App.test.jsx` |

## 2. Casos de teste ↔ testes automatizados

| Caso de teste | Back-end | Front-end |
|---|---|---|
| **CT-013.1** — salvar só com título | `PedidoService.test.js`: "CT-013.1: salva só com título e informa o que falta para gerar"; `Pedido.test.js`; `rotaPedidos.test.js`: "CT-013.1: 201 com título apenas (rascunho salvo)" (P12) e "201 usa a conta da sessão…" | `PedidoForm.fluxos.test.jsx`: "CT-013.1: salva pelo teclado um rascunho com apenas o título"; `CriarPedidoPage.test.jsx`: "mostra RascunhoSalvo após salvar com sucesso"; `RascunhoSalvo.test.jsx`: "lista dados faltantes para gerar sugestão" |
| **CT-013.2** — destinatário direto sem criar cadastro | `PedidoService.test.js`: "CT-013.2: destinatário direto é usado no pedido e não cria cadastro"; `rotaPedidos.test.js`: "CT-013.2: 201 com destinatário direto (nenhum registro novo no repositório)" (P12) | `PedidoForm.fluxos.test.jsx`: "CT-013.2: trocar do cadastro para o modo direto…" |
| **CT-013.3** — fotografia preservada | `PedidoService.test.js`: "CT-013.3: alterar o cadastro depois não muda o pedido"; `repositorios.test.js`: "o rascunho guarda a conta e uma cópia dos dados do destinatário"; `rotaPedidos.test.js`: "CT-013.3: 201 com destinatário cadastrado; após alterar o cadastro, fotografia se mantém" (P12) | — |
| **CT-013.4** — sem sessão ou token inválido | `autenticar.test.js`; `rotaPedidos.test.js`: "401 exige sessão…"; `rotasApoio.test.js`: "GET … exige uma sessão" | `useCriarPedido.test.js`: "401: sessão inválida pede login" |
| **CT-013.5** — destinatário de outra conta | `PedidoService.test.js`: "CT-013.5: destinatário de outra conta é recusado…"; `rotaPedidos.test.js`: "404 tem a mesma resposta para dest-caio / inexistente" e "CT-013.5: 404 com destinatário de outra conta (mesma resposta que inexistente)" (P12) | `useCriarPedido.test.js`: "404: destinatário não encontrado" |
| **A2** — destinatário cadastrado | `PedidoService.test.js`: "A2: destinatário cadastrado é copiado para o pedido" | `PedidoForm.fluxos.test.jsx`: "A2: trocar do modo direto para um cadastro…" |
| **A5** — título vazio ou dado inválido | `PedidoPolicy.test.js`; `PedidoService.test.js`: "A5: título vazio é recusado…"; `rotaPedidos.test.js`: "400 informa o campo…" | `PedidoForm.fluxos.test.jsx`: "A5: bloqueia título vazio…"; `PedidoForm.erros.test.jsx` (B02); `useCriarPedido.test.js`: "400: validação mapeia campos de erro para o formulário" |
| **A6** — cancelar | — | `PedidoForm.fluxos.test.jsx`: "A6: cancelar descarta os campos…"; `CriarPedidoPage.test.jsx`: "cancela sem chamar a API" |
| **E1** — sessão inválida | `PedidoService.test.js`: "E1: sem conta…"; `autenticar.test.js` | — |
| **E2** — falha ao salvar | `PedidoService.test.js`: "E2: falha ao salvar não confirma o pedido"; `rotaPedidos.test.js`: "500 em uma falha de escrita…" e "500 registra o erro…" (B01); "500 simula falha ao salvar" (P12) | `useCriarPedido.test.js`: "500: erro do servidor permite tentar novamente mantendo os dados" e "erro de rede trata falha de conexão" |

O fluxo principal também foi verificado pela tela em 02/12/2026: o `POST /api/pedidos` respondeu 201, a tela mostrou "Rascunho salvo", e o pedido foi gravado com a fotografia do destinatário.

**Extensão de geração (P14 e P15):** `geracao.test.js` (RN-008 com 422, idempotência, 404 de outra conta, 409 já gerado), `audio.test.js`, `imagem.test.js` e `higgsfield.test.js` no back-end; `GerarDesculpa.test.jsx`, `MidiasDaDesculpa.test.jsx` e `CriarPedidoCenarios.test.jsx` no front-end.

## 3. Tasks ↔ Jira ↔ PRs

| Task | Jira | PR | Situação |
|---|---|---|---|
| T00 Estrutura do repositório | CSC-3 | [#5](https://github.com/isabvenancio/atividades_aps/pull/5) | Feito |
| P01 Domínio do pedido | CSC-21 | [#6](https://github.com/isabvenancio/atividades_aps/pull/6) | Feito |
| P02 Serviço `criarRascunho` | CSC-22 | [#7](https://github.com/isabvenancio/atividades_aps/pull/7) | Feito |
| P03 Testes do serviço | CSC-27 | [#8](https://github.com/isabvenancio/atividades_aps/pull/8) | Feito |
| P04 Repositórios SQLite | CSC-28 | [#10](https://github.com/isabvenancio/atividades_aps/pull/10) | Feito |
| P05 `POST /api/pedidos` e sessão | CSC-23 | [#11](https://github.com/isabvenancio/atividades_aps/pull/11) | Feito |
| P06 Endpoints de apoio | CSC-29 | [#12](https://github.com/isabvenancio/atividades_aps/pull/12) | Feito |
| P07 `PedidoForm` | CSC-24 | [#13](https://github.com/isabvenancio/atividades_aps/pull/13) | Feito |
| P08 Validação e destinatário | CSC-25 | [#14](https://github.com/isabvenancio/atividades_aps/pull/14) | Feito |
| P09 Testes do formulário | CSC-30 | [#15](https://github.com/isabvenancio/atividades_aps/pull/15) | Feito |
| D01 Diagrama de classes | CSC-33 | — (direto na branch de feature) | Feito |
| D02 Layout e página inicial | CSC-34 | [#17](https://github.com/isabvenancio/atividades_aps/pull/17) | Feito |
| B01 Erro 500 sem registro | CSC-35 | [#18](https://github.com/isabvenancio/atividades_aps/pull/18) | Feito |
| B02 Erros do servidor no formulário | CSC-36 | [#19](https://github.com/isabvenancio/atividades_aps/pull/19) | Feito |
| B03 Ações da tela de rascunho salvo | CSC-38 | [#32](https://github.com/isabvenancio/atividades_aps/pull/32), [#33](https://github.com/isabvenancio/atividades_aps/pull/33) | Feito |
| P14 API de geração (extensão) | CSC-39 | [#37](https://github.com/isabvenancio/atividades_aps/pull/37) | Feito |
| P15 Interface de geração (extensão) | CSC-40 | [#38](https://github.com/isabvenancio/atividades_aps/pull/38) | Feito |
| P10 Cliente da API | CSC-31 | [#25](https://github.com/isabvenancio/atividades_aps/pull/25) | Feito |
| P11 Página de criação | CSC-26 | [#26](https://github.com/isabvenancio/atividades_aps/pull/26), [#27](https://github.com/isabvenancio/atividades_aps/pull/27) | Feito |
| P12 Testes de integração | CSC-32 | [#28](https://github.com/isabvenancio/atividades_aps/pull/28) | Feito |
| P13 Documentação e PR final | CSC-5 | [#20](https://github.com/isabvenancio/atividades_aps/pull/20), [#22](https://github.com/isabvenancio/atividades_aps/pull/22), [#24](https://github.com/isabvenancio/atividades_aps/pull/24), [#29](https://github.com/isabvenancio/atividades_aps/pull/29) e o PR final [#30](https://github.com/isabvenancio/atividades_aps/pull/30), mais [#31](https://github.com/isabvenancio/atividades_aps/pull/31) a [#36](https://github.com/isabvenancio/atividades_aps/pull/36) e [#39](https://github.com/isabvenancio/atividades_aps/pull/39) | Feito |

Atualizar esta tabela e a do painel do plano quando cada PR for integrado.
