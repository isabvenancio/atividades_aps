const { randomUUID } = require('node:crypto');
const { montarCena, descreverParaOModelo } = require('./cenaDaImagem');
const { criarPreparoDeMidia, enviarPrevia } = require('./prepararMidia');
const { gerarImagemZ, ErroImagem } = require('./higgsfield');

function criarRotasImagem(banco, gerarNoProvedor = gerarImagemZ) {
  const chaveSql = 'sugestao_id = @id AND papel = @papel AND cena = @cena';
  const consultar = banco.prepare('SELECT bytes, tipo, job_id, reserva_ate FROM imagens_sugestao WHERE ' + chaveSql);
  const reservar = banco.prepare(`
    INSERT INTO imagens_sugestao (sugestao_id, papel, cena, reserva, reserva_ate)
    VALUES (@id, @papel, @cena, @reserva, @ate)
    ON CONFLICT (sugestao_id, papel, cena) DO UPDATE SET reserva = @reserva, reserva_ate = @ate
  `);
  const vincularJob = banco.prepare('UPDATE imagens_sugestao SET job_id = @jobId WHERE ' + chaveSql + ' AND reserva = @reserva');
  const concluir = banco.prepare('UPDATE imagens_sugestao SET bytes = @bytes, tipo = @tipo, reserva = NULL, reserva_ate = NULL WHERE ' + chaveSql);
  const liberar = banco.prepare('UPDATE imagens_sugestao SET reserva = NULL, reserva_ate = NULL WHERE ' + chaveSql + ' AND reserva = @reserva');
  const descartar = banco.prepare('DELETE FROM imagens_sugestao WHERE ' + chaveSql + ' AND job_id = @jobId AND bytes IS NULL');
  const tarefas = new Map();

  const iniciar = banco.transaction((chave) => {
    const anterior = consultar.get(chave);
    if (anterior?.bytes || anterior?.job_id) return anterior;
    // Até o provedor devolver um ID, uma segunda instância também deve aguardar.
    // O prazo libera a reserva se o processo cair antes de submeter a imagem.
    if (anterior?.reserva_ate > Date.now()) {
      throw new ErroImagem(409, 'IMAGEM_EM_ANDAMENTO', 'A imagem já está sendo preparada. Aguarde um instante e tente novamente.');
    }
    reservar.run({ ...chave, ate: Date.now() + 300000 });
    return null;
  });

  async function obterImagem(chave) {
    const existente = iniciar.immediate(chave);
    if (existente?.bytes) return { bytes: existente.bytes, tipo: existente.tipo, nova: false };
    let jobId = existente?.job_id || null;
    function aoReceberJob(id) {
      if (typeof id !== 'string' || !id.trim()) throw new Error('O provedor retornou um identificador de imagem inválido.');
      if (id === jobId) return;
      if (jobId || !vincularJob.run({ ...chave, jobId: id }).changes) throw new Error('Não foi possível vincular a geração à imagem.');
      jobId = id;
    }
    try {
      const { bytes, tipo } = await gerarNoProvedor({ prompt: descreverParaOModelo(chave.cena), jobId, aoReceberJob });
      if (!Buffer.isBuffer(bytes) || !bytes.length || !['image/jpeg', 'image/png', 'image/webp'].includes(tipo)) {
        throw new ErroImagem(502, 'IMAGEM_INVALIDA', 'O Higgsfield não retornou uma imagem que o navegador possa exibir.');
      }
      concluir.run({ ...chave, bytes, tipo });
      return { bytes, tipo, nova: true };
    } catch (erro) {
      if (jobId && erro.jobEncerrado) descartar.run({ ...chave, jobId });
      else if (jobId || !erro.envioIncerto) liberar.run(chave);
      throw erro;
    }
  }

  async function gerar(req, res, next) {
    const chave = { id: res.locals.sugestaoId, ...res.locals.previa };
    const indice = JSON.stringify([chave.id, chave.papel, chave.cena]);
    let tarefa = tarefas.get(indice);
    const primeira = !tarefa;
    if (primeira) {
      tarefa = obterImagem({ ...chave, reserva: randomUUID() }).finally(() => tarefas.delete(indice));
      tarefas.set(indice, tarefa);
    }
    try {
      const { bytes, tipo, nova } = await tarefa;
      return res.status(nova && primeira ? 201 : 200).type(tipo).set('X-Content-Type-Options', 'nosniff').send(bytes);
    } catch (erro) {
      if (erro instanceof ErroImagem) return res.status(erro.status).json({ erro: erro.codigo, mensagem: erro.message });
      return next(erro);
    }
  }

  return { preparar: criarPreparoDeMidia(banco, 'IMAGEM', montarCena), previa: enviarPrevia, gerar };
}

module.exports = { criarRotasImagem };
