const { normalizar, motivoExplicito, referenciaDeTempo } = require('./contextoDoPedido');

// O texto livre identifica a ocasião. Só vocabulário de saída conhecido entra na
// mensagem, para não copiar a intenção particular de quem está montando a desculpa.
const ocasioes = [
  ['reunião', 'a', 'reuniao', /\b(reuniao|reunioes|call|videoconferencia)\b/],
  ['aula', 'a', 'estudo', /\b(aulas?|faculdade|escola)\b/],
  ['prova', 'a', 'prova', /\b(prova|exame academico|avaliacao escolar)\b/],
  ['plantão', 'o', 'trabalho', /\b(plantao|turno)\b/],
  ['trabalho', 'o', 'trabalho', /\b(trabalho|expediente|escritorio)\b/],
  ['jantar', 'o', 'social', /\bjantar\b/],
  ['almoço', 'o', 'social', /\balmoco\b/],
  ['festa', 'a', 'social', /\bfesta\b/],
  ['aniversário', 'o', 'social', /\baniversario\b/],
  ['casamento', 'o', 'social', /\bcasamento\b/],
  ['formatura', 'a', 'social', /\bformatura\b/],
  ['churrasco', 'o', 'social', /\bchurrasco\b/],
  ['encontro', 'o', 'social', /\bencontro\b/],
  ['treino', 'o', 'atividade', /\b(treino|treinamento)\b/],
  ['futebol', 'o', 'esporte', /\b(futebol|pelada|futsal)\b/],
  ['vôlei', 'o', 'esporte', /\bvolei\b/],
  ['basquete', 'o', 'esporte', /\bbasquete\b/],
  ['ensaio', 'o', 'atividade', /\bensaio\b/],
  ['oficina', 'a', 'atividade', /\boficina\b/],
  ['mutirão', 'o', 'atividade', /\bmutirao\b/],
  ['entrevista', 'a', 'atividade', /\bentrevista\b/],
  ['consulta', 'a', 'atividade', /\bconsulta\b/],
  ['apresentação', 'a', 'atividade', /\bapresentacao\b/],
  ['passeio', 'o', 'social', /\bpasseio\b/],
  ['viagem', 'a', 'social', /\bviagem\b/],
  ['visita', 'a', 'social', /\bvisita\b/],
  ['cinema', 'o', 'social', /\bcinema\b/],
  ['show', 'o', 'social', /\bshow\b/],
  ['cerimônia', 'a', 'atividade', /\bcerimonia\b/],
  ['entrega', 'a', 'prazo', /\b(prazo|relatorio|entregar|entrega do projeto)\b/],
];

function compromissoMencionado(trecho) {
  const alvo = /\b(?:faltar|comparecer|ir|sair mais cedo|desmarcar|remarcar|adiar|perder|cancelar|participar)\s+(ao|à|no|na|do|da|o|a)\s+(\p{L}{3,30})(?:\s+(d[ao]s?|de)\s+(\p{L}{3,25}))?/iu.exec(trecho);
  if (!alvo) return null;
  const [, preposicao, palavra, de, complemento] = alvo;
  const nome = palavra.toLocaleLowerCase('pt-BR');
  // Detalhes temporais são tratados separadamente, para que "futebol de
  // sábado" não apareça na mensagem como "futebol de sábado no sábado".
  const temporal = /^(segunda|terça|quarta|quinta|sexta|sábado|domingo|hoje|amanhã|ontem)$/i;
  const detalhe = complemento && !temporal.test(complemento) ? ' ' + de + ' ' + complemento : '';
  const artigo = /^(à|na|da|a)$/i.test(preposicao) ? 'a' : 'o';
  return { nome, detalhe, artigo, tema: 'atividade' };
}

