const { normalizar, motivoExplicito, referenciaDeTempo } = require('./contextoDoPedido');
const papeis = ['automatico', 'chefia', 'parente', 'mecanico'];

function motivoDaSugestao(pedido) {
  // O texto salvo começa com saudação e motivo. Ignorar a saudação impede
  // que nomes como "Família Silva" sejam confundidos com o motivo.
  const saudacao = ['Oi, ' + pedido.destinatarioNome + '!', 'Oi, ' + pedido.destinatarioNome + '.', 'Olá, ' + pedido.destinatarioNome + '.']
    .find((inicio) => pedido.texto.startsWith(inicio));
  const corpo = saudacao ? pedido.texto.slice(saudacao.length).trimStart() : pedido.texto;
  const primeiraFrase = normalizar(corpo.split(/[.!?]/u)[0]);
  const especificos = [
    ['carro', /carro|pneu|oficina/], ['internet', /conexao|roteador|internet/],
    ['transporte', /transporte|onibus/], ['transito', /transito/], ['conserto', /conserto/],
    ['atendimento', /horario de atendimento/], ['trabalho', /chamad[oa].*trabalho|cobrir.*plantao/],
  ];
  const reconhecido = especificos.find(([, padrao]) => padrao.test(primeiraFrase));
  if (reconhecido) return reconhecido[0];
  const explicito = motivoExplicito(pedido.situacao, pedido.contexto);
  if (explicito) return explicito;
  if (/familia/.test(primeiraFrase)) return 'familia';
  if (/material/.test(primeiraFrase)) return 'prazo';
  return 'pessoal';
}

function roteiroDeChefia(motivo, passado, horario) {
  const abertura = 'Oi, aqui é da coordenação. ';
  if (passado) {
    if (motivo === 'carro' || motivo === 'transporte' || motivo === 'transito') return abertura + 'Vi o recado de que você ficou sem conseguir chegar no horário. Conseguiu resolver o transporte? Me avisa quando puder.';
    if (motivo === 'familia') return abertura + 'Sua família tentou falar com você naquele horário. Deu tudo certo em casa? Me avisa se ainda precisar reorganizar o turno.';
    return abertura + 'A equipe ficou sem cobertura naquele horário e eu precisei te chamar de última hora. Quando puder, me liga para acertarmos a escala.';
  }
  if (motivo === 'trabalho') return abertura + 'O turno ficou sem cobertura' + horario + '. Você consegue vir mais cedo?';
  if (motivo === 'carro' || motivo === 'transporte' || motivo === 'transito') return abertura + 'Soube do problema no trajeto. Pode esperar em segurança e me avisar quando tiver como seguir? Vou reorganizar os horários da equipe por aqui.';
  if (motivo === 'familia' || motivo === 'atendimento') return abertura + 'Recebemos um recado da sua família pedindo que você ligue para casa. Consegue retornar assim que ouvir? Eu cuido da escala por aqui.';
  if (motivo === 'internet') return abertura + 'Sua conexão caiu no meio da conversa. Consegue me ligar pelo celular para combinarmos como retomar? A equipe está aguardando.';
  if (motivo === 'prazo') return abertura + 'Mudou a prioridade da entrega. Preciso revisar o material com você antes do envio. Consegue me ligar' + horario + '?';
  return abertura + 'Ficamos sem cobertura em um dos turnos. Preciso de você na equipe' + horario + '. Consegue me ligar para combinarmos a entrada?';
}

