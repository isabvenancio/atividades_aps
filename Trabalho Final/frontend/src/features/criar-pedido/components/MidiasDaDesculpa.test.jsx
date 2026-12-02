import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { pedidoApi } from '../../../compartilhado/api/pedidoApi';
import MidiasDaDesculpa from './MidiasDaDesculpa';

vi.mock('../../../compartilhado/api/pedidoApi');

const criarUrl = vi.fn();
const revogarUrl = vi.fn();
const audio = new Blob(['mp3'], { type: 'audio/mpeg' });
const textos = {
  chefia: 'Você consegue ficar até mais tarde hoje para fechar o relatório?',
  parente: 'Preciso que você me acompanhe hoje à tarde.',
  mecanico: 'O conserto do seu carro vai levar mais tempo. Você pode vir à oficina?',
};
function respostaRoteiro(papel) {
  const resolvido = papel === 'automatico' ? 'parente' : papel;
  return { sucesso: true, roteiro: { papel: resolvido, texto: textos[resolvido] } };
}

beforeEach(() => {
  vi.resetAllMocks();
  pedidoApi.obterRoteiro.mockImplementation(async (_id, papel) => respostaRoteiro(papel));
  pedidoApi.obterCena.mockImplementation(async (_id, escolha) => {
    const papel = escolha === 'automatico' ? 'parente' : escolha;
    const cenas = { chefia: 'Mesa do escritório com um relatório.', parente: 'Mesa posta na cozinha.',
      mecanico: 'Carro no elevador de uma oficina.' };
    return { sucesso: true, previa: { papel, cena: cenas[papel] } };
  });
  criarUrl.mockReturnValue('blob:audio-de-teste');
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL = criarUrl;
    static revokeObjectURL = revogarUrl;
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('gera uma vez sob demanda, permite ouvir e libera o áudio ao sair', async () => {
  const usuario = userEvent.setup();
  let concluir;
  pedidoApi.gerarAudio.mockImplementation(() => new Promise((resolve) => { concluir = resolve; }));
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const { unmount } = render(<MidiasDaDesculpa pedidoId="pedido-1" />);
  const gerar = await screen.findByRole('button', { name: 'Gerar áudio' });
  expect(screen.getByRole('heading', { name: 'Roteiro do parente' })).toBeVisible();
  expect(screen.getByText(textos.parente)).toBeVisible();
  expect(pedidoApi.gerarAudio).not.toHaveBeenCalled();
  await usuario.click(gerar);
  expect(screen.getByRole('button', { name: 'Gerando áudio…' })).toBeDisabled();
  fireEvent.click(gerar);
  expect(pedidoApi.gerarAudio.mock.calls).toEqual([['pedido-1', 'parente', expect.any(AbortSignal)]]);
  await act(async () => concluir({ sucesso: true, audio }));
  expect(criarUrl).toHaveBeenCalledWith(audio);
  expect(play).not.toHaveBeenCalled();
  await usuario.click(screen.getByRole('button', { name: 'Ouvir áudio' }));
  const player = screen.getByLabelText('Ouvir a mensagem de voz');
  expect(player).toHaveAttribute('controls');
  expect(player).toHaveAttribute('src', 'blob:audio-de-teste');
  expect(player).toHaveFocus();
  expect(play).toHaveBeenCalledTimes(1);
  expect(revogarUrl).not.toHaveBeenCalled();
  unmount();
  expect(revogarUrl).toHaveBeenCalledWith('blob:audio-de-teste');
});

test('prévia e imagem acompanham a escolha do papel sem gerar áudio nem repetir a cobrança', async () => {
  const usuario = userEvent.setup();
  let concluir;
  pedidoApi.gerarImagem.mockImplementationOnce(() => new Promise((resolve) => { concluir = resolve; }));
  const img = new Blob(['png'], { type: 'image/png' });
  criarUrl.mockReturnValue('blob:imagem');
  render(<MidiasDaDesculpa pedidoId="pedido-1" />);
  expect(await screen.findByText('Mesa posta na cozinha.')).toBeVisible();
  expect(pedidoApi.gerarImagem).not.toHaveBeenCalled();
  await usuario.selectOptions(screen.getByLabelText('Quem vai falar?'), 'mecanico');
  expect(await screen.findByText('Carro no elevador de uma oficina.')).toBeVisible();
  const gerar = screen.getByRole('button', { name: 'Gerar imagem' });
  await usuario.click(gerar);
  expect(gerar).toBeDisabled();
  fireEvent.click(gerar);
  expect(pedidoApi.gerarImagem.mock.calls).toEqual([['pedido-1', 'mecanico', expect.any(AbortSignal)]]);
  await act(async () => concluir({ sucesso: true, imagem: img }));
  expect(screen.getByRole('img', { name: 'Carro no elevador de uma oficina.' })).toHaveAttribute('src', 'blob:imagem');
  await usuario.selectOptions(screen.getByLabelText('Quem vai falar?'), 'chefia');
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
  expect(revogarUrl).toHaveBeenCalledWith('blob:imagem');
  expect(await screen.findByText('Mesa do escritório com um relatório.')).toBeVisible();
  expect(pedidoApi.gerarAudio).not.toHaveBeenCalled();
});

test('a imagem aceita nova tentativa e descarta uma resposta tardia ao trocar de pedido', async () => {
  const usuario = userEvent.setup();
  let concluir;
  pedidoApi.gerarImagem.mockResolvedValueOnce({ sucesso: false, erro: { mensagem: 'Higgsfield indisponível.' } })
    .mockImplementationOnce(() => new Promise((resolve) => { concluir = resolve; }));
  const { rerender } = render(<MidiasDaDesculpa key="antes" pedidoId="antes" />);
  await usuario.click(await screen.findByRole('button', { name: 'Gerar imagem' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Higgsfield indisponível.');
  await usuario.click(screen.getByRole('button', { name: 'Tentar gerar imagem novamente' }));
  const sinal = pedidoApi.gerarImagem.mock.calls[1][2];
  rerender(<MidiasDaDesculpa key="novo" pedidoId="novo" />);
  expect(sinal.aborted).toBe(true);
  await act(async () => concluir({ sucesso: true, imagem: new Blob(['png'], { type: 'image/png' }) }));
  expect(criarUrl).not.toHaveBeenCalled();
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
});

test('mostra o erro do servidor e permite repetir a geração do mesmo pedido', async () => {
  const usuario = userEvent.setup();
  pedidoApi.gerarAudio
    .mockResolvedValueOnce({ sucesso: false, erro: { mensagem: 'Configure a chave do ElevenLabs no servidor local.' } })
    .mockResolvedValueOnce({ sucesso: true, audio });
  const { unmount } = render(<MidiasDaDesculpa pedidoId="pedido-2" />);
  await usuario.click(await screen.findByRole('button', { name: 'Gerar áudio' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Configure a chave do ElevenLabs no servidor local.');
  await usuario.click(screen.getByRole('button', { name: 'Tentar gerar áudio novamente' }));
  expect(screen.getByRole('button', { name: 'Ouvir áudio' })).toBeEnabled();
  expect(pedidoApi.gerarAudio.mock.calls.map(([id]) => id)).toEqual(['pedido-2', 'pedido-2']);
  unmount();
});

test('ignora o áudio do pedido anterior quando a pessoa inicia outro', async () => {
  const usuario = userEvent.setup();
  let concluir;
  pedidoApi.gerarAudio.mockImplementation(() => new Promise((resolve) => { concluir = resolve; }));
  const { rerender } = render(<MidiasDaDesculpa key="anterior" pedidoId="anterior" />);
  await usuario.click(await screen.findByRole('button', { name: 'Gerar áudio' }));
  const sinal = pedidoApi.gerarAudio.mock.calls[0][2];
  rerender(<MidiasDaDesculpa key="novo" pedidoId="novo" />);
  expect(sinal.aborted).toBe(true);
  await act(async () => concluir({ sucesso: true, audio }));
  expect(criarUrl).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Gerar áudio' })).toBeEnabled();
});

test('troca de papel descarta o áudio anterior e só libera a geração depois da nova prévia', async () => {
  const usuario = userEvent.setup();
  pedidoApi.gerarAudio.mockResolvedValue({ sucesso: true, audio });
  render(<MidiasDaDesculpa pedidoId="pedido-1" />);
  await usuario.click(await screen.findByRole('button', { name: 'Gerar áudio' }));
  expect(await screen.findByRole('button', { name: 'Ouvir áudio' })).toBeEnabled();
  let concluir;
  pedidoApi.obterRoteiro.mockImplementationOnce(() => new Promise((resolve) => { concluir = resolve; }));
  await usuario.selectOptions(screen.getByLabelText('Quem vai falar?'), 'mecanico');
  expect(revogarUrl).toHaveBeenCalledWith('blob:audio-de-teste');
  expect(screen.queryByRole('button', { name: 'Ouvir áudio' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Gerar áudio' })).not.toBeInTheDocument();
  expect(screen.queryByText(textos.parente)).not.toBeInTheDocument();
  await act(async () => concluir(respostaRoteiro('mecanico')));
  expect(screen.getByText(textos.mecanico)).toBeVisible();
  await usuario.click(screen.getByRole('button', { name: 'Gerar áudio' }));
  expect(pedidoApi.gerarAudio).toHaveBeenLastCalledWith('pedido-1', 'mecanico', expect.any(AbortSignal));
});

test('ignora prévia atrasada de outro papel e permite recuperar uma falha da prévia atual', async () => {
  const usuario = userEvent.setup();
  let concluir;
  pedidoApi.obterRoteiro
    .mockImplementationOnce(() => new Promise((resolve) => { concluir = resolve; }))
    .mockRejectedValueOnce(new Error('Sem rede'));
  render(<MidiasDaDesculpa pedidoId="pedido-1" />);
  const sinalAnterior = pedidoApi.obterRoteiro.mock.calls[0][2];
  await usuario.selectOptions(screen.getByLabelText('Quem vai falar?'), 'chefia');
  expect(sinalAnterior.aborted).toBe(true);
  await act(async () => concluir(respostaRoteiro('automatico')));
  expect(screen.queryByText(textos.parente)).not.toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar o roteiro');
  expect(screen.queryByRole('button', { name: 'Gerar áudio' })).not.toBeInTheDocument();
  await usuario.click(screen.getByRole('button', { name: 'Tentar carregar o roteiro novamente' }));
  expect(await screen.findByText(textos.chefia)).toBeVisible();
  expect(pedidoApi.gerarAudio).not.toHaveBeenCalled();
});
