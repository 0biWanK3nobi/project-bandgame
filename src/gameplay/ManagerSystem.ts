import type { BandManagerOffer, BandManagerState, BandSimulationState, CareerSave, ManagerOfferType } from '../data/types';
import { advanceCareerMonths, getCalendarDate, getDayNumberAfterMonths } from './ApartmentTime';
import { getFameTier } from './FameSystem';

const MANAGER_UNLOCK_FAME = 2200;
const TOUR_RECOVERY_DAYS = 60;

const TOUR_REWARDS = [
  { cash:[15000,22000], fame:[1000,1400], fans:[5000,8000], reputation:[10,16] },
  { cash:[22000,35000], fame:[1400,2000], fans:[8000,15000], reputation:[12,20] },
  { cash:[35000,55000], fame:[2000,3000], fans:[15000,25000], reputation:[15,24] },
  { cash:[55000,85000], fame:[3000,4500], fans:[25000,45000], reputation:[18,28] },
  { cash:[85000,130000], fame:[4500,6500], fans:[45000,70000], reputation:[22,32] },
  { cash:[130000,200000], fame:[6500,9000], fans:[70000,120000], reputation:[25,35] }
] as const;
const ALBUM_MONTHLY_BASE = [
  { max:39, min:300, maxValue:900 },
  { max:59, min:900, maxValue:1800 },
  { max:74, min:1800, maxValue:3500 },
  { max:89, min:3500, maxValue:6500 },
  { max:100, min:6500, maxValue:10000 }
] as const;
function tourTierIndex(fame: number): number {
  const level = getFameTier(fame).level;
  return level <= 2 ? 0 : level === 3 ? 1 : level === 4 ? 2 : level === 5 ? 3 : level <= 8 ? 4 : 5;
}
function tierValue(range: readonly [number, number], progress: number): number {
  return Math.round(range[0] + (range[1] - range[0]) * Math.max(0, Math.min(1, progress)));
}
function getAlbumMonthlyRevenue(album: NonNullable<BandSimulationState['albums']>[number], state: BandSimulationState, day: number): number {
  const quality = Math.max(0, Math.min(100, Number(album.quality) || 0));
  const band = ALBUM_MONTHLY_BASE.find((item) => quality <= item.max) ?? ALBUM_MONTHLY_BASE[4];
  const bandIndex = ALBUM_MONTHLY_BASE.indexOf(band);
  const lowerQuality = bandIndex === 0 ? 0 : ALBUM_MONTHLY_BASE[bandIndex - 1].max + 1;
  const qualityProgress = (quality - lowerQuality) / Math.max(1, band.max - lowerQuality);
  const base = band.min + (band.maxValue - band.min) * qualityProgress;
  const fans = Math.max(0, state.fans ?? 0);
  const fame = Math.max(0, state.fame ?? 0);
  const popularity = 0.75 + Math.min(1.25, Math.log10(fans + 1) / 5) + Math.min(0.8, fame / 70000);
  const trackFactor = 0.85 + Math.min(0.45, (album.trackIds?.length ?? 3) * 0.05);
  const ageMonths = Math.max(0, Math.floor((day - (album.releaseDay ?? day)) / 30));
  const lifecycle = ageMonths <= 2 ? 1.35 : ageMonths <= 5 ? 1.15 : ageMonths <= 11 ? 1 : ageMonths <= 17 ? 0.82 : ageMonths <= 23 ? 0.65 : Math.max(0.2, 0.65 - (ageMonths - 23) * 0.018);
  const promotion = day >= (album.promotionBoostFromDay ?? 0) && day <= (album.promotionBoostUntilDay ?? 0) ? Math.max(1, album.promotionBoostMultiplier ?? 1) : 1;
  return Math.max(0, Math.round(base * popularity * trackFactor * lifecycle * promotion));
}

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
  { type:'tour', title:'Turnê regular · circuito de três shows', source:'Rota Independente', description:'Um circuito de apresentações por casas parceiras, sem campanha de lançamento associada. A agenda de estrada ocupa cinco meses da carreira.', terms:'Ao aceitar, a turnê é simulada integralmente: o calendário avança cinco meses, o cachê e as recompensas são liberados e a banda retorna completamente esgotada.', cashReward:620, fameReward:58, weeklyPayout:0, commissionPercent:0, durationDays:150, requiredShows:3, minFame:2200, tourKind:'standard' },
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
    nextOfferDay: day + 7,
    lastProcessedDay: day,
    lastMaintenanceDay: day,
    maintenanceReport: 'Primeira análise concluída. Estou organizando a agenda, os contatos e a apresentação profissional da banda.',
    completedDeals: 0,
    declinedDeals: 0
  };
}

