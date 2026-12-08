import { DEFAULT_APARTMENT_STATE, type BandMember, type BandSimulationState, type CareerSave } from '../data/types';
import { advanceApartmentTime } from './ApartmentTime';
import { awardFame, awardReleaseFame, getFameTier } from './FameSystem';
import { INSTRUMENT_CATALOG, getAlbumProductionCost, DEMO_RELEASE_COST, SINGLE_RELEASE_COST, getEquipmentQuality, getProductionGrade, getProductionEquipmentBonus, type OwnedInstrument } from './MusicIndustry';
import { advanceManagerDay, ensureBandManager, getManagerRoyaltyPercent } from './ManagerSystem';

export type ChallengeType = 'rhythm' | 'composition' | 'mixing' | 'performance';
export type Activity = 'rehearse' | 'compose' | 'record' | 'show' | 'rest' | 'socialize' | 'network' | 'discover' | 'soundcheck';
import type { CareerLocation, SubstanceId, HealthState } from '../data/types';
const INITIAL_HEALTH: HealthState = { physical:100, mental:100, dependency:0, intoxication:0, coordination:100, lastUseDay:0 };
const LOCATIONS: CareerLocation[] = ['apartment','rehearsal','studio','venue','music-shop','record-store'];
const SUBSTANCES: Record<SubstanceId,{label:string;energy:number;mood:number;physical:number;mental:number;dependency:number;intoxication:number;coordination:number}> = {
 'energy-drink':{label:'Energético',energy:18,mood:2,physical:-3,mental:-1,dependency:1,intoxication:0,coordination:0},
 alcohol:{label:'Bebida alcoólica',energy:-8,mood:12,physical:-8,mental:-5,dependency:3,intoxication:24,coordination:-18},
 cannabis:{label:'Cannabis',energy:-3,mood:10,physical:-3,mental:-4,dependency:2,intoxication:18,coordination:-22},
 stimulant:{label:'Estimulante',energy:28,mood:4,physical:-12,mental:-10,dependency:7,intoxication:12,coordination:-8}
};

export const createInitialSimulation = (): BandSimulationState => ({
  version: 1,
  currentLocation: 'apartment', currentCity: 'hometown', fame: 0, fameDay: 1, fameEarnedToday: 0, fans: 0, fansDay: 1, fansEarnedToday: 0, health: { ...INITIAL_HEALTH }, substanceHistory: [], albums: [], ownedInstruments: [], instrumentInventory: [],
  energy: 82,
  mood: 68,
  chemistry: 10,
  musicianship: 10,
  songwriting: 8,
  production: 5,
  songs: [],
  members: [],
  activityCount: 0,
  pendingEvent: null,
  log: ['Sua carreira começou. O primeiro passo ainda está em aberto.'],
  challenge: null
});

export function getSimulation(save: CareerSave): BandSimulationState {
  const state = save.gameplay;
  if (!state || state.version !== 1) return createInitialSimulation();
  const normalized: BandSimulationState = {
    ...createInitialSimulation(),
    ...state,
    currentLocation: LOCATIONS.includes(state.currentLocation as CareerLocation) ? state.currentLocation : 'apartment',
    currentCity: ['hometown', 'porto-vesper', 'serra-brava'].includes(state.currentCity ?? '') ? state.currentCity : 'hometown',
    fame: Number.isFinite(state.fame) ? Math.max(0, Math.floor(state.fame ?? 0)) : 0,
    fameDay: Number.isInteger(state.fameDay) && (state.fameDay ?? 0) >= 1 ? state.fameDay : save.day,
    fameEarnedToday: Number.isFinite(state.fameEarnedToday) ? Math.max(0, Math.floor(state.fameEarnedToday ?? 0)) : 0,
    fans: Number.isFinite(state.fans) ? Math.max(0, Math.min(100000000, Math.floor(state.fans ?? 0))) : 0,
    fansDay: Number.isInteger(state.fansDay) && state.fansDay === save.day ? state.fansDay : save.day,
    fansEarnedToday: state.fansDay === save.day && Number.isFinite(state.fansEarnedToday) ? Math.max(0, Math.floor(state.fansEarnedToday ?? 0)) : 0,
    health: (() => {
      const raw = { ...INITIAL_HEALTH, ...(state.health ?? {}) };
      const bounded = (value: number, fallback: number) => Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : fallback;
      return {
        physical: bounded(raw.physical, INITIAL_HEALTH.physical),
        mental: bounded(raw.mental, INITIAL_HEALTH.mental),
        dependency: bounded(raw.dependency, INITIAL_HEALTH.dependency),
        intoxication: bounded(raw.intoxication, INITIAL_HEALTH.intoxication),
        coordination: bounded(raw.coordination, INITIAL_HEALTH.coordination),
        lastUseDay: Number.isInteger(raw.lastUseDay) && raw.lastUseDay >= 0 ? raw.lastUseDay : 0
      };
    })(),
    substanceHistory: Array.isArray(state.substanceHistory) ? state.substanceHistory.slice(-20) : [],
    albums: Array.isArray(state.albums) ? state.albums : [],
    ownedInstruments: [],
    instrumentInventory: (() => {
      const legacyIds: Record<string,string> = { guitar:'guitar-entry', bass:'bass-entry', drums:'drums-entry', keyboard:'keys-entry', keys:'keys-entry', microphone:'mic-entry' };
      const rawIds = Array.isArray(state.ownedInstruments) ? state.ownedInstruments.filter((id): id is string => typeof id === 'string') : [];
      const rawInventory = Array.isArray(state.instrumentInventory) ? state.instrumentInventory : [];
      const migrated = rawIds.map(id => legacyIds[id] ?? id);
      const inventory = new Map<string,OwnedInstrument>();
      for (const raw of rawInventory) {
        if (!raw || typeof raw.id !== 'string') continue;
        const product = INSTRUMENT_CATALOG.find(item => item.id === raw.id);
        if (!product) continue;
        const condition = Number.isFinite(raw.condition) ? Math.max(0,Math.min(100,Math.round(raw.condition))) : 75;
        const acquiredDay = Number.isInteger(raw.acquiredDay) && raw.acquiredDay >= 0 ? raw.acquiredDay : save.day;
        inventory.set(product.id,{...product,condition,acquiredDay});
      }
      for (const id of migrated) {
        const product = INSTRUMENT_CATALOG.find(item => item.id === id);
        if (product && !inventory.has(id)) inventory.set(id,{...product,condition:75,acquiredDay:save.day});
      }
      return [...inventory.values()];
    })(),
    songs: Array.isArray(state.songs) ? state.songs : [],
    members: Array.isArray(state.members) ? state.members : [],
    activityCount: Number.isInteger(state.activityCount) ? state.activityCount : 0,
    pendingEvent: state.pendingEvent ?? null,
    log: Array.isArray(state.log) ? state.log.slice(-8) : []
  };
  normalized.instrumentInventory = normalized.instrumentInventory ?? [];
  normalized.ownedInstruments = normalized.instrumentInventory.map(item => item.id);
  return ensureBandManager(normalized, save.day);
}

