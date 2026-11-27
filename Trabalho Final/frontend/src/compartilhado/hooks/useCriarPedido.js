import { useState, useCallback } from 'react';
import { pedidoApi } from '../api/pedidoApi';

/**
 * Hook para criar rascunho de pedido (UC-013).
 * Estados: 'ocioso' | 'carregando' | 'sucesso' | 'erro'
 *
 * Mapeia erros da API (400, 401, 404, 500) para a UI:
 * - 400: campos indicados em 'campos'
 * - 401: pedir login (mensagem: 'Entre na sua conta')
 * - 404: destinatário não encontrado
 * - 500/rede: "Tentar novamente" mantendo os dados
 */
export function useCriarPedido() {
  const [estado, setEstado] = useState('ocioso');
  const [erros, setErros] = useState(null);
  const [pedido, setPedido] = useState(null);

  const criar = useCallback(async (dados) => {
    setEstado('carregando');
    setErros(null);
    setPedido(null);

    try {
      const resultado = await pedidoApi.criarPedido(dados);

      if (resultado.sucesso) {
        setEstado('sucesso');
        setPedido(resultado.pedido);
        return { sucesso: true, pedido: resultado.pedido };
      }

      const { erro } = resultado;

      if (resultado.status === 400) {
        // Erros de validação: mapear para campos do formulário
        setErros(erro.campos || []);
        setEstado('erro');
        return { sucesso: false, tipo: 'validacao', campos: erro.campos };
      }

      if (resultado.status === 401) {
        // Sessão inválida: pedir para fazer login
        setErros([{ campo: 'sessao', mensagem: 'Entre na sua conta para continuar.' }]);
        setEstado('erro');
        return { sucesso: false, tipo: 'sessao', mensagem: 'Entre na sua conta para continuar.' };
      }

      if (resultado.status === 404) {
        // Destinatário não encontrado (de outra conta ou inexistente)
        setErros([{ campo: 'destinatarioId', mensagem: 'Destinatário não encontrado.' }]);
        setEstado('erro');
        return { sucesso: false, tipo: 'destinatario', mensagem: 'Destinatário não encontrado.' };
      }

      // 500 ou erro de rede: "Tentar novamente" mantendo os dados
      setErros([{ campo: 'geral', mensagem: 'Não foi possível salvar o pedido. Tente novamente.' }]);
      setEstado('erro');
      return { sucesso: false, tipo: 'servidor', mensagem: 'Não foi possível salvar o pedido. Tente novamente.' };
    } catch (erro) {
      // Erro de rede ou parsing
      setErros([{ campo: 'geral', mensagem: 'Não foi possível conectar ao servidor. Tente novamente.' }]);
      setEstado('erro');
      return { sucesso: false, tipo: 'rede', mensagem: 'Não foi possível conectar ao servidor. Tente novamente.' };
    }
  }, []);

  const limpar = useCallback(() => {
    setEstado('ocioso');
    setErros(null);
    setPedido(null);
  }, []);

  return {
    estado,
    erros,
    pedido,
    criar,
    limpar,
  };
}
