import './RascunhoSalvo.css';

export default function RascunhoSalvo({ dadosFaltantesParaGerar = [] }) {
  const labels = {
    situacao: 'Situação',
    categoria: 'Categoria',
    destinatario: 'Destinatário',
  };

  return (
    <section className="rascunho-salvo">
      <h2>Rascunho salvo</h2>
      <p>Seu rascunho foi salvo com sucesso! Para gerar uma sugestão de desculpa, complete os seguintes dados:</p>
      <ul className="rascunho-salvo__faltantes">
        {dadosFaltantesParaGerar.length > 0 ? (
          dadosFaltantesParaGerar.map((campo) => (
            <li key={campo}>{labels[campo] || campo}</li>
          ))
        ) : (
          <li className="rascunho-salvo__completo">Todos os dados foram preenchidos! Você pode gerar uma sugestão.</li>
        )}
      </ul>
      <p className="rascunho-salvo__proximos-passos">
        {dadosFaltantesParaGerar.length > 0
          ? 'Volte para o formulário e adicione os dados faltantes.'
          : 'Clique em "Gerar sugestão" para continuar.'}
      </p>
    </section>
  );
}
