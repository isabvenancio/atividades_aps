const request = require('supertest');
const { criarApp } = require('../../src/app');
const { abrirBanco } = require('../../src/pedidos/repository/banco');
const { popularBanco } = require('../../src/pedidos/repository/seed');

let banco;
let app;

beforeEach(() => {
  banco = abrirBanco(':memory:');
  popularBanco(banco);
  app = criarApp({ banco });
});

afterEach(() => {
  jest.restoreAllMocks();
  banco.close();
});

function postar() {
  return request(app).post('/api/pedidos').set('Authorization', 'Bearer dev:conta-dev');
}

describe('POST /api/pedidos — Integração', () => {
  test('CT-013.1: 201 com título apenas (rascunho salvo)', async () => {
    const resposta = await postar().send({ titulo: 'Atraso na reunião' });

    expect(resposta.status).toBe(201);
    expect(resposta.body).toMatchObject({
      titulo: 'Atraso na reunião',
      estado: 'rascunho',
      situacao: null,
      categoria: null,
      destinatario: null,
      contexto: null,
      dadosFaltantesParaGerar: ['situacao', 'categoria', 'destinatario'],
    });
    expect(resposta.body).toHaveProperty('id');
    expect(resposta.body).toHaveProperty('criadoEm');

    // Verifica que o pedido foi realmente gravado
    const pedidoNoBanco = banco.prepare('SELECT COUNT(*) as count FROM pedidos WHERE id = ?').get(resposta.body.id);
    expect(pedidoNoBanco.count).toBe(1);
  });

  test('CT-013.2: 201 com destinatário direto (nenhum registro novo no repositório)', async () => {
    const resposta = await postar().send({
      titulo: 'Atraso na reunião',
      situacao: 'Cheguei 30 minutos atrasado',
      categoriaId: 'cat-trabalho',
      destinatario: { nome: 'Rita', tipo: 'superior', proximidade: 'baixa' },
    });

    expect(resposta.status).toBe(201);
    expect(resposta.body).toMatchObject({
      titulo: 'Atraso na reunião',
      estado: 'rascunho',
      dadosFaltantesParaGerar: [],
    });
    expect(resposta.body.destinatario).toEqual({
      nome: 'Rita',
      tipo: 'superior',
      proximidade: 'baixa',
      origem: 'direto',
    });
    expect(resposta.body.categoria).toMatchObject({
      id: 'cat-trabalho',
      nome: 'Trabalho',
    });

    // Verifica que nenhum destinatário novo foi criado
    const contagemDestinatarios = banco.prepare('SELECT COUNT(*) as count FROM destinatarios WHERE nome = ?').get('Rita');
    expect(contagemDestinatarios.count).toBe(0);

    // Verifica fotografia no banco
    const pedidoNoBanco = banco.prepare(`
      SELECT destinatario_nome, destinatario_tipo, destinatario_proximidade, destinatario_origem
      FROM pedidos WHERE id = ?
    `).get(resposta.body.id);
    expect(pedidoNoBanco).toEqual({
      destinatario_nome: 'Rita',
      destinatario_tipo: 'superior',
      destinatario_proximidade: 'baixa',
      destinatario_origem: 'direto',
    });
  });

  test('CT-013.3: 201 com destinatário cadastrado; após alterar o cadastro, fotografia se mantém', async () => {
    // Criar rascunho com destinatário cadastrado
    const resposta1 = await postar().send({
      titulo: 'Atraso na reunião',
      situacao: 'Cheguei 30 minutos atrasado',
      categoriaId: 'cat-trabalho',
      destinatarioId: 'dest-rita',
    });

    expect(resposta1.status).toBe(201);
    expect(resposta1.body.destinatario).toEqual({
      nome: 'Rita',
      tipo: 'colega',
      proximidade: 'media',
      origem: 'cadastrado',
    });

    // Simula alteração do cadastro (atualizar tipo e proximidade de Rita)
    banco.prepare(`
      UPDATE destinatarios
      SET tipo = ?, proximidade = ?
      WHERE id = ? AND conta_id = ?
    `).run('amigo', 'alta', 'dest-rita', 'conta-dev');

    // Buscar o pedido e confirmar fotografia se mantém
    const pedidoNoBanco = banco.prepare(`
      SELECT destinatario_nome, destinatario_tipo, destinatario_proximidade, destinatario_origem
      FROM pedidos WHERE id = ?
    `).get(resposta1.body.id);

    expect(pedidoNoBanco).toEqual({
      destinatario_nome: 'Rita',
      destinatario_tipo: 'colega',
      destinatario_proximidade: 'media',
      destinatario_origem: 'cadastrado',
    });

    // Verifica que o cadastro foi alterado
    const destinarioBanco = banco.prepare(`
      SELECT tipo, proximidade FROM destinatarios WHERE id = ?
    `).get('dest-rita');
    expect(destinarioBanco).toEqual({ tipo: 'amigo', proximidade: 'alta' });
  });

  test('400 sem título', async () => {
    const resposta = await postar().send({ titulo: ' ' });

    expect(resposta.status).toBe(400);
    expect(resposta.body).toMatchObject({
      erro: 'DADOS_INVALIDOS',
      mensagem: 'Corrija os campos indicados e tente novamente.',
      campos: expect.arrayContaining([
        expect.objectContaining({ campo: 'titulo' }),
      ]),
    });

    // Verifica que nenhum pedido foi criado
    const contagemPedidos = banco.prepare('SELECT COUNT(*) as count FROM pedidos').get();
    expect(contagemPedidos.count).toBe(0);
  });

  test('400 com destinatário inválido', async () => {
    const resposta = await postar().send({
      titulo: 'Atraso',
      destinatario: { nome: 'Rita', tipo: 'invalido', proximidade: 'baixa' },
    });

    expect(resposta.status).toBe(400);
    expect(resposta.body.campos).toContainEqual(
      expect.objectContaining({ campo: 'destinatario.tipo' }),
    );
  });

  test('400 com JSON inválido', async () => {
    const resposta = await request(app)
      .post('/api/pedidos')
      .set('Authorization', 'Bearer dev:conta-dev')
      .type('json')
      .send('{');

    expect(resposta.status).toBe(400);
    expect(resposta.body).toMatchObject({
      erro: 'DADOS_INVALIDOS',
      campos: [{ campo: 'corpo' }],
    });
  });

  test('401 exige sessão antes de processar', async () => {
    const resposta = await request(app).post('/api/pedidos').send({ titulo: 'Atraso' });

    expect(resposta.status).toBe(401);
    expect(resposta.body).toEqual({
      erro: 'SESSAO_INVALIDA',
      mensagem: 'Entre na sua conta para continuar.',
    });

    // Verifica que nenhum pedido foi criado
    const contagemPedidos = banco.prepare('SELECT COUNT(*) as count FROM pedidos').get();
    expect(contagemPedidos.count).toBe(0);
  });

  test('CT-013.5: 404 com destinatário de outra conta (mesma resposta que inexistente)', async () => {
    const resposta = await postar().send({
      titulo: 'Atraso',
      destinatarioId: 'dest-caio',
    });

    expect(resposta.status).toBe(404);
    expect(resposta.body).toEqual({
      erro: 'DESTINATARIO_NAO_ENCONTRADO',
      mensagem: 'Destinatário não encontrado.',
    });

    // Verifica que nenhum pedido foi criado
    const contagemPedidos = banco.prepare('SELECT COUNT(*) as count FROM pedidos').get();
    expect(contagemPedidos.count).toBe(0);

    // Verifica que nenhum dado de outra conta foi revelado
    expect(resposta.body).not.toHaveProperty('detalhes');
    expect(resposta.body).not.toHaveProperty('proprietário');
  });

  test('404 com destinatário inexistente', async () => {
    const resposta = await postar().send({
      titulo: 'Atraso',
      destinatarioId: 'inexistente',
    });

    expect(resposta.status).toBe(404);
    expect(resposta.body).toEqual({
      erro: 'DESTINATARIO_NAO_ENCONTRADO',
      mensagem: 'Destinatário não encontrado.',
    });
  });

  test('500 simula falha ao salvar', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    banco.pragma('query_only = ON');

    const resposta = await postar().send({ titulo: 'Atraso' });

    expect(resposta.status).toBe(500);
    expect(resposta.body).toEqual({
      erro: 'FALHA_AO_SALVAR',
      mensagem: 'Não foi possível salvar o pedido. Tente novamente.',
    });

    // Verifica que nenhum pedido foi criado
    const contagemPedidos = banco.prepare('SELECT COUNT(*) as count FROM pedidos').get();
    expect(contagemPedidos.count).toBe(0);

    // Verifica que o erro foi registrado
    expect(console.error).toHaveBeenCalledWith(
      '[POST /api/pedidos] Erro não tratado:',
      expect.objectContaining({ message: expect.any(String) }),
    );
  });
});

