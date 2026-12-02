import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import PaginaInicial from './PaginaInicial.jsx';

function abrirInicio() {
  render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><PaginaInicial /></MemoryRouter>);
}

test('oferece três situações e permite começar com um formulário vazio', () => {
  abrirInicio();
  const situacoes = screen.getByRole('region', { name: 'Qual é a situação?' });
  const atalhos = within(situacoes).getAllByRole('link');
  expect(atalhos.map((link) => link.getAttribute('href'))).toEqual([
    '/pedidos/novo?cenario=trabalho', '/pedidos/novo?cenario=aula', '/pedidos/novo?cenario=convite',
  ]);
  expect(screen.getByRole('link', { name: 'Criar uma desculpa' })).toHaveAttribute('href', '/pedidos/novo');
});

test('abre as instruções de salvamento sob demanda', async () => {
  const usuario = userEvent.setup();
  abrirInicio();
  const sumario = screen.getByText('Como funciona?');
  expect(sumario.closest('details')).not.toHaveAttribute('open');
  await usuario.click(sumario);
  expect(sumario.closest('details')).toHaveAttribute('open');
  expect(screen.getByText(/Para salvar, basta dar um título/)).toBeVisible();
});
