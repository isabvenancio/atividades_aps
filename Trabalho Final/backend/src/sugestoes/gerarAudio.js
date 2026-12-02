const { sintetizarTexto, ErroDeAudio } = require('./elevenLabs');
const { montarRoteiro } = require('./roteiroDeVoz');
const { criarPreparoDeMidia, enviarPrevia } = require('./prepararMidia');

function criarRotasAudio(banco, sintetizar = sintetizarTexto) {
  const recuperar = banco.prepare('SELECT mp3 FROM recados_audio WHERE sugestao_id=? AND papel=? AND roteiro=?');
  const salvar = banco.prepare('INSERT INTO recados_audio (sugestao_id, papel, roteiro, mp3) VALUES (?, ?, ?, ?)');
  const emAndamento = new Map();

  async function sintetizarESalvar(id, papel, texto) {
    const mp3 = await sintetizar(texto, papel);
    salvar.run(id, papel, texto, mp3);
    return mp3;
  }

  async function gerar(req, res, next) {
    const id = res.locals.sugestaoId;
    const { papel, texto } = res.locals.previa;
    try {
      const audio = recuperar.get(id, papel, texto);
      if (audio) return res.type('audio/mpeg').send(audio.mp3);
      const chave = JSON.stringify([id, papel, texto]);
      let tarefa = emAndamento.get(chave);
      const primeira = !tarefa;
      if (primeira) {
        tarefa = sintetizarESalvar(id, papel, texto).finally(() => emAndamento.delete(chave));
        emAndamento.set(chave, tarefa);
      }
      const mp3 = await tarefa;
      return res.status(primeira ? 201 : 200).type('audio/mpeg').send(mp3);
    } catch (erro) {
      if (erro instanceof ErroDeAudio) return res.status(erro.status).json({ erro: erro.codigo, mensagem: erro.message });
      return next(erro);
    }
  }
  return { preparar: criarPreparoDeMidia(banco, 'AUDIO', montarRoteiro), previa: enviarPrevia, gerar };
}

module.exports = { criarRotasAudio };
