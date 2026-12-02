import { useEffect, useRef, useState } from 'react';

export function usePreviaDaMidia(pedidoId, papel, consultar) {
  const [resposta, setResposta] = useState(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    const controle = new AbortController();
    async function carregar() {
      try {
        const recebida = await consultar(pedidoId, papel, controle.signal);
        if (!controle.signal.aborted) setResposta(recebida);
      } catch {
        if (!controle.signal.aborted) setResposta({ sucesso: false });
      }
    }
    carregar();
    return () => controle.abort();
  }, [pedidoId, papel, consultar, tentativa]);

  function tentarNovamente() {
    setResposta(null);
    setTentativa((anterior) => anterior + 1);
  }
  return { resposta, tentarNovamente };
}

export function useArquivoGerado(pedidoId, papel, tipo, solicitar) {
  const [estado, setEstado] = useState({ etapa: 'inicial' });
  const requisicao = useRef(null);
  const urlGerada = useRef(null);
  const mensagemPadrao = tipo === 'audio' ? 'Não foi possível carregar o áudio. Tente novamente.'
    : 'Não foi possível carregar a imagem. Tente novamente.';

  useEffect(() => () => {
    requisicao.current?.abort();
    if (urlGerada.current) URL.revokeObjectURL(urlGerada.current);
  }, []);

  async function gerar() {
    if (requisicao.current || urlGerada.current) return;
    const controle = new AbortController();
    requisicao.current = controle;
    setEstado({ etapa: 'carregando' });
    try {
      const resposta = await solicitar(pedidoId, papel, controle.signal);
      if (controle.signal.aborted) return;
      if (!resposta.sucesso) {
        setEstado({ etapa: 'erro', mensagem: resposta.erro?.mensagem || mensagemPadrao });
        return;
      }
      const url = URL.createObjectURL(resposta[tipo]);
      urlGerada.current = url;
      setEstado({ etapa: 'pronto', url });
    } catch {
      if (!controle.signal.aborted) setEstado({ etapa: 'erro', mensagem: mensagemPadrao });
    } finally {
      requisicao.current = null;
    }
  }
  return { estado, gerar };
}
