import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigationType } from 'react-router-dom';
import './Layout.css';

const integrantes = ['Isabella Barela Venancio', 'Carolina Yumi Toyota', 'Matheus Lara Campos', 'Gabriela Borborema Paes Barreto'];

export default function Layout({ children }) {
  const { pathname, search } = useLocation();
  const acao = useNavigationType();
  const pagina = pathname + search;
  const ultimaPagina = useRef(pagina);
  const conteudo = useRef(null);
  const inicio = pathname === '/';
  const escrevendo = pathname === '/pedidos/novo';

  useEffect(() => {
    if (ultimaPagina.current === pagina) return;
    ultimaPagina.current = pagina;
    conteudo.current?.focus({ preventScroll: true });
    if (acao !== 'POP' && window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [pagina, acao]);
  return (
    <div className="layout">
      <a className="layout__pular" href="#conteudo">Pular para o conteúdo</a>
      <header className="layout__cabecalho">
        <div className="layout__faixa">
          <Link to="/" className="layout__marca" aria-label="VazaApp, início">
            <img src="/marca.svg" alt="" width="37" height="37" />
            <span>VazaApp</span>
          </Link>
          <nav className="layout__nav" aria-label="Navegação principal">
            {inicio ? <a href="#situacoes">Situações</a> : <Link to="/">Início</Link>}
            {escrevendo ? <span className="layout__atual" aria-current="page">Nova desculpa</span> :
              <Link to="/pedidos/novo" className="layout__escrever">Nova desculpa</Link>}
          </nav>
        </div>
      </header>
      <main ref={conteudo} id="conteudo" className="layout__conteudo" tabIndex={-1}>{children}</main>
      <footer className="layout__rodape">
        <div className="layout__faixa layout__faixa--rodape">
          <span className="layout__assinatura">VazaApp</span>
          <div>
            <p>Análise e Projeto de Software · UEM · Prof. Dr. João Choma</p>
            <p>{integrantes.join(' · ')}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