function pushLog(state: BandSimulationState, message: string): BandSimulationState {
  return { ...state, log: [...state.log, message].slice(-8) };
}

function wearInstrument(state: BandSimulationState, instrumentId: string | undefined, amount: number): BandSimulationState {
  if (!instrumentId) return state;
  const inventory = state.instrumentInventory ?? [];
  if (!inventory.some(item => item.id === instrumentId)) return state;
  return { ...state, instrumentInventory: inventory.map(item => item.id === instrumentId ? { ...item, condition: Math.max(0, item.condition - amount) } : item) };
}

export function equipInstrument(save: CareerSave, id: string): CareerSave {
  const state = getSimulation(save);
  const instrument = (state.instrumentInventory ?? []).find(item => item.id === id);
  if (!instrument) return { ...save, gameplay: pushLog(state, 'Esse instrumento não está no inventário da banda.') };
  return { ...save, gameplay: pushLog({ ...state, equippedInstrumentId: id }, instrument.name + ' equipado. Será usado por padrão nos ensaios e apresentações.') };
}

export function selectRecordingInstrument(save: CareerSave, id: string): CareerSave {
  const state = getSimulation(save);
  if (state.currentLocation !== 'studio') return { ...save, gameplay: pushLog(state, 'Selecione o instrumento dentro de um estúdio.') };
  const instrument = (state.instrumentInventory ?? []).find(item => item.id === id);
  if (!instrument) return { ...save, gameplay: pushLog(state, 'Esse instrumento não está no inventário da banda.') };
  return { ...save, gameplay: pushLog({ ...state, recordingInstrumentId: id }, instrument.name + ' selecionado para a próxima gravação.') };
}

export function repairInstrument(save: CareerSave, id: string): CareerSave {
  const state = getSimulation(save);
  if (state.currentLocation !== 'music-shop' || state.challenge || state.pendingEvent) return save;
  const instrument = (state.instrumentInventory ?? []).find(item => item.id === id);
  if (!instrument) return { ...save, gameplay: pushLog(state, 'Esse instrumento não está no inventário da banda.') };
  if (instrument.condition >= 100) return { ...save, gameplay: pushLog(state, instrument.name + ' já está em condição perfeita.') };
  const cost = Math.max(1, Math.round(instrument.price * (100 - instrument.condition) / 100 * 0.35));
  if (save.cash < cost) return { ...save, gameplay: pushLog(state, 'Saldo insuficiente para reparar ' + instrument.name + '. Custo: R$ ' + cost.toLocaleString('pt-BR') + '.') };
  const next = pushLog({ ...state, instrumentInventory: (state.instrumentInventory ?? []).map(item => item.id === id ? { ...item, condition: 100 } : item) }, instrument.name + ' reparado. Conservação restaurada a 100%.');
  return spendTime({ ...save, cash: save.cash - cost }, next, 20);
}

const SHOW_CACHES: Array<{ min: number; max: number }> = [
  { min: 200, max: 350 }, { min: 350, max: 550 }, { min: 550, max: 850 },
  { min: 850, max: 1200 }, { min: 1200, max: 1800 }, { min: 1800, max: 2600 },
  { min: 2600, max: 3800 }, { min: 3800, max: 5500 }, { min: 5500, max: 8000 },
  { min: 8000, max: 12000 }
];
const SHOW_VENUES: Record<string, { capacity: number; ticketPrice: number; marketMultiplier: number; localFanShare: number; fameReach: number }> = {
  // Casas pequenas e circuito de bares da cidade natal.
  hometown: { capacity: 180, ticketPrice: 25, marketMultiplier: 1, localFanShare: 0.12, fameReach: 0.01 },
  // Casas médias, clubes e espaços de shows de uma capital regional.
  'porto-vesper': { capacity: 900, ticketPrice: 35, marketMultiplier: 1.5, localFanShare: 0.07, fameReach: 0.007 },
  // Grandes casas e arenas de uma praça nacional.
  'serra-brava': { capacity: 3000, ticketPrice: 50, marketMultiplier: 2.2, localFanShare: 0.045, fameReach: 0.004 }
};

export function getShowEconomics(state: BandSimulationState, performanceScore = 75) {
  const level = getFameTier(state.fame ?? 0).level;
  const band = SHOW_CACHES[Math.max(0, Math.min(SHOW_CACHES.length - 1, level - 1))];
  const venue = SHOW_VENUES[state.currentCity ?? 'hometown'] ?? SHOW_VENUES.hometown;
  const market = venue.marketMultiplier;
  const safeScore = Number.isFinite(performanceScore) ? Math.max(0, Math.min(100, performanceScore)) : 75;
  const scoreFactor = safeScore / 100;
  const cacheMin = Math.round(band.min * market);
  const cacheMax = Math.round(band.max * market);
  const fans = Number.isFinite(state.fans) ? Math.max(0, state.fans ?? 0) : 0;
  const fame = Number.isFinite(state.fame) ? Math.max(0, state.fame ?? 0) : 0;
  // Só uma parcela da base global consegue comparecer em cada cidade.
  // A fama amplia a descoberta local, mas não substitui uma base real de fãs.
  const localFanDemand = fans * venue.localFanShare;
  const fameDrivenDemand = fame * venue.fameReach;
  const performanceDraw = 0.85 + scoreFactor * 0.35;
  const rawDemand = Math.max(5, Math.round((localFanDemand + fameDrivenDemand) * performanceDraw));
  const expectedAttendance = Math.min(venue.capacity, rawDemand);
  const occupancyPercent = Math.round((expectedAttendance / venue.capacity) * 100);
  const soldOut = expectedAttendance >= venue.capacity;
  const boxOffice = expectedAttendance * venue.ticketPrice;
  const bandShare = Math.round(boxOffice * 0.15);
  const cache = Math.round((cacheMin + (cacheMax - cacheMin) * scoreFactor));
  return { level, cacheMin, cacheMax, cache, capacity: venue.capacity, expectedAttendance, occupancyPercent, soldOut, ticketPrice: venue.ticketPrice, boxOffice, bandShare, total: cache + bandShare };
}