describe('GET /api/categorias — Integração', () => {
  test('200: retorna apenas categorias ativas da conta', async () => {
    const resposta = await request(app)
      .get('/api/categorias')
      .set('Authorization', 'Bearer dev:conta-dev');

    expect(resposta.status).toBe(200);
    expect(Array.isArray(resposta.body)).toBe(true);
    expect(resposta.body).toContainEqual(
      expect.objectContaining({
        id: 'cat-trabalho',
        nome: 'Trabalho',
      }),
    );
    expect(resposta.body).toContainEqual(
      expect.objectContaining({
        id: 'cat-familia',
        nome: 'Família',
      }),
    );

    // Verifica que a categoria inativa não foi retornada
    const inativas = resposta.body.filter((cat) => cat.ativa === false);
    expect(inativas.length).toBe(0);
  });

  test('401 exige sessão', async () => {
    const resposta = await request(app).get('/api/categorias');

    expect(resposta.status).toBe(401);
    expect(resposta.body).toEqual({
      erro: 'SESSAO_INVALIDA',
      mensagem: 'Entre na sua conta para continuar.',
    });
  });

  test('500 simula falha ao consultar', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    banco.pragma('query_only = ON');

    const resposta = await request(app)
      .get('/api/categorias')
      .set('Authorization', 'Bearer dev:conta-dev');

    expect(resposta.status).toBe(500);
    expect(resposta.body).toMatchObject({
      erro: 'FALHA_AO_CONSULTAR',
    });
  });
});

