import type { BandManagerOffer, BandManagerState, BandSimulationState, CareerSave, ManagerOfferType } from '../data/types';

const MANAGER_UNLOCK_FAME = 2200;

type OfferTemplate = Omit<BandManagerOffer, 'id' | 'createdDay' | 'expiresDay' | 'status' | 'completedShows'> & { minFame: number };

const OFFER_POOL: OfferTemplate[] = [
  { type:'interview', title:'Entrevista no Frequência Local', source:'Rádio Frequência', description:'Uma conversa ao vivo sobre a origem da banda, influências e os próximos passos da carreira.', terms:'Entrevista de 45 minutos. A banda precisa comparecer e divulgar o programa.', cashReward:70, fameReward:16, weeklyPayout:0, commissionPercent:0, durationDays:0, requiredShows:0, minFame:2200 },
  { type:'radio', title:'Sessão acústica na Rádio Garagem', source:'Rádio Garagem', description:'Uma sessão curta com duas músicas e uma conversa sobre a cena independente.', terms:'Participação única. A emissora poderá usar um trecho da apresentação na divulgação.', cashReward:55, fameReward:13, weeklyPayout:0, commissionPercent:0, durationDays:0, requiredShows:0, minFame:2200 },
  { type:'showcase', title:'Showcase do Circuito Autoral', source:'Circuito Autoral', description:'Uma apresentação para produtores, casas de show e curadores da cena local.', terms:'Showcase único. A avaliação do público e dos curadores pode gerar novos convites.', cashReward:125, fameReward:24, weeklyPayout:0, commissionPercent:0, durationDays:0, requiredShows:0, minFame:2200 },
  { type:'private-event', title:'Apresentação em evento privado', source:'Agência Horizonte', description:'Um contratante procura uma banda para uma apresentação exclusiva em um evento fechado.', terms:'Cachê fechado, repertório combinado e apresentação sem exclusividade futura.', cashReward:190, fameReward:12, weeklyPayout:0, commissionPercent:0, durationDays:0, requiredShows:0, minFame:2200 },
  { type:'record-label', title:'Proposta de contrato com selo independente', source:'Selo Contracorrente', description:'Um selo independente quer investir no próximo lançamento e aproximar a banda de uma estrutura profissional.', terms:'Adiantamento de R$ 420. O selo retém 18% da receita de lançamentos durante 30 dias de contrato.', cashReward:420, fameReward:8, weeklyPayout:0, commissionPercent:18, durationDays:30, requiredShows:0, minFame:5000 },
  { type:'distribution', title:'Acordo de distribuição digital', source:'Norte Distribuição', description:'Uma distribuidora oferece colocar os próximos lançamentos da banda em plataformas digitais e organizar os repasses.', terms:'Adiantamento de R$ 180. Comissão de 10% sobre receitas de álbuns por 45 dias.', cashReward:180, fameReward:5, weeklyPayout:0, commissionPercent:10, durationDays:45, requiredShows:0, minFame:5000 },
  { type:'festival', title:'Convite para o Festival das Docas', source:'Festival das Docas', description:'A organização quer incluir a banda em uma noite dedicada a novos nomes da região.', terms:'Participação única com horário definido pela produção. Cachê e exposição regional.', cashReward:260, fameReward:42, weeklyPayout:0, commissionPercent:0, durationDays:0, requiredShows:0, minFame:5000 },
  { type:'sponsorship', title:'Parceria com marca de equipamentos', source:'Ponte Amplificadores', description:'Uma marca regional oferece apoio financeiro em troca de presença nos materiais de divulgação e uso dos equipamentos.', terms:'R$ 160 de entrada e R$ 85 por semana durante 28 dias. A marca espera menções públicas ocasionais.', cashReward:160, fameReward:8, weeklyPayout:85, commissionPercent:0, durationDays:28, requiredShows:0, minFame:9000 },
  { type:'tour', title:'Mini turnê de três apresentações', source:'Rota Independente', description:'Um produtor propõe uma rota curta por casas parceiras. O empresário cuida da agenda e dos contatos locais.', terms:'Realize três shows enquanto o acordo estiver ativo. O cachê total será pago ao concluir a rota.', cashReward:620, fameReward:58, weeklyPayout:0, commissionPercent:0, durationDays:18, requiredShows:3, minFame:9000 },
  { type:'collaboration', title:'Colaboração com artista convidado', source:'Estúdio Quarto Norte', description:'Um artista da região quer gravar uma faixa em parceria com a banda e divulgar o lançamento em conjunto.', terms:'Participação única em uma colaboração. A divisão artística deve ser combinada antes da gravação.', cashReward:150, fameReward:34, weeklyPayout:0, commissionPercent:0, durationDays:0, requiredShows:0, minFame:9000 },
  { type:'festival', title:'Palco principal do Festival Serra Elétrica', source:'Serra Elétrica Produções', description:'A produção oferece um horário de destaque em um festival de alcance nacional.', terms:'Apresentação de destaque, exigência de pontualidade e material de divulgação oficial.', cashReward:480, fameReward:72, weeklyPayout:0, commissionPercent:0, durationDays:0, requiredShows:0, minFame:15000 },
  { type:'advertising', title:'Campanha publicitária nacional', source:'Estúdio Prisma', description:'Uma agência quer licenciar a imagem da banda para uma campanha de uma marca ligada à cultura jovem.', terms:'Pagamento único de R$ 520. Uso de imagem limitado à campanha e ao período acordado.', cashReward:520, fameReward:22, weeklyPayout:0, commissionPercent:0, durationDays:0, requiredShows:0, minFame:15000 },
  { type:'record-label', title:'Interesse de uma gravadora nacional', source:'Gravadora Atlas', description:'Uma gravadora de maior porte quer negociar um contrato para os próximos lançamentos e uma campanha de divulgação.', terms:'Adiantamento de R$ 900. Retenção de 25% das receitas de álbuns durante 45 dias. Leia os termos antes de aceitar.', cashReward:900, fameReward:12, weeklyPayout:0, commissionPercent:25, durationDays:45, requiredShows:0, minFame:24000 }
];