export function awardFans(state: BandSimulationState, amount: number, day: number, source: string): BandSimulationState {
  const currentDay = state.fansDay ?? day;
  const earnedToday = currentDay === day ? (state.fansEarnedToday ?? 0) : 0;
  const baseGain = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
  const fameLevel = getFameTier(state.fame ?? 0).level;
  const bandSize = Math.max(1, Math.min(4, (state.members?.length ?? 0) + 1));
  const audienceScale = 1 + (fameLevel - 1) * 0.22 + Math.log10(Math.max(0, state.fans ?? 0) + 10) * 0.12 + (bandSize - 1) * 0.08;
  const gained = Math.max(0, Math.round(baseGain * audienceScale));
  if (!gained) return { ...state, fansDay: day, fansEarnedToday: earnedToday };
  return pushLog({ ...state, fans: Math.min(100000000, (state.fans ?? 0) + gained), fansDay: day, fansEarnedToday: earnedToday + gained }, '+' + gained.toLocaleString('pt-BR') + ' fãs · ' + source + '.');
}

function maybeQueueEvent(state: BandSimulationState): BandSimulationState {
  const activityCount = state.activityCount + 1;
  if (state.members.length === 0 || state.pendingEvent || activityCount % 4 !== 0) {
    return { ...state, activityCount };
  }
  const eventIndex = Math.floor(activityCount / 4) % 3;
  const pendingEvent = eventIndex === 1
    ? {
        id: `event-${activityCount}`, kind: 'creative-disagreement' as const,
        title: 'Duas ideias para a mesma música',
        description: 'Durante a conversa, dois caminhos diferentes surgem para o arranjo. Como a banda deve decidir?',
        choices: [{ id: 'compromise', label: 'Combinar as duas ideias' }, { id: 'insist', label: 'Manter a direção original' }]
      }
    : eventIndex === 2
      ? {
          id: `event-${activityCount}`, kind: 'schedule-pressure' as const,
          title: 'A agenda está apertada',
          description: 'A próxima semana está cheia. A banda precisa decidir entre proteger o descanso ou manter o ritmo de trabalho.',
          choices: [{ id: 'reschedule', label: 'Reorganizar a agenda' }, { id: 'push', label: 'Manter o cronograma' }]
        }
      : {
          id: `event-${activityCount}`, kind: 'new-idea' as const,
          title: 'Uma ideia inesperada',
          description: 'Um integrante apresenta uma ideia que pode virar uma nova música. Vale desenvolver agora ou guardar para depois?',
          choices: [{ id: 'develop', label: 'Desenvolver a ideia' }, { id: 'later', label: 'Guardar para outro momento' }]
        };
  return pushLog({ ...state, activityCount, pendingEvent }, `Novo acontecimento: ${pendingEvent.title}.`);
}

function processPostRewardManager(save: CareerSave, state: BandSimulationState): CareerSave {
  const ensured = ensureBandManager(state, save.day);
  return advanceManagerDay({ ...save, gameplay: ensured });
}

function spendTime(save: CareerSave, state: BandSimulationState, minutes: number): CareerSave {
  const health = { ...INITIAL_HEALTH, ...(state.health ?? {}) };
  const hours = minutes / 60;
  health.intoxication = Math.max(0, Math.round(health.intoxication - hours * 9));
  health.coordination = Math.min(100, health.coordination + Math.round(hours * 5));
  health.physical = Math.min(100, health.physical + Math.round(hours * .8));
  health.mental = Math.min(100, health.mental + Math.round(hours * .5));
  health.dependency = Math.max(0, Math.round(health.dependency - hours * .25));
  const progressed = maybeQueueEvent({ ...state, health });
  const advanced = advanceApartmentTime(
    save,
    save.apartment ?? { ...DEFAULT_APARTMENT_STATE },
    minutes
  );
  const updated: CareerSave = {
    ...advanced.save,
    gameplay: progressed,
    updatedAt: new Date().toISOString(),
    apartment: save.apartment ? {
      ...advanced.apartment,
      energy: progressed.energy,
      mood: progressed.mood,
      bandChemistry: progressed.chemistry
    } : save.apartment
  };
  return advanceManagerDay(updated);
}