function identificarOcasiao(situacao, titulo, categoria) {
  for (const trecho of [situacao, titulo, categoria]) {
    const texto = normalizar(trecho);
    // Em "adiar a entrega do relatório para a reunião", o compromisso é o
    // relatório. Não reutilize complementos arbitrários escritos pelo usuário.
    const material = /\b(?:entrega(?:r)?|prazo)\s+(?:(?:de|d[ao]|[oa]|uma?)\s+)?(relatorio|projeto|planilha|atividade|trabalho|apresentacao)\b/.exec(texto)?.[1];
    if (material || (/\brelatorio\b/.test(texto) && /entreg|prazo|adiar/.test(texto))) {
      const nomes = { relatorio: 'o relatório', projeto: 'o projeto', planilha: 'a planilha',
        atividade: 'a atividade', trabalho: 'o trabalho', apresentacao: 'a apresentação' };
      return { nome: 'entrega', artigo: 'a', tema: 'prazo', material: nomes[material || 'relatorio'] };
    }
    const candidatas = ocasioes
      .map(([nome, artigo, tema, padrao]) => ({ nome, artigo, tema, posicao: texto.search(padrao) }))
      .filter(({ posicao }) => posicao >= 0)
      .sort((a, b) => a.posicao - b.posicao);
    const alvo = compromissoMencionado(trecho);
    if (alvo) {
      const nomeNormalizado = normalizar(alvo.nome);
      const conhecida = ocasioes.find(([, , , padrao]) => padrao.test(nomeNormalizado));
      if (conhecida) return { nome: conhecida[0] + alvo.detalhe, artigo: conhecida[1], tema: conhecida[2] };
      return { ...alvo, nome: alvo.nome + alvo.detalhe };
    }
    if (candidatas.length) return candidatas[0];
  }
  return { nome: 'compromisso', artigo: 'o', tema: 'atividade' };
}

function identificarAcao(texto) {
  if (/\b(sair|ir embora|voltar) (um pouco )?mais cedo\b|antes (do fim|do intervalo|de terminar)/.test(texto)) return 'sair';
  if (/\b(cheguei|entrei) (\d+ (minutos?|horas?) )?atrasad[oa]|\bme atrasei\b/.test(texto)) return 'atraso-passado';
  if (/\b(atrasar|atraso|atrasad[oa]|chegar (mais )?tarde)\b/.test(texto)) return 'atrasar';
  if (/\b(faltei|nao fui|nao compareci|nao consegui (ir|participar|comparecer)|perdi (a|o|uma|um) (aula|prova|reuniao|treino|jogo|evento|compromisso|prazo))\b/.test(texto)) return 'faltei';
  if (/\b(adiar|remarcar|reagendar|mudar (a data|o horario))\b/.test(texto)) return 'remarcar';
  if (/\b(desmarcar|cancelar)\b/.test(texto)) return 'desmarcar';
  return 'faltar';
}

function motivo(texto, tema, passado, explicito) {
  const motivos = [
    [/\b(internet|conexao|roteador|wifi|wi-fi)\b/, passado ? 'Minha conexão estava instável e precisei resolver isso.' : 'Minha conexão está instável e preciso resolver isso.'],
    [/\b(onibus|metro|trem|conducao)\b/, 'Tive um contratempo com o transporte.'],
    [/\b(transito|congestionamento)\b/, 'Peguei um trânsito bem mais pesado do que esperava.'],
    [/\b(carro|pneu|mecanico)\b/, 'Tive um problema com o carro que acabou mudando meus planos.'],
    [/\b(encanador|eletricista|tecnico|conserto)\b/, 'Precisei ficar em casa para acompanhar um conserto.'],
    [/\b(dentista|consulta medica)\b/, passado ? 'Precisei manter um horário de atendimento que já estava marcado.' : 'Preciso manter um horário de atendimento que já estava marcado.'],
  ];
  for (const [padrao, frase] of motivos) {
    if (padrao.test(texto)) return frase;
  }
  if (explicito === 'trabalho') return 'Recebi um chamado de última hora no trabalho para cobrir um turno.';
  if (explicito === 'familia') return passado ? 'Minha família precisou da minha ajuda naquele horário.' : 'Minha família está precisando da minha ajuda nesse horário.';
  if (tema === 'social' || tema === 'esporte') return 'Surgiu um imprevisto em casa e precisei mudar meus planos.';
  if (tema === 'trabalho' || tema === 'reuniao') return passado ? 'Precisei resolver uma pendência pessoal que não consegui remarcar.' : 'Preciso resolver uma pendência pessoal que não consegui remarcar.';
  if (tema === 'estudo' || tema === 'prova') return 'Um compromisso de família acabou coincidindo com o horário.';
  if (tema === 'prazo') return 'Perdi parte do tempo que tinha reservado para finalizar o material.';
  return passado ? 'Surgiu uma questão em casa que precisei resolver pessoalmente.' : 'Surgiu uma questão em casa que preciso resolver pessoalmente.';
}

