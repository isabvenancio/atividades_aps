const { papeis } = require('./roteiroDeVoz');

function criarPreparoDeMidia(banco, tipo, montarPrevia) {
  const consultar = banco.prepare(`
    SELECT p.situacao, p.contexto, p.destinatario_nome AS destinatarioNome, s.id AS sugestaoId, s.texto, s.modelo
    FROM pedidos p LEFT JOIN sugestoes_texto s ON s.pedido_id = p.id
    WHERE p.conta_id = ? AND p.id = ?
  `);
  return (req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    const pedido = consultar.get(req.contaId, req.params.id);
    if (!pedido) return res.status(404).json({ erro: 'PEDIDO_NAO_ENCONTRADO', mensagem: 'Pedido não encontrado.' });
    const escolha = req.query.papel ?? 'automatico';
    if (!papeis.includes(escolha)) {
      return res.status(400).json({ erro: tipo + '_PAPEL_INVALIDO', mensagem: 'Escolha quem vai enviar o recado.' });
    }
    if (Number(req.get('Content-Length')) > 0 || req.get('Transfer-Encoding')) {
      return res.status(400).json({ erro: tipo + '_CORPO_INVALIDO', mensagem: 'Esta opção usa o pedido salvo. Envie a solicitação sem corpo.' });
    }
    if (!pedido.sugestaoId) return res.status(409).json({ erro: 'SUGESTAO_AUSENTE', mensagem: 'Gere a desculpa em texto primeiro.' });
    res.locals.previa = montarPrevia(pedido, escolha);
    res.locals.sugestaoId = pedido.sugestaoId;
    return next();
  };
}

function enviarPrevia(req, res) {
  return res.json(res.locals.previa);
}

module.exports = { criarPreparoDeMidia, enviarPrevia };
