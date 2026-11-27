/**
 * Cliente HTTP para a API de pedidos (UC-013).
 * Contrato: docs/uc-013-especificacao.md, seção 5.
 */

function obterToken() {
  // Sessão provisória: Bearer dev:<contaId>
  // Quando o UC-002 (login) existir, buscar o token da sessão real.
  return 'Bearer dev:conta-dev';
}

export const pedidoApi = {
  async criarPedido(dados) {
    const resposta = await fetch('/api/pedidos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: obterToken(),
      },
      body: JSON.stringify(dados),
    });

    if (!resposta.ok) {
      const corpo = await resposta.json();
      return { sucesso: false, status: resposta.status, erro: corpo };
    }

    const pedido = await resposta.json();
    return { sucesso: true, status: resposta.status, pedido };
  },

  async listarCategorias() {
    const resposta = await fetch('/api/categorias', {
      headers: { Authorization: obterToken() },
    });

    if (!resposta.ok) {
      const corpo = await resposta.json();
      return { sucesso: false, status: resposta.status, erro: corpo };
    }

    const categorias = await resposta.json();
    return { sucesso: true, status: resposta.status, categorias };
  },

  async listarDestinatarios() {
    const resposta = await fetch('/api/destinatarios', {
      headers: { Authorization: obterToken() },
    });

    if (!resposta.ok) {
      const corpo = await resposta.json();
      return { sucesso: false, status: resposta.status, erro: corpo };
    }

    const destinatarios = await resposta.json();
    return { sucesso: true, status: resposta.status, destinatarios };
  },
};
