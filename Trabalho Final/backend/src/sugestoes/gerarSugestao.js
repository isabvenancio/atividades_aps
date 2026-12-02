const { randomUUID } = require('node:crypto');
const { Pedido } = require('../pedidos/domain/Pedido');
const { comporTexto } = require('./comporTexto');

function criarRotaGeracao(banco) {
  const procurarPedido = banco.prepare(`
    SELECT p.*, c.ativa AS categoria_ativa
    FROM pedidos p LEFT JOIN categorias c ON c.id = p.categoria_id
    WHERE p.id = ? AND p.conta_id = ?
  `);
  const procurarSugestao = banco.prepare(`
    SELECT id, pedido_id AS pedidoId, texto, 'texto' AS formato, criado_em AS criadoEm, chave_operacao AS chave
    FROM sugestoes_texto WHERE pedido_id = ?
  `);
  const inserir = banco.prepare(`
    INSERT INTO sugestoes_texto (id, pedido_id, chave_operacao, modelo, texto, criado_em)
    VALUES (@id, @pedidoId, @chave, @modelo, @texto, @criadoEm)
  `);
  const marcarGerado = banco.prepare("UPDATE pedidos SET estado = 'com_sugestao' WHERE id = ? AND conta_id = ?");

  const gerar = banco.transaction((contaId, pedidoId, chave) => {
    const linha = procurarPedido.get(pedidoId, contaId);
    if (!linha) return { status: 404, dados: { erro: 'PEDIDO_NAO_ENCONTRADO', mensagem: 'Pedido não encontrado.' } };

    const anterior = procurarSugestao.get(pedidoId);
    if (anterior?.chave === chave) {
      const { id, texto, formato, criadoEm } = anterior;
      return { status: 200, dados: { id, pedidoId, texto, formato, criadoEm } };
    }
    if (linha.estado !== 'rascunho' || anterior) {
      return { status: 409, dados: { erro: 'PEDIDO_JA_GERADO', mensagem: 'Este pedido já tem uma sugestão de texto.' } };
    }

    const pedido = new Pedido({
      id: pedidoId, contaId, titulo: linha.titulo, situacao: linha.situacao, contexto: linha.contexto,
      categoria: linha.categoria_ativa ? { id: linha.categoria_id, nome: linha.categoria_nome } : null,
      destinatario: {
        nome: linha.destinatario_nome, tipo: linha.destinatario_tipo, proximidade: linha.destinatario_proximidade,
      },
    });
    const camposFaltantes = pedido.dadosFaltantesParaGerar;
    if (camposFaltantes.length) {
      return { status: 422, dados: {
        erro: 'PEDIDO_INCOMPLETO',
        mensagem: 'Informe a situação, uma categoria ativa e o destinatário para gerar o texto.',
        camposFaltantes,
      } };
    }
    const { modelo, texto } = comporTexto(pedido);
    const dados = { id: randomUUID(), pedidoId, texto, formato: 'texto', criadoEm: new Date().toISOString() };
    inserir.run({ ...dados, chave, modelo });
    marcarGerado.run(pedidoId, contaId);
    return { status: 201, dados };
  });

  return (req, res) => {
    const chave = req.get('Idempotency-Key') ?? 'primeiro-texto';
    res.set('Cache-Control', 'private, no-store');
    if (!/^[a-zA-Z0-9._:-]{1,128}$/.test(chave)) {
      return res.status(400).json({ erro: 'CHAVE_INVALIDA', mensagem: 'A chave da operação é inválida.' });
    }
    const { status, dados } = gerar.immediate(req.contaId, req.params.id, chave);
    return res.status(status).json(dados);
  };
}

module.exports = { criarRotaGeracao };
