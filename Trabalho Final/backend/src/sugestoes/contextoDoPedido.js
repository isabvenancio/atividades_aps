function normalizar(texto) {
  return (texto || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

// Faltar ao trabalho é um compromisso, ser chamado pela chefia é um motivo.
function motivoExplicito(situacao, contexto) {
  const relato = normalizar([contexto, situacao].filter(Boolean).join('. '));
  const emprego = /\b(chefe|chefia|gerente|supervisor[a]?|coordenador[a]?|equipe)\b[^.!?]{0,30}\b(chamou|convocou|convocando|chamando|pedindo|pediu|precisa|ligou)\b|\b(urgencia|emergencia|chamado|imprevisto)\b[^.!?]{0,18}\b(trabalho|plantao|empresa|escritorio|equipe)\b|\b(cobrir|assumir|antecipar) (um |o )?(plantao|turno)\b/;
  const familia = /\b(mae|pai|irma|irmao|avo|parente|familia)\b[^.!?]{0,28}\b(pediu|precisa|ligou|chamou|passou mal|esta doente)\b|\b(urgencia|emergencia|problema|compromisso|imprevisto) (em |de |na |com a )?familia\b|\b(buscar|acompanhar|ajudar) (meu|minha|o meu|a minha) (filh[oa]|mae|pai|av[oa])\b/;
  if (emprego.test(relato)) return 'trabalho';
  if (familia.test(relato)) return 'familia';
  return null;
}

function referenciaDeTempo(situacao) {
  const tempo = /\b(depois de amanhã|amanhã|hoje|ontem|nesta semana|na próxima semana|(?:na|nesta) (?:segunda|terça|quarta|quinta|sexta)(?:-feira)?|(?:no|neste) (?:sábado|domingo))(?!\p{L})/iu.exec(situacao);
  if (tempo) return ' ' + tempo[0].toLocaleLowerCase('pt-BR');
  const dia = /\bde (segunda|terça|quarta|quinta|sexta|sábado|domingo)(-feira)?(?!\p{L})/iu.exec(situacao);
  if (!dia) return '';
  const preposicao = /sábado|domingo/i.test(dia[1]) ? ' no ' : ' na ';
  return preposicao + dia[1].toLocaleLowerCase('pt-BR') + (dia[2] || '');
}

module.exports = { normalizar, motivoExplicito, referenciaDeTempo };
