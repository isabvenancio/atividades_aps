import { render, screen } from '@testing-library/react';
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
});
