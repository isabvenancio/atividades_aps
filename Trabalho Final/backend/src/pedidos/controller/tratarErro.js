const {
  DadosInvalidosError,
  SessaoInvalidaError,
  DestinatarioNaoEncontradoError,
} = require('../domain/erros');

function tratarErro(erro, req, res, next) {
  if (res.headersSent) return next(erro);

  if (erro instanceof SessaoInvalidaError) {
    return res.status(401).json({ erro: 'SESSAO_INVALIDA', mensagem: 'Entre na sua conta para continuar.' });
  }
  if (erro instanceof DestinatarioNaoEncontradoError) {
    return res.status(404).json({ erro: 'DESTINATARIO_NAO_ENCONTRADO', mensagem: 'Destinatário não encontrado.' });
  }
  if (erro.type === 'entity.parse.failed' || erro.type === 'entity.too.large') {
    erro = new DadosInvalidosError([{ campo: 'corpo', mensagem: 'Envie um objeto JSON válido dentro do limite de tamanho.' }]);
  }
  if (erro instanceof DadosInvalidosError) {
    return res.status(400).json({
      erro: 'DADOS_INVALIDOS',
      mensagem: 'Corrija os campos indicados e tente novamente.',
      campos: erro.campos,
    });
  }
  // Falha inesperada (E2): registra para a equipe investigar, mas não expõe detalhes na resposta.
  console.error(`[${req.method} ${req.originalUrl}] Erro não tratado:`, erro);

  if (req.method === 'GET') {
    return res.status(500).json({
      erro: 'FALHA_AO_CONSULTAR',
      mensagem: 'Não foi possível carregar os dados. Tente novamente.',
    });
  }
  if (req.route?.path === '/api/pedidos/:id/sugestoes') {
    return res.status(500).json({
      erro: 'FALHA_AO_GERAR',
      mensagem: 'Não foi possível gerar o texto. Seu rascunho está salvo. Tente novamente.',
    });
  }
  if (req.route?.path === '/api/pedidos/:id/sugestoes/audio') {
    return res.status(500).json({ erro: 'AUDIO_FALHA', mensagem: 'Não foi possível preparar o áudio. O texto continua salvo.' });
  }
  if (req.route?.path === '/api/pedidos/:id/sugestoes/imagem') {
    return res.status(500).json({ erro: 'IMAGEM_FALHA', mensagem: 'Não foi possível preparar a imagem. O texto continua salvo.' });
  }
  return res.status(500).json({
    erro: 'FALHA_AO_SALVAR',
    mensagem: 'Não foi possível salvar o pedido. Tente novamente.',
  });
}

module.exports = { tratarErro };
