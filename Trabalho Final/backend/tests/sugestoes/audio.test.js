const request = require('supertest');
const { mkdtempSync, rmSync, rmdirSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { criarApp } = require('../../src/app');
const { abrirBanco } = require('../../src/pedidos/repository/banco');
const { popularBanco } = require('../../src/pedidos/repository/seed');
const { sintetizarTexto, configuracaoLocal } = require('../../src/sugestoes/elevenLabs');
const { comporTexto } = require('../../src/sugestoes/comporTexto');
const { montarRoteiro } = require('../../src/sugestoes/roteiroDeVoz');

const conta = 'Bearer dev:conta-dev';
const mp3 = Buffer.from('ID3-fixture-local');

describe('áudio da sugestão', () => {
  let banco, app, sintetizarAudio, pedidoId;
  beforeEach(async () => {
    banco = abrirBanco(':memory:');
    popularBanco(banco);
    sintetizarAudio = jest.fn().mockResolvedValue(mp3);
    app = criarApp({ banco, sintetizarAudio });
    const { body } = await request(app).post('/api/pedidos').set('Authorization', conta).send({
      titulo: 'Aula', situacao: 'Quero faltar à aula de desenho.', destinatarioId: 'dest-rita', categoriaId: 'cat-aula',
    }).expect(201);
    pedidoId = body.id;
  });
  afterEach(() => banco.close());

  function endpoint() { return '/api/pedidos/' + pedidoId + '/sugestoes'; }
  function audio(papel = 'automatico') { return request(app).post(endpoint() + '/audio').query({ papel }).set('Authorization', conta); }
  function previa(papel = 'automatico') { return request(app).get(endpoint() + '/audio/roteiro').query({ papel }).set('Authorization', conta); }
  function gerarTexto() { return request(app).post(endpoint()).set('Authorization', conta).expect(201); }

  test('sintetiza só o recado exibido e recupera os mesmos bytes depois de reabrir a aplicação', async () => {
    const { body } = await gerarTexto();
    const { body: roteiro } = await previa().expect(200);
    expect(roteiro.papel).toBe('parente');
    expect(roteiro.texto).not.toBe(body.texto);
    expect(roteiro.texto).not.toMatch(/Rita|faltar|desenho/);
    expect(sintetizarAudio).not.toHaveBeenCalled();
    const primeira = await audio().expect(201).expect('Content-Type', /audio\/mpeg/);
    expect(sintetizarAudio.mock.calls).toEqual([[roteiro.texto, roteiro.papel]]);
    expect(primeira.headers['cache-control']).toMatch(/no-store/);
    expect(banco.prepare('SELECT mp3 FROM recados_audio WHERE sugestao_id=? AND papel=? AND roteiro=?').get(body.id, roteiro.papel, roteiro.texto).mp3).toEqual(mp3);
    app = criarApp({ banco, sintetizarAudio });
    const repetida = await audio('parente').expect(200);
    expect(repetida.headers['content-length']).toBe(String(mp3.length));
    expect(sintetizarAudio).toHaveBeenCalledTimes(1);
  });

  test('isola o cache por roteiro e papel, inclusive em bancos com áudio da versão anterior', async () => {
    const { body } = await gerarTexto();
    banco.exec('CREATE TABLE audios_sugestao (sugestao_id TEXT PRIMARY KEY, mp3 BLOB NOT NULL)');
    banco.prepare('INSERT INTO audios_sugestao VALUES (?, ?)').run(body.id, Buffer.from('narrador antigo'));
    banco.prepare('INSERT INTO recados_audio VALUES (?, ?, ?, ?)').run(body.id, 'chefia', 'Roteiro antigo', mp3);
    for (const papel of ['chefia', 'mecanico']) {
      const { body: roteiro } = await previa(papel).expect(200);
      expect(roteiro.papel).toBe(papel);
      await audio(papel).expect(201);
      expect(sintetizarAudio).toHaveBeenLastCalledWith(roteiro.texto, papel);
      await audio(papel).expect(200);
    }
    expect(sintetizarAudio).toHaveBeenCalledTimes(2);
    expect(banco.prepare('SELECT COUNT(*) AS n FROM audios_sugestao').get().n).toBe(1);
  });

  test('compartilha a chamada ao ElevenLabs em solicitações simultâneas', async () => {
    await gerarTexto();
    sintetizarAudio.mockImplementation(() => new Promise((resolve) => setTimeout(resolve, 40, mp3)));
    const respostas = await Promise.all([audio(), audio(), audio()]);
    expect(respostas.map((r) => r.status).sort()).toEqual([200, 200, 201]);
    expect(sintetizarAudio).toHaveBeenCalledTimes(1);
  });

  test('não aceita texto fornecido nem permite converter rascunho', async () => {
    await audio().expect(409);
    await previa().expect(409);
    await gerarTexto();
    await previa('Rita').expect(400);
    await audio('Rita').expect(400);
    await audio().send({ texto: 'Texto que veio do cliente' }).expect(400);
    expect(sintetizarAudio).not.toHaveBeenCalled();
  });

  test('aplica a mesma autorização ao gerar e ao recuperar a gravação', async () => {
    await gerarTexto();
    const rota = endpoint() + '/audio';
    await request(app).post(rota).expect(401);
    await request(app).get(rota + '/roteiro').expect(401);
    await request(app).get(rota + '/roteiro').set('Authorization', 'Bearer dev:outra').expect(404);
    const outraConta = () => request(app).post(rota).set('Authorization', 'Bearer dev:outra').expect(404);
    await outraConta();
    expect(sintetizarAudio).not.toHaveBeenCalled();
    await audio().expect(201);
    await outraConta();
    expect(sintetizarAudio).toHaveBeenCalledTimes(1);
  });

  test('falta de chave mantém a sugestão intacta e permite tentar de novo', async () => {
    const { body } = await gerarTexto();
    sintetizarAudio.mockImplementationOnce((texto, papel) => sintetizarTexto(texto, papel, {}, jest.fn()));
    const falha = await audio().expect(503);
    expect(falha.body.erro).toBe('AUDIO_SEM_CHAVE');
    expect(banco.prepare('SELECT count(*) AS n FROM recados_audio').get().n).toBe(0);
    expect(banco.prepare('SELECT texto FROM sugestoes_texto WHERE id=?').get(body.id).texto).toBe(body.texto);
    await audio().expect(201);
  });
});

describe('roteiro falado ao usuário', () => {
  function sugerir(situacao, contexto, papel = 'automatico') {
    const nome = 'Dra. Família Silva';
    const sugestao = comporTexto({ titulo: 'Compromisso', situacao, contexto, categoria: { nome: 'Outros' },
      destinatario: { nome, tipo: 'superior', proximidade: 'baixa' } });
    return montarRoteiro({ situacao, contexto, ...sugestao, destinatarioNome: nome }, papel);
  }

  test.each([
    ['Quero sair mais cedo do jantar porque minha chefe me chamou para cobrir o plantão.', '', 'chefia', /turno ficou sem cobertura agora/],
    ['Vou faltar ao serviço.', 'Minha mãe pediu ajuda em casa.', 'parente', /preciso que você venha/i],
    ['Vou faltar à aula.', 'O carro deu problema.', 'mecanico', /seu carro/],
    ['Quero faltar ao trabalho.', '', 'parente', /você/],
    ['Não vou à aula de amanhã.', 'O ônibus atrasou.', 'parente', /te busque/],
    ['Eu me atrasei na reunião ontem.', 'Problemas com o carro.', 'mecanico', /liguei naquele horário/i],
    ['Quero faltar à aula.', 'Preciso acompanhar o conserto.', 'parente', /receber/],
  ])('%s %s', (situacao, contexto, papel, trechos) => {
    const roteiro = sugerir(situacao, contexto);
    expect(roteiro.papel).toBe(papel);
    expect(roteiro.texto).toMatch(trechos);
    expect(roteiro.texto).not.toMatch(/Dra\.|Silva|Quero faltar/);
  });

  test('a seleção pode mudar a origem da fala, com mensagem consistente com o mesmo motivo', () => {
    const recado = sugerir('Preciso sair mais cedo da reunião.', 'O carro quebrou.', 'parente');
    expect(recado.texto).toMatch(/oficina ligou aqui/);
    const chefia = sugerir('Preciso sair mais cedo da reunião.', 'O carro quebrou.', 'chefia');
    expect(chefia.texto).toMatch(/problema no trajeto/);
    expect(chefia.texto).not.toBe(recado.texto);
  });
});

describe('ElevenLabs', () => {
  const configuracao = { ELEVENLABS_API_KEY: 'chave-simulada' };

  test('usa o endpoint oficial com MP3, o modelo Flash e uma cópia exata da mensagem', async () => {
    const chamada = jest.fn().mockResolvedValue(new Response(mp3, { headers: { 'content-type': 'audio/mpeg' } }));
    const texto = 'Oi, Bia!\nNão vou conseguir ir ao jantar.';
    const audio = await sintetizarTexto(texto, 'parente', configuracao, chamada);
    expect(audio).toEqual(mp3);
    const [url, opcoes] = chamada.mock.calls[0];
    expect(url.toString()).toBe('https://api.elevenlabs.io/v1/text-to-speech/OZ0L6eISlOejga3XjDFt?output_format=mp3_44100_128');
    expect(opcoes.headers['xi-api-key']).toBe('chave-simulada');
    expect(JSON.parse(opcoes.body)).toEqual({ text: texto, model_id: 'eleven_flash_v2_5', language_code: 'pt' });
  });

  test('usa voz e modelo configurados e respeita a restrição de idioma do Multilingual v2', async () => {
    const chamada = jest.fn().mockResolvedValue(new Response(mp3, { headers: { 'content-type': 'audio/mpeg' } }));
    await sintetizarTexto('Hoje não consigo.', 'chefia', { ...configuracao, ELEVENLABS_VOICE_ID: 'minha-voz',
      ELEVENLABS_MODEL_ID: 'eleven_multilingual_v2' }, chamada);
    const [url, opcoes] = chamada.mock.calls[0];
    expect(url.pathname).toBe('/v1/text-to-speech/minha-voz');
    expect(JSON.parse(opcoes.body)).toEqual({ text: 'Hoje não consigo.', model_id: 'eleven_multilingual_v2' });
  });

  test.each([['chefia', 'WQP7cQUF5aAS6Axh5yaa'], ['mecanico', 'l7kNoIfnJKPg7779LI2t']])('usa a voz do papel %s', async (papel, voz) => {
    const chamada = jest.fn().mockResolvedValue(new Response(mp3, { headers: { 'content-type': 'audio/mpeg' } }));
    await sintetizarTexto('Consegue falar comigo?', papel, configuracao, chamada);
    expect(chamada.mock.calls[0][0].pathname).toBe('/v1/text-to-speech/' + voz);
  });

  test.each([
    [401, 'invalid_api_key', 'AUDIO_CREDENCIAL'], [401, 'quota_exceeded', 'AUDIO_SEM_CREDITOS'],
    [429, 'too_many_concurrent_requests', 'AUDIO_LIMITE'], [503, 'service_unavailable', 'AUDIO_INDISPONIVEL'],
  ])('preserva a privacidade no erro do provedor %s/%s', async (status, detalhe, codigo) => {
    const resposta = Response.json({ detail: { status: detalhe, message: 'informação privada' } }, { status });
    const chamada = jest.fn().mockResolvedValue(resposta);
    await expect(sintetizarTexto('Mensagem', 'chefia', configuracao, chamada)).rejects.toMatchObject({
      codigo, message: expect.not.stringContaining('informação privada'),
    });
    expect(chamada).toHaveBeenCalledTimes(1);
  });

  test('recusa resposta vazia ou em formato inesperado sem salvar', async () => {
    for (const resposta of [new Response('', { headers: { 'content-type': 'audio/mpeg' } }), Response.json({})]) {
      await expect(sintetizarTexto('Texto', 'parente', configuracao, async () => resposta)).rejects.toMatchObject({ codigo: 'AUDIO_INVALIDO' });
    }
  });

  test('vê a configuração criada depois e prioriza ambiente, .env.local e .env', () => {
    const pasta = mkdtempSync(path.join(tmpdir(), 'vaza-audio-'));
    try {
      expect(configuracaoLocal({}, pasta)).toEqual({});
      writeFileSync(path.join(pasta, '.env'), 'ELEVENLABS_API_KEY=arquivo\nELEVENLABS_VOICE_ID=original\nELEVENLABS_MODEL_ID=flash');
      writeFileSync(path.join(pasta, '.env.local'), 'ELEVENLABS_API_KEY=local\nELEVENLABS_VOICE_ID=nova');
      expect(configuracaoLocal({ ELEVENLABS_VOICE_ID: 'ambiente' }, pasta)).toEqual({
        ELEVENLABS_API_KEY: 'local', ELEVENLABS_VOICE_ID: 'ambiente', ELEVENLABS_MODEL_ID: 'flash',
      });
    } finally {
      rmSync(path.join(pasta, '.env.local'), { force: true });
      rmSync(path.join(pasta, '.env'), { force: true });
      rmdirSync(pasta);
    }
  });
});