const citySource = (city: string, type: ManagerOfferType): string => {
  if (city === 'porto-vesper') return type === 'festival' ? 'Festival das Docas' : type === 'interview' || type === 'radio' ? 'Rádio Maré' : 'Agência Cais';
  if (city === 'serra-brava') return type === 'festival' ? 'Serra Elétrica Produções' : type === 'interview' || type === 'radio' ? 'Rádio Linha de Ferro' : 'Agência Altitude';
  return type === 'interview' || type === 'radio' ? 'Rádio Garagem' : 'Circuito da Cidade';
};

function appendLog(state: BandSimulationState, message: string): BandSimulationState {
  return { ...state, log: [...(state.log ?? []), message].slice(-8) };
}

function createOffer(template: OfferTemplate, day: number, index: number, city: string): BandManagerOffer {
  return {
    ...template,
    source: citySource(city, template.type) || template.source,
    id: 'manager-' + day + '-' + index,
    createdDay: day,
    expiresDay: day + 4,
    status: 'pending',
    completedShows: 0
  };
}

function createManager(day: number, city: string): BandManagerState {
  const initial = OFFER_POOL.filter((offer) => offer.minFame <= MANAGER_UNLOCK_FAME).slice(0, 2);
  return {
    name: 'Caio Valença',
    agency: 'Valença Management',
    hiredDay: day,
    trust: 50,
    offers: initial.map((offer, index) => createOffer(offer, day, index + 1, city)),
    nextOfferDay: day + 2,
    lastProcessedDay: day,
    lastMaintenanceDay: day,
    maintenanceReport: 'Primeira análise concluída. Estou organizando a agenda, os contatos e a apresentação profissional da banda.',
    completedDeals: 0,
    declinedDeals: 0
  };
}

export function unlockBandManager(state: BandSimulationState, day: number): BandSimulationState {
  if ((state.fame ?? 0) < MANAGER_UNLOCK_FAME || state.manager) return state;
  const city = state.currentCity ?? 'hometown';
  const manager = createManager(day, city);
  return appendLog({ ...state, manager }, 'Novo representante contratado: Caio Valença, da Valença Management. A gestão profissional da banda está desbloqueada.');
}

export function ensureBandManager(state: BandSimulationState, day: number): BandSimulationState {
  return unlockBandManager(state, day);
}

