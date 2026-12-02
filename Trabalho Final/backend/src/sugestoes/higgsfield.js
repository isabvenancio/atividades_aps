const { execFile } = require('node:child_process');
const path = require('node:path');
const { promisify } = require('node:util');
const { setTimeout: esperar } = require('node:timers/promises');

const exec = promisify(execFile);
const limiteBytes = 16 * 1024 * 1024;
const idValido = /^[a-z\d][a-z\d_-]{6,100}$/i;

class ErroImagem extends Error {
  constructor(status, codigo, mensagem) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
  }
}

async function executarCli(argumentos) {
  let saida;
  try {
    const pasta = path.dirname(require.resolve('@higgsfield/cli/package.json'));
    const bin = path.join(pasta, 'vendor', process.platform === 'win32' ? 'hf.exe' : 'hf');
    ({ stdout: saida } = await exec(bin, [...argumentos, '--json', '--no-color'], {
      windowsHide: true, timeout: 35000, maxBuffer: 2 * 1024 * 1024,
    }));
  } catch (erro) {
    const detalhe = String(erro.stderr || '').toLowerCase();
    if (/insufficient|out of credits|not enough credits/.test(detalhe)) {
      throw new ErroImagem(402, 'IMAGEM_SEM_CREDITOS', 'O saldo do Higgsfield é insuficiente para gerar a imagem.');
    }
    if (/no workspace selected/.test(detalhe)) {
      throw new ErroImagem(503, 'IMAGEM_SEM_WORKSPACE', 'Selecione o workspace do Higgsfield no servidor local.');
    }
    if (/auth login|unauthenticated|unauthorized|not logged in|not authenticated|token expired/.test(detalhe)) {
      throw new ErroImagem(503, 'IMAGEM_SEM_SESSAO', 'Conecte sua conta do Higgsfield no servidor local e tente novamente.');
    }
    if (erro.code === 'MODULE_NOT_FOUND' || erro.code === 'ENOENT') {
      throw new ErroImagem(503, 'IMAGEM_SEM_CLI', 'Instale as dependências do backend para conectar o Higgsfield.');
    }
    throw new ErroImagem(502, 'IMAGEM_PROVEDOR', 'Não foi possível consultar o Higgsfield. Tente novamente em instantes.');
  }
  try {
    return JSON.parse(saida);
  } catch {
    throw new ErroImagem(502, 'IMAGEM_RESPOSTA', 'O Higgsfield retornou uma resposta inesperada.');
  }
}

function identificarFormato(bytes) {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'image/png';
  if (bytes.length >= 3 && bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) return 'image/jpeg';
  if (bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  throw new ErroImagem(502, 'IMAGEM_FORMATO', 'O Higgsfield retornou um arquivo de imagem em formato inesperado.');
}

async function baixarImagem(endereco) {
  const url = URL.canParse(endereco) && new URL(endereco);
  if (!url || url.protocol !== 'https:' || url.username || url.password) {
    throw new ErroImagem(502, 'IMAGEM_URL', 'O endereço da imagem retornada pelo Higgsfield é inválido.');
  }
  try {
    const resposta = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) });
    if (!resposta.ok || !resposta.body) throw new Error();
    const partes = [];
    let tamanho = 0;
    for await (const parte of resposta.body) {
      tamanho += parte.byteLength;
      if (tamanho > limiteBytes) throw new ErroImagem(502, 'IMAGEM_TAMANHO', 'A imagem recebida excedeu o limite de tamanho.');
      partes.push(parte);
    }
    const bytes = Buffer.concat(partes, tamanho);
    return { bytes, tipo: identificarFormato(bytes) };
  } catch (erro) {
    if (erro instanceof ErroImagem) throw erro;
    throw new ErroImagem(502, 'IMAGEM_DOWNLOAD', 'A imagem ficou pendente. Tente carregar o resultado novamente.');
  }
}

async function gerarImagemZ({ prompt, jobId, aoReceberJob }, {
  cli = executarCli, baixar = baixarImagem, aguardar = esperar,
} = {}) {
  if (!jobId) {
    try {
      const ids = await cli(['generate', 'create', 'z_image', '--prompt', prompt, '--aspect_ratio', '4:3']);
      if (!Array.isArray(ids) || ids.length !== 1 || typeof ids[0] !== 'string' || !idValido.test(ids[0])) {
        throw new ErroImagem(502, 'IMAGEM_SEM_ID', 'O Higgsfield não confirmou o identificador da imagem.');
      }
      jobId = ids[0];
      aoReceberJob(jobId);
    } catch (erro) {
      if (['IMAGEM_PROVEDOR', 'IMAGEM_RESPOSTA', 'IMAGEM_SEM_ID'].includes(erro.codigo)) {
        erro.envioIncerto = true;
        erro.message = 'O Higgsfield não confirmou o envio. Aguarde alguns minutos antes de tentar de novo.';
      }
      throw erro;
    }
  }
  for (let tentativa = 0; tentativa < 25; tentativa++) {
    if (tentativa) await aguardar(3000);
    const resposta = await cli(['generate', 'get', jobId]);
    const job = Array.isArray(resposta) ? resposta.find((item) => item.id === jobId) : resposta;
    if (job?.id !== jobId || (job.job_type && job.job_type !== 'z_image')) {
      throw new ErroImagem(502, 'IMAGEM_JOB_INVALIDO', 'Não foi possível localizar essa geração no Higgsfield.');
    }
    if (job.status === 'completed') return baixar(job.result_url);
    if (['failed', 'error', 'cancelled', 'canceled', 'nsfw', 'moderated'].includes(job.status)) {
      const erro = new ErroImagem(502, 'IMAGEM_FALHOU', 'O Higgsfield encerrou esta geração sem imagem. Você pode iniciar outra tentativa.');
      erro.jobEncerrado = true;
      throw erro;
    }
  }
  throw new ErroImagem(503, 'IMAGEM_PROCESSANDO', 'O Higgsfield ainda está preparando a imagem. Tente novamente para acompanhar a mesma geração.');
}

module.exports = { gerarImagemZ, ErroImagem };
