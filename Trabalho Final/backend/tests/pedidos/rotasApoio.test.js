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

test('GET /api/categorias devolve apenas as categorias ativas no formato do formulário', async () => {
  const resposta = await request(app).get('/api/categorias').set('Authorization', 'Bearer dev:conta-dev');
  expect(resposta.status).toBe(200);
  expect(resposta.body).toEqual([
    { id: 'cat-aula', nome: 'Aula', descricao: 'Aulas e compromissos de estudo.' },
    { id: 'cat-convites', nome: 'Convites', descricao: 'Encontros e compromissos sociais.' },
    { id: 'cat-familia', nome: 'Família', descricao: 'Situações em família.' },
    { id: 'cat-outros', nome: 'Outros', descricao: 'Outras situações do dia a dia.' },
    { id: 'cat-trabalho', nome: 'Trabalho', descricao: 'Situações do trabalho.' },
  ]);
});

test.each(['/api/categorias', '/api/destinatarios'])('GET %s exige uma sessão', async (rota) => {
  const resposta = await request(app).get(rota);
  expect(resposta.status).toBe(401);
  expect(resposta.body.erro).toBe('SESSAO_INVALIDA');
});

test('GET /api/destinatarios usa a conta da sessão mesmo com outra conta na consulta', async () => {
  const primeira = await request(app).get('/api/destinatarios').query({ contaId: 'conta-outra' })
    .set('Authorization', 'Bearer dev:conta-dev');
  const segunda = await request(app).get('/api/destinatarios').set('Authorization', 'Bearer dev:conta-outra');
  expect(primeira.status).toBe(200);
  expect(primeira.headers['cache-control']).toContain('no-store');
  expect(primeira.body).toEqual([{ id: 'dest-rita', nome: 'Rita', tipo: 'colega', proximidade: 'media' }]);
  expect(segunda.status).toBe(200);
  expect(segunda.body).toEqual([{ id: 'dest-caio', nome: 'Caio', tipo: 'amigo', proximidade: 'alta' }]);
});

test.each(['/api/categorias', '/api/destinatarios'])(
  'GET %s responde 500 FALHA_AO_CONSULTAR e registra o erro quando a consulta falha (B01)',
  async (rota) => {
    const registro = jest.spyOn(console, 'error').mockImplementation(() => {});
    banco.close();
    const resposta = await request(app).get(rota).set('Authorization', 'Bearer dev:conta-dev');
    expect(resposta.status).toBe(500);
    expect(resposta.body).toEqual({
      erro: 'FALHA_AO_CONSULTAR', mensagem: 'Não foi possível carregar os dados. Tente novamente.',
    });
    expect(registro).toHaveBeenCalledWith(`[GET ${rota}] Erro não tratado:`, expect.objectContaining({ message: expect.any(String) }));
  },
);

test('uma conta sem destinatários recebe uma lista vazia', async () => {
  const resposta = await request(app).get('/api/destinatarios').set('Authorization', 'Bearer dev:conta-nova');
  expect(resposta.status).toBe(200);
  expect(resposta.body).toEqual([]);
});