function managerFame(state: BandSimulationState, points: number, day: number): BandSimulationState {
  if (points <= 0) return state;
  const currentDay = state.fameDay ?? day;
  const earned = currentDay === day ? (state.fameEarnedToday ?? 0) : 0;
  const fame = Math.max(0, state.fame ?? 0);
  const level = fame >= 55000 ? 10 : fame >= 36000 ? 9 : fame >= 24000 ? 8 : fame >= 15000 ? 7 : fame >= 9000 ? 6 : fame >= 5000 ? 5 : fame >= 2200 ? 4 : fame >= 900 ? 3 : fame >= 300 ? 2 : 1;
  const award = Math.max(1, Math.round(points * (1 + (level - 1) * 0.12)));
  if (!award) return state;
  return { ...state, fame: (state.fame ?? 0) + award, fameDay: day, fameEarnedToday: earned + award };
}

function trimOffers(offers: BandManagerOffer[]): BandManagerOffer[] {
  const active = offers.filter((offer) => offer.status === 'pending' || offer.status === 'active');
  const history = offers.filter((offer) => !['pending', 'active'].includes(offer.status)).slice(-8);
  return [...active, ...history].slice(-16);
}

export function advanceManagerDay(save: CareerSave): CareerSave {
  const original = save.gameplay ? ensureBandManager(save.gameplay, save.day) : undefined;
  const manager = original?.manager;
  if (!original || !manager || save.day <= manager.lastProcessedDay) return original ? { ...save, gameplay: original } : save;
  let cash = save.cash;
  let nextManager: BandManagerState = { ...manager, offers: [...manager.offers] };
  let state: BandSimulationState = original;
  for (let day = manager.lastProcessedDay + 1; day <= save.day; day += 1) {
    nextManager.offers = nextManager.offers.map((offer) => {
      if (offer.status === 'pending' && day > offer.expiresDay) {
        state = appendLog(state, 'A proposta "' + offer.title + '" expirou sem resposta.');
        return { ...offer, status: 'expired' };
      }
      if (offer.status === 'active' && offer.type === 'sponsorship' && day <= offer.expiresDay && day > offer.createdDay && (day - offer.createdDay) % 7 === 0) {
        cash += offer.weeklyPayout;
        state = appendLog(state, 'Pagamento semanal recebido: R$ ' + offer.weeklyPayout + ' · ' + offer.source + '.');
      }
      if (offer.status === 'active' && day >= offer.expiresDay) {
        const unfinishedTour = offer.type === 'tour' && offer.completedShows < offer.requiredShows;
        state = appendLog(state, unfinishedTour
          ? 'A rota "' + offer.title + '" terminou antes de todas as apresentações. O empresário encerrou o compromisso sem liberar o cachê final.'
          : 'O contrato "' + offer.title + '" chegou ao fim. O empresário arquivou os termos.');
        return { ...offer, status: unfinishedTour ? 'expired' : 'completed' };
      }
      return offer;
    });
    if (day - nextManager.lastMaintenanceDay >= 7) {
      const energy = state.energy;
      const chemistry = state.chemistry;
      const health = state.health?.physical ?? 100;
      const alerts = [
        energy < 30 ? 'energia baixa' : '',
        chemistry < 30 ? 'sintonia da banda precisa de atenção' : '',
        health < 40 ? 'condição física exige recuperação' : '',
        cash < 100 ? 'caixa da banda está baixo' : ''
      ].filter(Boolean);
      nextManager.maintenanceReport = alerts.length
        ? 'Revisão semanal: ' + alerts.join('; ') + '. Recomendo reorganizar os compromissos e priorizar a recuperação.'
        : 'Revisão semanal concluída: agenda, contratos, pagamentos e compromissos estão em dia.';
      nextManager.lastMaintenanceDay = day;
      state = appendLog(state, 'Caio concluiu a revisão administrativa semanal da banda.');
    }
    if (day >= nextManager.nextOfferDay && nextManager.offers.filter((offer) => offer.status === 'pending').length < 3) {
      const fame = state.fame ?? 0;
      const available = OFFER_POOL.filter((offer) => offer.minFame <= fame);
      const unused = available.filter((offer) => !nextManager.offers.some((existing) => existing.type === offer.type && ['pending', 'active'].includes(existing.status)));
      const pool = unused.length ? unused : available;
      if (pool.length) {
        const template = pool[(day + nextManager.offers.length + (fame % 7)) % pool.length];
        const newOffer = createOffer(template, day, nextManager.offers.length + 1, state.currentCity ?? 'hometown');
        nextManager.offers.push(newOffer);
        state = appendLog(state, 'Nova proposta recebida pelo empresário: ' + newOffer.title + '.');
      }
      nextManager.nextOfferDay = day + 3;
    }
    nextManager.lastProcessedDay = day;
  }
  nextManager.offers = trimOffers(nextManager.offers);
  return { ...save, cash, gameplay: { ...state, manager: nextManager }, updatedAt: new Date().toISOString() };
}

