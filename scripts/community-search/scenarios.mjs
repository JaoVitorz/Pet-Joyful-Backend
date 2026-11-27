export const scenarios = [
  {
    id: 'consulta', animal: 'gato', category: 'dica',
    examples: [
      ['A caixa deixou de ser um mistério', 'Deixei a bolsa de transporte aberta na sala e [pet] começou a entrar por conta própria.'],
      ['A manta fez diferença no trajeto', 'Na ida à consulta levei a manta que [pet] usa em casa. Ouvi bem menos miado no carro.'],
      ['Esperamos num canto mais quieto', 'Quando chegamos à clínica, [pet] ficou agitado com o barulho. Pedi para esperar num canto mais silencioso.'],
    ],
    queries: ['Meu gato entra em pânico quando vai ao veterinário', 'Como levar um felino assustado para uma consulta?', 'O que ajuda o bichano a tolerar a viagem até o consultório?'],
  },
  {
    id: 'areia', animal: 'gato', category: 'outros',
    examples: [
      ['Mudança no banheiro', 'Troquei o granulado e [pet] começou a fazer xixi no tapete. Voltei para a areia de antes até entender a causa.'],
      ['Uma segunda bandeja', 'Deixei outra caixa sanitária longe da máquina de lavar. [pet] passou a procurar aquele canto.'],
      ['A bandeja ficou no corredor', 'Eu tinha deixado o banheiro felino ao lado da comida. [pet] voltou a usar a caixa quando mudei de lugar.'],
    ],
    queries: ['Meu gato parou de fazer xixi na caixinha', 'Onde colocar a caixa de areia do felino?', 'Meu bichano está evitando a bandeja sanitária'],
  },
  {
    id: 'arranhar', animal: 'gato', category: 'dica',
    examples: [
      ['O braço do sofá', '[pet] sempre esticava as unhas no estofado. Coloquei um poste de sisal exatamente naquele lugar.'],
      ['O arranhador foi para a janela', 'Ninguém dava bola para o papelão no corredor. Depois que mudei de lugar, [pet] começou a usar.'],
      ['Um poste que não balança', '[pet] largava o arranhador quando ele tombava. Com uma base firme, o móvel da sala ganhou descanso.'],
    ],
    queries: ['O gato está estragando meu sofá', 'Como fazer o felino usar o arranhador?', 'O que ajuda a proteger o estofado das garras?'],
  },
  {
    id: 'integracao', animal: 'gato', category: 'outros',
    examples: [
      ['Porta fechada no começo', '[pet] ficou em um quarto separado do recém-chegado. Trocamos mantas para apresentar os cheiros.'],
      ['Devagar com o filhote', '[pet] ouviu o mais novo atrás da porta durante a primeira semana, antes de os dois se verem.'],
      ['O primeiro encontro durou pouco', 'Deixei os dois felinos se afastarem quando quiseram. [pet] logo voltou a olhar por curiosidade.'],
    ],
    queries: ['Como apresentar meu gato ao novo filhote?', 'Tem um felino novo em casa e o outro estranhou', 'Como ajudar dois gatos a se acostumarem?'],
  },
  {
    id: 'fogos', animal: 'cachorro', category: 'outros',
    examples: [
      ['A virada aqui em casa', 'Quando começaram os rojões, fechei a janela e [pet] correu para o quarto mais quieto.'],
      ['O estrondo veio da rua', '[pet] passou parte da festa no próprio cantinho e só saiu quando pararam os estouros.'],
      ['Reservamos um lugar sossegado', 'Na noite dos fogos fiquei perto de [pet] e deixei livre o espaço onde costuma dormir.'],
    ],
    queries: ['Meu cachorro treme quando soltam fogos', 'Como acalmar um cão assustado no réveillon?', 'O pet tem medo de rojões durante festas'],
  },
  {
    id: 'guia', animal: 'cachorro', category: 'dica',
    examples: [
      ['A rua do quarteirão', '[pet] puxava a correia sempre que via outro cão. Comecei a parar e retomar no trecho mais calmo.'],
      ['Treino de peitoral', 'Fiz voltas curtas com [pet] para praticar andar perto de mim durante a caminhada.'],
      ['Um passeio sem pressa', 'Recompensei [pet] nas horas em que a guia ficou frouxa. Aos poucos a volta no quarteirão melhorou.'],
    ],
    queries: ['Meu cachorro me arrasta na rua', 'Como passear com um cão que puxa muito?', 'Como ensinar um filhote a andar com coleira?'],
  },
  {
    id: 'calor', animal: 'cachorro', category: 'dica',
    examples: [
      ['Saímos mais cedo', 'No verão comecei a sair com [pet] antes do sol forte porque a calçada esquentava demais.'],
      ['Pelo lado da sombra', 'Deixei o passeio com [pet] para o fim da tarde e escolhi o caminho entre as árvores.'],
      ['O chão ainda estava quente', 'Toquei no asfalto e suspendi a caminhada com [pet]. Preferi esperar até o pavimento esfriar.'],
    ],
    queries: ['Quando passear sem queimar as patas no asfalto?', 'O chão está quente demais para meu cão?', 'Qual horário usar para sair no calor com o cachorro?'],
  },
  {
    id: 'adocao', animal: 'cachorro', category: 'adocao',
    examples: [
      ['Sábado no abrigo', 'A ONG vai apresentar cães adultos para famílias interessadas. Fui com [pet] só para conversar com os voluntários.'],
      ['Conheci os voluntários', 'Na visita, explicaram como conhecer animais que precisam de um novo lar. Também perguntaram como é a rotina de [pet].'],
      ['A feira da praça', 'Passei no encontro de adoção sem [pet] para entender como funciona a conversa inicial e conhecer os cães.'],
    ],
    queries: ['Onde posso conhecer um cão para adotar?', 'Quero visitar um abrigo e encontrar um pet', 'Tem encontro com animais que precisam de família?'],
  },
];
