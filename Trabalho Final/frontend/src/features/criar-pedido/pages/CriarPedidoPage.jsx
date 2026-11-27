import { useEffect, useState } from 'react';
import { useCriarPedido } from '../../../compartilhado/hooks/useCriarPedido';
import { pedidoApi } from '../../../compartilhado/api/pedidoApi';
import PedidoForm from '../components/PedidoForm';
import RascunhoSalvo from '../components/RascunhoSalvo';
import './CriarPedidoPage.css';

export default function CriarPedidoPage() {
  const { estado, erros, pedido, criar, limpar } = useCriarPedido();
  const [categorias, setCategorias] = useState([]);
  const [destinatarios, setDestinatarios] = useState([]);
  const [carregandoDados, setCarregandoDados] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState(null);

  // Carrega categorias e destinatários ao abrir a página
  useEffect(() => {
    async function carregarDados() {
      setCarregandoDados(true);
      setErroCarregamento(null);

      try {
        const [respostaCategorias, respostaDestinatarios] = await Promise.all([
          pedidoApi.listarCategorias(),
          pedidoApi.listarDestinatarios(),
        ]);

        if (respostaCategorias.sucesso) {
          setCategorias(respostaCategorias.categorias || []);
        } else if (respostaCategorias.status === 401) {
          setErroCarregamento('Entre na sua conta para continuar.');
        } else {
          setErroCarregamento('Não foi possível carregar as categorias. Tente novamente.');
        }

        if (respostaDestinatarios.sucesso) {
          setDestinatarios(respostaDestinatarios.destinatarios || []);
        } else if (respostaDestinatarios.status !== 401) {
          setErroCarregamento('Não foi possível carregar os destinatários. Tente novamente.');
        }
      } catch (erro) {
        setErroCarregamento('Não foi possível conectar ao servidor. Tente novamente.');
      } finally {
        setCarregandoDados(false);
      }
    }

    carregarDados();
  }, []);

  function handleSubmit(dados) {
    criar(dados);
  }

  function handleCancel() {
    limpar();
  }

  if (erroCarregamento) {
    return (
      <div className="criar-pedido-page">
        <h1>Criar pedido de desculpa</h1>
        <div className="criar-pedido-page__erro">
          <p>{erroCarregamento}</p>
          <button onClick={() => window.location.reload()}>Tentar novamente</button>
        </div>
      </div>
    );
  }

  return (
    <div className="criar-pedido-page">
      <h1>Criar pedido de desculpa</h1>

      {pedido ? (
        <RascunhoSalvo dadosFaltantesParaGerar={pedido.dadosFaltantesParaGerar} />
      ) : (
        <PedidoForm
          categorias={categorias}
          destinatarios={destinatarios}
          erros={erros}
          carregando={estado === 'carregando'}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
        />
      )}
    </div>
  );
}