export function unlockBandManager(state: BandSimulationState, day: number): BandSimulationState {
  const hasReleasedAlbum = (state.albums ?? []).some((album) => album.released);
  if (!hasReleasedAlbum || state.manager) return state;
  const city = state.currentCity ?? 'hometown';
  const manager = createManager(day, city);
  return appendLog({ ...state, manager }, 'Novo representante contratado: Caio Valença, da Valença Management. A gestão profissional da banda está desbloqueada.');
}

export function ensureBandManager(state: BandSimulationState, day: number): BandSimulationState {
  return unlockBandManager(state, day);
}

function managerFame(state: BandSimulationState, points: number, day: number, scaleByCareer = true): BandSimulationState {
  if (points <= 0) return state;
  const currentDay = state.fameDay ?? day;
  const earned = currentDay === day ? (state.fameEarnedToday ?? 0) : 0;
  const fame = Math.max(0, state.fame ?? 0);
  const level = fame >= 55000 ? 10 : fame >= 36000 ? 9 : fame >= 24000 ? 8 : fame >= 15000 ? 7 : fame >= 9000 ? 6 : fame >= 5000 ? 5 : fame >= 2200 ? 4 : fame >= 900 ? 3 : fame >= 300 ? 2 : 1;
  const award = Math.max(1, Math.round(points * (scaleByCareer ? 1 + (level - 1) * 0.12 : 1)));
  if (!award) return state;
  return { ...state, fame: Math.min(1000000, (state.fame ?? 0) + award), fameDay: day, fameEarnedToday: Math.min(1000000000, earned + award) };
}

function offerInterval(day: number, offerCount: number): number {
  return 7 + ((day + offerCount) % 8);
}

function trimOffers(offers: BandManagerOffer[]): BandManagerOffer[] {
  const active = offers.filter((offer) => offer.status === 'pending' || offer.status === 'active');
  const history = offers.filter((offer) => !['pending', 'active'].includes(offer.status)).slice(-8);
  return [...active, ...history];
}