export function respondToManagerOffer(save: CareerSave, offerId: string, decision: 'accept' | 'decline'): CareerSave {
  const state = save.gameplay ? ensureBandManager(save.gameplay, save.day) : undefined;
  const manager = state?.manager;
  if (!state || !manager) return save;
  const offer = manager.offers.find((item) => item.id === offerId);
  if (!offer || offer.status !== 'pending' || save.day > offer.expiresDay) return save;
  const isLongTerm = ['record-label', 'distribution', 'sponsorship', 'tour'].includes(offer.type);
  if (decision === 'accept' && isLongTerm && manager.offers.filter((item) => item.status === 'active').length >= 4) {
    return { ...save, gameplay: appendLog(state, 'A banda já possui quatro contratos ativos. Caio recomenda concluir ou encerrar um acordo antes de assumir outra obrigação.') };
  }
  const offers = manager.offers.map((item) => item.id !== offerId ? item : {
    ...item,
    status: decision === 'decline' ? 'declined' as const : isLongTerm ? 'active' as const : 'completed' as const,
    ...(decision === 'accept' && isLongTerm ? { createdDay: save.day, expiresDay: save.day + offer.durationDays, completedShows: 0 } : {})
  });
  if (decision === 'decline') {
    const nextManager = { ...manager, trust: Math.max(0, manager.trust - 1), declinedDeals: manager.declinedDeals + 1, offers: trimOffers(offers) };
    return { ...save, gameplay: appendLog({ ...state, manager: nextManager }, 'Proposta recusada: ' + offer.title + '. O empresário seguirá buscando alternativas.') };
  }
  let cash = save.cash;
  let nextState: BandSimulationState = state;
  if (offer.type !== 'tour') cash += offer.cashReward;
  if (offer.type !== 'tour') nextState = managerFame(nextState, offer.fameReward, save.day);
  const nextManager: BandManagerState = {
    ...manager,
    trust: Math.min(100, manager.trust + 2),
    completedDeals: manager.completedDeals + 1,
    offers: trimOffers(offers)
  };
  const message = isLongTerm
    ? 'Acordo aceito: ' + offer.title + '. Caio acompanhará prazos e obrigações.'
    : 'Compromisso confirmado: ' + offer.title + '. O empresário cuidará dos contatos e da agenda.';
  nextState = appendLog({ ...nextState, manager: nextManager }, message);
  return { ...save, cash, gameplay: nextState, updatedAt: new Date().toISOString() };
}

export function recordManagerShow(save: CareerSave): CareerSave {
  const state = save.gameplay;
  const manager = state?.manager;
  if (!state || !manager) return save;
  const tour = manager.offers.find((offer) => offer.status === 'active' && offer.type === 'tour');
  if (!tour) return save;
  const completedShows = tour.completedShows + 1;
  if (completedShows < tour.requiredShows) {
    const offers = manager.offers.map((offer) => offer.id === tour.id ? { ...offer, completedShows } : offer);
    return { ...save, gameplay: appendLog({ ...state, manager: { ...manager, offers } }, 'Etapa da turnê concluída: ' + completedShows + '/' + tour.requiredShows + ' apresentações.') };
  }
  const offers = manager.offers.map((offer) => offer.id === tour.id ? { ...offer, completedShows, status: 'completed' as const } : offer);
  const rewarded = managerFame({ ...state, manager: { ...manager, offers } }, tour.fameReward, save.day);
  return {
    ...save,
    cash: save.cash + tour.cashReward,
    gameplay: appendLog(rewarded, 'Turnê concluída! Cachê total de R$ ' + tour.cashReward + ' recebido.'),
    updatedAt: new Date().toISOString()
  };
}

export function getManagerRoyaltyPercent(state: BandSimulationState): number {
  return Math.min(35, (state.manager?.offers ?? [])
    .filter((offer) => offer.status === 'active' && ['record-label', 'distribution'].includes(offer.type))
    .reduce((total, offer) => total + offer.commissionPercent, 0));
}
