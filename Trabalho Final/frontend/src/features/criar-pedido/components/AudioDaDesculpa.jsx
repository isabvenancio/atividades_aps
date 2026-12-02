import { useEffect, useRef, useState } from 'react';
import { pedidoApi } from '../../../compartilhado/api/pedidoApi';
import { useArquivoGerado, usePreviaDaMidia } from './useMidiaDaSugestao';

const titulos = { chefia: 'Roteiro da chefia', parente: 'Roteiro do parente', mecanico: 'Roteiro do mecânico' };

export default function AudioDaDesculpa({ pedidoId, papel, onSelecionar }) {
  return (
    <section className="mensagem-voz" aria-labelledby="titulo-mensagem-voz">
      <h2 id="titulo-mensagem-voz">Mensagem de voz</h2>
      <label className="mensagem-voz__rotulo" htmlFor="papel-mensagem-voz">Quem vai falar?</label>
      <select id="papel-mensagem-voz" value={papel} onChange={(evento) => onSelecionar(evento.target.value)}>
        <option value="automatico">Escolher pela situação</option>
        <option value="chefia">Alguém da chefia</option>
        <option value="parente">Um parente</option>
        <option value="mecanico">Um mecânico</option>
      </select>
      <RoteiroDeVoz key={pedidoId + '/' + papel} pedidoId={pedidoId} papel={papel} />
    </section>
  );
}

function RoteiroDeVoz({ pedidoId, papel }) {
  const { resposta, tentarNovamente } = usePreviaDaMidia(pedidoId, papel, pedidoApi.obterRoteiro);

  if (!resposta) return <p className="mensagem-voz__retorno" role="status">Preparando o roteiro…</p>;
  if (!resposta.sucesso || !resposta.roteiro?.texto?.trim()) return (
    <div className="mensagem-voz__retorno">
      <p role="alert">{resposta.erro?.mensagem || 'Não foi possível carregar o roteiro da mensagem de voz.'}</p>
      <button className="pedido-botao pedido-botao--discreto" type="button" onClick={tentarNovamente}>
        Tentar carregar o roteiro novamente
      </button>
    </div>
  );
  const { roteiro } = resposta;
  return (
    <>
      <h3 className="mensagem-voz__roteiro-titulo">{titulos[roteiro.papel] || 'Roteiro da mensagem'}</h3>
      <p className="mensagem-voz__roteiro">{roteiro.texto}</p>
      <PlayerDaMensagem pedidoId={pedidoId} papel={roteiro.papel} />
    </>
  );
}

function PlayerDaMensagem({ pedidoId, papel }) {
  const { estado, gerar } = useArquivoGerado(pedidoId, papel, 'audio', pedidoApi.gerarAudio);
  const [aberto, setAberto] = useState(false);
  const [avisoPlayer, setAvisoPlayer] = useState('');
  const player = useRef(null);

  useEffect(() => {
    if (aberto) player.current?.focus();
  }, [aberto]);

  async function ouvir() {
    const elemento = player.current;
    setAberto(true);
    try {
      await elemento.play();
    } catch {
      if (elemento === player.current) setAvisoPlayer('Use o botão de reprodução do player para ouvir.');
    }
  }

  const carregando = estado.etapa === 'carregando';
  return (
    <div className="resultado__controles-midia" role="group" aria-label="Player da mensagem de voz">
      {estado.etapa === 'pronto' ? (
        <>
          {!aberto && (
            <button type="button" className="pedido-botao resultado__botao-midia" onClick={ouvir}>
              Ouvir áudio
            </button>
          )}
          <audio ref={player} aria-label="Ouvir a mensagem de voz" tabIndex={0} controls
            hidden={!aberto} preload="metadata" src={estado.url} onPlay={() => setAvisoPlayer('')} />
          <span role="status">{avisoPlayer || (!aberto && 'Áudio pronto.')}</span>
        </>
      ) : (
        <>
          <button type="button" className="pedido-botao resultado__botao-midia" disabled={carregando} onClick={gerar}>
            {carregando && <span className="pedido-indicador" aria-hidden="true" />}
            {carregando ? 'Gerando áudio…' : estado.etapa === 'erro' ? 'Tentar gerar áudio novamente' : 'Gerar áudio'}
          </button>
          {carregando ? <span role="status">Gerando a mensagem de voz no ElevenLabs.</span>
            : estado.etapa === 'erro' ? <p role="alert">{estado.mensagem}</p>
              : <span>Voz sintética do ElevenLabs</span>}
        </>
      )}
    </div>
  );
}
