import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCriarPedido } from '../../../compartilhado/hooks/useCriarPedido';
import { pedidoApi } from '../../../compartilhado/api/pedidoApi';
import PedidoForm from '../components/PedidoForm';
import RascunhoSalvo from '../components/RascunhoSalvo';
import './CriarPedidoPage.css';

export default function CriarPedidoPage() {
  const navigate = useNavigate();
  const { estado, erros, pedido, criar, limpar } = useCriarPedido();
  const [categorias, setCategorias] = useState([]);
  const [destinatarios, setDestinatarios] = useState([]);
  const [carregandoDados, setCarregandoDados] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState(null);

  useEffect(() => {
    let ativa = true;
    async function carregarDados() {
      try {
        const [respostaCategorias, respostaDestinatarios] = await Promise.all([
          pedidoApi.listarCategorias(),
          pedidoApi.listarDestinatarios(),
        ]);

        if (!ativa) return;
        if (respostaCategorias.status === 401 || respostaDestinatarios.status === 401) {
          setErroCarregamento('Entre na sua conta para continuar.');
        } else if (!respostaCategorias.sucesso) {
          setErroCarregamento('Não foi possível carregar as categorias. Tente novamente.');
        } else if (!respostaDestinatarios.sucesso) {
          setErroCarregamento('Não foi possível carregar os destinatários. Tente novamente.');
        } else {
          setCategorias(respostaCategorias.categorias);
          setDestinatarios(respostaDestinatarios.destinatarios);
        }
      } catch {
        if (ativa) setErroCarregamento('Não foi possível conectar ao servidor. Tente novamente.');
      } finally {
        if (ativa) setCarregandoDados(false);
      }
    }

    carregarDados();
    return () => { ativa = false; };
  }, []);

  function handleSubmit(dados) {
    criar(dados);
  }

  function handleCancel() {
    limpar();
    navigate('/');
  }

  if (erroCarregamento) {
    return (
      <div className="criar-pedido-page">
        <h1>Criar pedido de desculpa</h1>
        <div className="criar-pedido-page__erro" role="alert">
          <p>{erroCarregamento}</p>
          <button onClick={() => window.location.reload()}>Tentar novamente</button>
        </div>
      </div>
    );
  }

  return (
    <div className="criar-pedido-page">
      <h1>Criar pedido de desculpa</h1>

      {carregandoDados ? (
        <p role="status">Carregando categorias e destinatários...</p>
      ) : pedido ? (
        <RascunhoSalvo
          dadosFaltantesParaGerar={pedido.dadosFaltantesParaGerar}
          onNovoPedido={limpar}
          onVoltar={() => navigate('/')}
        />
      ) : (
        <>
          {erros?.filter(({ campo }) => campo === 'geral' || campo === 'sessao')
            .map(({ campo, mensagem }) => <p role="alert" key={campo}>{mensagem}</p>)}
          <PedidoForm
            categorias={categorias}
            destinatarios={destinatarios}
            erros={erros}
            carregando={estado === 'carregando'}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
          />
        </>
      )}
    </div>
  );
}
