import { pedidoApi } from './pedidoApi';

global.fetch = vi.fn();

describe('pedidoApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('criarPedido', () => {
    test('201: retorna pedido criado', async () => {
      const pedido = {
        id: '123',
        titulo: 'Atraso',
        estado: 'rascunho',
        dadosFaltantesParaGerar: ['situacao', 'categoria', 'destinatario'],
      };
      global.fetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => pedido,
      });

      const resultado = await pedidoApi.criarPedido({ titulo: 'Atraso' });

      expect(resultado).toEqual({ sucesso: true, status: 201, pedido });
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/pedidos',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            Authorization: 'Bearer dev:conta-dev',
          }),
          body: JSON.stringify({ titulo: 'Atraso' }),
        }),
      );
    });

    test('400: retorna erro de validação', async () => {
      const erro = {
        erro: 'DADOS_INVALIDOS',
        campos: [{ campo: 'titulo', mensagem: 'Informe um título para o pedido.' }],
      };
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => erro,
      });

      const resultado = await pedidoApi.criarPedido({ titulo: '' });

      expect(resultado).toEqual({ sucesso: false, status: 400, erro });
    });

    test('401: retorna erro de sessão inválida', async () => {
      const erro = { erro: 'SESSAO_INVALIDA', mensagem: 'Entre na sua conta para continuar.' };
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => erro,
      });

      const resultado = await pedidoApi.criarPedido({ titulo: 'Atraso' });

      expect(resultado).toEqual({ sucesso: false, status: 401, erro });
    });

    test('404: retorna erro de destinatário não encontrado', async () => {
      const erro = { erro: 'DESTINATARIO_NAO_ENCONTRADO', mensagem: 'Destinatário não encontrado.' };
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => erro,
      });

      const resultado = await pedidoApi.criarPedido({ titulo: 'Atraso', destinatarioId: 'inexistente' });

      expect(resultado).toEqual({ sucesso: false, status: 404, erro });
    });

    test('500: retorna erro do servidor', async () => {
      const erro = { erro: 'FALHA_AO_SALVAR', mensagem: 'Não foi possível salvar o pedido. Tente novamente.' };
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => erro,
      });

      const resultado = await pedidoApi.criarPedido({ titulo: 'Atraso' });

      expect(resultado).toEqual({ sucesso: false, status: 500, erro });
    });
  });

  describe('listarCategorias', () => {
    test('200: retorna lista de categorias', async () => {
      const categorias = [
        { id: 'cat-trabalho', nome: 'Trabalho' },
        { id: 'cat-familia', nome: 'Família' },
      ];
      global.fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => categorias,
      });

      const resultado = await pedidoApi.listarCategorias();

      expect(resultado).toEqual({ sucesso: true, status: 200, categorias });
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/categorias',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer dev:conta-dev',
          }),
        }),
      );
    });

    test('401: retorna erro de sessão inválida', async () => {
      const erro = { erro: 'SESSAO_INVALIDA', mensagem: 'Entre na sua conta para continuar.' };
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => erro,
      });

      const resultado = await pedidoApi.listarCategorias();

      expect(resultado).toEqual({ sucesso: false, status: 401, erro });
    });

    test('500: retorna erro do servidor', async () => {
      const erro = { erro: 'FALHA_AO_CONSULTAR', mensagem: 'Erro ao consultar categorias.' };
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => erro,
      });

      const resultado = await pedidoApi.listarCategorias();

      expect(resultado).toEqual({ sucesso: false, status: 500, erro });
    });
  });

  describe('listarDestinatarios', () => {
    test('200: retorna lista de destinatários', async () => {
      const destinatarios = [
        { id: 'dest-rita', nome: 'Rita', tipo: 'superior', proximidade: 'media' },
      ];
      global.fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => destinatarios,
      });

      const resultado = await pedidoApi.listarDestinatarios();

      expect(resultado).toEqual({ sucesso: true, status: 200, destinatarios });
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/destinatarios',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer dev:conta-dev',
          }),
        }),
      );
    });

    test('401: retorna erro de sessão inválida', async () => {
      const erro = { erro: 'SESSAO_INVALIDA', mensagem: 'Entre na sua conta para continuar.' };
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => erro,
      });

      const resultado = await pedidoApi.listarDestinatarios();

      expect(resultado).toEqual({ sucesso: false, status: 401, erro });
    });

    test('500: retorna erro do servidor', async () => {
      const erro = { erro: 'FALHA_AO_CONSULTAR', mensagem: 'Erro ao consultar destinatários.' };
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => erro,
      });

      const resultado = await pedidoApi.listarDestinatarios();

      expect(resultado).toEqual({ sucesso: false, status: 500, erro });
    });
  });
});
