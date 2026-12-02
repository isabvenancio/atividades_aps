import { useEffect, useRef, useState } from 'react';
import MidiasDaDesculpa from './MidiasDaDesculpa';
import './DesculpaGerada.css';

export default function DesculpaGerada({ pedidoId, geracao, onTentar, onNovoPedido, onVoltar }) {
  const [avisoCopia, setAvisoCopia] = useState('');
  const titulo = useRef(null);
  const { estado, texto } = geracao;

  useEffect(() => {
    titulo.current?.focus();
  }, [estado]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setAvisoCopia('Texto copiado.');
    } catch {
      setAvisoCopia('A cópia foi bloqueada. Selecione e copie a mensagem acima.');
    }
  }

  return (
    <section className="resultado criar-pedido-page__folha" aria-labelledby="resultado-titulo">
      <h1 className="criar-pedido-page__titulo" tabIndex={-1} ref={titulo} id="resultado-titulo">
        {estado === 'pronto' ? 'Sua desculpa' : estado === 'erro' ? 'A desculpa ficou pendente' : 'Preparando sua desculpa'}
      </h1>
      {estado === 'carregando' ? (
        <p className="criar-pedido-page__carregando" role="status"><span className="pedido-indicador" aria-hidden="true" />Gerando o texto…</p>
      ) : (
        <>
          {estado === 'pronto' ? (
            <>
              <p className="resultado__mensagem" aria-label="Mensagem gerada">{texto}</p>
              <div className="rascunho-salvo__acoes">
                <button className="pedido-botao pedido-botao--principal" type="button" onClick={copiar}>Copiar texto</button>
                <span className="resultado__aviso" role="status">{avisoCopia}</span>
              </div>
              {pedidoId && <MidiasDaDesculpa key={pedidoId} pedidoId={pedidoId} />}
            </>
          ) : (
            <div className="criar-pedido-page__erro" role="alert">
              <p>{geracao.mensagem}</p>
              {geracao.faltantes?.length > 0 && (
                <p>Ao criar outra desculpa, preencha {geracao.faltantes.map((campo) => (
                  { situacao: 'a situação', categoria: 'a categoria', destinatario: 'o destinatário' }[campo] || campo
                )).join(', ')}.</p>
              )}
            </div>
          )}
          <div className="rascunho-salvo__acoes">
            {estado === 'erro' && !geracao.faltantes?.length && (
              <button className="pedido-botao pedido-botao--principal" type="button" onClick={onTentar}>Tentar novamente</button>
            )}
            <button className="pedido-botao pedido-botao--discreto" type="button" onClick={onNovoPedido}>Criar outra desculpa</button>
            <button className="pedido-botao pedido-botao--discreto" type="button" onClick={onVoltar}>Voltar ao início</button>
          </div>
        </>
      )}
    </section>
  );
}