describe('GET /api/destinatarios — Integração', () => {
  test('200: retorna apenas destinatários da conta da sessão', async () => {
    const resposta = await request(app)
      .get('/api/destinatarios')
      .set('Authorization', 'Bearer dev:conta-dev');

    expect(resposta.status).toBe(200);
    expect(Array.isArray(resposta.body)).toBe(true);
    expect(resposta.body).toContainEqual(
      expect.objectContaining({
        id: 'dest-rita',
        nome: 'Rita',
        tipo: 'colega',
        proximidade: 'media',
        conta_id: 'conta-dev',
      }),
    );

    // Verifica que destinatários de outra conta não foram retornados
    const outraConta = resposta.body.filter((dest) => dest.conta_id === 'conta-outra');
    expect(outraConta.length).toBe(0);
  });

  test('401 exige sessão', async () => {
    const resposta = await request(app).get('/api/destinatarios');

    expect(resposta.status).toBe(401);
    expect(resposta.body).toEqual({
      erro: 'SESSAO_INVALIDA',
      mensagem: 'Entre na sua conta para continuar.',
    });
  });

  test('500 simula falha ao consultar', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    banco.pragma('query_only = ON');

    const resposta = await request(app)
      .get('/api/destinatarios')
      .set('Authorization', 'Bearer dev:conta-dev');

    expect(resposta.status).toBe(500);
    expect(resposta.body).toMatchObject({
      erro: 'FALHA_AO_CONSULTAR',
    });
  });
});

describe('Isolamento de dados entre contas (RN-003)', () => {
  test('outra conta não vê destinatários de conta-dev', async () => {
    const resposta = await request(app)
      .get('/api/destinatarios')
      .set('Authorization', 'Bearer dev:conta-outra');

    expect(resposta.status).toBe(200);
    expect(Array.isArray(resposta.body)).toBe(true);

    // Verifica que Rita (de conta-dev) não está na lista
    const rita = resposta.body.find((dest) => dest.id === 'dest-rita');
    expect(rita).toBeUndefined();

    // Verifica que apenas Caio (de conta-outra) está
    expect(resposta.body).toContainEqual(
      expect.objectContaining({
        id: 'dest-caio',
        nome: 'Caio',
      }),
    );
  });

  test('POST com destinatário de outra conta recusa sem revelar dados', async () => {
    const resposta = await request(app)
      .post('/api/pedidos')
      .set('Authorization', 'Bearer dev:conta-dev')
      .send({
        titulo: 'Atraso',
        destinatarioId: 'dest-caio',
      });

    expect(resposta.status).toBe(404);
    expect(resposta.body).toEqual({
      erro: 'DESTINATARIO_NAO_ENCONTRADO',
      mensagem: 'Destinatário não encontrado.',
    });

    // Verifica que nenhum pedido foi criado
    const contagemPedidos = banco.prepare('SELECT COUNT(*) as count FROM pedidos').get();
    expect(contagemPedidos.count).toBe(0);

    // Verifica que nenhum detalhe de Caio foi retornado
    expect(resposta.body).not.toHaveProperty('nome');
    expect(resposta.body).not.toHaveProperty('tipo');
  });
});
