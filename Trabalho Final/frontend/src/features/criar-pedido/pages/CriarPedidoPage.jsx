import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useCriarPedido } from '../../../compartilhado/hooks/useCriarPedido';
import { pedidoApi } from '../../../compartilhado/api/pedidoApi';
import PedidoForm from '../components/PedidoForm';
import RascunhoSalvo from '../components/RascunhoSalvo';
import DesculpaGerada from '../components/DesculpaGerada';
import { cenarios } from '../cenarios';
import './CriarPedidoPage.css';

export default function CriarPedidoPage() {
  const navigate = useNavigate();
  const [parametros] = useSearchParams();
  const cenario = cenarios.find(({ id }) => id === parametros.get('cenario'));
  const { estado, erros, pedido, criar, limpar } = useCriarPedido();
  const [categorias, setCategorias] = useState([]);
  const [destinatarios, setDestinatarios] = useState([]);
  const [carregandoDados, setCarregandoDados] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState(null);
  const [geracao, setGeracao] = useState(null);
  const enviando = useRef(false);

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

  async function enviar(dados, gerarTexto = false) {
    if (enviando.current) return;
    enviando.current = true;
    try {
      let salvo = pedido;
      if (!salvo) {
        const resultado = await criar(dados);
        if (!resultado?.sucesso) return;
        salvo = resultado.pedido;
      }
      if (!gerarTexto) return;
      setGeracao({ estado: 'carregando' });
      try {
        const resposta = await pedidoApi.gerarSugestao(salvo.id);
        if (resposta.sucesso) setGeracao({ estado: 'pronto', texto: resposta.sugestao.texto });
        else setGeracao({ estado: 'erro', mensagem: resposta.erro?.mensagem || 'Não foi possível gerar a desculpa. Tente novamente.',
          faltantes: resposta.erro?.camposFaltantes });
      } catch {
        setGeracao({ estado: 'erro', mensagem: 'Não foi possível conectar ao servidor. Seu rascunho está salvo.' });
      }
    } finally {
      enviando.current = false;
    }
  }

  function handleCancel() {
    limpar();
    navigate('/');
  }

  function iniciarOutro() {
    setGeracao(null);
    limpar();
    navigate('/pedidos/novo', { replace: true });
  }

  if (pedido && !carregandoDados && !erroCarregamento) {
    if (geracao) return (
      <div className="criar-pedido-page">
        <DesculpaGerada pedidoId={pedido.id} geracao={geracao} onTentar={() => enviar(null, true)}
          onNovoPedido={iniciarOutro} onVoltar={() => navigate('/')} />
      </div>
    );
    return (
      <div className="criar-pedido-page">
        <RascunhoSalvo
          titulo={pedido.titulo}
          dadosFaltantesParaGerar={pedido.dadosFaltantesParaGerar}
          onGerar={pedido.id ? () => enviar(null, true) : undefined}
          onNovoPedido={iniciarOutro}
          onVoltar={() => navigate('/')}
        />
      </div>
    );
  }

  return (
    <div className="criar-pedido-page criar-pedido-page__folha">
      <h1 className="criar-pedido-page__titulo">Criar uma desculpa</h1>
      {erroCarregamento ? (
        <div className="criar-pedido-page__erro" role="alert">
          <p>{erroCarregamento}</p>
          <button className="pedido-botao pedido-botao--principal" type="button"
            onClick={() => window.location.reload()}>Tentar novamente</button>
        </div>
      ) : carregandoDados ? (
        <p className="criar-pedido-page__carregando" role="status">
          <span className="pedido-indicador" aria-hidden="true" />
          Carregando categorias e destinatários…
        </p>
      ) : (
        <>
          {erros?.filter(({ campo }) => campo === 'geral' || campo === 'sessao')
            .map(({ campo, mensagem }) => <p className="criar-pedido-page__erro" role="alert" key={campo}>{mensagem}</p>)}
          <PedidoForm
            key={cenario?.id ?? 'livre'}
            cenario={cenario}
            categorias={categorias}
            destinatarios={destinatarios}
            erros={erros}
            carregando={estado === 'carregando'}
            onSubmit={enviar}
            onGerar={(dados) => enviar(dados, true)}
            onCancel={handleCancel}
          />
        </>
      )}
    </div>
  );
}