function roteiroDeParente(motivo, passado, horario, acao) {
  if (passado) {
    if (motivo === 'carro' || motivo === 'transporte' || motivo === 'transito') return 'Oi, sou eu. Conseguiu resolver a volta? Fiquei pensando em você depois daquela demora no caminho. Me avisa quando chegar em casa.';
    if (motivo === 'internet' || motivo === 'conserto') return 'Oi, sou eu. Valeu por ter ficado aqui para resolver aquele problema em casa. Quando puder, me conta se já está tudo funcionando.';
    return 'Oi, sou eu. Valeu por ter vindo me ajudar naquele horário. Foi tudo tão em cima da hora que nem consegui te agradecer direito.';
  }
  if (motivo === 'carro') return 'Oi, sou eu. O pessoal da oficina ligou aqui sobre o carro. Você consegue falar com eles antes de sair? Enquanto isso eu vejo uma carona pra você.';
  if (motivo === 'transporte' || motivo === 'transito') return 'Oi, sou eu. Vi seu recado sobre o atraso no caminho. Quer que eu te busque? Me manda onde você está que eu vejo como chegar aí.';
  if (motivo === 'internet') return 'Oi, sou eu. A internet de casa caiu de novo. Você consegue me ajudar a falar com o suporte? Já reiniciei o roteador e continua sem sinal.';
  if (motivo === 'conserto') return 'Oi, sou eu. O técnico mudou o horário e eu não vou conseguir estar em casa para receber. Você consegue ficar lá' + horario + '? Me avisa que eu confirmo com ele.';
  if (motivo === 'atendimento') return 'Oi, sou eu. A clínica confirmou o horário que a gente tinha combinado. Você consegue ir comigo' + horario + '? Me liga para acertarmos a saída.';
  if (motivo === 'trabalho') return 'Oi, sou eu. O pessoal do seu trabalho ligou aqui procurando por você. Pediram para retornar sobre a escala. Consegue falar com eles assim que ouvir?';
  if (acao === 'atrasar') return 'Oi, sou eu. Antes de você sair, consegue passar aqui em casa rapidinho? Surgiu uma coisa que eu não consigo resolver sem você. Me liga quando ouvir.';
  return 'Oi, sou eu. Preciso que você venha aqui em casa' + horario + '. Mudaram o horário de um compromisso de família e eu preciso de ajuda para levar o pessoal. Você consegue vir?';
}

function roteiroDeMecanico(motivo, passado, horario) {
  const abertura = 'Oi, tudo bem? Aqui é da oficina. ';
  if (passado) return abertura + 'A revisão do seu carro levou mais tempo do que eu tinha previsto. Liguei naquele horário porque precisava confirmar o serviço com você. Pode me retornar quando conseguir?';
  if (motivo === 'familia') return abertura + 'O carro que sua família ia usar ainda está aqui com a gente. Consegue passar' + horario + ' para conversarmos sobre o reparo antes de combinar a saída?';
  if (motivo === 'trabalho') return abertura + 'Olhei o carro que você usa para trabalhar e ainda falta verificar uma peça. Consegue me ligar' + horario + ' antes de seguir para o serviço?';
  return abertura + 'Encontrei um problema no seu carro e preciso da sua autorização para continuar o serviço. Você consegue passar na oficina' + horario + '? Se for mais fácil, me liga que eu explico.';
}

function contextoDoRecado(pedido, escolha) {
  const motivo = motivoDaSugestao(pedido);
  const automaticos = { carro: 'mecanico', trabalho: 'chefia', prazo: 'chefia' };
  const papel = escolha === 'automatico' ? (automaticos[motivo] || 'parente') : escolha;
  return { papel, motivo };
}

function montarRoteiro(pedido, escolha) {
  const { papel, motivo } = contextoDoRecado(pedido, escolha);
  const acao = pedido.modelo.split('/').pop();
  const passado = acao === 'faltei' || acao === 'atraso-passado';
  // A expressão de data é limitada à mesma forma pública usada no texto.
  const [compromisso] = pedido.situacao.split(/\b(?:porque|pois|já que|por causa de)\b/iu, 1);
  const horario = referenciaDeTempo(compromisso) || (acao === 'sair' ? ' agora' : '');
  const compor = { chefia: roteiroDeChefia, parente: roteiroDeParente, mecanico: roteiroDeMecanico };
  return { papel, texto: compor[papel](motivo, passado, horario, acao) };
}

module.exports = { montarRoteiro, contextoDoRecado, papeis };
