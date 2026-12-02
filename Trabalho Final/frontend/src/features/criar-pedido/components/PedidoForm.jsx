import { useState } from 'react';
import { lerRascunho, validarRascunho } from '../rascunho.js';
import CampoPedido from './CampoPedido.jsx';
import SeletorDestinatario from './SeletorDestinatario.jsx';
import './PedidoForm.css';

function errosPorCampo(erros) {
  if (!Array.isArray(erros)) return erros ?? {};
  return Object.fromEntries(erros.map(({ campo, mensagem }) => [campo, mensagem]));
}

export default function PedidoForm({
  categorias = [], destinatarios = [], cenario, erros, carregando = false, onSubmit, onGerar, onCancel,
}) {
  const [modo, setModo] = useState('nenhum');
  const [errosLocais, setErrosLocais] = useState({});
  const [errosCancelados, setErrosCancelados] = useState(null);
  // Campos que o usuário já corrigiu depois de receber estes erros do servidor (B02).
  const [corrigidos, setCorrigidos] = useState({ erros: null, campos: [] });
  const camposCorrigidos = corrigidos.erros === erros ? corrigidos.campos : [];
  const externos = Object.fromEntries(
    Object.entries(erros === errosCancelados ? {} : errosPorCampo(erros))
      .filter(([campo]) => !camposCorrigidos.includes(campo)),
  );
  const mensagens = { ...externos, ...errosLocais };
  const categoriaAutomatica = categorias.find(({ nome }) => nome === cenario?.nome)
    ?? categorias.find(({ nome }) => nome === 'Outros');

  function enviar(form, gerarTexto) {
    if (carregando) return;
    const dados = lerRascunho(new FormData(form));
    if (gerarTexto) {
      if (!dados.titulo) dados.titulo = (dados.situacao ?? '').replace(/\s+/g, ' ').slice(0, 100).trim();
      if (!dados.categoriaId && categoriaAutomatica) dados.categoriaId = categoriaAutomatica.id;
    }
    const problemas = validarRascunho(dados);
    if (gerarTexto) {
      delete problemas.titulo;
      if (!dados.situacao) problemas.situacao = 'Conte de qual situação você quer sair.';
      if (!dados.categoriaId) problemas.categoriaId = categorias.length
        ? 'Escolha uma categoria para gerar o texto.'
        : 'As categorias estão indisponíveis. Você ainda pode salvar um rascunho.';
      if (dados.destinatarioId === undefined && !dados.destinatario) {
        problemas.modoDestinatario = 'Escolha para quem é a desculpa.';
      }
    }
    setErrosLocais(problemas);
    const primeiroCampo = Array.from(form.elements).find((controle) => Object.hasOwn(problemas, controle.name));
    if (primeiroCampo) {
      primeiroCampo.focus();
      return;
    }
    setErrosCancelados(null);
    if (gerarTexto) onGerar(dados);
    else onSubmit(dados);
  }

  function salvar(evento) {
    evento.preventDefault();
    enviar(evento.currentTarget, false);
  }

  function editar(evento) {
    const { name, value } = evento.target;
    const trocouModo = name === 'modoDestinatario';
    const resolvido = (campo) => (trocouModo ? campo.startsWith('destinatario') || campo === name : campo === name && value.trim() !== '');

    if (Object.keys(errosLocais).some(resolvido)) {
      setErrosLocais(Object.fromEntries(Object.entries(errosLocais).filter(([campo]) => !resolvido(campo))));
    }
    const externosResolvidos = Object.keys(externos).filter(resolvido);
    if (externosResolvidos.length) {
      setCorrigidos({ erros, campos: [...camposCorrigidos, ...externosResolvidos] });
    }
  }

  function cancelar(evento) {
    evento.currentTarget.form.reset();
    setModo('nenhum');
    setErrosLocais({});
    setErrosCancelados(erros);
    onCancel();
  }

  return (
    <form className="pedido-form" aria-label="Criar uma desculpa" aria-busy={carregando}
      noValidate onSubmit={salvar} onChange={editar}>
      <p className="pedido-form__instrucao">Conte a situação e escolha quem vai receber a mensagem. Para salvar um rascunho, só o título é obrigatório.</p>
      <fieldset className="pedido-form__campos" disabled={carregando}>
        <div className="pedido-form__colunas">
          <fieldset className="pedido-form__secao">
            <legend>Sua desculpa</legend>
            <CampoPedido name="titulo" rotulo="Título" erro={mensagens.titulo} required={!onGerar} maxLength={100}
              defaultValue={cenario?.titulo} autoComplete="off" placeholder="O jantar de sexta…" />
            <CampoPedido as="textarea" name="situacao" rotulo="Situação" erro={mensagens.situacao}
              defaultValue={cenario?.situacao} maxLength={500} rows={3} placeholder="De qual compromisso você quer escapar?" />
            <CampoPedido as="select" name="categoriaId" rotulo="Categoria" erro={mensagens.categoriaId} defaultValue="">
              <option value="">{onGerar && categoriaAutomatica ? 'Automática para gerar (' + categoriaAutomatica.nome + ')' : 'Sem categoria'}</option>
              {categorias.map(({ id, nome }) => <option key={id} value={id}>{nome}</option>)}
            </CampoPedido>
          </fieldset>
          <fieldset className="pedido-form__secao">
            <legend>Detalhes da conversa</legend>
            <CampoPedido as="textarea" name="contexto" rotulo="Contexto" erro={mensagens.contexto}
              maxLength={500} rows={3} placeholder="Ex.: meu ônibus atrasou ou minha internet caiu." />
            <SeletorDestinatario modo={modo} onModoChange={setModo} destinatarios={destinatarios} erros={mensagens} />
          </fieldset>
        </div>
        <div className="pedido-form__acoes">
          {onGerar && (
            <button className="pedido-botao pedido-botao--principal" type="button"
              onClick={(evento) => enviar(evento.currentTarget.form, true)}>Gerar desculpa</button>
          )}
          <button className={'pedido-botao ' + (onGerar ? 'pedido-botao--discreto' : 'pedido-botao--principal')} type="submit">
            {carregando && <span className="pedido-indicador" aria-hidden="true" />}
            {carregando ? 'Salvando rascunho…' : 'Salvar rascunho'}
          </button>
          <button className="pedido-botao pedido-botao--discreto" type="button" onClick={cancelar}>Cancelar</button>
        </div>
      </fieldset>
    </form>
  );
}
