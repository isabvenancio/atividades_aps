import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { pedidoApi } from '../../../compartilhado/api/pedidoApi';
import { cenarios } from '../cenarios';
import CriarPedidoPage from './CriarPedidoPage';

vi.mock('../../../compartilhado/api/pedidoApi');

function abrir(busca = '') {
  window.history.replaceState({}, '', '/pedidos/novo' + busca);
  render(<BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><CriarPedidoPage /></BrowserRouter>);
}

beforeEach(() => {
  vi.resetAllMocks();
  pedidoApi.listarCategorias.mockResolvedValue({ sucesso: true, categorias: [] });
  pedidoApi.listarDestinatarios.mockResolvedValue({ sucesso: true, destinatarios: [] });
});

test.each(cenarios)('preenche um rascunho de $nome ao abrir o cenário', async ({ id, titulo, situacao }) => {
  abrir('?cenario=' + id);
  expect(await screen.findByRole('textbox', { name: 'Título' })).toHaveValue(titulo);
  expect(screen.getByRole('textbox', { name: 'Situação' })).toHaveValue(situacao);
});

test.each(['', '?cenario=', '?cenario=inexistente'])('abre com os campos vazios para a busca "%s"', async (busca) => {
  abrir(busca);
  expect(await screen.findByRole('textbox', { name: 'Título' })).toHaveValue('');
  expect(screen.getByRole('textbox', { name: 'Situação' })).toHaveValue('');
});

test('envia os campos editados e começa outra desculpa com a URL e o formulário limpos', async () => {
  const user = userEvent.setup();
  abrir('?cenario=aula');
  pedidoApi.criarPedido.mockResolvedValue({
    sucesso: true,
    pedido: { titulo: 'Vou chegar atrasada', dadosFaltantesParaGerar: ['categoria'] },
  });

  const titulo = await screen.findByRole('textbox', { name: 'Título' });
  const situacao = screen.getByRole('textbox', { name: 'Situação' });
  fireEvent.change(titulo, { target: { value: 'Vou chegar atrasada' } });
  fireEvent.change(situacao, { target: { value: 'Quero faltar ao primeiro horário.' } });
  await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }));
  expect(await screen.findByRole('heading', { name: 'Rascunho salvo' })).toHaveFocus();
  expect(pedidoApi.criarPedido).toHaveBeenCalledWith({
    titulo: 'Vou chegar atrasada',
    situacao: 'Quero faltar ao primeiro horário.',
  });

  await user.click(screen.getByRole('button', { name: 'Criar outra desculpa' }));
  expect(window.location.search).toBe('');
  expect(await screen.findByRole('textbox', { name: 'Título' })).toHaveValue('');
  expect(screen.getByRole('textbox', { name: 'Situação' })).toHaveValue('');
});