export function advanceManagerDay(save: CareerSave): CareerSave {
  const original = save.gameplay ? ensureBandManager(save.gameplay, save.day) : undefined;
  if (!original) return save;
  const manager = original.manager;
  let cash = save.cash;
  let state: BandSimulationState = original;
  const revenueProcessedDay = Math.max(1, original.albumRevenueProcessedDay ?? 1);
  for (let day = revenueProcessedDay + 1; day <= save.day; day += 1) {
    const previousDate = getCalendarDate(day - 1);
    const currentDate = getCalendarDate(day);
    if (currentDate.month !== previousDate.month || currentDate.year !== previousDate.year) {
      const albums = (state.albums ?? []).filter((album) => album.released && (album.releaseDay ?? 0) < day);
      if (albums.length) {
        const royalty = Math.min(35, (state.manager?.offers ?? []).filter((offer) => ['active', 'completed'].includes(offer.status) && offer.createdDay <= day && day < offer.expiresDay && ['record-label','distribution'].includes(offer.type)).reduce((total, offer) => total + offer.commissionPercent, 0));
        const payouts = albums.map((album) => ({ album, amount: getAlbumMonthlyRevenue(album, state, day) }));
        const gross = payouts.reduce((sum, payout) => sum + payout.amount, 0);
        const net = Math.round(gross * (1 - royalty / 100));
        cash += net;
        const financialEntry = getCalendarDate(day).monthName + '/' + getCalendarDate(day).year + ' · Royalties mensais: ' + payouts.map(({ album, amount }) => album.title + ' R$ ' + amount.toLocaleString('pt-BR')).join(' · ') + ' · total líquido R$ ' + net.toLocaleString('pt-BR') + (royalty ? ' após ' + royalty + '% de comissão.' : '.');
        state = appendLog({ ...state, financialHistory: [...(state.financialHistory ?? []), financialEntry].slice(-100) }, 'Royalties mensais dos álbuns recebidos: R$ ' + net.toLocaleString('pt-BR') + '.');
      }
    }
    state = { ...state, albumRevenueProcessedDay: day };
  }
  if (!manager) return { ...save, cash, gameplay: state, updatedAt: new Date().toISOString() };
  const hasUnpromotedAtCurrentDay = (state.albums ?? []).some((album) => album.released && !manager.offers.some((offer) => offer.tourKind === 'album-release' && offer.tourAlbumId === album.id && offer.status !== 'expired'));
  if (save.day <= manager.lastProcessedDay && !hasUnpromotedAtCurrentDay) return { ...save, cash, gameplay: state };
  const processingStartDay = save.day <= manager.lastProcessedDay ? save.day : manager.lastProcessedDay + 1;
  const hasReleasedAlbum = (state.albums ?? []).some((album) => album.released);
  // Remove legacy pending tour offers from saves created before album-gated tours.
  let nextManager: BandManagerState = {
    ...manager,
    offers: manager.offers.filter((offer) => hasReleasedAlbum || offer.type !== 'tour' || !['pending', 'active'].includes(offer.status))
  };
  for (let day = processingStartDay; day <= save.day; day += 1) {
    nextManager.offers = nextManager.offers.map((offer) => {
      if (offer.status === 'pending' && day > offer.expiresDay) {
        state = appendLog(state, 'A proposta "' + offer.title + '" expirou sem resposta.');
        return { ...offer, status: 'expired' };
      }
      if (offer.status === 'active' && offer.type === 'sponsorship' && day > manager.lastProcessedDay && day <= offer.expiresDay && day > offer.createdDay && (day - offer.createdDay) % 7 === 0) {
        cash += offer.weeklyPayout;
        state = appendLog(state, 'Pagamento semanal recebido: R$ ' + offer.weeklyPayout + ' · ' + offer.source + '.');
      }
      const deadlinePassed = offer.type === 'tour' ? day > offer.expiresDay : day >= offer.expiresDay;
      if (offer.status === 'active' && deadlinePassed) {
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
    const hasUnpromotedReleasedAlbum = (state.albums ?? []).some((album) => album.released && !nextManager.offers.some((offer) => offer.tourKind === 'album-release' && offer.tourAlbumId === album.id && offer.status !== 'expired'));
    if (day >= nextManager.nextOfferDay || hasUnpromotedReleasedAlbum) {
      const fame = state.fame ?? 0;
      const available = OFFER_POOL.filter((offer) => offer.minFame <= fame && offer.type !== 'tour');
      const unused = available.filter((offer) => !nextManager.offers.some((existing) => existing.type === offer.type && ['pending', 'active'].includes(existing.status)));
      const pool: OfferTemplate[] = [...(unused.length ? unused : available)];
      const releasedAlbums = (state.albums ?? []).filter((album) => album.released);
      const activeTour = nextManager.offers.find((offer) => offer.type === 'tour' && offer.status === 'active');
      if (releasedAlbums.length) {
        const promotableAlbum = [...releasedAlbums].reverse().find((album) => !nextManager.offers.some((offer) => offer.tourKind === 'album-release' && offer.tourAlbumId === album.id && offer.status !== 'expired'));
        if (promotableAlbum) {
          const albumQuality = Math.max(0, Math.min(100, promotableAlbum.quality));
          const currentFame = Math.max(0, state.fame ?? 0);
          const currentFans = Math.max(0, state.fans ?? 0);
          const tier = getFameTier(currentFame);
          const progress = tier.next === null ? 1 : (currentFame - tier.min) / Math.max(1, tier.next - tier.min);
          const launchRanges = [
            { cash:[45000,60000], fame:[2500,3500], fans:[15000,22000], reputation:[20,28] },
            { cash:[60000,90000], fame:[3500,5000], fans:[22000,35000], reputation:[24,32] },
            { cash:[90000,140000], fame:[5000,7000], fans:[35000,55000], reputation:[28,36] },
            { cash:[140000,210000], fame:[7000,10000], fans:[55000,85000], reputation:[32,42] },
            { cash:[210000,320000], fame:[10000,14000], fans:[85000,130000], reputation:[36,46] },
            { cash:[320000,500000], fame:[14000,20000], fans:[130000,200000], reputation:[40,50] }
          ] as const;
          const launch = launchRanges[tourTierIndex(currentFame)];
          const qualityFactor = 0.85 + albumQuality / 100 * 0.3;
          const popularityFactor = 0.9 + Math.min(0.2, currentFans / 1000000);
          const promotionBonus = Math.min(launch.cash[1], Math.max(launch.cash[0], Math.round(tierValue(launch.cash, progress) * qualityFactor * popularityFactor)));
          const fameReward = Math.min(launch.fame[1], Math.max(launch.fame[0], Math.round(tierValue(launch.fame, progress) * qualityFactor)));
          const fansReward = Math.min(launch.fans[1], Math.max(launch.fans[0], Math.round(tierValue(launch.fans, progress) * qualityFactor)));
          const reputationReward = tierValue(launch.reputation, progress);
          pool.push({
            type: 'tour', title: 'Turnê de lançamento: ' + promotableAlbum.title,
            source: 'Valença Management',
            description: 'Uma rota promocional dedicada a apresentar "' + promotableAlbum.title + '" em diferentes cidades e ampliar as vendas e a descoberta do álbum.',
            terms: 'Ao aceitar, a campanha é simulada integralmente e ocupa nove meses no calendário. A banda retorna esgotada e recebe R$ ' + promotionBonus.toLocaleString('pt-BR') + ', +' + fameReward.toLocaleString('pt-BR') + ' de fama e +' + fansReward.toLocaleString('pt-BR') + ' fãs e +' + reputationReward + ' de reputação pública.',
            cashReward: promotionBonus, fameReward, fansReward, reputationReward, weeklyPayout: 0, commissionPercent: 0,
            durationDays: 270, requiredShows: 4, minFame: 2200,
            tourKind: 'album-release', tourAlbumId: promotableAlbum.id
          } as OfferTemplate);
        }
      }
      if (releasedAlbums.length && !nextManager.offers.some((offer) => offer.type === 'tour' && offer.tourKind === 'standard' && offer.status === 'pending')) {
        const regularTour = OFFER_POOL.find((offer) => offer.type === 'tour');
        if (regularTour) {
          const tier = getFameTier(fame);
          const progress = tier.next === null ? 1 : (fame - tier.min) / Math.max(1, tier.next - tier.min);
          const reward = TOUR_REWARDS[tourTierIndex(fame)];
          const cashReward = tierValue(reward.cash, progress);
          const fameReward = tierValue(reward.fame, progress);
          const fansReward = tierValue(reward.fans, progress);
          const reputationReward = tierValue(reward.reputation, progress);
          pool.push({ ...regularTour, cashReward, fameReward, fansReward, reputationReward,
            terms: 'Ao aceitar, a turnê é simulada integralmente: o calendário avança cinco meses. Recompensas: R$ ' + cashReward.toLocaleString('pt-BR') + ', +' + fameReward.toLocaleString('pt-BR') + ' fama, +' + fansReward.toLocaleString('pt-BR') + ' fãs e +' + reputationReward + ' reputação. A banda retorna completamente esgotada.' });
        }
      }
      if (pool.length) {
        const launchOffer = pool.find((offer) => offer.type === 'tour' && offer.tourKind === 'album-release');
        const regularTourOffer = pool.find((offer) => offer.type === 'tour' && offer.tourKind === 'standard');
        const template = launchOffer ?? regularTourOffer ?? pool[(day + nextManager.offers.length + (fame % 7)) % pool.length];
        const newOffer = createOffer(template, day, nextManager.offers.length + 1, state.currentCity ?? 'hometown');
        const queuedOffers = nextManager.offers.filter((offer) => offer.status === 'pending').length;
        if (activeTour) {
          newOffer.expiresDay = Math.max(newOffer.expiresDay, activeTour.expiresDay + 4 + queuedOffers * 4);
        }
        // Tour offers generated during a tour remain available through the recovery window.
        if (newOffer.type === 'tour' && (nextManager.nextTourEligibleDay ?? 0) > day) {
          newOffer.expiresDay = Math.max(newOffer.expiresDay, (nextManager.nextTourEligibleDay ?? day) + 4 + queuedOffers * 4);
        }
        nextManager.offers.push(newOffer);
        state = appendLog(state, 'Nova proposta recebida pelo empresário: ' + newOffer.title + '.');
      }
      nextManager.nextOfferDay = day + offerInterval(day, nextManager.offers.length);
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
  const isTour = offer.type === 'tour';
  const hasReleasedAlbum = (state.albums ?? []).some((album) => album.released);
  if (isTour && !hasReleasedAlbum) return save;
  if (isTour && decision === 'accept') {
    const anotherTourIsActive = manager.offers.some((item) => item.type === 'tour' && item.status === 'active');
    if (anotherTourIsActive || save.day < (manager.nextTourEligibleDay ?? 0)) {
      const availableDay = Math.max(manager.nextTourEligibleDay ?? save.day, ...manager.offers.filter((item) => item.type === 'tour' && item.status === 'active').map((item) => item.expiresDay + 1));
      return { ...save, gameplay: appendLog(state, 'A próxima turnê só poderá começar após o retorno e o período de recuperação da banda. Disponível a partir do dia ' + availableDay + '.') };
    }
  }
  const isLongTerm = ['record-label', 'distribution', 'sponsorship'].includes(offer.type);
  if (decision === 'accept' && isLongTerm && manager.offers.filter((item) => item.status === 'active').length >= 4) {
    return { ...save, gameplay: appendLog(state, 'A banda já possui quatro contratos ativos. Caio recomenda concluir ou encerrar um acordo antes de assumir outra obrigação.') };
  }

  const months = offer.tourKind === 'album-release' ? 9 : 5;
  const tourDay = isTour && decision === 'accept' ? getDayNumberAfterMonths(save.day, months) : save.day;
  const offers = manager.offers.map((item) => item.id !== offerId ? item : {
    ...item,
    status: decision === 'decline' ? 'declined' as const : isTour ? 'active' as const : isLongTerm ? 'active' as const : 'completed' as const,
    ...(decision === 'accept' && isTour ? { createdDay: save.day, expiresDay: tourDay, completedShows: item.requiredShows } : {}),
    ...(decision === 'accept' && isTour && item.id !== offerId && item.type === 'tour' && item.status === 'pending' ? { expiresDay: Math.max(item.expiresDay, tourDay + TOUR_RECOVERY_DAYS + 4) } : {}),
    ...(decision === 'accept' && isLongTerm ? { createdDay: save.day, expiresDay: save.day + offer.durationDays } : {})
  });

  if (decision === 'decline') {
    const nextManager = { ...manager, trust: Math.max(0, manager.trust - 1), declinedDeals: manager.declinedDeals + 1, offers: trimOffers(offers) };
    return { ...save, gameplay: appendLog({ ...state, manager: nextManager }, 'Proposta recusada: ' + offer.title + '. O empresário seguirá buscando alternativas.') };
  }

  let cash = isTour ? save.cash : save.cash + offer.cashReward;
  let nextState: BandSimulationState = state;
  if (!isTour) nextState = managerFame(nextState, offer.fameReward, save.day);
  else if (offer.tourKind === 'album-release' && offer.tourAlbumId) {
    nextState = {
      ...nextState,
      albums: (nextState.albums ?? []).map((album) => album.id === offer.tourAlbumId
        ? { ...album, promotionBoostFromDay: save.day, promotionBoostUntilDay: tourDay + 90, promotionBoostMultiplier: 1.45 }
        : album)
    };
  }
  const nextManager: BandManagerState = {
    ...manager,
    trust: Math.min(100, manager.trust + 2),
    completedDeals: manager.completedDeals + 1,
    offers: trimOffers(offers),
    ...(isTour ? { nextOfferDay: save.day + offerInterval(save.day, manager.offers.length), nextTourEligibleDay: tourDay + TOUR_RECOVERY_DAYS } : {})
  };
  const message = isTour
    ? (offer.tourKind === 'album-release'
      ? 'Turnê de lançamento concluída automaticamente! Nove meses se passaram. A banda recebeu R$ ' + offer.cashReward.toLocaleString('pt-BR') + ', +' + offer.fameReward.toLocaleString('pt-BR') + ' fama, +' + (offer.fansReward ?? 0).toLocaleString('pt-BR') + ' fãs e +' + (offer.reputationReward ?? 0) + ' reputação. A estrada deixou todos completamente esgotados.'
      : 'Turnê regular concluída automaticamente! Cinco meses se passaram. A banda recebeu R$ ' + offer.cashReward.toLocaleString('pt-BR') + ', +' + offer.fameReward.toLocaleString('pt-BR') + ' fama, +' + (offer.fansReward ?? 0).toLocaleString('pt-BR') + ' fãs e +' + (offer.reputationReward ?? 0) + ' reputação. A estrada deixou todos completamente esgotados.')
    : (isLongTerm
      ? 'Acordo aceito: ' + offer.title + '. Caio acompanhará prazos e obrigações.'
      : 'Compromisso confirmado: ' + offer.title + '. O empresário cuidará dos contatos e da agenda.');
  nextState = { ...nextState, manager: nextManager };
  const acceptedSave: CareerSave = {
    ...save,
    cash,
    reputation: save.reputation,
    gameplay: nextState,
    updatedAt: new Date().toISOString()
  };
  if (!isTour) return { ...acceptedSave, gameplay: appendLog(nextState, message) };

  const timeAdvanced = advanceManagerDay(advanceCareerMonths(acceptedSave, months));
  const returnedState = timeAdvanced.gameplay ?? nextState;
  const fameAfterTour = managerFame(returnedState, offer.fameReward, tourDay, false);
  const currentFans = Math.max(0, fameAfterTour.fans ?? 0);
  const gainedFans = Math.max(0, Math.round(offer.fansReward ?? 0));
  const earnedToday = fameAfterTour.fansDay === tourDay ? (fameAfterTour.fansEarnedToday ?? 0) : 0;
  const exhaustedState: BandSimulationState = {
    ...fameAfterTour,
    fans: Math.min(100000000, currentFans + gainedFans),
    fansDay: tourDay,
    fansEarnedToday: Math.min(100000000, earnedToday + gainedFans),
    energy: 0,
    mood: 0,
    chemistry: 0,
    health: {
      physical: 15,
      mental: 15,
      dependency: fameAfterTour.health?.dependency ?? 0,
      intoxication: 0,
      coordination: 25,
      lastUseDay: fameAfterTour.health?.lastUseDay ?? 0
    },
    members: fameAfterTour.members.map((member) => ({ ...member, fatigue: 100, bond: Math.max(0, member.bond - 20) })),
    manager: fameAfterTour.manager ? {
      ...fameAfterTour.manager,
      offers: fameAfterTour.manager.offers.map((item) => item.id === offerId ? { ...item, status: 'completed' as const } : item)
    } : fameAfterTour.manager
  };
  return {
    ...timeAdvanced,
    cash: timeAdvanced.cash + offer.cashReward,
    reputation: Math.min(100, timeAdvanced.reputation + (offer.reputationReward ?? 0)),
    gameplay: appendLog(exhaustedState, message)
  };
}

export function getManagerRoyaltyPercent(state: BandSimulationState): number {
  return Math.min(35, (state.manager?.offers ?? [])
    .filter((offer) => offer.status === 'active' && ['record-label', 'distribution'].includes(offer.type))
    .reduce((total, offer) => total + offer.commissionPercent, 0));
}