export function beginActivity(save: CareerSave, activity: Activity): CareerSave {
  if (!['rehearse', 'compose', 'record', 'show', 'rest', 'socialize', 'network', 'discover', 'soundcheck'].includes(activity)) return save;
  let state = getSimulation(save);
  if (state.challenge || state.pendingEvent) return save;
  const location = state.currentLocation ?? 'apartment';
  const permitted: Record<Activity,CareerLocation[]> = { rest:['apartment'], socialize:['apartment','rehearsal','studio','venue','record-store'], network:['venue'], discover:['record-store'], soundcheck:['studio'], rehearse:['apartment','rehearsal'], compose:['apartment','rehearsal'], record:['studio'], show:['venue'] };
  if (!permitted[activity].includes(location)) return { ...save, gameplay: pushLog(state, activity === 'record' ? 'Gravações só podem ser feitas em estúdios.' : activity === 'show' ? 'Apresentações só podem acontecer em palcos e bares.' : 'Essa atividade não está disponível neste local.') };
  if (activity === 'show' && ((state.health?.intoxication ?? 0) >= 35 || (state.health?.coordination ?? 100) < 45)) return { ...save, gameplay: pushLog(state, 'Você não está em condições de se apresentar. Espere os efeitos passarem e recupere a coordenação.') };
  if ((activity === 'show' || activity === 'rehearse') && (state.health?.physical ?? 100) < 15) return { ...save, gameplay: pushLog(state, 'Sua saúde física está muito baixa para uma atividade musical intensa. Descanse e se recupere.') };
  if ((activity === 'show' || activity === 'rehearse') && state.members.some((member) => (member.fatigue ?? 0) >= 80)) return { ...save, gameplay: pushLog(state, 'A banda está exausta demais para ensaiar ou subir ao palco. Descanse para reduzir a fadiga dos integrantes.') };
  if (activity === 'compose' && (state.health?.mental ?? 100) < 15) return { ...save, gameplay: pushLog(state, 'Sua saúde mental está muito baixa para se concentrar na composição. Faça uma pausa.') };
  if (activity === 'record' && !state.songs.some((song) => !song.recorded)) {
    return { ...save, gameplay: pushLog(state, 'Não há uma demo pronta para gravar. Componha uma música primeiro.') };
  }
  if (activity === 'rest') {
    state = pushLog({ ...state, energy: Math.min(100, state.energy + 28), mood: Math.min(100, state.mood + 5), chemistry: Math.min(100, state.chemistry + 12), health: { ...(state.health ?? INITIAL_HEALTH), physical: Math.min(100, (state.health?.physical ?? 100) + 25), mental: Math.min(100, (state.health?.mental ?? 100) + 25) }, members: state.members.map((member) => ({ ...member, fatigue: Math.max(0, (member.fatigue ?? 0) - 40) })) }, 'Você descansou e recuperou parte da energia. A banda também recuperou parte do desgaste acumulado.');
    const clock = save.apartment?.clockMinutes ?? DEFAULT_APARTMENT_STATE.clockMinutes;
    const minutesUntilMorning = 1440 - clock + 7 * 60;
    return spendTime({ ...save, cash: save.cash }, state, minutesUntilMorning);
  }
  if (activity === 'socialize') {
    state = pushLog({ ...state, mood: Math.min(100, state.mood + 8), chemistry: Math.min(100, state.chemistry + 5) }, 'Uma conversa ajudou a aliviar a pressão e fortalecer a sintonia.');
    return spendTime(save, state, 30);
  }
  if (activity === 'network') {
    state = pushLog({ ...state, mood: Math.min(100, state.mood + 5), chemistry: Math.min(100, state.chemistry + 2) }, 'Você conversou com produtores e organizadores do circuito. Novos contatos começam a reconhecer a banda.');
    const updated = spendTime(save, state, 35);
    return { ...updated, reputation: Math.min(100, updated.reputation + 2) };
  }
  if (activity === 'discover') {
    state = pushLog({ ...state, mood: Math.min(100, state.mood + 5), songwriting: Math.min(100, state.songwriting + 2) }, 'Você passou um tempo ouvindo discos e estudando referências. Algumas ideias novas começam a surgir.');
    return spendTime(save, state, 40);
  }
  if (activity === 'soundcheck') {
    state = pushLog({ ...state, production: Math.min(100, state.production + 2), mood: Math.min(100, state.mood + 2) }, 'Você ajustou níveis, monitoração e posicionamento antes da sessão. O estúdio está pronto para gravar.');
    return spendTime(save, state, 25);
  }
  if (state.energy < 12) {
    state = pushLog(state, 'Você está sem energia suficiente. Descanse antes de continuar.');
    return { ...save, gameplay: state };
  }
  const challenge = activity === 'rehearse'
    ? { type: 'rhythm' as const, step: 0, score: 0, streak: 0, bestStreak: 0, mistakes: 0, pattern: state.musicianship >= 45 ? ['E','A','D','G','A','E','G','D'] : ['E','A','D','G','E','A'] }
    : activity === 'compose'
      ? { type: 'composition' as const, step: 0, score: 0, stage: 'theme' as const, selections: [] }
      : activity === 'record'
        ? { type: 'mixing' as const, step: 0, score: 0, stage: 'format' as const, selections: [] }
        : { type: 'performance' as const, step: 0, score: 0, streak: 0, bestStreak: 0, mistakes: 0, pattern: state.musicianship >= 45 ? ['E','G','D','A','G','E','A','D','E'] : ['E','G','D','A','E','G','D'] };
  state = pushLog({ ...state, challenge }, activity === 'rehearse'
    ? 'Ensaio iniciado. Siga a sequência de notas para praticar.'
    : activity === 'compose'
      ? 'Hora de compor. Escolha uma ideia central para sua música.'
      : activity === 'record'
        ? 'A sessão de gravação começou. Escolha a mixagem que melhor representa a faixa.'
        : 'O show começou. Mantenha o ritmo e conquiste o público.');
  return { ...save, gameplay: state };
}

