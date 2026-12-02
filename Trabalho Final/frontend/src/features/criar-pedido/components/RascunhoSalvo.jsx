import { useEffect, useRef } from 'react';
import carta from '../../../assets/carta.webp';
import './RascunhoSalvo.css';

const nomesCampos = {
  situacao: 'Situação',
  categoria: 'Categoria',
  destinatario: 'Destinatário',
};

export default function RascunhoSalvo({ titulo, dadosFaltantesParaGerar = [], onNovoPedido, onVoltar, onGerar }) {
  const cabecalho = useRef(null);

  useEffect(() => {
    cabecalho.current?.focus();
  }, []);

  return (
    <section className="rascunho-salvo" aria-labelledby="rascunho-titulo">
      <div className="rascunho-salvo__texto">
        <h1 id="rascunho-titulo" className="rascunho-salvo__titulo" tabIndex={-1} ref={cabecalho}>Rascunho salvo</h1>
        {titulo && <p className="rascunho-salvo__nome">“{titulo}”</p>}
        {dadosFaltantesParaGerar.length > 0 ? (
          <>
            <p>Para preparar uma sugestão, complete os seguintes dados:</p>
            <ul className="rascunho-salvo__faltantes">
              {dadosFaltantesParaGerar.map((campo) => (
                <li key={campo}>{nomesCampos[campo] || campo}</li>
              ))}
            </ul>
          </>
        ) : <p>Todos os dados foram preenchidos. Sua desculpa já pode ser gerada.</p>}
        {(onNovoPedido || onVoltar || onGerar) && (
          <div className="rascunho-salvo__acoes">
            {dadosFaltantesParaGerar.length === 0 && onGerar && <button className="pedido-botao pedido-botao--principal" type="button" onClick={onGerar}>Gerar desculpa</button>}
            {onNovoPedido && <button className={'pedido-botao ' + (dadosFaltantesParaGerar.length ? 'pedido-botao--principal' : 'pedido-botao--discreto')} type="button" onClick={onNovoPedido}>Criar outra desculpa</button>}
            {onVoltar && <button className="pedido-botao pedido-botao--discreto" type="button" onClick={onVoltar}>Voltar ao início</button>}
          </div>
        )}
      </div>
      <div className="rascunho-salvo__ilustracao" aria-hidden="true">
        <img src={carta} alt="" width="600" height="600" />
        <span className="rascunho-salvo__selo" />
      </div>
    </section>
  );
}
