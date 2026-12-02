const request = require('supertest');
const { criarApp } = require('../../src/app');
const { abrirBanco } = require('../../src/pedidos/repository/banco');
const { popularBanco } = require('../../src/pedidos/repository/seed');
const { ErroImagem } = require('../../src/sugestoes/higgsfield');

const conta = 'Bearer dev:conta-dev';
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aH18AAAAASUVORK5CYII=', 'base64');
const arquivo = { bytes: png, tipo: 'image/png' };
let banco, app, gerarImagem, rota;

beforeEach(async () => {
  banco = abrirBanco(':memory:');
  popularBanco(banco);
  gerarImagem = jest.fn().mockResolvedValue(arquivo);
  app = criarApp({ banco, gerarImagem });
  const { body } = await request(app).post('/api/pedidos').set('Authorization', conta).send({
    titulo: 'Jantar', situacao: 'Vou faltar ao jantar porque o pneu do carro furou.',
    contexto: 'O carro está na oficina da rua das Cerejeiras.',
    destinatario: { nome: 'Cláudia Privada', tipo: 'amigo', proximidade: 'alta' }, categoriaId: 'cat-convites',
  }).expect(201);
  rota = '/api/pedidos/' + body.id + '/sugestoes';
});
afterEach(() => banco.close());

function texto() { return request(app).post(rota).set('Authorization', conta).expect(201); }
function previa(papel = 'automatico') { return request(app).get(rota + '/imagem/cena').query({ papel }).set('Authorization', conta); }
function imagem(papel = 'automatico') { return request(app).post(rota + '/imagem').query({ papel }).set('Authorization', conta); }

test('a prévia contextual acompanha o papel da voz sem chamar o provedor e preserva informações particulares', async () => {
  await texto();
  const { body: cena } = await previa().expect(200);
  const voz = await request(app).get(rota + '/audio/roteiro').set('Authorization', conta).expect(200);
  expect(cena.papel).toBe(voz.body.papel);
  expect(cena.papel).toBe('mecanico');
  expect(cena.cena).toMatch(/oficina.*roda.*pneu/i);
  expect(gerarImagem).not.toHaveBeenCalled();
  const gerada = await imagem().expect(201).expect('Content-Type', /image\/png/);
  expect(gerada.body).toEqual(png);
  expect(gerada.headers['cache-control']).toContain('no-store');
  const [{ prompt, jobId, aoReceberJob }] = gerarImagem.mock.calls[0];
  expect(prompt).toContain(cena.cena);
  expect(prompt).not.toMatch(/Cláudia|Cerejeiras|faltar|jantar/);
  expect(jobId).toBeNull();
  expect(typeof aoReceberJob).toBe('function');
  app = criarApp({ banco, gerarImagem });
  const salva = await imagem('mecanico').expect(200);
  expect(salva.body).toEqual(png);
  expect(gerarImagem).toHaveBeenCalledTimes(1);
});

test('selecionar outro papel muda a cena e tem seu próprio arquivo', async () => {
  await texto();
  const chefia = await previa('chefia').expect(200);
  const parente = await previa('parente').expect(200);
  expect(chefia.body.cena).toMatch(/posto de trabalho/);
  expect(parente.body.cena).toMatch(/área de espera/);
  await imagem('chefia').expect(201);
  await imagem('parente').expect(201);
  await imagem('chefia').expect(200);
  expect(gerarImagem).toHaveBeenCalledTimes(2);
});

test('valida propriedade, texto e papel antes de usar o provedor ou o cache', async () => {
  for (const [metodo, sufixo] of [['get', '/imagem/cena'], ['post', '/imagem']]) {
    await request(app)[metodo](rota + sufixo).expect(401);
    await request(app)[metodo](rota + sufixo).set('Authorization', 'Bearer dev:outra').expect(404);
    await request(app)[metodo](rota + sufixo).set('Authorization', conta).expect(409);
  }
  await texto();
  await previa('invalido').expect(400);
  await imagem('invalido').expect(400);
  await imagem().send({ prompt: 'substituir o texto' }).expect(400);
  expect(gerarImagem).not.toHaveBeenCalled();
  await imagem().expect(201);
  await request(app).post(rota + '/imagem').set('Authorization', 'Bearer dev:outra').expect(404);
  expect(gerarImagem).toHaveBeenCalledTimes(1);
});

test('compartilha a geração entre cliques simultâneos', async () => {
  await texto();
  gerarImagem.mockImplementation(async ({ aoReceberJob }) => {
    aoReceberJob('z-image-1');
    await new Promise((resolve) => setTimeout(resolve, 40));
    return arquivo;
  });
  const respostas = await Promise.all([imagem(), imagem('mecanico'), imagem()]);
  expect(respostas.map((r) => r.status).sort()).toEqual([200, 200, 201]);
  expect(gerarImagem).toHaveBeenCalledTimes(1);
});

test('retoma o job depois de erro transitório e de reabrir a aplicação', async () => {
  await texto();
  gerarImagem.mockImplementationOnce(async ({ aoReceberJob }) => {
    aoReceberJob('id-persistido');
    throw new ErroImagem(504, 'IMAGEM_DEMORADA', 'A imagem está em processamento.');
  });
  await imagem().expect(504);
  app = criarApp({ banco, gerarImagem });
  await imagem().expect(201);
  expect(gerarImagem.mock.calls.map(([opcoes]) => opcoes.jobId)).toEqual([null, 'id-persistido']);
  await imagem().expect(200);
});

test('permite nova tentativa quando o job falha definitivamente', async () => {
  await texto();
  gerarImagem.mockImplementationOnce(async ({ aoReceberJob }) => {
    aoReceberJob('id-falhou');
    const erro = new ErroImagem(502, 'IMAGEM_FALHOU', 'A geração falhou.');
    erro.jobEncerrado = true;
    throw erro;
  });
  await imagem().expect(502);
  await imagem().expect(201);
  expect(gerarImagem.mock.calls.map(([opcoes]) => opcoes.jobId)).toEqual([null, null]);
});

test('mantém a reserva se o provedor puder ter aceitado uma criação sem devolver o ID', async () => {
  await texto();
  gerarImagem.mockImplementationOnce(async () => {
    const erro = new ErroImagem(504, 'IMAGEM_ENVIO_INCERTO', 'Aguardando a confirmação do envio.');
    erro.envioIncerto = true;
    throw erro;
  });
  await imagem().expect(504);
  app = criarApp({ banco, gerarImagem });
  await imagem().expect(409);
  expect(gerarImagem).toHaveBeenCalledTimes(1);
  banco.exec('UPDATE imagens_sugestao SET reserva_ate = 0');
  await imagem().expect(201);
});

test('não guarda uma resposta vazia ou com conteúdo que o navegador poderia executar', async () => {
  await texto();
  gerarImagem.mockResolvedValueOnce({ tipo: 'image/png', bytes: Buffer.alloc(0) });
  await imagem().expect(502);
  gerarImagem.mockResolvedValueOnce({ tipo: 'text/html', bytes: Buffer.from('<html>') });
  await imagem().expect(502);
  await imagem().expect(201);
  expect(gerarImagem).toHaveBeenCalledTimes(3);
});