export function playRhythmNote(save: CareerSave, note: string, timingQuality = 1): CareerSave {
  const state = getSimulation(save);
  const challenge = state.challenge;
  if (!challenge || !['rhythm', 'performance'].includes(challenge.type) || !challenge.pattern || !['E', 'A', 'D', 'G'].includes(note) || challenge.step >= challenge.pattern.length) return save;
  const correct = challenge.pattern[challenge.step] === note;
  const normalizedTiming = Number.isFinite(timingQuality) ? Math.max(0, Math.min(1, timingQuality)) : 0;
  const timingScore = (challenge.timingScore ?? 0) + Math.round(normalizedTiming * 100);
  const timingHits = (challenge.timingHits ?? 0) + 1;
  const step = challenge.step + 1;
  const streak = correct ? (challenge.streak ?? 0) + 1 : 0;
  const bestStreak = Math.max(challenge.bestStreak ?? 0, streak);
  const score = challenge.score + (correct ? 1 : 0);
  const mistakes = (challenge.mistakes ?? 0) + (correct ? 0 : 1);
  if (step < challenge.pattern.length) {
    const timingFeedback = normalizedTiming >= 0.9 ? 'Cadência perfeita.' : normalizedTiming >= 0.7 ? 'Bom tempo.' : normalizedTiming >= 0.4 ? 'Ajuste a cadência.' : 'Fora do tempo.';
    const feedback = `${correct ? (streak >= 3 ? `Combo x${streak}!` : 'Nota certa.') : 'Nota errada. Combo quebrado.'} ${timingFeedback}`;
    return { ...save, gameplay: { ...state, challenge: { ...challenge, step, score, streak, bestStreak, mistakes, timingScore, timingHits }, log: [...state.log, feedback].slice(-8) } };
  }
  const noteAccuracy = Math.round((score / challenge.pattern.length) * 100);
  const timingAccuracy = Math.round(timingScore / Math.max(1, timingHits));
  const accuracy = Math.round(noteAccuracy * 0.7 + timingAccuracy * 0.3);
  const isShow = challenge.type === 'performance';
  const comboBonus = Math.min(12, bestStreak * 2);
  const finalScore = Math.min(100, accuracy + comboBonus);
  const grade = finalScore >= 95 ? 'S' : finalScore >= 85 ? 'A' : finalScore >= 70 ? 'B' : finalScore >= 50 ? 'C' : 'D';
  const equipped = (state.instrumentInventory ?? []).find(item => item.id === state.equippedInstrumentId);
  const wornState = wearInstrument(state, state.equippedInstrumentId, isShow ? 3 : 2);
  const next = pushLog({
    ...wornState,
    challenge: null,
    energy: Math.max(0, state.energy - (isShow ? 22 : 14)),
    musicianship: Math.min(100, state.musicianship + (finalScore >= 70 ? 4 : finalScore >= 45 ? 2 : 1)),
    mood: Math.min(100, state.mood + (finalScore >= 70 ? 6 : 2)),
    chemistry: Math.min(100, state.chemistry + (isShow ? Math.max(1, Math.round(finalScore / 25)) : 2))
  }, `${isShow ? 'Show' : 'Ensaio'} concluído · Nota ${grade} · Precisão ${accuracy}% (notas ${noteAccuracy}% / timing ${timingAccuracy}%) · Melhor combo x${bestStreak}.${equipped ? ' ' + equipped.name + ' sofreu desgaste e está com ' + Math.max(0, equipped.condition - (isShow ? 3 : 2)) + '% de conservação.' : ''}`);
  const updated = spendTime(save, next, isShow ? 45 : 35);
  if (!isShow) return updated;
  const repertoireQuality = state.songs.length ? Math.round(state.songs.reduce((sum, song) => sum + song.quality, 0) / state.songs.length / 20) : 0;
  const fameState = awardFame(getSimulation(updated), 5 + Math.round(finalScore * 0.22) + repertoireQuality, updated.day, 'apresentação ao vivo');
  const economics = getShowEconomics(fameState, finalScore);
  const audienceFans = Math.max(1, Math.round(economics.expectedAttendance * 0.45 + finalScore * 0.35 + economics.level * 5));
  const audienceState = awardFans(fameState, audienceFans, updated.day, 'novos espectadores no show');
  const processed = processPostRewardManager(updated, audienceState);
  const finalState = getSimulation(processed);
  const paid = { ...processed, gameplay: pushLog(finalState, 'Público estimado da apresentação: ' + economics.expectedAttendance.toLocaleString('pt-BR') + '/' + economics.capacity.toLocaleString('pt-BR') + ' pessoas · ' + (economics.soldOut ? 'CASA LOTADA' : economics.occupancyPercent + '% de ocupação') + ' · cachê R$ ' + economics.cache.toLocaleString('pt-BR') + ' + participação de 15% na bilheteria (R$ ' + economics.bandShare.toLocaleString('pt-BR') + ').'), reputation: Math.min(100, processed.reputation + Math.max(1, Math.round(finalScore / 16))), cash: processed.cash + economics.total };
  return paid;
}

export const SONG_TITLE_PRESETS: Record<string, string[]> = {
  Cidade: ['Luzes da Cidade', 'Asfalto Molhado', 'Último Trem'],
  Liberdade: ['Sem Correntes', 'Ponto de Fuga', 'Céu Aberto'],
  Memórias: ['O Que Ficou', 'Fotografias', 'Depois do Silêncio'],
  Conflito: ['Vozes em Choque', 'Linha de Frente', 'Sem Recuar']
};

export function getSongTitleSuggestions(theme: string): string[] {
  return SONG_TITLE_PRESETS[theme] ?? ['Sem Título', 'Primeiro Rascunho', 'Outra Direção'];
}

export function chooseSongTheme(save: CareerSave, choice: string): CareerSave {
  const state = getSimulation(save);
  const challenge = state.challenge;
  if (challenge?.type !== 'composition') return save;
  const selections = challenge.selections ?? [];
  if (challenge.stage === 'theme' && ['Cidade','Liberdade','Memórias','Conflito'].includes(choice)) {
    const next = { ...state, challenge: { ...challenge, stage: 'arrangement' as const, step: 1, selections: [choice] } };
    return { ...save, gameplay: pushLog(next, `Tema definido: ${choice}. Agora escolha a direção do arranjo.`) };
  }
  if (challenge.stage === 'arrangement' && ['Acústico','Pesado','Eletrônico','Minimalista'].includes(choice)) {
    const next = { ...state, challenge: { ...challenge, stage: 'hook' as const, step: 2, selections: [...selections, choice] } };
    return { ...save, gameplay: pushLog(next, `Arranjo ${choice.toLowerCase()} selecionado. Defina a identidade e depois o título da faixa.`) };
  }
  if (challenge.stage !== 'hook' || !['Refrão marcante','Narrativa','Instrumental','Experimental'].includes(choice)) return save;
  const next = { ...state, challenge: { ...challenge, stage: 'title' as const, step: 3, selections: [...selections, choice] } };
  return { ...save, gameplay: pushLog(next, 'A estrutura musical está pronta. Escolha um título sugerido ou escreva o seu.') };
}

export function chooseSongTitle(save: CareerSave, rawTitle: string): CareerSave {
  const state = getSimulation(save);
  const challenge = state.challenge;
  const title = rawTitle.trim().replace(/\\s+/g, ' ');
  if (challenge?.type !== 'composition' || challenge.stage !== 'title' || !title || title.length > 80) return save;
  if (state.songs.some(song => song.title.toLocaleLowerCase() === title.toLocaleLowerCase())) {
    return { ...save, gameplay: pushLog(state, 'Já existe uma música com esse título. Escolha outro nome.') };
  }
  const [theme, arrangement, hook] = challenge.selections ?? [];
  if (!theme || !arrangement || !hook) return save;
  const quality = Math.min(100, Math.round(22 + state.songwriting * 0.42 + state.mood * 0.16 + (arrangement === 'Minimalista' ? 5 : arrangement === 'Acústico' ? 4 : 2) + (hook === 'Refrão marcante' ? 7 : hook === 'Experimental' ? 6 : 3)));
  const song = { id: `song-${Date.now()}-${state.songs.length}`, title, theme, quality, recorded: false, arrangement, hook };
  const next = pushLog({ ...state, challenge: null, songs: [...state.songs, song], energy: Math.max(0, state.energy - 12), songwriting: Math.min(100, state.songwriting + 5), mood: Math.max(0, state.mood - 2) }, `"${song.title}" foi estruturada: ${arrangement.toLowerCase()} · ${hook.toLowerCase()} · qualidade inicial ${quality}%.`);
  return spendTime(save, next, 60);
}

