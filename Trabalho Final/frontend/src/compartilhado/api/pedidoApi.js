/**
 * Cliente HTTP para a API de pedidos (UC-013).
 * Contrato: docs/uc-013-especificacao.md, seção 5.
 */

function obterToken() {
  // Sessão provisória: Bearer dev:<contaId>
  // Quando o UC-002 (login) existir, buscar o token da sessão real.
  return 'Bearer dev:conta-dev';
}

function rotaDaMidia(pedidoId, recurso, papel) {
  return '/api/pedidos/' + encodeURIComponent(pedidoId) + '/sugestoes/' + recurso + '?papel=' + encodeURIComponent(papel);
}

export const pedidoApi = {
  async obterRoteiro(pedidoId, papel, signal) {
    const resposta = await fetch(rotaDaMidia(pedidoId, 'audio/roteiro', papel), {
      headers: { Authorization: obterToken() },
      signal,
    });
    const corpo = await resposta.json();
    return resposta.ok
      ? { sucesso: true, roteiro: corpo }
      : { sucesso: false, status: resposta.status, erro: corpo };
  },

  async gerarAudio(pedidoId, papel, signal) {
    const resposta = await fetch(rotaDaMidia(pedidoId, 'audio', papel), {
      method: 'POST',
      headers: { Authorization: obterToken(), Accept: 'audio/mpeg, application/json' },
      signal,
    });
    if (!resposta.ok) {
      return { sucesso: false, status: resposta.status, erro: await resposta.json() };
    }
    const audio = await resposta.blob();
    if (!audio.size || !audio.type.startsWith('audio/')) {
      throw new Error('O servidor não retornou um áudio válido.');
    }
    return { sucesso: true, audio };
  },

  async obterCena(pedidoId, papel, signal) {
    const resposta = await fetch(rotaDaMidia(pedidoId, 'imagem/cena', papel), {
      headers: { Authorization: obterToken() }, signal,
    });
    const corpo = await resposta.json();
    return resposta.ok ? { sucesso: true, previa: corpo } : { sucesso: false, status: resposta.status, erro: corpo };
  },

  async gerarImagem(pedidoId, papel, signal) {
    const resposta = await fetch(rotaDaMidia(pedidoId, 'imagem', papel), {
      method: 'POST',
      headers: { Authorization: obterToken(), Accept: 'image/png, image/jpeg, image/webp, application/json' },
      signal,
    });
    if (!resposta.ok) return { sucesso: false, status: resposta.status, erro: await resposta.json() };
    const imagem = await resposta.blob();
    if (!imagem.size || !['image/jpeg', 'image/png', 'image/webp'].includes(imagem.type)) {
      throw new Error('O servidor não retornou uma imagem válida.');
    }
    return { sucesso: true, imagem };
  },

  async gerarSugestao(pedidoId) {
    const resposta = await fetch('/api/pedidos/' + encodeURIComponent(pedidoId) + '/sugestoes', {
      method: 'POST',
      headers: { Authorization: obterToken() },
    });
    const corpo = await resposta.json();
    return resposta.ok
      ? { sucesso: true, sugestao: corpo }
      : { sucesso: false, status: resposta.status, erro: corpo };
  },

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
