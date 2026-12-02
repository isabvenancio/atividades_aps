const { normalizar } = require('./contextoDoPedido');
const { contextoDoRecado } = require('./roteiroDeVoz');

function cenaNaOficina(pedido) {
  const relato = normalizar([pedido.situacao, pedido.contexto].filter(Boolean).join(' '));
  if (/\b(pneu|roda|borracharia)\b/.test(relato)) {
    return 'Um carro na oficina com uma roda removida. Ao lado do elevador, o pneu murcho e as ferramentas estão no chão.';
  }
  if (/\b(bateria|alternador)\b/.test(relato)) {
    return 'Um carro com o capô aberto na oficina. As pontas de um multímetro estão ligadas aos terminais da bateria.';
  }
  if (/\b(freio|freios|pastilha|pastilhas)\b/.test(relato)) {
    return 'Um carro suspenso na oficina com o disco de freio exposto. Um jogo de pastilhas está sobre a bancada ao lado.';
  }
  return 'Um carro parado na baia da oficina, com o capô aberto e uma lanterna de inspeção iluminando o motor. Há um carrinho de ferramentas ao lado.';
}

const cenasDaChefia = {
  prazo: 'Uma mesa de trabalho com amostras e pastas abertas para revisão, sob a luz de uma luminária. A cadeira ao lado está puxada para uma segunda pessoa.',
  internet: 'Em uma sala de trabalho, um roteador com luz de conexão vermelha está ao lado de um notebook aberto e de um telefone na mesa.',
};

const cenasDoParente = {
  carro: 'Um carro na oficina visto da área de espera. Na bancada próxima há uma chave de carro e, ao fundo, o capô está aberto para inspeção.',
  transporte: 'Um ponto de ônibus de bairro com bancos vazios, visto de um carro estacionado junto à calçada para buscar alguém.',
  transito: 'Uma fila de carros parados na rua, vista da calçada de um bairro. Ao fundo, as luzes de freio se estendem até a esquina.',
  internet: 'Um roteador doméstico com a luz de conexão vermelha e o cabo de rede solto, sobre uma pequena mesa da sala.',
  conserto: 'Uma caixa de ferramentas aberta no chão de uma cozinha, junto a um armário sob a pia aberto e um balde para o conserto.',
  atendimento: 'Uma sala de espera de clínica de bairro com duas cadeiras, uma bolsa pousada em uma delas e a porta do consultório ao fundo.',
  trabalho: 'Sobre a mesa da entrada de uma casa, um telefone ao lado das chaves e de uma bolsa de trabalho pronta para sair.',
};

function montarCena(pedido, escolha) {
  const { papel, motivo } = contextoDoRecado(pedido, escolha);
  let cena;
  if (papel === 'mecanico') {
    cena = cenaNaOficina(pedido);
  } else if (papel === 'chefia') {
    cena = cenasDaChefia[motivo] || 'Um posto de trabalho vazio durante a troca de turno. Há um rádio e um molho de chaves no balcão enquanto a equipe se organiza ao fundo.';
  } else {
    cena = cenasDoParente[motivo] || 'No hall de uma casa, duas bolsas estão prontas junto à porta aberta. Um familiar com as chaves na mão espera uma carona para o compromisso.';
  }
  return { papel, cena };
}

function descreverParaOModelo(cena) {
  return 'Fotografia cotidiana e natural, em enquadramento horizontal. ' + cena
    + ' Destaque os objetos que explicam a situação. Luz ambiente, sem texto sobreposto, marcas, placas legíveis ou rostos identificáveis.';
}

module.exports = { montarCena, descreverParaOModelo };