export function finishRecording(save: CareerSave, choice: string): CareerSave {
  const state = getSimulation(save);
  const challenge = state.challenge;
  if (challenge?.type !== 'mixing') return save;
  const selections = challenge.selections ?? [];
  if (challenge.stage === 'format' && ['Demo','Single','Faixa de álbum'].includes(choice)) {
    return { ...save, gameplay: pushLog({ ...state, challenge: { ...challenge, stage: 'balance' as const, step: 1, selections: [choice] } }, `Formato definido: ${choice}. Agora prepare o balanço da gravação.`) };
  }
  if (challenge.stage === 'balance' && ['Equilibrada','Voz em destaque','Guitarras à frente'].includes(choice)) {
    return { ...save, gameplay: pushLog({ ...state, challenge: { ...challenge, stage: 'effects', step: 2, selections: [...selections, choice] } }, `Balanço definido: ${choice}. Escolha agora o tratamento de efeitos.`) };
  }
  if (challenge.stage === 'effects' && ['Ambiente','Seca','Saturada'].includes(choice)) {
    return { ...save, gameplay: pushLog({ ...state, challenge: { ...challenge, stage: 'master', step: 3, selections: [...selections, choice] } }, `Efeitos ${choice.toLowerCase()} selecionados. Faça a masterização final.`) };
  }
  if (challenge.stage !== 'master' || !['Quente','Dinâmica','Alta pressão'].includes(choice)) return save;
  const index = state.songs.findIndex((song) => !song.recorded);
  if (index < 0) return { ...save, gameplay: pushLog({ ...state, challenge: null }, 'Não há uma composição pronta para gravar. Componha uma música primeiro.') };
  const [recordingType, balance, effects] = selections;
  const formatBonus = recordingType === 'Single' ? 5 : recordingType === 'Faixa de álbum' ? 3 : 0;
  const recordingInstrumentId = state.recordingInstrumentId ?? state.equippedInstrumentId;
  const equipmentBonus = getProductionEquipmentBonus(state.instrumentInventory ?? [], state.ownedInstruments ?? [], recordingInstrumentId);
  const studioBonus = Math.round((state.production - 35) * 0.12);
  const bonus = formatBonus + (balance === 'Equilibrada' ? 7 : 5) + (effects === 'Ambiente' ? 4 : effects === 'Saturada' ? 3 : 2) + (choice === 'Dinâmica' ? 5 : choice === 'Quente' ? 4 : 2) + equipmentBonus + studioBonus;
  const songs = state.songs.map((song, i) => {
    if (i !== index) return song;
    const quality = Math.max(0, Math.min(100, song.quality + bonus));
    return { ...song, quality, grade: getProductionGrade(quality), recorded: true, recordingType, mix: [balance,effects,choice].join(' · '), recordingInstrumentId };
  });
  const selectedInstrument = (state.instrumentInventory ?? []).find(item => item.id === recordingInstrumentId);
  const wornState = wearInstrument({ ...state, challenge: null, songs, energy: Math.max(0, state.energy - 18), production: Math.min(100, state.production + 6) }, recordingInstrumentId, 4);
  const next = pushLog(wornState, `"${songs[index].title}" foi gravada como ${recordingType.toLowerCase()}. Equipamento: ${selectedInstrument ? selectedInstrument.name + ' · qualidade ' + selectedInstrument.quality + '/100' : 'básico'} · conservação ${selectedInstrument ? Math.max(0, selectedInstrument.condition - 4) : '—'}%. Mix: ${balance} · ${effects} · ${choice}. Qualidade final: ${songs[index].quality}/100 · nota ${songs[index].grade}.`);
  return spendTime(save, next, 90);
}


const RECRUITABLE_MUSICIANS: Array<Omit<BandMember, 'bond'>> = [
  { id: 'member-guitar', name: 'Alex', instrument: 'Guitarra', trait: 'criativo', skill: 16 },
  { id: 'member-bass', name: 'Ravi', instrument: 'Baixo', trait: 'disciplinado', skill: 18 },
  { id: 'member-drums', name: 'Nina', instrument: 'Bateria', trait: 'ambicioso', skill: 15 },
  { id: 'member-keys', name: 'Léo', instrument: 'Teclado', trait: 'tranquilo', skill: 17 },
  { id: 'member-vocal', name: 'Maya', instrument: 'Vocalista', trait: 'criativo', skill: 19 },
  { id: 'member-dj', name: 'Caio', instrument: 'DJ / Produtor', trait: 'disciplinado', skill: 18 }
];

export function getRecruitableMembers(save: CareerSave): Array<Omit<BandMember, 'bond'>> {
  const state = getSimulation(save);
  return RECRUITABLE_MUSICIANS.filter((candidate) => !state.members.some((member) => member.id === candidate.id));
}

export function recruitMember(save: CareerSave, memberId: string): CareerSave {
  const state = getSimulation(save);
  const candidate = RECRUITABLE_MUSICIANS.find((member) => member.id === memberId);
  if (state.pendingEvent || state.challenge || !candidate || state.members.some((member) => member.id === memberId) || state.members.length >= 3) return save;
  if (save.cash < 90) return { ...save, gameplay: pushLog(state, 'Você precisa de R$ 90 para cobrir os custos iniciais de entrada do novo integrante.') };
  const member: BandMember = { ...candidate, bond: 50, fatigue: 0 };
  const next = pushLog({ ...state, members: [...state.members, member], chemistry: Math.min(100, state.chemistry + 4) }, `${member.name} entrou na banda como ${member.instrument.toLowerCase()}.`);
  return spendTime({ ...save, cash: save.cash - 90 }, next, 45);
}

export function interactWithMember(save: CareerSave, memberId: string, action: 'talk' | 'encourage' | 'practice'): CareerSave {
  const state = getSimulation(save);
  const member = state.members.find((item) => item.id === memberId);
  if (!member || state.challenge || state.pendingEvent || state.energy < (action === 'practice' ? 8 : 0)) return save;
  const bondGain = action === 'encourage' ? 7 : action === 'practice' ? 4 : 5;
  const energyCost = action === 'practice' ? 8 : 0;
  const description = action === 'encourage' ? `Você apoiou ${member.name}. A confiança entre vocês aumentou.`
    : action === 'practice' ? `Você praticou com ${member.name} e melhorou a sintonia musical.`
      : `Você conversou com ${member.name} e conheceu melhor sua perspectiva.`;
  const next = pushLog({
    ...state,
    energy: Math.max(0, state.energy - energyCost),
    mood: Math.min(100, state.mood + (action === 'talk' ? 4 : 2)),
    chemistry: Math.min(100, state.chemistry + (action === 'practice' ? 3 : 2)),
    musicianship: Math.min(100, state.musicianship + (action === 'practice' ? 1 : 0)),
    members: state.members.map((item) => item.id === memberId ? { ...item, bond: Math.min(100, item.bond + bondGain) } : item)
  }, description);
  return spendTime(save, next, action === 'practice' ? 25 : 15);
}