function informarAcao(acao, ocasiao) {
  const { nome, artigo, tema } = ocasiao;
  const objeto = artigo + ' ' + nome;
  const destino = (artigo === 'o' ? 'ao ' : 'à ') + nome;
  const origem = 'd' + artigo + ' ' + nome;
  if (tema === 'prazo') return 'Não vou conseguir entregar ' + (ocasiao.material || 'o material') + ' no prazo combinado';
  switch (acao) {
    case 'sair': return 'Vou precisar sair mais cedo ' + origem;
    case 'atraso-passado': return 'Acabei chegando depois do horário combinado para ' + objeto;
    case 'atrasar': return 'Vou chegar um pouco mais tarde ' + destino;
    case 'faltei': return 'Por isso, não consegui comparecer ' + destino;
    case 'remarcar': return 'Preciso remarcar ' + objeto;
    case 'desmarcar': return 'Preciso desmarcar ' + objeto;
    default: return tema === 'reuniao' ? 'Não vou conseguir participar ' + origem : 'Não vou conseguir ir ' + destino;
  }
}

function fechamento(tema, acao, proximo, formal) {
  if (acao === 'atrasar') return proximo ? 'Te aviso quando estiver chegando.' : 'Aviso assim que estiver chegando.';
  if (acao === 'atraso-passado') return 'Se perdi alguma parte importante, posso colocar tudo em dia.';
  if (acao === 'sair') return 'Podemos combinar o que precisa ficar encaminhado antes de eu sair?';
  if (tema === 'prazo') return proximo ? 'Dá pra me dar um pouco mais de tempo?' : 'Podemos combinar um novo horário para a entrega?';
  if (acao === 'remarcar') return proximo ? 'Qual outro dia fica bom pra você?' : 'Qual outro horário seria conveniente?';
  if (tema === 'reuniao') return proximo ? 'Você me conta depois o que a turma combinou? Mando minha parte por mensagem.' : 'Posso enviar minha parte por escrito e acompanhar depois o que for decidido?';
  if (tema === 'trabalho') return proximo ? 'Me avisa se ficar alguma coisa urgente pra eu encaminhar?' : 'Posso deixar as prioridades alinhadas por mensagem.';
  if (tema === 'prova') return 'Como posso me informar sobre a possibilidade de uma segunda chamada?';
  if (tema === 'estudo') return formal ? 'Vou colocar a matéria em dia antes da próxima aula.' : 'Depois você consegue me passar o que foi visto na aula?';
  if (tema === 'social') return proximo ? 'Valeu por lembrar de mim! Vamos combinar outro dia?' : 'Agradeço o convite. Podemos combinar outra ocasião?';
  if (tema === 'esporte') return proximo ? 'Me chama para o próximo jogo?' : 'Podem organizar o jogo sem contar comigo desta vez.';
  return proximo ? 'Combinamos outro dia?' : 'Podemos conversar para encontrar outro horário?';
}

function comporTexto(pedido) {
  const { nome, tipo, proximidade } = pedido.destinatario;
  const formal = tipo === 'superior' || proximidade === 'baixa';
  const proximo = !formal && (proximidade === 'alta' || tipo === 'amigo' || tipo === 'familiar');
  const saudacao = formal ? 'Olá, ' + nome + '.' : (proximo ? 'Oi, ' + nome + '!' : 'Oi, ' + nome + '.');
  const ocasiao = identificarOcasiao(pedido.situacao, pedido.titulo, pedido.categoria.nome);
  const [compromisso] = pedido.situacao.split(/\b(?:porque|pois|já que|por causa de)\b/iu, 1);
  const acao = identificarAcao(normalizar(compromisso));
  const quando = referenciaDeTempo(compromisso);
  const passado = acao === 'faltei' || acao === 'atraso-passado';
  const motivoEscolhido = motivo(normalizar([pedido.contexto, pedido.situacao].filter(Boolean).join(' ')), ocasiao.tema, passado,
    motivoExplicito(pedido.situacao, pedido.contexto));
  const frase = informarAcao(acao, ocasiao) + quando + '.';
  const final = fechamento(ocasiao.tema, acao, proximo, formal);
  return { modelo: [ocasiao.nome, acao].join('/'), texto: [saudacao, motivoEscolhido, frase, final].join(' ') };
}

module.exports = { comporTexto };
