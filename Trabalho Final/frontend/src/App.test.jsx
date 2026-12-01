import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';

describe('App', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('mostra o nome do aplicativo no cabeçalho e a página inicial no conteúdo', () => {
    render(<App />);

    expect(within(screen.getByRole('banner')).getByText('VazaApp')).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getByRole('heading', { level: 1 })).toHaveTextContent(
      'Peça desculpas do jeito certo.',
    );
  });

  test('o primeiro Tab leva ao link que pula para o conteúdo principal (RNF-003)', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.tab();
    const pular = screen.getByRole('link', { name: 'Pular para o conteúdo' });
    expect(pular).toHaveFocus();
    expect(pular).toHaveAttribute('href', '#conteudo');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'conteudo');
  });

  test('o rodapé identifica a disciplina e os integrantes', () => {
    render(<App />);

    const rodape = screen.getByRole('contentinfo');
    expect(rodape).toHaveTextContent('Análise e Projeto de Software');
    expect(rodape).toHaveTextContent('Prof. Dr. João Choma');
    for (const nome of ['Isabella', 'Carolina', 'Matheus', 'Gabriela']) {
      expect(rodape).toHaveTextContent(nome);
    }
  });

  test('abre a criação pela página inicial e salva um rascunho com título', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (url, options) => {
      if (url === '/api/pedidos' && options.method === 'POST') {
        return {
          ok: true, status: 201,
          json: async () => ({ titulo: 'Atraso', dadosFaltantesParaGerar: ['situacao', 'categoria', 'destinatario'] }),
        };
      }
      return { ok: true, status: 200, json: async () => [] };
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);

    await user.click(screen.getByRole('link', { name: 'Criar pedido de desculpa' }));
    expect(window.location.pathname).toBe('/pedidos/novo');
    await user.type(await screen.findByRole('textbox', { name: 'Título' }), 'Atraso');
    await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }));

    expect(await screen.findByRole('heading', { name: 'Rascunho salvo' })).toBeInTheDocument();
    expect(screen.getByText('Situação')).toBeInTheDocument();
    expect(screen.getByText('Categoria')).toBeInTheDocument();
    expect(screen.getByText('Destinatário')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/pedidos', expect.objectContaining({
      method: 'POST',
      body: expect.stringContaining('"titulo":"Atraso"'),
    }));
  });

  test('abre a rota diretamente e cancela sem enviar o pedido', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200, json: async () => [] }));
    vi.stubGlobal('fetch', fetchMock);
    window.history.replaceState({}, '', '/pedidos/novo');
    render(<App />);

    await user.type(await screen.findByRole('textbox', { name: 'Título' }), 'Atraso');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(window.location.pathname).toBe('/');
    expect(screen.getByRole('heading', { name: 'Peça desculpas do jeito certo.' })).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => url === '/api/pedidos')).toBe(false);
  });

  test('informa falha ao salvar e mantém os dados para tentar novamente', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (url === '/api/pedidos') {
        return { ok: false, status: 500, json: async () => ({ erro: 'FALHA_AO_SALVAR' }) };
      }
      return { ok: true, status: 200, json: async () => [] };
    }));
    window.history.replaceState({}, '', '/pedidos/novo');
    render(<App />);

    await user.type(await screen.findByRole('textbox', { name: 'Título' }), 'Atraso');
    await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível salvar o pedido. Tente novamente.');
    expect(screen.getByRole('textbox', { name: 'Título' })).toHaveValue('Atraso');
    expect(screen.getByRole('button', { name: 'Salvar rascunho' })).toBeEnabled();
  });

  test('informa sessão inválida quando a consulta de destinatários retorna 401', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => url === '/api/destinatarios'
      ? { ok: false, status: 401, json: async () => ({ erro: 'SESSAO_INVALIDA' }) }
      : { ok: true, status: 200, json: async () => [] }));
    window.history.replaceState({}, '', '/pedidos/novo');
    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Entre na sua conta para continuar.');
    expect(screen.queryByRole('button', { name: 'Salvar rascunho' })).not.toBeInTheDocument();
  });
});
