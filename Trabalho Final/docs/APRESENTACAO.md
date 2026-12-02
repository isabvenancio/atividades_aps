# Apresentação do trabalho final — UC-013 Criar pedido de desculpa

**VazaApp** · Análise e Projeto de Software · UEM · Prof. Dr. João Choma
Isabella Barela Venancio · Carolina Yumi Toyota · Matheus Lara Campos · Gabriela Borborema Paes Barreto

Este documento segue os seis itens pedidos para a apresentação. Todos os documentos e diagramas citados estão nesta pasta (`Trabalho Final/docs/`); o código está em `Trabalho Final/backend` e `Trabalho Final/frontend`.

> **Situação em 02/12/2026:** o UC-013 está implementado de ponta a ponta (interface, API REST e banco de dados) e testado: 132 testes no back-end e 82 no front-end, com lint, build e CI aprovados. Todas as tarefas do Jira estão concluídas, e o PR final [#30](https://github.com/isabvenancio/atividades_aps/pull/30) levou a branch de feature para a `main`. Depois dele, a P14 e a P15 ([#37](https://github.com/isabvenancio/atividades_aps/pull/37) e [#38](https://github.com/isabvenancio/atividades_aps/pull/38)) acrescentaram uma extensão opcional que gera o texto da desculpa, um recado de voz e uma imagem a partir do rascunho (seção 2.3).

---

## 1. Caso de uso e requisitos

### 1.1 Identificação

**UC-013 — Criar pedido de desculpa.** Não é login nem geração de relatório.

Documentos de análise de origem, nesta pasta: [casos de uso](analise/casos_de_uso.pdf) (UC-013 na seção correspondente), [diagrama de casos de uso](diagramas/casos-de-uso.svg), [regras de negócio](analise/regras_de_negocio.pdf) e [requisitos](analise/requisitos.pdf). São cópias das entregas das atividades 2 e de 26 de agosto, que continuam em `Atividades/`.

### 1.2 Definição

| Item | Conteúdo |
|---|---|
| **Objetivo** | Salvar um rascunho de pedido de desculpa, com situação e destinatário quando disponíveis |
| **Ator principal** | Usuário (não há atores secundários) |
| **Gatilho** | O usuário pede para iniciar um novo pedido de desculpa |
| **Pré-condições** | Sessão válida de Usuário. Não exige pedido anterior nem destinatário cadastrado |
| **Entradas** | Título obrigatório; situação, categoria, contexto e destinatário opcionais. O destinatário pode ser escolhido da coleção própria ou informado na hora (nome, tipo e proximidade) |

**Fluxo principal**

1. O usuário solicita criar um pedido de desculpa.
2. O sistema informa que o título é obrigatório e mostra os dados opcionais.
3. O usuário informa o título, acrescenta os dados disponíveis e confirma.
4. O sistema valida o título e os dados; se há destinatário, verifica nome, tipo e proximidade e, se vier de cadastro, a titularidade.
5. O sistema registra o pedido como rascunho do usuário, com uma fotografia (cópia) dos dados, inclusive do destinatário.
6. O sistema confirma o rascunho e informa quais dados ainda faltam para gerar uma sugestão.

**Fluxos alternativos e exceções**

| Id | Quando | O que acontece |
|---|---|---|
| A1 | Só título (passo 3) | Salva o rascunho; a geração não é oferecida enquanto faltar dado |
| A2 | Destinatário cadastrado (passo 3) | Copia nome, tipo e proximidade para o pedido; não cria cadastro novo |
| A3 | Destinatário direto (passo 3) | Usa os dados no pedido; não cria registro na coleção de destinatários |
| A4 | Contexto do perfil (passo 3) | **Fora do escopo desta entrega** (o perfil é do UC-007/008); o contexto é texto livre |
| A5 | Título vazio ou dado inválido (passo 4) | Informa o problema, mantém os dados e volta ao passo 3 |
| A6 | Cancelar (passo 3) | Encerra sem criar pedido |
| E1 | Sessão inválida ou destinatário de outra conta | Recusa sem criar pedido e sem revelar dados de outra conta |
| E2 | Falha ao salvar (passo 5) | Informa que não concluiu e não confirma o pedido |

**Pós-condições**

- **Sucesso:** pedido próprio registrado como rascunho, com título e fotografia dos dados disponíveis. O UC-013 não gera sugestão; a geração é um passo seguinte e opcional (seção 2.3).
- **Falha ou cancelamento:** nenhum pedido novo é confirmado.

Detalhes, decisões adotadas e contrato da API: [docs/uc-013-especificacao.md](uc-013-especificacao.md).

### 1.3 Regras de negócio e como foram implementadas

| Regra | Enunciado | Como foi implementada | Como verificar |
|---|---|---|---|
| **RN-003** Propriedade dos dados pessoais | Nenhum usuário consulta ou altera dados de outro; registro de outra conta é recusado sem revelar o conteúdo | A conta vem da sessão (`autenticar` preenche `req.contaId`), e não do corpo. O destinatário cadastrado é buscado só na conta: `buscarDaConta(contaId, id)` com `WHERE conta_id = ? AND id = ?`. Inexistente e de outra conta dão o mesmo 404 | `rotaPedidos.test.js` ("404 tem a mesma resposta…"), `rotasApoio.test.js`, `repositorios.test.js`, CT-013.5 |
| **RN-007** Dados válidos do destinatário | Nome, tipo (familiar, amigo, colega, superior, outro) e proximidade (baixa, média, alta) | `PedidoPolicy.validar` recusa nome vazio e tipo ou proximidade fora da lista. No front, `validarRascunho` e o `SeletorDestinatario` só oferecem valores válidos | `PedidoPolicy.test.js`, `PedidoForm.fluxos.test.jsx` |
| **RN-008** Dados e estado do pedido | Rascunho exige só título; para gerar, exige situação, categoria ativa e destinatário válido | `Pedido.novoRascunho` define o estado `rascunho`; `dadosFaltantesParaGerar` lista o que falta; categoria informada precisa estar ativa (`buscarAtivaPorId`) | `Pedido.test.js`, `PedidoService.test.js` (CT-013.1) |

### 1.4 Requisitos funcionais e não funcionais

**RF-013 — Criar pedido de desculpa:** "O sistema deve permitir salvar um rascunho com situação e destinatário quando disponíveis." **Atendido** de ponta a ponta: a tela "Criar pedido de desculpa" envia o pedido à API, que grava o rascunho no banco e devolve os dados que faltam (verificado no navegador em 02/12/2026).

| Critério de aceite | Situação | Verificação |
|---|---|---|
| CA-013.1 — título basta para salvar, sem liberar geração incompleta | Atendido | CT-013.1: `PedidoService.test.js`, `rotaPedidos.test.js`, `PedidoForm.fluxos.test.jsx` |
| CA-013.2 — destinatário direto não cria cadastro reutilizável | Atendido | CT-013.2: `PedidoService.test.js` e conferência no banco (a tabela `destinatarios` continua com 2 registros) |
| CA-013.3 — a escolha do destinatário guarda a fotografia do momento | Atendido | CT-013.3: `PedidoService.test.js`, `repositorios.test.js` |

| Requisito não funcional | Situação | Como verificar |
|---|---|---|
| **RNF-001** Segurança: sessão, papel e propriedade verificados no servidor | **Parcial.** Sessão e propriedade são verificadas no servidor. Senha, hash e TLS são do login (UC-002), fora do escopo; a sessão é provisória e só vale fora de produção | `autenticar.test.js`, CT-013.4 e CT-013.5 |
| **RNF-002** Privacidade: consultas isolam os dados do usuário | **Atendido** | `rotasApoio.test.js` (duas contas recebem listas diferentes) |
| **RNF-003** Usabilidade: mensagens em português, rótulos claros, navegação por teclado | **Atendido** no formulário e no layout | `PedidoForm.test.jsx` (percorre os campos com Tab), `App.test.jsx` (link "Pular para o conteúdo") |
| **RNF-006** Integridade: sem estados parciais | **Atendido** para este caso: o pedido é gravado num único `INSERT`; falha não deixa registro; categoria tem chave estrangeira | `rotaPedidos.test.js` ("500 em uma falha de escrita não confirma o pedido…") |
| **RNF-007** Observabilidade: falhas registradas sem dados pessoais | **Parcial.** Toda resposta 500 registra o erro com método e rota (B01), sem o corpo da requisição; faltam o identificador de correlação e o instante no registro | `rotaPedidos.test.js` e `rotasApoio.test.js` (testes B01) |
| **RNF-008** Manutenibilidade: separar interface, aplicação, domínio e persistência | **Atendido.** Camadas `controller → service → domain ← repository` | [diagrama de classes](diagrama-classes-uc-013.md), seção 4 |
| **RNF-005** Compatibilidade: navegadores de desktop e celular | **Parcial.** A página inicial e a tela de criação foram conferidas no computador e na largura de celular (375 px, sem rolagem lateral). Não houve teste em vários navegadores | Verificação manual (D02, P11 e revisão final) |
| **RNF-004** Desempenho | **Não verificado** nesta entrega | — |

Rastreabilidade completa (cada caso de teste ↔ teste automatizado ↔ task ↔ PR): [docs/rastreabilidade-uc-013.md](rastreabilidade-uc-013.md).

---

## 2. Diagramas e implementação

### 2.1 Diagrama de sequência

![Diagrama de sequência do UC-013](diagramas/uc-013-sequencia.svg)

**Participantes:** Usuário, Interface, Serviço de pedidos, Pedido em rascunho e Persistência.

**Interações consideradas:**

1. **P1 — Solicitar novo pedido:** a Interface chama `prepararRascunho(sessao)`; o Serviço autoriza a sessão e identifica o dono. Sem sessão válida, a criação é recusada (`break`, E1).
2. **P2 — Título obrigatório e dados opcionais:** a Interface mostra os campos. Se o usuário cancela, nenhum pedido é criado (A6).
3. **P3/P4 — Confirmar e validar:** a Interface envia `criarPedido(sessao, dados, escolhas)`; o Serviço revalida a sessão, o título e os dados. Problemas voltam ao P3 sem gravação (`loop`, A5).
4. **Destinatário (`alt`):** cadastrado → busca pelo id **e pelo dono**, copia nome, tipo e proximidade (A2, E1); informado direto → valida e usa no pedido (A3); ausente → segue sem destinatário (A1).
5. **P5 — Compor a fotografia:** o Pedido em rascunho recebe os dados copiados, o estado `rascunho` e o dono, e calcula os campos que faltam para gerar.
6. **Gravar:** a Persistência salva o pedido; uma falha encerra sem confirmar (E2).
7. **P6 — Confirmação:** a Interface mostra o rascunho salvo e os dados que faltam.

#### Diagrama de sequência de projeto (classes implementadas)

O diagrama acima é o de análise, com linhas de vida abstratas. O diagrama abaixo mostra o mesmo fluxo com as classes que foram implementadas. O passo P1 (`prepararRascunho`) virou o carregamento das listas de apoio (`GET /api/categorias` e `GET /api/destinatarios`), e o bloco A4 (contexto do perfil) ficou fora do escopo.

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário
    participant Tela as CriarPedidoPage / PedidoForm
    participant Api as useCriarPedido / pedidoApi
    participant Auth as autenticar
    participant Ctrl as PedidoController
    participant Svc as PedidoService
    participant Pol as PedidoPolicy
    participant Repo as Repositórios SQLite
    participant Ped as Pedido

    U->>Tela: abre /pedidos/novo (P1)
    Tela->>Api: listarCategorias() e listarDestinatarios()
    Api->>Auth: GET /api/categorias e /api/destinatarios
    Auth->>Ctrl: req.contaId (ou 401, E1)
    Ctrl->>Repo: listarAtivas() e listarDaConta(contaId)
    Repo-->>Tela: categorias ativas e destinatários da conta
    Tela-->>U: título obrigatório e dados opcionais (P2)

    alt A6: Cancelar
        U->>Tela: Cancelar
        Tela-->>U: volta ao início, nada é enviado
    else Salvar rascunho
        U->>Tela: título e dados disponíveis (P3)
        Tela->>Tela: lerRascunho e validarRascunho (A5 no cliente)
        Tela->>Api: criar(dados)
        Api->>Auth: POST /api/pedidos (Bearer dev:conta)
        alt E1: sessão inválida
            Auth-->>Api: 401 SESSAO_INVALIDA
        else sessão válida
            Auth->>Ctrl: criar(req) com req.contaId
            Ctrl->>Svc: criarRascunho(contaId, corpo)
            Svc->>Pol: validar(dados) e normalizar(dados) (P4)
            alt A5: dado inválido
                Svc-->>Api: 400 DADOS_INVALIDOS com os campos
            else dados válidos
                opt categoria informada
                    Svc->>Repo: buscarAtivaPorId(id)
                end
                alt A2: destinatário cadastrado
                    Svc->>Repo: buscarDaConta(contaId, id)
                    Note over Svc,Repo: outra conta ou inexistente: 404 (E1, RN-003)
                else A3: destinatário direto
                    Svc->>Svc: usa nome, tipo e proximidade sem cadastrar
                else A1: sem destinatário
                    Svc->>Svc: segue sem destinatário
                end
                Svc->>Ped: novoRascunho(fotografia, estado rascunho) (P5)
                Svc->>Repo: inserir(pedido)
                alt E2: falha ao gravar
                    Svc-->>Api: 500 FALHA_AO_SALVAR (erro registrado no servidor)
                else gravado
                    Svc-->>Ctrl: paraResposta() com dadosFaltantesParaGerar
                    Ctrl-->>Api: 201 Created
                end
            end
        end
        Api-->>Tela: pedido ou erros
        Tela-->>U: RascunhoSalvo com os dados que faltam (P6) ou mensagens nos campos
    end
```

### 2.2 Diagrama de classes

O diagrama completo (domínio, projeto em camadas, erros e banco) está em [docs/diagrama-classes-uc-013.md](diagrama-classes-uc-013.md). Classes usadas no UC-013:

| Classe | Camada | Responsabilidade | Relacionamentos | Onde está |
|---|---|---|---|---|
| `CriarPedidoPage` | Apresentação | Tela da rota `/pedidos/novo`: carrega categorias e destinatários, liga o formulário ao hook e mostra o rascunho salvo ou, na extensão, a desculpa gerada | Compõe `PedidoForm` e `RascunhoSalvo`; usa `useCriarPedido` e `pedidoApi` | [CriarPedidoPage.jsx](../frontend/src/features/criar-pedido/pages/CriarPedidoPage.jsx) |
| `RascunhoSalvo` | Apresentação | Confirma o rascunho, lista os dados que faltam para gerar (passo 6) e oferece criar outra desculpa ou voltar ao início; sem dados faltando, oferece também gerar a desculpa | Recebe `dadosFaltantesParaGerar` da resposta | [RascunhoSalvo.jsx](../frontend/src/features/criar-pedido/components/RascunhoSalvo.jsx) |
| `useCriarPedido` | Apresentação (hook) | Estados `ocioso`, `carregando`, `sucesso` e `erro`; converte 400, 401, 404, 500 e falha de rede em mensagens | Usa `pedidoApi` | [useCriarPedido.js](../frontend/src/compartilhado/hooks/useCriarPedido.js) |
| `pedidoApi` | Apresentação (cliente HTTP) | Faz as chamadas `POST /api/pedidos`, `GET /api/categorias` e `GET /api/destinatarios` com o cabeçalho da sessão; na extensão, também as rotas de `/sugestoes` | Fala com o `PedidoController` por HTTP | [pedidoApi.js](../frontend/src/compartilhado/api/pedidoApi.js) |
| `PedidoForm` | Apresentação | Formulário: lê, valida e entrega os dados pelo `onSubmit`; cancelar limpa tudo | Compõe `SeletorDestinatario` e `CampoPedido`; usa `rascunho.js` | [PedidoForm.jsx](../frontend/src/features/criar-pedido/components/PedidoForm.jsx) |
| `SeletorDestinatario` | Apresentação | Modos nenhum, cadastrado e direto | Usa `CampoPedido` | [SeletorDestinatario.jsx](../frontend/src/features/criar-pedido/components/SeletorDestinatario.jsx) |
| `lerRascunho`, `validarRascunho` | Apresentação | Montam o corpo da requisição (`destinatarioId` **ou** `destinatario`) e validam no cliente | Usados pelo `PedidoForm` | [rascunho.js](../frontend/src/features/criar-pedido/rascunho.js) |
| `autenticar` | Apresentação (middleware) | Valida a sessão e preenche `req.contaId` | Protege as rotas do `PedidoController` | [autenticar.js](../backend/src/compartilhado/auth/autenticar.js) |
| `PedidoController` | Apresentação | Recebe a requisição HTTP e responde com o resultado | Delega ao `PedidoService`; lê os repositórios nas listas | [PedidoController.js](../backend/src/pedidos/controller/PedidoController.js) |
| `tratarErro` | Apresentação (middleware) | Converte erros do domínio nas respostas do contrato (400, 401, 404, 500) | Recebe os erros lançados pelo serviço | [tratarErro.js](../backend/src/pedidos/controller/tratarErro.js) |
| `PedidoService` | Aplicação | Coordena o caso de uso: valida, resolve categoria e destinatário, cria, grava | Usa `PedidoPolicy` e `Pedido`; depende das interfaces dos repositórios | [PedidoService.js](../backend/src/pedidos/service/PedidoService.js) |
| `PedidoPolicy` | Domínio | Valida e normaliza os dados (RN-007, RN-008) | Devolve a lista de `Problema` | [PedidoPolicy.js](../backend/src/pedidos/domain/PedidoPolicy.js) |
| `Pedido` | Domínio | Nasce como rascunho, guarda a fotografia e sabe o que falta para gerar | Compõe a fotografia do destinatário; referencia a categoria | [Pedido.js](../backend/src/pedidos/domain/Pedido.js) |
| Erros do domínio | Domínio | `DadosInvalidosError`, `SessaoInvalidaError`, `DestinatarioNaoEncontradoError`, `FalhaAoSalvarError` | Herdam de `Error` | [erros.js](../backend/src/pedidos/domain/erros.js) |
| `...RepositorySqlite` | Infraestrutura | Gravam e consultam no SQLite, sempre filtrando por conta | Realizam os contratos usados pelo serviço | [repositorios.js](../backend/src/pedidos/repository/repositorios.js) |

### 2.3 Extensão: geração da desculpa (P14 e P15)

Depois do PR final, a Carolina acrescentou uma extensão opcional nas tarefas P14 (API, CSC-39, [#37](https://github.com/isabvenancio/atividades_aps/pull/37)) e P15 (interface, CSC-40, [#38](https://github.com/isabvenancio/atividades_aps/pull/38)). O UC-013 continua terminando no rascunho salvo. A extensão é o passo seguinte, que corresponde ao **UC-017 (Gerar sugestão)** da análise: a partir de um rascunho completo, o sistema compõe o texto da desculpa e, se a pessoa pedir, um recado de voz e uma imagem da situação.

- **RN-008** agora é aplicada de fato: só gera quem tem situação, categoria e destinatário. Sem eles, a API responde 422 `PEDIDO_INCOMPLETO` com `camposFaltantes`.
- **RN-003:** todas as rotas novas usam `autenticar` e buscam o pedido pelo `id` **e** pela conta; pedido de outra conta responde 404.
- **Idempotência:** repetir a geração devolve o texto já salvo (200), e áudio e imagem ficam guardados no SQLite e são reaproveitados.
- **Provedores externos:** o texto é composto localmente, sem serviço externo. O áudio usa o ElevenLabs (chave em `backend/.env.local`), e a imagem usa o modelo Z Image do Higgsfield pela CLI (`npx higgsfield auth login`). Sem essas configurações, só o áudio e a imagem ficam indisponíveis (503); o texto e o rascunho funcionam.

| Classe ou módulo | Camada | Responsabilidade | Onde está |
|---|---|---|---|
| `criarRotaGeracao` | Apresentação + Aplicação | `POST /api/pedidos/:id/sugestoes`: confere dono, estado e dados (RN-008), compõe o texto, grava em `sugestoes_texto` e muda o pedido para `com_sugestao` numa transação | [gerarSugestao.js](../backend/src/sugestoes/gerarSugestao.js) |
| `comporTexto`, `contextoDoPedido` | Domínio (regras de redação) | Montam a mensagem a partir da situação, do contexto, da categoria, da relação e da proximidade | [comporTexto.js](../backend/src/sugestoes/comporTexto.js) |
| `criarPreparoDeMidia` | Apresentação (middleware) | Confere o dono do pedido, o papel (`automatico`, `chefia`, `parente`, `mecanico`) e se já existe texto | [prepararMidia.js](../backend/src/sugestoes/prepararMidia.js) |
| `criarRotasAudio`, `montarRoteiro` | Aplicação | Prévia do roteiro e síntese do recado de voz, com cache em `recados_audio` | [gerarAudio.js](../backend/src/sugestoes/gerarAudio.js), [roteiroDeVoz.js](../backend/src/sugestoes/roteiroDeVoz.js) |
| `criarRotasImagem`, `montarCena` | Aplicação | Prévia da cena e geração da imagem, com reserva para evitar dois pedidos ao mesmo tempo e cache em `imagens_sugestao` | [gerarImagem.js](../backend/src/sugestoes/gerarImagem.js), [cenaDaImagem.js](../backend/src/sugestoes/cenaDaImagem.js) |
| `sintetizarTexto`, `gerarImagemZ` | Infraestrutura | Adaptadores do ElevenLabs e da CLI do Higgsfield; convertem falhas do provedor em `ErroDeAudio` e `ErroImagem` | [elevenLabs.js](../backend/src/sugestoes/elevenLabs.js), [higgsfield.js](../backend/src/sugestoes/higgsfield.js) |
| `DesculpaGerada` | Apresentação | Mostra o texto gerado, copia a mensagem e trata o erro (com os dados que faltam) | [DesculpaGerada.jsx](../frontend/src/features/criar-pedido/components/DesculpaGerada.jsx) |
| `MidiasDaDesculpa`, `AudioDaDesculpa`, `ImagemDaSituacao`, `useMidiaDaSugestao` | Apresentação | Escolha de quem fala, prévias do roteiro e da cena, geração e exibição do áudio e da imagem | [components](../frontend/src/features/criar-pedido/components) |
| `cenarios` | Apresentação | Situações prontas da página inicial (`/pedidos/novo?cenario=trabalho`, `aula`, `convite`) que preenchem o formulário | [cenarios.js](../frontend/src/features/criar-pedido/cenarios.js) |

**Ponto de atenção:** os módulos de `sugestoes/` acessam o SQLite direto, sem passar por um serviço e um repositório como o UC-013, e o estado `com_sugestao` é gravado por SQL, sem estar nas constantes do domínio. Funciona e está testado, mas foge das camadas do restante do projeto; o [diagrama de classes](diagrama-classes-uc-013.md), seção 2.5, registra essa diferença.

---

## 3. Demonstração do funcionamento

**Preparação (dois terminais, a partir da raiz do repositório):**

```bash
cd "Trabalho Final/backend"
npm install
npm run seed
npm run dev
```

```bash
cd "Trabalho Final/frontend"
npm install
npm run dev
```

Abrir `http://localhost:5173`.

**Roteiro do fluxo principal pela interface:**

1. Na página inicial, clicar em **Criar uma desculpa** (abre `/pedidos/novo`). A tela avisa que só o título é obrigatório e carrega as categorias e os destinatários da conta (passos 1 e 2).
2. Informar o título "Atraso na reunião", escolher a categoria **Trabalho** e, em Destinatário, **Escolher cadastrado → Rita** (passo 3, A2).
3. Clicar em **Salvar rascunho** (passos 4 e 5).
4. A tela mostra **"Rascunho salvo"** e lista **Situação** como o dado que falta para gerar uma sugestão (passo 6). Os botões **Criar outra desculpa** e **Voltar ao início** abrem um formulário novo ou voltam à página inicial.

Verificado em 02/12/2026: o `POST /api/pedidos` respondeu 201, e o pedido foi gravado na conta `conta-dev`, em `rascunho`, com a fotografia de Rita (colega / média, origem `cadastrado`).

**Variações para mostrar em seguida** (com **Criar outra desculpa**): só o título (A1, a tela lista Situação, Categoria e Destinatário); **Informar direto** com nome, tipo e proximidade (A3); título vazio, que mostra "Informe um título para o pedido." sem enviar (A5); **Cancelar**, que volta ao início sem gravar (A6).

**Para mostrar a resposta da API sem a tela** (PowerShell):

```powershell
Invoke-RestMethod http://localhost:3000/api/pedidos -Method Post -ContentType "application/json" -Headers @{ Authorization = "Bearer dev:conta-dev" } -Body '{"titulo":"Atraso na reuniao","categoriaId":"cat-trabalho","destinatarioId":"dest-rita"}'
```

A resposta traz o rascunho com `estado: "rascunho"`, a fotografia de Rita (`origem: "cadastrado"`) e `dadosFaltantesParaGerar: ["situacao"]`.

**Extensão opcional: gerar a desculpa (P14 e P15).** Na página inicial, escolher uma situação pronta (por exemplo, **Trabalho**), escolher o destinatário **Rita** e clicar em **Gerar desculpa**. O rascunho é salvo e o texto aparece na tela, com **Copiar texto**. Em seguida, a seção **Mensagem de voz** mostra o roteiro de quem fala (automático, chefia, parente ou mecânico), e **Imagem da situação** mostra a cena. **Gerar áudio** precisa da chave do ElevenLabs (`.\configurar-audio.ps1` na pasta `backend`), e **Gerar imagem** precisa do login na CLI do Higgsfield. Sem eles, a tela informa que o recurso não está configurado, e o texto continua disponível.

---

## 4. Integração entre as camadas

Caminho dos dados, da ação do usuário até a resposta na tela:

```text
PedidoForm (salvar) → lerRascunho → onSubmit(dados)
  → CriarPedidoPage.handleSubmit → useCriarPedido.criar
  → pedidoApi.criarPedido: POST /api/pedidos  (Authorization: Bearer dev:<conta>)
    → autenticar → express.json → PedidoController.criar
      → PedidoService.criarRascunho → PedidoPolicy.validar/normalizar
        → CategoriaRepository.buscarAtivaPorId / DestinatarioRepository.buscarDaConta
        → Pedido.novoRascunho → PedidoRepository.inserir (tabela pedidos)
      ← 201 RespostaPedido  (ou tratarErro: 400 / 401 / 404 / 500)
  ← useCriarPedido guarda o pedido → CriarPedidoPage mostra RascunhoSalvo com os dados que faltam
```

### 4.1 Front-end

- **Interface:** a tela [`CriarPedidoPage`](../frontend/src/features/criar-pedido/pages/CriarPedidoPage.jsx) (rota `/pedidos/novo`, definida em [App.jsx](../frontend/src/App.jsx)) com o formulário de título, situação, categoria, contexto e destinatário ([PedidoForm.jsx](../frontend/src/features/criar-pedido/components/PedidoForm.jsx)).
- **Montagem dos dados:** `salvar`, no `PedidoForm`, lê os campos com [`lerRascunho`](../frontend/src/features/criar-pedido/rascunho.js), valida com `validarRascunho` e chama `onSubmit(dados)` com o corpo no formato do contrato. A página repassa para o hook [`useCriarPedido`](../frontend/src/compartilhado/hooks/useCriarPedido.js).
- **Envio ao back-end:** [`pedidoApi.criarPedido`](../frontend/src/compartilhado/api/pedidoApi.js) (linhas 13 a 30). Em desenvolvimento, o Vite encaminha `/api` para a porta 3000 ([vite.config.js](../frontend/vite.config.js)).

```js
async criarPedido(dados) {
  const resposta = await fetch('/api/pedidos', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: obterToken(), // sessão provisória: Bearer dev:conta-dev
    },
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) {
    const corpo = await resposta.json();
    return { sucesso: false, status: resposta.status, erro: corpo };
  }
  const pedido = await resposta.json();
  return { sucesso: true, status: resposta.status, pedido };
}
```

- **Resposta na tela:** com sucesso, o hook guarda o `pedido`, e a página mostra [`RascunhoSalvo`](../frontend/src/features/criar-pedido/components/RascunhoSalvo.jsx) com `dadosFaltantesParaGerar`. Com 400, os `campos` voltam para o formulário, cada mensagem junto do seu campo; 401, 404, 500 e falha de rede viram mensagens em português.

### 4.2 Back-end

- **Endpoint:** [`app.js`, linha 32](../backend/src/app.js) — `POST /api/pedidos`, protegido por `autenticar`.
- **Recepção:** [`PedidoController.criar`](../backend/src/pedidos/controller/PedidoController.js) chama o serviço com a conta da sessão e o corpo.
- **Regras de negócio:** [`PedidoService.criarRascunho`](../backend/src/pedidos/service/PedidoService.js) (linha 34) valida (RN-007, RN-008), exige categoria ativa, busca o destinatário só na conta (RN-003), cria o `Pedido` em rascunho com a fotografia e grava.
- **Resposta:** `201` com o rascunho e `dadosFaltantesParaGerar`. Erros passam pelo [`tratarErro`](../backend/src/pedidos/controller/tratarErro.js): 400 `DADOS_INVALIDOS` (com os campos), 401 `SESSAO_INVALIDA`, 404 `DESTINATARIO_NAO_ENCONTRADO`, 500 `FALHA_AO_SALVAR`.
- **Extensão (P14, [#37](https://github.com/isabvenancio/atividades_aps/pull/37)):** `POST /api/pedidos/:id/sugestoes` (texto; 201 na primeira vez e 200 ao repetir, 404 `PEDIDO_NAO_ENCONTRADO`, 409 `PEDIDO_JA_GERADO`, 422 `PEDIDO_INCOMPLETO`, 500 `FALHA_AO_GERAR`); `GET .../sugestoes/audio/roteiro` e `POST .../sugestoes/audio`; `GET .../sugestoes/imagem/cena` e `POST .../sugestoes/imagem`. Todas exigem a sessão e o dono do pedido. O contrato está na [especificação](uc-013-especificacao.md), seção 5.

### 4.3 Banco de dados (SQLite)

Tabelas criadas em [banco.js](../backend/src/pedidos/repository/banco.js); dados de teste em [seed.js](../backend/src/pedidos/repository/seed.js).

| Tabela | Colunas | Observação |
|---|---|---|
| `pedidos` | `id`, `conta_id`, `titulo`, `estado`, `situacao`, `contexto`, `categoria_id` (FK), `categoria_nome`, `destinatario_nome`, `destinatario_tipo`, `destinatario_proximidade`, `destinatario_origem`, `criado_em` | A fotografia do destinatário fica nas colunas `destinatario_*` (CA-013.3) |
| `categorias` | `id`, `nome`, `descricao`, `ativa` | Seed: Trabalho, Família, Aula, Convites e Outros ativas; Arquivada inativa |
| `destinatarios` | `id`, `conta_id`, `nome`, `tipo`, `proximidade` | Seed: Rita (`conta-dev`) e Caio (`conta-outra`) |
| `sugestoes_texto` | `id`, `pedido_id` (FK, único), `chave_operacao`, `modelo`, `texto`, `criado_em` | Extensão P14: um texto por pedido; a chave de operação torna a geração idempotente |
| `recados_audio` | `sugestao_id` (FK), `papel`, `roteiro`, `mp3` | Extensão P14: cache do áudio por papel e roteiro |
| `imagens_sugestao` | `sugestao_id` (FK), `papel`, `cena`, `job_id`, `reserva`, `reserva_ate`, `tipo`, `bytes` | Extensão P14: cache da imagem e reserva enquanto o Higgsfield processa |

---

## 5. Organização e divisão do trabalho no Jira

Projeto **CSC** no Jira: <https://uem-team-rgets2wn.atlassian.net>. Hierarquia: **Épico** CSC-2 (UC-013) → **Histórias** CSC-8 e CSC-9 → **Subtarefas** P01 a P12, mais **Tarefas** (T00, P13, D01, D02) e **Bugs** (B01, B02, B03, CSC-37). Colunas: A fazer → Fazendo → Em análise → Feito. As sprints são marcadas pelas etiquetas `sprint-1` e `sprint-2`.

| Integrante | Tarefas | Estado em 02/12 |
|---|---|---|
| **Isabella** | T00 estrutura (CSC-3), P01 domínio (CSC-21), P02 serviço (CSC-22), P03 testes do serviço (CSC-27), D01 diagrama de classes (CSC-33), D02 layout (CSC-34), B01 log do erro 500 (CSC-35), B02 erros no formulário (CSC-36), B03 ações do rascunho salvo (CSC-38) | Feito |
| | P13 documentação e PR final (CSC-5) | Feito |
| **Carolina** | P04 SQLite (CSC-28), P05 POST e sessão (CSC-23), P06 GETs de apoio (CSC-29), correção do diagrama de casos de uso (CSC-37), P14 API de geração (CSC-39), P15 interface de geração (CSC-40) | Feito |
| **Matheus** | P07 formulário (CSC-24), P08 validação e destinatário (CSC-25), P09 testes do front (CSC-30) | Feito |
| **Gabriela** | P10 cliente da API (CSC-31), P11 página de criação (CSC-26), P12 testes de integração (CSC-32) | Feito |

As histórias CSC-8 e CSC-9, a P13, a P14, a P15 e o épico CSC-2 estão em Feito. O projeto não tem itens abertos.

**Concluído:** domínio, serviço, banco, API completa, formulário com validação, cliente da API, tela de criação e de rascunho salvo, layout, testes (132 no back-end e 82 no front-end), extensão de geração de texto, áudio e imagem, diagrama de classes, rastreabilidade e CI.

**Pendente:** nada. O PR final [#30](https://github.com/isabvenancio/atividades_aps/pull/30) foi integrado na `main` em 02/12/2026, com o CI aprovado. O GIF do fluxo, previsto na P13, foi substituído pela demonstração ao vivo.

**Problemas encontrados:**

- Alguns PRs foram integrados na `main` em vez da branch de feature (#5 a #9, #16, #18 a #20 e #23), por causa da base padrão do GitHub e do aviso "Compare & pull request". A branch de feature foi realinhada com a `main` sem reescrever o histórico; os detalhes estão no plano.
- Vários PRs foram integrados sem revisão registrada no GitHub.
- A revisão encontrou dois defeitos, registrados como Bug: a resposta 500 não deixava registro (B01) e o erro do servidor continuava no campo depois de corrigido (B02). A revisão final, em 02/12, encontrou mais um (B03): a tela "Rascunho salvo" não tinha como voltar ao início nem criar outro pedido, e ganhou os botões **Criar outro pedido** e **Voltar ao início**.
- A P14 e a P15 ([#37](https://github.com/isabvenancio/atividades_aps/pull/37) e [#38](https://github.com/isabvenancio/atividades_aps/pull/38)) foram integradas sem atualizar a documentação e sem ligar as tarefas ao épico no Jira. Isso foi corrigido em seguida, na P13.
- O primeiro diagrama de classes foi refeito após o retorno do professor (D01), e o diagrama de casos de uso foi corrigido (CSC-37).
- A parte da Gabriela (P10 a P12) só foi entregue em 30/11, no fim da segunda sprint. Até lá, a demonstração pela tela dependia dela; a página inicial (D02) foi feita para a interface não ficar vazia.
- O cliente da API e o hook ficaram em `frontend/src/compartilhado/`, e não em `features/criar-pedido/api` como o plano previa; o diagrama de classes registra o local real.

---

## 6. Versionamento e participação no GitHub

**Repositórios:**

- <https://github.com/isabvenancio/atividades_aps> — repositório do projeto e da implementação (este).
- <https://github.com/Matheus-lc/vazaapp-aps> — repositório do Matheus com os diagramas de análise, citado nos PDFs de casos de uso.

**Branches:** `main` recebe a entrega; `feature/uc-013-criar-pedido-desculpa` integra o UC-013; cada tarefa tem a sua branch `<integrante>/<código>-<descrição>`, e os commits seguem `tipo(escopo): descrição [código] [CSC-xx]`.

| Tarefa | Jira | Branch | PR | Commits |
|---|---|---|---|---|
| T00 Estrutura do repositório | CSC-3 | `isabella/T00-estrutura-repositorio` | [#5](https://github.com/isabvenancio/atividades_aps/pull/5) | 4 |
| P01 Domínio do pedido | CSC-21 | `isabella/P01-dominio-pedido` | [#6](https://github.com/isabvenancio/atividades_aps/pull/6) | 4 |
| P02 Serviço `criarRascunho` | CSC-22 | `isabella/P02-servico-criar-rascunho` | [#7](https://github.com/isabvenancio/atividades_aps/pull/7) | 3 |
| P03 Testes do serviço | CSC-27 | `isabella/P03-testes-servico` | [#8](https://github.com/isabvenancio/atividades_aps/pull/8) | 3 |
| P04 Repositórios SQLite | CSC-28 | `carolina/P04-repositorios-sqlite` | [#10](https://github.com/isabvenancio/atividades_aps/pull/10) | 3 |
| P05 `POST /api/pedidos` e sessão | CSC-23 | `carolina/P05-endpoint-pedidos` | [#11](https://github.com/isabvenancio/atividades_aps/pull/11) | 2 |
| P06 Endpoints de apoio | CSC-29 | `carolina/P06-endpoints-apoio` | [#12](https://github.com/isabvenancio/atividades_aps/pull/12) | 2 |
| P07 `PedidoForm` | CSC-24 | `matheus/P07-formulario-pedido` | [#13](https://github.com/isabvenancio/atividades_aps/pull/13) | 2 |
| P08 Validação e destinatário | CSC-25 | `matheus/P08-validacao-destinatario-cancelar` | [#14](https://github.com/isabvenancio/atividades_aps/pull/14) | 2 |
| P09 Testes do formulário | CSC-30 | `matheus/P09-testes-formulario` | [#15](https://github.com/isabvenancio/atividades_aps/pull/15) | 2 |
| D01 Diagrama de classes | CSC-33 | direto na branch de feature | — | 4 |
| D02 Layout e página inicial | CSC-34 | `isabella/D02-layout-base` | [#17](https://github.com/isabvenancio/atividades_aps/pull/17) | 4 |
| B01 Erro 500 sem registro | CSC-35 | `isabella/B01-log-erro-500` | [#18](https://github.com/isabvenancio/atividades_aps/pull/18) | 2 |
| B02 Erros do servidor no formulário | CSC-36 | `isabella/B02-erros-servidor-formulario` | [#19](https://github.com/isabvenancio/atividades_aps/pull/19) | 3 |
| B03 Ações da tela de rascunho salvo | CSC-38 | `isabella/B03-acoes-rascunho-salvo` | [#32](https://github.com/isabvenancio/atividades_aps/pull/32), [#33](https://github.com/isabvenancio/atividades_aps/pull/33) | 1 |
| Correção do diagrama de casos de uso | CSC-37 | `carolina/corrigir-diagrama-casos-de-uso` | [#21](https://github.com/isabvenancio/atividades_aps/pull/21) | 1 |
| P10 Cliente da API e hook | CSC-31 | `gabriela/P10-cliente-api-hook` | [#25](https://github.com/isabvenancio/atividades_aps/pull/25) | 2 |
| P11 Página de criação | CSC-26 | `gabriela/P11-pagina-criar-pedido` | [#26](https://github.com/isabvenancio/atividades_aps/pull/26), [#27](https://github.com/isabvenancio/atividades_aps/pull/27) | 2 |
| P12 Testes de integração | CSC-32 | `gabriela/P12-testes-integracao-api` | [#28](https://github.com/isabvenancio/atividades_aps/pull/28) | 1 |
| P14 API de geração de texto, áudio e imagem | CSC-39 | `carolina/vazaapp-api-geracao` | [#37](https://github.com/isabvenancio/atividades_aps/pull/37) | 1 |
| P15 Interface de geração e mídias | CSC-40 | `carolina/vazaapp-interface-geracao` | [#38](https://github.com/isabvenancio/atividades_aps/pull/38) | 1 |
| P13 Documentação e PR final | CSC-5 | `isabella/P13-documentacao-final` | [#20](https://github.com/isabvenancio/atividades_aps/pull/20), [#22](https://github.com/isabvenancio/atividades_aps/pull/22), [#24](https://github.com/isabvenancio/atividades_aps/pull/24), [#29](https://github.com/isabvenancio/atividades_aps/pull/29) e o PR final [#30](https://github.com/isabvenancio/atividades_aps/pull/30), mais [#31](https://github.com/isabvenancio/atividades_aps/pull/31) a [#36](https://github.com/isabvenancio/atividades_aps/pull/36) e [#39](https://github.com/isabvenancio/atividades_aps/pull/39) | 18 |

**Contribuição de cada integrante no código do UC-013** (`Trabalho Final/`, sem contar merges):

| Integrante | Commits | O que desenvolveu |
|---|---|---|
| **Isabella** | 53 | Estrutura do repositório e CI; domínio (`Pedido`, `PedidoPolicy`, erros); `PedidoService` e seus testes; layout e página inicial; correções B01, B02 e B03; diagrama de classes; especificação, plano, rastreabilidade e esta apresentação; integração dos PRs |
| **Carolina** | 9 | Banco SQLite e seed; repositórios; sessão provisória (`autenticar`); `POST /api/pedidos`; `GET /api/categorias` e `/api/destinatarios`; tratamento de erros da API; correção do diagrama de casos de uso; extensão de geração (texto, ElevenLabs e Higgsfield) e nova identidade visual com as telas de resultado |
| **Matheus** | 6 | `PedidoForm`, `CampoPedido`, `SeletorDestinatario` e `rascunho.js`; validação no cliente; testes do formulário |
| **Gabriela** | 5 | Cliente da API (`pedidoApi`) e hook `useCriarPedido`; página `CriarPedidoPage`, tela `RascunhoSalvo` e rota `/pedidos/novo`; testes de integração da API e documentação dos endpoints no `backend/README.md` |

O histórico completo está nos [commits](https://github.com/isabvenancio/atividades_aps/commits/main) e nos [pull requests](https://github.com/isabvenancio/atividades_aps/pulls?q=is%3Apr) do repositório. O painel de acompanhamento fica em [docs/plano-uc-013.md](plano-uc-013.md), seção 7.
