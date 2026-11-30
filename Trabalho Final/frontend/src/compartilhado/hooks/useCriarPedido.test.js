import { renderHook, act } from '@testing-library/react';
import { useCriarPedido } from './useCriarPedido';
import { pedidoApi } from '../api/pedidoApi';

vi.mock('../api/pedidoApi');

describe('useCriarPedido', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('inicia em estado ocioso', () => {
    const { result } = renderHook(() => useCriarPedido());
    expect(result.current.estado).toBe('ocioso');
    expect(result.current.erros).toBeNull();
    expect(result.current.pedido).toBeNull();
  });

  test('201: sucesso salva o pedido e muda para estado sucesso', async () => {
    const pedidoResposta = {
      id: '123',
      titulo: 'Atraso',
      estado: 'rascunho',
      dadosFaltantesParaGerar: ['situacao', 'categoria', 'destinatario'],
    };
    pedidoApi.criarPedido.mockResolvedValueOnce({
      sucesso: true,
      status: 201,
      pedido: pedidoResposta,
    });

    const { result } = renderHook(() => useCriarPedido());
    let resposta;

    await act(async () => {
      resposta = await result.current.criar({ titulo: 'Atraso' });
    });

    expect(result.current.estado).toBe('sucesso');
    expect(result.current.pedido).toEqual(pedidoResposta);
    expect(result.current.erros).toBeNull();
    expect(resposta).toEqual({ sucesso: true, pedido: pedidoResposta });
  });

  test('400: validação mapeia campos de erro para o formulário', async () => {
    const errosResposta = {
      erro: 'DADOS_INVALIDOS',
      campos: [
        { campo: 'titulo', mensagem: 'Informe um título para o pedido.' },
        { campo: 'destinatario.tipo', mensagem: 'Escolha um tipo de destinatário válido.' },
      ],
    };
    pedidoApi.criarPedido.mockResolvedValueOnce({
      sucesso: false,
      status: 400,
      erro: errosResposta,
    });

    const { result } = renderHook(() => useCriarPedido());
    let resposta;

    await act(async () => {
      resposta = await result.current.criar({ titulo: '', destinatario: { tipo: '' } });
    });

    expect(result.current.estado).toBe('erro');
    expect(result.current.erros).toEqual(errosResposta.campos);
    expect(result.current.pedido).toBeNull();
    expect(resposta).toEqual({ sucesso: false, tipo: 'validacao', campos: errosResposta.campos });
  });

  test('401: sessão inválida pede login', async () => {
    pedidoApi.criarPedido.mockResolvedValueOnce({
      sucesso: false,
      status: 401,
      erro: { erro: 'SESSAO_INVALIDA', mensagem: 'Entre na sua conta para continuar.' },
    });

    const { result } = renderHook(() => useCriarPedido());
    let resposta;

    await act(async () => {
      resposta = await result.current.criar({ titulo: 'Atraso' });
    });

    expect(result.current.estado).toBe('erro');
    expect(result.current.erros).toEqual([
      { campo: 'sessao', mensagem: 'Entre na sua conta para continuar.' },
    ]);
    expect(resposta).toEqual({
      sucesso: false,
      tipo: 'sessao',
      mensagem: 'Entre na sua conta para continuar.',
    });
  });

  test('404: destinatário não encontrado', async () => {
    pedidoApi.criarPedido.mockResolvedValueOnce({
      sucesso: false,
      status: 404,
      erro: { erro: 'DESTINATARIO_NAO_ENCONTRADO', mensagem: 'Destinatário não encontrado.' },
    });

    const { result } = renderHook(() => useCriarPedido());
    let resposta;

    await act(async () => {
      resposta = await result.current.criar({ titulo: 'Atraso', destinatarioId: 'inexistente' });
    });

    expect(result.current.estado).toBe('erro');
    expect(result.current.erros).toEqual([
      { campo: 'destinatarioId', mensagem: 'Destinatário não encontrado.' },
    ]);
    expect(resposta).toEqual({
      sucesso: false,
      tipo: 'destinatario',
      mensagem: 'Destinatário não encontrado.',
    });
  });

  test('500: erro do servidor permite tentar novamente mantendo os dados', async () => {
    pedidoApi.criarPedido.mockResolvedValueOnce({
      sucesso: false,
      status: 500,
      erro: { erro: 'FALHA_AO_SALVAR', mensagem: 'Não foi possível salvar o pedido. Tente novamente.' },
    });

    const { result } = renderHook(() => useCriarPedido());
    let resposta;

    await act(async () => {
      resposta = await result.current.criar({ titulo: 'Atraso' });
    });

    expect(result.current.estado).toBe('erro');
    expect(result.current.erros).toEqual([
      { campo: 'geral', mensagem: 'Não foi possível salvar o pedido. Tente novamente.' },
    ]);
    expect(resposta).toEqual({
      sucesso: false,
      tipo: 'servidor',
      mensagem: 'Não foi possível salvar o pedido. Tente novamente.',
    });
  });

  test('erro de rede trata falha de conexão', async () => {
    pedidoApi.criarPedido.mockRejectedValueOnce(new Error('Network error'));

    const { result } = renderHook(() => useCriarPedido());
    let resposta;

    await act(async () => {
      resposta = await result.current.criar({ titulo: 'Atraso' });
    });

    expect(result.current.estado).toBe('erro');
    expect(result.current.erros).toEqual([
      { campo: 'geral', mensagem: 'Não foi possível conectar ao servidor. Tente novamente.' },
    ]);
    expect(resposta).toEqual({
      sucesso: false,
      tipo: 'rede',
      mensagem: 'Não foi possível conectar ao servidor. Tente novamente.',
    });
  });

  test('limpar reinicia o estado', async () => {
    pedidoApi.criarPedido.mockResolvedValueOnce({
      sucesso: true,
      status: 201,
      pedido: { id: '123', titulo: 'Atraso' },
    });

    const { result } = renderHook(() => useCriarPedido());

    await act(async () => {
      await result.current.criar({ titulo: 'Atraso' });
    });

    expect(result.current.estado).toBe('sucesso');

    act(() => {
      result.current.limpar();
    });

    expect(result.current.estado).toBe('ocioso');
    expect(result.current.erros).toBeNull();
    expect(result.current.pedido).toBeNull();
  });

  test('carregando muda para estado carregando durante a requisição', async () => {
    let resolver;
    const promise = new Promise((resolve) => {
      resolver = resolve;
    });
    pedidoApi.criarPedido.mockReturnValueOnce(promise);

    const { result } = renderHook(() => useCriarPedido());
    let criacao;

    act(() => {
      criacao = result.current.criar({ titulo: 'Atraso' });
    });

    expect(result.current.estado).toBe('carregando');

    await act(async () => {
      resolver({
        sucesso: true,
        status: 201,
        pedido: { id: '123', titulo: 'Atraso' },
      });
      await criacao;
    });

    expect(result.current.estado).toBe('sucesso');
  });
});