export function resolveBandEvent(save: CareerSave, choiceId: string): CareerSave {
  const state = getSimulation(save);
  const event = state.pendingEvent;
  if (!event || !event.choices.some((choice) => choice.id === choiceId)) return save;
  let next: BandSimulationState = { ...state, pendingEvent: null };
  if (event.kind === 'creative-disagreement') {
    next = choiceId === 'compromise'
      ? { ...next, chemistry: Math.min(100, next.chemistry + 5), songwriting: Math.min(100, next.songwriting + 2), members: next.members.map((member) => ({ ...member, bond: Math.min(100, member.bond + 4) })) }
      : { ...next, chemistry: Math.max(0, next.chemistry - 4), musicianship: Math.min(100, next.musicianship + 2), members: next.members.map((member) => ({ ...member, bond: Math.max(0, member.bond - 5) })) };
  } else if (event.kind === 'schedule-pressure') {
    next = choiceId === 'reschedule'
      ? { ...next, energy: Math.min(100, next.energy + 6), mood: Math.min(100, next.mood + 5) }
      : { ...next, energy: Math.max(0, next.energy - 12), mood: Math.max(0, next.mood - 4), chemistry: Math.min(100, next.chemistry + 2) };
  } else {
    next = choiceId === 'develop'
      ? { ...next, songwriting: Math.min(100, next.songwriting + 4), members: next.members.map((member) => ({ ...member, bond: Math.min(100, member.bond + 3) })) }
      : { ...next, mood: Math.min(100, next.mood + 2) };
  }
  next = pushLog(next, `Decisão tomada: ${event.choices.find((choice) => choice.id === choiceId)?.label ?? choiceId}.`);
  return { ...save, gameplay: next, updatedAt: new Date().toISOString() };
}

export function travelToLocation(save: CareerSave, destination: string): CareerSave {
  if (!LOCATIONS.includes(destination as CareerLocation)) return save;
  const state = getSimulation(save);
  if (state.challenge || state.pendingEvent || state.currentLocation === destination) return save;
  const next = pushLog({ ...state, currentLocation: destination as CareerLocation }, 'Você chegou a um novo local da cidade.');
  return spendTime(save, next, 20);
}

export function consumeSubstance(save: CareerSave, id: string): CareerSave {
  const state = getSimulation(save);
  if (!['apartment','rehearsal','studio','venue','record-store'].includes(state.currentLocation ?? 'apartment') || state.challenge || state.pendingEvent || !(id in SUBSTANCES)) return save;
  const item = SUBSTANCES[id as SubstanceId];
  const health = { ...INITIAL_HEALTH, ...(state.health ?? {}) };
  health.physical = Math.max(0, Math.min(100, health.physical + item.physical));
  health.mental = Math.max(0, Math.min(100, health.mental + item.mental));
  health.dependency = Math.max(0, Math.min(100, health.dependency + item.dependency));
  health.intoxication = Math.max(0, Math.min(100, health.intoxication + item.intoxication));
  health.coordination = Math.max(0, Math.min(100, health.coordination + item.coordination));
  health.lastUseDay = save.day;
  const next = pushLog({ ...state, health, energy: Math.max(0,Math.min(100,state.energy+item.energy)), mood: Math.max(0,Math.min(100,state.mood+item.mood)), substanceHistory: [...(state.substanceHistory ?? []),{id:id as SubstanceId,day:save.day,label:item.label}].slice(-20) }, 'Consumo registrado em ' + (state.currentLocation ?? 'apartamento') + ': ' + item.label + '. Efeitos imediatos e riscos à saúde foram aplicados.');
  return spendTime(save,next,15);
}

export function buyInstrument(save: CareerSave, id: string): CareerSave {
  const state=getSimulation(save);
  if(state.currentLocation!=='music-shop') return {...save,gameplay:pushLog(state,'Visite uma loja de instrumentos para realizar a compra.')};
  if(state.challenge||state.pendingEvent) return {...save,gameplay:pushLog(state,'Resolva a atividade ou acontecimento atual antes de comprar equipamentos.')};
  const item=INSTRUMENT_CATALOG.find(product=>product.id===id);
  if(!item) return {...save,gameplay:pushLog(state,'Este instrumento não está disponível no catálogo.')};
  const inventory=state.instrumentInventory??[];
  if(inventory.some(owned=>owned.id===id)) return {...save,gameplay:pushLog(state,item.name+' já está no inventário da banda.')};
  if(!Number.isFinite(save.cash)||save.cash<item.price) return {...save,gameplay:pushLog(state,'Saldo insuficiente para comprar '+item.name+'. Preço: R$ '+item.price.toLocaleString('pt-BR')+'.')};
  const owned:OwnedInstrument={...item,condition:100,acquiredDay:save.day};
  const next=pushLog({...state,ownedInstruments:[...inventory.map(instrument=>instrument.id),id],instrumentInventory:[...inventory,owned],equippedInstrumentId:state.equippedInstrumentId??id,recordingInstrumentId:state.recordingInstrumentId??id},item.name+' · '+item.brand+' comprado por R$ '+item.price.toLocaleString('pt-BR')+'. Equipamento adicionado ao inventário da banda.');
  return spendTime({...save,cash:save.cash-item.price},next,25);
}

export function sellInstrument(save: CareerSave, id: string): CareerSave {
  const state=getSimulation(save);
  if(state.currentLocation!=='music-shop'||state.challenge||state.pendingEvent)return save;
  const owned=(state.instrumentInventory??[]).find(item=>item.id===id);
  if(!owned)return {...save,gameplay:pushLog(state,'Esse equipamento não está no inventário para venda.')};
  const resale=Math.max(1,Math.round(owned.price*0.55*(owned.condition/100)));
  const next=pushLog({...state,ownedInstruments:(state.ownedInstruments??[]).filter(item=>item!==id),instrumentInventory:(state.instrumentInventory??[]).filter(item=>item.id!==id),equippedInstrumentId:state.equippedInstrumentId===id?undefined:state.equippedInstrumentId,recordingInstrumentId:state.recordingInstrumentId===id?undefined:state.recordingInstrumentId},owned.name+' vendido por R$ '+resale.toLocaleString('pt-BR')+'.');
  return spendTime({...save,cash:save.cash+resale},next,20);
}

