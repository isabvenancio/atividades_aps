const request = require('supertest');
const { criarApp } = require('../../src/app');
const { abrirBanco } = require('../../src/pedidos/repository/banco');
const { popularBanco } = require('../../src/pedidos/repository/seed');
const { comporTexto } = require('../../src/sugestoes/comporTexto');

const autorizacao = 'Bearer dev:conta-dev';
const dados = {
  titulo: 'Compromisso', situacao: 'Quero faltar ao futebol de sábado para jogar videogame em casa.',
  categoriaId: 'cat-outros', destinatario: { nome: 'Caio', tipo: 'amigo', proximidade: 'alta' },
};
let banco;
let app;

beforeEach(() => {
  banco = abrirBanco(':memory:');
  popularBanco(banco);
  app = criarApp({ banco });
});
afterEach(() => banco.close());

async function salvar(corpo) {
  const { body } = await request(app).post('/api/pedidos').set('Authorization', autorizacao).send(corpo).expect(201);
  return body.id;
}
function gerar(id) {
  return request(app).post('/api/pedidos/' + id + '/sugestoes').set('Authorization', autorizacao);
}

test('personaliza a ocasião, a data e a proximidade sem revelar o motivo particular do pedido', async () => {
  const id = await salvar(dados);
  const resposta = await gerar(id).expect(201);
  expect(resposta.body).toMatchObject({ pedidoId: id, formato: 'texto', id: expect.any(String) });
  expect(resposta.body.texto).toContain('Oi, Caio!');
  expect(resposta.body.texto).toContain('ao futebol no sábado');
  expect(resposta.body.texto).not.toMatch(/videogame|quero faltar/i);
  expect(resposta.headers['cache-control']).toContain('no-store');
  expect(banco.prepare('SELECT estado FROM pedidos WHERE id = ?').get(id).estado).toBe('com_sugestao');
  expect(banco.prepare('SELECT texto FROM sugestoes_texto WHERE pedido_id = ?').get(id).texto).toBe(resposta.body.texto);
});

test('usa a fotografia do destinatário cadastrado e o contexto para produzir um texto formal', async () => {
  banco.prepare("UPDATE destinatarios SET tipo='superior', proximidade='baixa' WHERE id='dest-rita'").run();
  const id = await salvar({ titulo: 'Aula', categoriaId: 'cat-aula', situacao: 'Não vou conseguir ir à aula amanhã.',
    contexto: 'O ônibus não passou.', destinatarioId: 'dest-rita' });
  banco.prepare("UPDATE destinatarios SET nome='Outra', tipo='amigo' WHERE id='dest-rita'").run();
  const { body } = await gerar(id).expect(201);
  expect(body.texto).toContain('Olá, Rita.');
  expect(body.texto).toMatch(/transporte/);
  expect(body.texto).toMatch(/à aula amanhã/);
  expect(body.texto).toMatch(/matéria/);
});

test.each([
  ['Quero adiar uma entrega de relatório.', 'entregar o relatório'],
  ['Preciso sair mais cedo do ensaio do coral.', 'sair mais cedo do ensaio do coral'],
  ['Quero faltar à oficina de cerâmica.', 'ir à oficina de cerâmica'],
  ['Quero desmarcar a leitura do clube.', 'a leitura do clube'],
  ['Preciso adiar a reunião da equipe.', 'remarcar a reunião da equipe'],
  ['Quero evitar uma situação desconfortável.', 'compromisso'],
])('compõe um texto para a situação livre %s', (situacao, esperado) => {
  const { texto } = comporTexto({ ...dados, situacao, categoria: { nome: 'Outros' } });
  expect(texto).toContain(esperado);
  expect(texto).not.toMatch(/null|undefined|\{\{/);
});

test('retenta com a mesma chave sem criar outro texto, inclusive com categoria arquivada', async () => {
  const id = await salvar(dados);
  const primeira = await gerar(id).set('Idempotency-Key', 'teste1').expect(201);
  banco.prepare("UPDATE categorias SET ativa=0 WHERE id='cat-outros'").run();
  const mesma = await gerar(id).set('Idempotency-Key', 'teste1').expect(200);
  expect(mesma.body).toEqual(primeira.body);
  await gerar(id).set('Idempotency-Key', 'outra').expect(409);
  expect(banco.prepare('SELECT COUNT(*) AS n FROM sugestoes_texto').get().n).toBe(1);
});

test('a chave padrão também recupera a mensagem após reabrir a aplicação', async () => {
  const id = await salvar(dados);
  const primeira = await gerar(id).expect(201);
  app = criarApp({ banco });
  const repetida = await gerar(id).expect(200);
  expect(repetida.body).toEqual(primeira.body);
});

test('perder o ônibus não transforma uma falta futura em passada', () => {
  const { texto } = comporTexto({ ...dados, categoria: { nome: 'Aula' },
    situacao: 'Vou faltar à aula porque perdi o ônibus.' });
  expect(texto).toContain('Tive um contratempo com o transporte.');
  expect(texto).toContain('Não vou conseguir ir à aula.');
});

test('usa o passado quando a falta já ocorreu, inclusive no motivo informado', () => {
  const { texto } = comporTexto({ ...dados, categoria: { nome: 'Aula' },
    situacao: 'Ontem faltei à aula.', contexto: 'Problemas com a internet.' });
  expect(texto).toContain('Minha conexão estava instável');
  expect(texto).toContain('não consegui comparecer à aula ontem.');
});

test('autoriza a conta antes da geração e antes de qualquer repetição', async () => {
  const id = await salvar(dados);
  const rota = '/api/pedidos/' + id + '/sugestoes';
  await request(app).post(rota).expect(401);
  const ausente = await gerar('inexistente').expect(404);
  for (const gerarPrimeiro of [false, true]) {
    if (gerarPrimeiro) await gerar(id).expect(201);
    const negada = await request(app).post(rota).set('Authorization', 'Bearer dev:conta-outra')
      .send({ contaId: 'conta-dev' }).expect(404);
    expect(negada.body).toEqual(ausente.body);
  }
});

test('retorna pendências do rascunho ou categoria inativa sem criar texto', async () => {
  const incompleto = await salvar({ titulo: 'Por decidir' });
  const pendente = await gerar(incompleto).expect(422);
  expect(pendente.body.camposFaltantes).toEqual(['situacao', 'categoria', 'destinatario']);
  const id = await salvar(dados);
  banco.prepare("UPDATE categorias SET ativa=0 WHERE id='cat-outros'").run();
  expect((await gerar(id).expect(422)).body.camposFaltantes).toEqual(['categoria']);
  expect(banco.prepare('SELECT COUNT(*) AS n FROM sugestoes_texto').get().n).toBe(0);
});

test('falha de escrita desfaz a sugestão e deixa o mesmo pedido disponível para tentar novamente', async () => {
  const id = await salvar(dados);
  banco.exec("CREATE TRIGGER falha BEFORE UPDATE OF estado ON pedidos BEGIN SELECT RAISE(ABORT, 'teste'); END");
  const registro = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    await gerar(id).expect(500);
    expect(banco.prepare('SELECT COUNT(*) AS n FROM sugestoes_texto').get().n).toBe(0);
    expect(banco.prepare('SELECT estado FROM pedidos WHERE id=?').get(id).estado).toBe('rascunho');
    banco.exec('DROP TRIGGER falha');
    await gerar(id).expect(201);
  } finally {
    registro.mockRestore();
  }
});
