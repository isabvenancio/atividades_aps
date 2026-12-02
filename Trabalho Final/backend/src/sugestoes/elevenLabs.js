const { readFileSync } = require('node:fs');
const path = require('node:path');
const { parseEnv } = require('node:util');

const vozesPorPapel = {
  parente: 'OZ0L6eISlOejga3XjDFt',
  chefia: 'WQP7cQUF5aAS6Axh5yaa',
  mecanico: 'l7kNoIfnJKPg7779LI2t',
};
const modeloPadrao = 'eleven_flash_v2_5';

class ErroDeAudio extends Error {
  constructor(status, codigo, mensagem) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
  }
}

// Também permite configurar a chave depois que a prévia local já está aberta.
function configuracaoLocal(ambiente = process.env, pasta = path.resolve(__dirname, '../..')) {
  const nomes = ['ELEVENLABS_API_KEY', 'ELEVENLABS_VOICE_ID', 'ELEVENLABS_MODEL_ID'];
  const configuracao = {};
  function completar(fonte) {
    for (const nome of nomes) {
      if (!configuracao[nome] && fonte[nome]?.trim()) configuracao[nome] = fonte[nome].trim();
    }
  }
  completar(ambiente);
  for (const arquivo of ['.env.local', '.env']) {
    if (nomes.every((nome) => configuracao[nome])) break;
    try {
      completar(parseEnv(readFileSync(path.join(pasta, arquivo), 'utf8')));
    } catch (erro) {
      if (erro.code !== 'ENOENT') {
        throw new ErroDeAudio(503, 'AUDIO_CONFIGURACAO', 'Confira o arquivo de configuração do ElevenLabs no servidor local.');
      }
    }
  }
  return configuracao;
}

async function erroDoProvedor(resposta) {
  const detalhes = await resposta.json().catch(() => ({}));
  const codigo = detalhes?.detail?.status ?? detalhes?.detail?.code;
  if (resposta.status === 402 || codigo === 'quota_exceeded') {
    return new ErroDeAudio(503, 'AUDIO_SEM_CREDITOS', 'O ElevenLabs informou que o saldo para gerar áudio é insuficiente.');
  }
  if (resposta.status === 401 || resposta.status === 403) {
    return new ErroDeAudio(503, 'AUDIO_CREDENCIAL', 'Confira a chave do ElevenLabs e a permissão de conversão de texto em fala.');
  }
  if (resposta.status === 429) {
    return new ErroDeAudio(429, 'AUDIO_LIMITE', 'O ElevenLabs recebeu muitas solicitações. Tente novamente em instantes.');
  }
  if ([400, 404, 422].includes(resposta.status)) {
    return new ErroDeAudio(502, 'AUDIO_MODELO_OU_VOZ', 'O ElevenLabs recusou a configuração. Confira o modelo e a voz no servidor local.');
  }
  return new ErroDeAudio(502, 'AUDIO_INDISPONIVEL', 'O ElevenLabs está indisponível. Tente gerar o áudio novamente mais tarde.');
}

async function sintetizarTexto(texto, papel, configuracao = configuracaoLocal(), enviar = fetch) {
  const chave = configuracao.ELEVENLABS_API_KEY;
  if (!chave) {
    throw new ErroDeAudio(503, 'AUDIO_SEM_CHAVE', 'Configure ELEVENLABS_API_KEY em backend/.env.local e tente novamente.');
  }
  const voz = configuracao.ELEVENLABS_VOICE_ID || vozesPorPapel[papel];
  const modelo = configuracao.ELEVENLABS_MODEL_ID || modeloPadrao;
  if (!/^[A-Za-z0-9_-]+$/.test(voz) || !/^[A-Za-z0-9_-]+$/.test(modelo)) {
    throw new ErroDeAudio(503, 'AUDIO_CONFIGURACAO', 'Confira os identificadores da voz e do modelo do ElevenLabs.');
  }
  const url = new URL('https://api.elevenlabs.io/v1/text-to-speech/' + voz);
  url.searchParams.set('output_format', 'mp3_44100_128');
  const corpo = { text: texto, model_id: modelo };
  if (modelo !== 'eleven_multilingual_v2') corpo.language_code = 'pt';
  const signal = AbortSignal.timeout(45000);
  try {
    const resposta = await enviar(url, {
      method: 'POST', redirect: 'error', signal,
      headers: { 'xi-api-key': chave, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify(corpo),
    });
    if (!resposta.ok) throw await erroDoProvedor(resposta);
    if (!/^audio\/(mpeg|mp3)(?:;|$)/i.test(resposta.headers.get('content-type') || '')) {
      await resposta.body?.cancel();
      throw new ErroDeAudio(502, 'AUDIO_INVALIDO', 'O ElevenLabs retornou um formato de áudio inesperado.');
    }
    const mp3 = Buffer.from(await resposta.arrayBuffer());
    if (!mp3.length) throw new ErroDeAudio(502, 'AUDIO_INVALIDO', 'O ElevenLabs retornou um áudio vazio.');
    return mp3;
  } catch (erro) {
    if (erro instanceof ErroDeAudio) throw erro;
    if (signal.aborted || erro.name === 'TimeoutError') {
      throw new ErroDeAudio(504, 'AUDIO_TEMPO_ESGOTADO', 'O ElevenLabs demorou a responder. Tente novamente mais tarde.');
    }
    throw new ErroDeAudio(502, 'AUDIO_CONEXAO', 'Não foi possível receber o áudio do ElevenLabs. Confira a conexão.');
  }
}

module.exports = { sintetizarTexto, ErroDeAudio, configuracaoLocal };
