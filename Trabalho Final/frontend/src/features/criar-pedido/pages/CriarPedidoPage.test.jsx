import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import CriarPedidoPage from './CriarPedidoPage';
import { pedidoApi } from '../../../compartilhado/api/pedidoApi';
import { useCriarPedido } from '../../../compartilhado/hooks/useCriarPedido';

vi.mock('../../../compartilhado/api/pedidoApi');
vi.mock('../../../compartilhado/hooks/useCriarPedido');

function renderPagina() {
  return render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><CriarPedidoPage /></MemoryRouter>);
}

describe('CriarPedidoPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('carrega categorias e destinatários ao abrir', async () => {
    const user = userEvent.setup();
    const categorias = [
      { id: 'cat-trabalho', nome: 'Trabalho' },
      { id: 'cat-familia', nome: 'Família' },
    ];
    const destinatarios = [
      { id: 'dest-rita', nome: 'Rita', tipo: 'superior', proximidade: 'media' },
    ];

    pedidoApi.listarCategorias.mockResolvedValueOnce({
      sucesso: true,
      categorias,
    });
    pedidoApi.listarDestinatarios.mockResolvedValueOnce({
      sucesso: true,
      destinatarios,
    });
    useCriarPedido.mockReturnValue({
      estado: 'ocioso',
      erros: null,
      pedido: null,
      criar: vi.fn(),
      limpar: vi.fn(),
    });

    renderPagina();

    await waitFor(() => {
      expect(screen.getByText(/Trabalho/)).toBeInTheDocument();
      expect(screen.getByText(/Família/)).toBeInTheDocument();
    });
    await user.selectOptions(screen.getByLabelText('Destinatário'), 'cadastrado');
    expect(screen.getByText('Rita')).toBeInTheDocument();
  });

  test('mostra RascunhoSalvo após salvar com sucesso', async () => {
    const pedido = {
      id: '123',
      titulo: 'Atraso',
      estado: 'rascunho',
      dadosFaltantesParaGerar: ['situacao', 'categoria'],
    };

    pedidoApi.listarCategorias.mockResolvedValueOnce({
      sucesso: true,
      categorias: [],
    });
    pedidoApi.listarDestinatarios.mockResolvedValueOnce({
      sucesso: true,
      destinatarios: [],
    });
    useCriarPedido.mockReturnValue({
      estado: 'sucesso',
      erros: null,
      pedido,
      criar: vi.fn(),
      limpar: vi.fn(),
    });

    renderPagina();

    await waitFor(() => {
      expect(screen.getByText(/Rascunho salvo/)).toBeInTheDocument();
      expect(screen.getByText(/Situação/)).toBeInTheDocument();
      expect(screen.getByText(/Categoria/)).toBeInTheDocument();
    });
  });

  test('mostra erro ao falhar no carregamento', async () => {
    pedidoApi.listarCategorias.mockResolvedValueOnce({
      sucesso: false,
      status: 500,
    });
    pedidoApi.listarDestinatarios.mockResolvedValueOnce({
      sucesso: true,
      destinatarios: [],
    });
    useCriarPedido.mockReturnValue({
      estado: 'ocioso',
      erros: null,
      pedido: null,
      criar: vi.fn(),
      limpar: vi.fn(),
    });

    renderPagina();

    await waitFor(() => {
      expect(screen.getByText(/Não foi possível carregar as categorias/)).toBeInTheDocument();
    });
  });

  test('integra o formulário com o hook ao enviar', async () => {
    const user = userEvent.setup();
    const mockCriar = vi.fn();

    pedidoApi.listarCategorias.mockResolvedValueOnce({
      sucesso: true,
      categorias: [],
    });
    pedidoApi.listarDestinatarios.mockResolvedValueOnce({
      sucesso: true,
      destinatarios: [],
    });
    useCriarPedido.mockReturnValue({
      estado: 'ocioso',
      erros: null,
      pedido: null,
      criar: mockCriar,
      limpar: vi.fn(),
    });

    renderPagina();

    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Título' })).toBeInTheDocument();
    });

    await user.type(screen.getByRole('textbox', { name: 'Título' }), 'Atraso na reunião');
    await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }));

    expect(mockCriar).toHaveBeenCalledWith(
      expect.objectContaining({
        titulo: 'Atraso na reunião',
      }),
    );
  });

  test('cancela sem chamar a API', async () => {
    const user = userEvent.setup();
    const mockCriar = vi.fn();
    const mockLimpar = vi.fn();

    pedidoApi.listarCategorias.mockResolvedValueOnce({
      sucesso: true,
      categorias: [],
    });
    pedidoApi.listarDestinatarios.mockResolvedValueOnce({
      sucesso: true,
      destinatarios: [],
    });
    useCriarPedido.mockReturnValue({
      estado: 'ocioso',
      erros: null,
      pedido: null,
      criar: mockCriar,
      limpar: mockLimpar,
    });

    renderPagina();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
    });

    await user.type(screen.getByRole('textbox', { name: 'Título' }), 'Atraso');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(mockCriar).not.toHaveBeenCalled();
    expect(mockLimpar).toHaveBeenCalled();
  });
});
