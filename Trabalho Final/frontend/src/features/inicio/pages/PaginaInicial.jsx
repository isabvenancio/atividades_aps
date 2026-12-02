import { Link } from 'react-router-dom';
import andorinha from '../../../assets/andorinha.webp';
import andorinhaPequena from '../../../assets/andorinha-pequena.webp';
import { cenarios } from '../../criar-pedido/cenarios';
import './PaginaInicial.css';

const simbolos = {
  trabalho: <><rect x="3" y="8" width="24" height="17" rx="2" /><path d="M10 8V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2M3 14q12 7 24 0M13 16h4" /></>,
  aula: <><path d="M3 6q8-2 12 2 4-4 12-2v18q-7-2-12 2-5-4-12-2zM15 8v18M6 10q4 0 6 1M18 11q3-1 6-1" /></>,
  convite: <><path d="m2 12 22-8 4 11a3 3 0 0 0 2 6L8 29l-2-6a3 3 0 0 0-2-6z" transform="translate(1 -1) scale(.92)" /><path d="m18 9 1 3m0 2 1 3m1 2 1 2" /></>,
};

export default function PaginaInicial() {
  return (
    <div className="inicio">
      <section className="inicio__hero" aria-labelledby="inicio-titulo">
        <div className="inicio__miolo inicio__capa">
          <div className="inicio__texto">
            <h1 id="inicio-titulo">Precisa de uma saída?</h1>
            <p>Trabalho, aula ou aquele rolê que você topou no impulso. Conte a situação e para quem é a desculpa. O VazaApp escreve a mensagem.</p>
            <Link className="inicio__criar" to="/pedidos/novo">
              <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m14 6 4 4M4 20l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12z" strokeLinejoin="round" /></svg>
              Criar uma desculpa
            </Link>
          </div>
          <div className="inicio__gravura">
            <div className="inicio__selo">
              <img src={andorinha} srcSet={andorinhaPequena + ' 576w, ' + andorinha + ' 1020w'}
                sizes="(max-width: 680px) 82vw, 43vw" width="1020" height="680"
                alt="Andorinha levando um envelope vermelho no bico, em gravura de duas tintas." />
            </div>
          </div>
        </div>
      </section>

      <section id="situacoes" className="inicio__miolo inicio__situacoes" aria-labelledby="situacoes-titulo">
        <h2 id="situacoes-titulo">Qual é a situação?</h2>
        <p className="inicio__instrucao">Escolha um ponto de partida e adapte o texto ao seu caso.</p>
        <ul className="inicio__opcoes">
          {cenarios.map(({ id, nome, descricao }) => (
            <li key={id}>
              <Link to={'/pedidos/novo?cenario=' + id} className="inicio__opcao">
                <svg className="inicio__icone" aria-hidden="true" viewBox="0 0 30 30" width="29" height="29"
                  fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{simbolos[id]}</svg>
                <h3>{nome}</h3>
                <p>{descricao}</p>
                <span className="inicio__abrir" aria-hidden="true">↗</span>
              </Link>
            </li>
          ))}
        </ul>
        <details className="inicio__ajuda">
          <summary>Como funciona?</summary>
          <p>Para salvar, basta dar um título. Para gerar o texto, conte a situação e escolha ou informe o destinatário. A desculpa aparece na tela e você pode copiá-la.</p>
        </details>
      </section>
    </div>
  );
}
