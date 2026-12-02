# VazaApp | Trabalho final

Implementação do caso de uso **UC-013 — Criar pedido de desculpa** (RF-013; RN-003, RN-007 e RN-008), do trabalho final de Análise e Projeto de Software (UEM, Prof. Dr. João Choma).

O VazaApp gera uma desculpa em texto a partir da situação e de quem vai recebê-la. Informe o motivo no campo de contexto se quiser que a mensagem o considere. Escolha um destinatário cadastrado ou informe nome, tipo de relação e proximidade. Clique em **Gerar desculpa** para ler e copiar o resultado. O gerador usa regras locais de composição e guarda a sugestão no SQLite.

Na tela de resultado, **Mensagem de voz** mostra o que outra pessoa diria a você para justificar a situação. Por exemplo, o mecânico pode avisar que o carro vai ficar na oficina. O app sugere quem vai falar, e você pode escolher **chefia**, **parente** ou **mecânico**. Confira o roteiro e clique em **Gerar áudio** para enviá-lo ao ElevenLabs. **Ouvir áudio** reproduz o MP3. O servidor guarda cada gravação localmente para ouvi-la novamente sem gastar créditos.

No Windows, abra o PowerShell na pasta `backend` e execute `.\configurar-audio.ps1` para inserir uma chave do ElevenLabs com permissão de **Text to Speech**. A [configuração do backend](backend/README.md) também funciona por variável de ambiente.

**Imagem da situação** mostra a cena sugerida para o mesmo recado. Ao escolher o mecânico, por exemplo, a imagem pode mostrar um carro com o capô aberto na oficina. Clique em **Gerar imagem** para usar o modelo Z Image do Higgsfield. A imagem aparece na própria tela e fica salva no SQLite. A prévia da cena é gratuita e funciona mesmo antes de conectar a conta. Para conectar, execute `npx higgsfield auth login` na pasta `backend` após instalar as dependências.

Para registrar apenas um rascunho, use **Salvar rascunho**. Basta informar um título. Quando o rascunho já tem os dados necessários, também é possível gerar o texto pela tela de confirmação.

## Como rodar

Requer **Node 20.12 ou superior**. Use dois terminais, a partir da raiz do repositório.

**Back-end (API REST + SQLite), terminal 1:**

```bash
cd "Trabalho Final/backend"
npm install
npm run seed
npm run dev
```

O `npm run seed` cria o banco SQLite com dados de teste, e o `npm run dev` sobe a API em http://localhost:3000.

**Front-end (React + Vite), terminal 2:**

```bash
cd "Trabalho Final/frontend"
npm install
npm run dev
```

Abra http://localhost:5173. As chamadas `/api` vão para a porta 3000. Copie só os comandos: no `cmd` do Windows, um comentário com `#` na mesma linha vai junto como argumento, e o Vite mostra uma página em branco.

O `npm run seed` disponibiliza as categorias Trabalho, Família, Aula, Convites e Outros. A conta `conta-dev` tem a destinatária Rita, e a conta `conta-outra` tem o Caio. A sessão provisória de desenvolvimento identifica a conta pelo cabeçalho `Authorization: Bearer dev:<conta>`.

**Exemplo de chamada (PowerShell):**

```powershell
Invoke-RestMethod http://localhost:3000/api/pedidos -Method Post -ContentType "application/json" -Headers @{ Authorization = "Bearer dev:conta-dev" } -Body '{"titulo":"Atraso na reuniao"}'
```

## Testes

Em cada pasta (`backend` e `frontend`):

```bash
npm test
npm run lint
```

No front, `npm run build` confere também o build de produção.

O CI do GitHub (`.github/workflows`) roda o lint e os testes do back e do front em cada push e PR. A relação entre os casos de teste do UC-013 e os testes automatizados está em [`docs/rastreabilidade-uc-013.md`](docs/rastreabilidade-uc-013.md).

## Estrutura

```
Trabalho Final/
├── backend/     # Node.js, Express, SQLite (better-sqlite3), Jest + Supertest
├── frontend/    # React com Vite, Vitest + Testing Library
├── docs/        # apresentação, especificação, diagramas, plano, rastreabilidade e análise (RN, RF/RNF, casos de uso)
└── scripts/     # criação das branches das tasks
```

Detalhes de cada parte: [backend/README.md](backend/README.md) e [frontend/README.md](frontend/README.md).

## Documentação

| Documento | Conteúdo |
|---|---|
| [**Apresentação**](docs/APRESENTACAO.md) | Os seis itens pedidos para a entrega: caso de uso e requisitos, diagramas, demonstração, integração entre as camadas, Jira e GitHub |
| [Especificação](docs/uc-013-especificacao.md) | Fluxos do UC, critérios de aceite, decisões adotadas, contrato da API e arquitetura |
| [Diagrama de classes](docs/diagrama-classes-uc-013.md) | Domínio, projeto em camadas, banco de dados e rastreabilidade até os diretórios |
| [Rastreabilidade](docs/rastreabilidade-uc-013.md) | Casos de teste ↔ testes automatizados ↔ tasks ↔ PRs |
| [Plano de trabalho](docs/plano-uc-013.md) | Branches, regras de commit e PR, tasks, sprints, Jira e painel de acompanhamento |
| [Diagrama de sequência](docs/diagramas/uc-013-sequencia.svg) | Comportamento do UC-013 |
| [Casos de uso](docs/analise/casos_de_uso.pdf), [diagrama de casos de uso](docs/diagramas/casos-de-uso.svg), [regras de negócio](docs/analise/regras_de_negocio.pdf) e [requisitos](docs/analise/requisitos.pdf) | Documentos de análise de origem (cópias das entregas em `Atividades/`) |

O acompanhamento das tasks é feito no Jira (projeto CSC, épico CSC-2), e cada task tem uma branch e um PR no GitHub.

## Equipe

| Integrante | Parte no UC-013 |
|---|---|
| Isabella Barela Venancio | Estrutura do repositório, domínio e serviço, diagrama de classes, layout do front, correções e documentação final |
| Carolina Yumi Toyota | Persistência SQLite, sessão provisória e endpoints |
| Matheus Lara Campos | Formulário, validação no cliente e testes do front |
| Gabriela Borborema Paes Barreto | Cliente da API, página de criação e testes de integração |
