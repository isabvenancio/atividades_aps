import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RascunhoSalvo from './RascunhoSalvo';

describe('RascunhoSalvo', () => {
  test('mostra "Rascunho salvo" como título', () => {
    render(<RascunhoSalvo />);
    expect(screen.getByRole('heading', { name: 'Rascunho salvo' })).toBeInTheDocument();
  });

  test('lista dados faltantes para gerar sugestão', () => {
    const faltantes = ['situacao', 'categoria', 'destinatario'];
    render(<RascunhoSalvo dadosFaltantesParaGerar={faltantes} />);

    expect(screen.getByText('Situação')).toBeInTheDocument();
    expect(screen.getByText('Categoria')).toBeInTheDocument();
    expect(screen.getByText('Destinatário')).toBeInTheDocument();
  });

  test('mostra mensagem quando nada falta', () => {
    render(<RascunhoSalvo dadosFaltantesParaGerar={[]} />);
    expect(screen.getByText(/Todos os dados foram preenchidos/)).toBeInTheDocument();
    expect(screen.getByText(/geração de sugestões ainda não está disponível/)).toBeInTheDocument();
  });

  test('mostra instruções para adicionar dados faltantes', () => {
    render(<RascunhoSalvo dadosFaltantesParaGerar={['situacao']} />);
    expect(screen.getByText(/complete os seguintes dados/)).toBeInTheDocument();
  });

  test('renderiza com array vazio por padrão', () => {
    const { container } = render(<RascunhoSalvo />);
    expect(container.querySelector('.rascunho-salvo')).toBeInTheDocument();
  });

  test('trata campos desconhecidos com graciosidade', () => {
    const faltantes = ['campoDesconhecido'];
    render(<RascunhoSalvo dadosFaltantesParaGerar={faltantes} />);
    expect(screen.getByText('campoDesconhecido')).toBeInTheDocument();
  });

  test('oferece criar outro pedido e voltar ao início', async () => {
    const user = userEvent.setup();
    const onNovoPedido = vi.fn();
    const onVoltar = vi.fn();
    render(<RascunhoSalvo dadosFaltantesParaGerar={['situacao']} onNovoPedido={onNovoPedido} onVoltar={onVoltar} />);

    await user.click(screen.getByRole('button', { name: 'Criar outro pedido' }));
    await user.click(screen.getByRole('button', { name: 'Voltar ao início' }));

    expect(onNovoPedido).toHaveBeenCalledTimes(1);
    expect(onVoltar).toHaveBeenCalledTimes(1);
  });

  test('sem ações, não mostra botões', () => {
    render(<RascunhoSalvo />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
