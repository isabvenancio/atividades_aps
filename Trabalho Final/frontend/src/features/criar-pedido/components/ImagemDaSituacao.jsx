import { pedidoApi } from '../../../compartilhado/api/pedidoApi';
import { useArquivoGerado, usePreviaDaMidia } from './useMidiaDaSugestao';

export default function ImagemDaSituacao({ pedidoId, papel }) {
  const { resposta, tentarNovamente } = usePreviaDaMidia(pedidoId, papel, pedidoApi.obterCena);
  const previa = resposta?.previa;
  const temCena = resposta?.sucesso && previa?.cena?.trim();

  return (
    <section className="imagem-situacao" aria-labelledby="titulo-imagem-situacao">
      <h2 id="titulo-imagem-situacao">Imagem da situação</h2>
      {!resposta ? <p role="status">Preparando a cena…</p> : temCena ? (
        <Ilustracao pedidoId={pedidoId} papel={previa.papel} cena={previa.cena} />
      ) : (
        <>
          <p role="alert">{resposta.erro?.mensagem || 'Não foi possível carregar a descrição da cena.'}</p>
          <button className="pedido-botao pedido-botao--discreto" type="button" onClick={tentarNovamente}>
            Tentar carregar a cena novamente
          </button>
        </>
      )}
    </section>
  );
}

function Ilustracao({ pedidoId, papel, cena }) {
  const { estado, gerar } = useArquivoGerado(pedidoId, papel, 'imagem', pedidoApi.gerarImagem);
  if (estado.etapa === 'pronto') return (
    <figure className="imagem-situacao__figura">
      <img src={estado.url} alt={cena} />
      <figcaption>Imagem gerada com Z Image</figcaption>
    </figure>
  );
  const carregando = estado.etapa === 'carregando';
  return (
    <>
      <p className="imagem-situacao__cena">{cena}</p>
      <div className="resultado__controles-midia">
        <button type="button" className="pedido-botao resultado__botao-midia" onClick={gerar} disabled={carregando}>
          {carregando && <span className="pedido-indicador" aria-hidden="true" />}
          {carregando ? 'Gerando imagem…' : estado.etapa === 'erro' ? 'Tentar gerar imagem novamente' : 'Gerar imagem'}
        </button>
        {estado.etapa === 'erro' ? <p role="alert">{estado.mensagem}</p> : carregando
          ? <span role="status">Gerando a imagem no Higgsfield.</span> : <span>Z Image usa créditos do Higgsfield.</span>}
      </div>
    </>
  );
}
