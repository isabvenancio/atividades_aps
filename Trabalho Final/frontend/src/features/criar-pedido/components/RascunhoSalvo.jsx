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
      <p>Seu rascunho foi salvo com sucesso!</p>
      {dadosFaltantesParaGerar.length > 0 ? (
        <>
          <p>Para gerar uma sugestão de desculpa, complete os seguintes dados:</p>
          <ul className="rascunho-salvo__faltantes">
            {dadosFaltantesParaGerar.map((campo) => (
              <li key={campo}>{labels[campo] || campo}</li>
            ))}
          </ul>
        </>
      ) : <p>Todos os dados foram preenchidos! A geração de sugestões ainda não está disponível.</p>}
    </section>
  );
}
