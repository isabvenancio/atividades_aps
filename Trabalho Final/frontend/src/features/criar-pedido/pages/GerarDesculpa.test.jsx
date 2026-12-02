import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import CriarPedidoPage from './CriarPedidoPage';
import { pedidoApi } from '../../../compartilhado/api/pedidoApi';

vi.mock('../../../compartilhado/api/pedidoApi');

const sugestao = 'Oi, Rita! Vou precisar remarcar nossa reunião de hoje. Posso ligar amanhã?';
const situacao = 'Quero remarcar nossa reunião de hoje';

function abrir(busca = '') {
  render(<MemoryRouter initialEntries={['/pedidos/novo' + busca]}
    future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><CriarPedidoPage /></MemoryRouter>);
}

beforeEach(() => {
  vi.resetAllMocks();
  pedidoApi.listarCategorias.mockResolvedValue({ sucesso: true, categorias: [
    { id: 'cat-outros', nome: 'Outros' }, { id: 'cat-aula', nome: 'Aula' },
  ] });
  pedidoApi.listarDestinatarios.mockResolvedValue({ sucesso: true, destinatarios: [{ id: 'dest-rita', nome: 'Rita' }] });
  pedidoApi.criarPedido.mockResolvedValue({ sucesso: true, pedido: { id: 'pedido-1', dadosFaltantesParaGerar: [] } });
  pedidoApi.gerarSugestao.mockResolvedValue({ sucesso: true, sugestao: { texto: sugestao } });
  pedidoApi.obterRoteiro.mockResolvedValue({ sucesso: true,
    roteiro: { papel: 'chefia', texto: 'Preciso que você me ajude com a reunião agora.' } });
  pedidoApi.obterCena.mockResolvedValue({ sucesso: true, previa: { papel: 'chefia', cena: 'Uma sala de reunião.' } });
});

async function preencher(usuario) {
  fireEvent.change(await screen.findByLabelText('Situação'), { target: { value: situacao } });
  await usuario.selectOptions(screen.getByLabelText('Destinatário'), 'cadastrado');
  await usuario.selectOptions(screen.getByLabelText('Destinatário cadastrado'), 'dest-rita');
}

test('gera pela situação e destinatário, sugere título e categoria e copia o texto retornado', async () => {
  const usuario = userEvent.setup();
  abrir();
  await preencher(usuario);
  await usuario.click(screen.getByRole('button', { name: 'Gerar desculpa' }));
  expect(await screen.findByRole('heading', { name: 'Sua desculpa' })).toHaveFocus();
  expect(screen.getByText(sugestao)).toBeVisible();
  expect(await screen.findByRole('button', { name: 'Gerar áudio' })).toBeEnabled();
  expect(pedidoApi.gerarAudio).not.toHaveBeenCalled();
  expect(pedidoApi.criarPedido).toHaveBeenCalledWith({ titulo: situacao, situacao, destinatarioId: 'dest-rita', categoriaId: 'cat-outros' });
  expect(pedidoApi.gerarSugestao).toHaveBeenCalledWith('pedido-1');
  await usuario.click(screen.getByRole('button', { name: 'Copiar texto' }));
  expect(await navigator.clipboard.readText()).toBe(sugestao);
  expect(screen.getByRole('status')).toHaveTextContent('Texto copiado.');
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('Bloqueado'));
  await usuario.click(screen.getByRole('button', { name: 'Copiar texto' }));
  expect(screen.getByRole('status')).toHaveTextContent('Selecione e copie');
  await usuario.click(screen.getByRole('button', { name: 'Criar outra desculpa' }));
  expect(await screen.findByLabelText('Situação')).toHaveValue('');
});

test('solicita situação e destinatário antes de gravar', async () => {
  const usuario = userEvent.setup();
  abrir();
  const gerar = await screen.findByRole('button', { name: 'Gerar desculpa' });
  await usuario.click(gerar);
  expect(screen.getByLabelText('Situação')).toHaveFocus();
  expect(screen.getByLabelText('Destinatário')).toHaveAccessibleDescription('Escolha para quem é a desculpa.');
  expect(pedidoApi.criarPedido).not.toHaveBeenCalled();
});

test('uma falha no roteiro de voz mantém a desculpa original disponível para cópia', async () => {
  const usuario = userEvent.setup();
  pedidoApi.obterRoteiro.mockRejectedValue(new Error('Falha de rede'));
  abrir();
  await preencher(usuario);
  await usuario.click(screen.getByRole('button', { name: 'Gerar desculpa' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar o roteiro');
  await usuario.click(screen.getByRole('button', { name: 'Copiar texto' }));
  expect(await navigator.clipboard.readText()).toBe(sugestao);
  expect(pedidoApi.gerarAudio).not.toHaveBeenCalled();
});

test('geração que falha reaproveita o pedido, conserva a categoria de cenário e mostra a resposta posterior', async () => {
  const usuario = userEvent.setup();
  pedidoApi.gerarSugestao.mockRejectedValueOnce(new Error('Sem conexão'));
  abrir('?cenario=aula');
  await preencher(usuario);
  await usuario.click(screen.getByRole('button', { name: 'Gerar desculpa' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Seu rascunho está salvo');
  await usuario.click(screen.getByRole('button', { name: 'Tentar novamente' }));
  expect(await screen.findByText(sugestao)).toBeVisible();
  expect(pedidoApi.criarPedido).toHaveBeenCalledTimes(1);
  expect(pedidoApi.criarPedido).toHaveBeenCalledWith(expect.objectContaining({ categoriaId: 'cat-aula' }));
  expect(pedidoApi.gerarSugestao.mock.calls).toEqual([['pedido-1'], ['pedido-1']]);
});

test('permite gerar após escolher salvar um rascunho completo', async () => {
  const usuario = userEvent.setup();
  abrir();
  await preencher(usuario);
  fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Reunião' } });
  await usuario.selectOptions(screen.getByLabelText('Categoria'), 'cat-outros');
  await usuario.click(screen.getByRole('button', { name: 'Salvar rascunho' }));
  expect(await screen.findByRole('heading', { name: 'Rascunho salvo' })).toBeVisible();
  expect(pedidoApi.gerarSugestao).not.toHaveBeenCalled();
  await usuario.click(screen.getByRole('button', { name: 'Gerar desculpa' }));
  await waitFor(() => expect(screen.getByText(sugestao)).toBeVisible());
  expect(pedidoApi.criarPedido).toHaveBeenCalledTimes(1);
});