export function releaseDemo(save: CareerSave, songId: string): CareerSave {
  const state=getSimulation(save), song=state.songs.find(item=>item.id===songId);
  if(state.currentLocation!=='studio'||state.challenge||state.pendingEvent||!song?.recorded||song.recordingType!=='Demo'||song.releaseStatus||save.cash<DEMO_RELEASE_COST)return save;
  const next=pushLog({...state,songs:state.songs.map(item=>item.id===songId?{...item,releaseStatus:'demo' as const}:item)},'Demo "'+song.title+'" lançada de forma independente. A resposta do público começa a ser medida.');
  const advanced=spendTime({...save,cash:save.cash-DEMO_RELEASE_COST},next,30);
  const fameState=awardFame(getSimulation(advanced),10,advanced.day,'lançamento de demo');
  const fanState=awardFans(fameState,5+Math.round(song.quality*.1),advanced.day,'lançamento de demo');
  const processed=processPostRewardManager(advanced,fanState);
  return {...processed,gameplay:getSimulation(processed),reputation:Math.min(100,processed.reputation+1)};
}

export function releaseSingle(save: CareerSave, songId: string): CareerSave {
  const state=getSimulation(save), song=state.songs.find(item=>item.id===songId);
  if(state.currentLocation!=='studio'||state.challenge||state.pendingEvent||!song?.recorded||song.recordingType!=='Single'||song.releaseStatus||save.cash<SINGLE_RELEASE_COST)return save;
  const next=pushLog({...state,songs:state.songs.map(item=>item.id===songId?{...item,releaseStatus:'single' as const}:item)},'Single "'+song.title+'" lançado. Nota '+(song.grade??getProductionGrade(song.quality))+'.');
  const advanced=spendTime({...save,cash:save.cash-SINGLE_RELEASE_COST},next,60);
  const fameState=awardFame(getSimulation(advanced),65+Math.round(song.quality*.12),advanced.day,'lançamento de single');
  const fanState=awardFans(fameState,25+Math.round(song.quality*.55),advanced.day,'lançamento de single');
  const processed=processPostRewardManager(advanced,fanState);
  const finalState=getSimulation(processed);
  const singlePayout=Math.round(80+Math.min(1200,(finalState.fans??0)*.06)+song.quality*1.2);
  return {...processed,gameplay:pushLog(finalState,'Repasse inicial de vendas do single: R$ '+singlePayout.toLocaleString('pt-BR')+'.'),reputation:Math.min(100,processed.reputation+Math.round(song.quality/20)),cash:processed.cash+singlePayout};
}

export function releaseAlbum(save: CareerSave, title: string): CareerSave {
  const state=getSimulation(save);
  const alreadyReleased = new Set((state.albums ?? []).flatMap(album => album.trackIds));
  const uniqueTracks = new Map<string, typeof state.songs[number]>();
  for (const song of state.songs) {
    if (song.recorded && song.recordingType !== 'Single' && song.recordingType !== 'Demo' && !song.releaseStatus && !alreadyReleased.has(song.id) && !uniqueTracks.has(song.id)) {
      uniqueTracks.set(song.id, song);
    }
  }
  const tracks = [...uniqueTracks.values()].slice(-3);
  const cost = getAlbumProductionCost(state.currentCity ?? 'hometown', getFameTier(state.fame ?? 0).level);
  const albumTitle = typeof title === 'string' ? title.trim() : '';
  if (state.currentLocation !== 'studio' || state.challenge || state.pendingEvent || tracks.length !== 3 || !albumTitle || albumTitle.length > 40) return save;
  if (!Number.isFinite(save.cash) || save.cash < cost) {
    const available = Number.isFinite(save.cash) ? Math.max(0, save.cash) : 0;
    return { ...save, gameplay: pushLog(state, 'Produzir e lançar um álbum exige R$ ' + cost.toLocaleString('pt-BR') + '. Saldo: R$ ' + available.toLocaleString('pt-BR') + '. Faltam R$ ' + Math.max(0, cost - available).toLocaleString('pt-BR') + '.') };
  }
  const quality = Math.round(tracks.reduce((sum, song) => sum + (Number.isFinite(song.quality) ? Math.max(0, Math.min(100, song.quality)) : 0), 0) / 3);
  const album={id:'album-'+save.day+'-'+tracks.map(track=>encodeURIComponent(track.id)).join('-'),title:albumTitle,trackIds:tracks.map(song=>song.id),quality,grade:getProductionGrade(quality),released:true,productionCost:cost,releaseDay:save.day+21};
  const markedSongs=state.songs.map(song=>tracks.some(track=>track.id===song.id)?{...song,releaseStatus:'album' as const}:song);
  const next=pushLog({...state,songs:markedSongs,albums:[...(state.albums??[]),album]},'Álbum "'+album.title+'" lançado por R$ '+cost.toLocaleString('pt-BR')+'. Nota '+album.grade+' ('+quality+'/100).');
  const advanced=spendTime({...save,cash:save.cash-cost},next,21*24*60);
  const fameState=awardReleaseFame(getSimulation(advanced),250+Math.round(quality*1.5),advanced.day,'lançamento de álbum');
  const fanState=awardFans(fameState,100+Math.round(quality*1.4),advanced.day,'lançamento de álbum');
  const processed=processPostRewardManager(advanced,fanState);
  const finalState=processed.gameplay??fanState;
  const royalty=getManagerRoyaltyPercent(finalState);
  const albumPayout=Math.round((900+Math.min(2500,(finalState.fans??0)*.12))*(1-royalty/100));
  return {...processed,gameplay:pushLog(finalState,'Repasse inicial de vendas do álbum: R$ '+albumPayout.toLocaleString('pt-BR')+'.'),reputation:Math.min(100,processed.reputation+12),cash:processed.cash+albumPayout};
}

export function saveSimulation(save: CareerSave): CareerSave {
  const state = getSimulation(save);
  return { ...save, gameplay: state, updatedAt: new Date().toISOString() };
}
