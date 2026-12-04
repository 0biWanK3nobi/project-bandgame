import { DEFAULT_APARTMENT_STATE, type BandMember, type BandSimulationState, type CareerSave, type RomanceBond } from '../data/types';
import { advanceApartmentTime } from './ApartmentTime';
import { awardFame } from './FameSystem';
import { advanceManagerDay, ensureBandManager, getManagerRoyaltyPercent, recordManagerShow } from './ManagerSystem';

export type ChallengeType = 'rhythm' | 'composition' | 'mixing' | 'performance';
export type Activity = 'rehearse' | 'compose' | 'record' | 'show' | 'rest' | 'socialize';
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
  currentLocation: 'apartment', currentCity: 'hometown', fame: 0, fameDay: 1, fameEarnedToday: 0, health: { ...INITIAL_HEALTH }, substanceHistory: [], albums: [], ownedInstruments: [], romance: { bonds: [], partnerId: null },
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
    fameEarnedToday: Number.isFinite(state.fameEarnedToday) ? Math.max(0, Math.min(80, Math.floor(state.fameEarnedToday ?? 0))) : 0,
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
    ownedInstruments: Array.isArray(state.ownedInstruments) ? state.ownedInstruments : [],
    romance: state.romance && Array.isArray(state.romance.bonds) ? state.romance : { bonds: [], partnerId: null },
    songs: Array.isArray(state.songs) ? state.songs : [],
    members: Array.isArray(state.members) ? state.members : [],
    activityCount: Number.isInteger(state.activityCount) ? state.activityCount : 0,
    pendingEvent: state.pendingEvent ?? null,
    log: Array.isArray(state.log) ? state.log.slice(-8) : []
  };
  return ensureBandManager(normalized, save.day);
}

function pushLog(state: BandSimulationState, message: string): BandSimulationState {
  return { ...state, log: [...state.log, message].slice(-8) };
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

function spendTime(save: CareerSave, state: BandSimulationState, minutes: number): CareerSave {
  const health = { ...INITIAL_HEALTH, ...(state.health ?? {}) };
  const hours = minutes / 60;
  health.intoxication = Math.max(0, Math.round(health.intoxication - hours * 9));
  health.coordination = Math.min(100, health.coordination + Math.round(hours * 5));
  health.physical = Math.min(100, health.physical + Math.round(hours * .8));
  health.mental = Math.min(100, health.mental + Math.round(hours * .5));
  health.dependency = Math.max(0, Math.round(health.dependency - hours * .25));
  let progressed = maybeQueueEvent({ ...state, health });
  const advanced = advanceApartmentTime(
    save,
    save.apartment ?? { ...DEFAULT_APARTMENT_STATE },
    minutes
  );

  if (progressed.romance?.partnerId && advanced.save.day > save.day) {
    const romance = progressed.romance;
    const bonds = romance.bonds.map((bond) => {
      if (bond.characterId !== romance.partnerId || !['dating', 'serious'].includes(bond.status)) return bond;
      const lastDecayDay = bond.lastDecayDay ?? bond.lastInteractionDay;
      const firstNeglectDay = bond.lastInteractionDay + 3;
      const decayDays = Math.max(0, advanced.save.day - Math.max(lastDecayDay, firstNeglectDay - 1));
      if (decayDays < 1) return bond;
      const trust = Math.max(0, bond.trust - decayDays * 2);
      return { ...bond, trust, affection: Math.max(0, bond.affection - decayDays), lastDecayDay: advanced.save.day, conflicts: trust < 25 ? Math.min(10, bond.conflicts + 1) : bond.conflicts };
    });
    progressed = { ...progressed, romance: { ...romance, bonds } };
  }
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
  if (!['rehearse', 'compose', 'record', 'show', 'rest', 'socialize'].includes(activity)) return save;
  let state = getSimulation(save);
  if (state.challenge || state.pendingEvent) return save;
  const location = state.currentLocation ?? 'apartment';
  const permitted: Record<Activity,CareerLocation[]> = { rest:['apartment'], socialize:['apartment','venue','record-store'], rehearse:['apartment','rehearsal'], compose:['apartment','rehearsal'], record:['studio'], show:['venue'] };
  if (!permitted[activity].includes(location)) return { ...save, gameplay: pushLog(state, activity === 'record' ? 'Gravações só podem ser feitas em estúdios.' : activity === 'show' ? 'Apresentações só podem acontecer em palcos e bares.' : 'Essa atividade não está disponível neste local.') };
  if (activity === 'show' && ((state.health?.intoxication ?? 0) >= 35 || (state.health?.coordination ?? 100) < 45)) return { ...save, gameplay: pushLog(state, 'Você não está em condições de se apresentar. Espere os efeitos passarem e recupere a coordenação.') };
  if ((activity === 'show' || activity === 'rehearse') && (state.health?.physical ?? 100) < 15) return { ...save, gameplay: pushLog(state, 'Sua saúde física está muito baixa para uma atividade musical intensa. Descanse e se recupere.') };
  if (activity === 'compose' && (state.health?.mental ?? 100) < 15) return { ...save, gameplay: pushLog(state, 'Sua saúde mental está muito baixa para se concentrar na composição. Faça uma pausa.') };
  if (activity === 'record' && !state.songs.some((song) => !song.recorded)) {
    return { ...save, gameplay: pushLog(state, 'Não há uma demo pronta para gravar. Componha uma música primeiro.') };
  }
  if (activity === 'rest') {
    state = pushLog({ ...state, energy: Math.min(100, state.energy + 28), mood: Math.min(100, state.mood + 5) }, 'Você descansou e recuperou parte da energia.');
    return spendTime({ ...save, cash: save.cash }, state, 120);
  }
  if (activity === 'socialize') {
    state = pushLog({ ...state, mood: Math.min(100, state.mood + 8), chemistry: Math.min(100, state.chemistry + 5) }, 'Uma conversa ajudou a aliviar a pressão e fortalecer a sintonia.');
    return spendTime(save, state, 30);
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
        ? { type: 'mixing' as const, step: 0, score: 0, stage: 'balance' as const, selections: [] }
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
  const next = pushLog({
    ...state,
    challenge: null,
    energy: Math.max(0, state.energy - (isShow ? 22 : 14)),
    musicianship: Math.min(100, state.musicianship + (finalScore >= 70 ? 4 : finalScore >= 45 ? 2 : 1)),
    mood: Math.min(100, state.mood + (finalScore >= 70 ? 6 : 2)),
    chemistry: Math.min(100, state.chemistry + (isShow ? Math.max(1, Math.round(finalScore / 25)) : 2))
  }, `${isShow ? 'Show' : 'Ensaio'} concluído · Nota ${grade} · Precisão ${accuracy}% (notas ${noteAccuracy}% / timing ${timingAccuracy}%) · Melhor combo x${bestStreak}.`);
  const updated = spendTime(save, next, isShow ? 45 : 35);
  if (!isShow) return updated;
  const repertoireQuality = state.songs.length ? Math.round(state.songs.reduce((sum, song) => sum + song.quality, 0) / state.songs.length / 20) : 0;
  const fameState = awardFame(getSimulation(updated), 5 + Math.round(finalScore * 0.22) + repertoireQuality, updated.day, 'apresentação ao vivo');
  return recordManagerShow({ ...updated, gameplay: fameState, reputation: Math.min(100, updated.reputation + Math.max(1, Math.round(finalScore / 16))), cash: updated.cash + Math.round(finalScore * 0.5) });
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
    return { ...save, gameplay: pushLog(next, `Arranjo ${choice.toLowerCase()} selecionado. Falta definir a identidade do refrão.`) };
  }
  if (challenge.stage !== 'hook' || !['Refrão marcante','Narrativa','Instrumental','Experimental'].includes(choice)) return save;
  const [theme, arrangement] = selections;
  const quality = Math.min(100, Math.round(22 + state.songwriting * 0.42 + state.mood * 0.16 + (arrangement === 'Minimalista' ? 5 : arrangement === 'Acústico' ? 4 : 2) + (choice === 'Refrão marcante' ? 7 : choice === 'Experimental' ? 6 : 3)));
  const titles: Record<string,string> = { Cidade:'Luzes da Cidade', Liberdade:'Sem Correntes', Memórias:'O Que Ficou', Conflito:'Vozes em Choque' };
  const song = { id: `song-${Date.now()}`, title: titles[theme] ?? 'Nova composição', theme, quality, recorded: false, arrangement, hook: choice };
  const next = pushLog({ ...state, challenge: null, songs: [...state.songs, song], energy: Math.max(0, state.energy - 12), songwriting: Math.min(100, state.songwriting + 5), mood: Math.max(0, state.mood - 2) }, `"${song.title}" foi estruturada: ${arrangement.toLowerCase()} · ${choice.toLowerCase()} · qualidade inicial ${quality}%.`);
  return spendTime(save, next, 60);
}

export function finishRecording(save: CareerSave, choice: string): CareerSave {
  const state = getSimulation(save);
  const challenge = state.challenge;
  if (challenge?.type !== 'mixing') return save;
  const selections = challenge.selections ?? [];
  if (challenge.stage === 'balance' && ['Equilibrada','Voz em destaque','Guitarras à frente'].includes(choice)) {
    return { ...save, gameplay: pushLog({ ...state, challenge: { ...challenge, stage: 'effects', step: 1, selections: [choice] } }, `Balanço definido: ${choice}. Escolha agora o tratamento de efeitos.`) };
  }
  if (challenge.stage === 'effects' && ['Ambiente','Seca','Saturada'].includes(choice)) {
    return { ...save, gameplay: pushLog({ ...state, challenge: { ...challenge, stage: 'master', step: 2, selections: [...selections, choice] } }, `Efeitos ${choice.toLowerCase()} selecionados. Faça a masterização final.`) };
  }
  if (challenge.stage !== 'master' || !['Quente','Dinâmica','Alta pressão'].includes(choice)) return save;
  const index = state.songs.findIndex((song) => !song.recorded);
  if (index < 0) return { ...save, gameplay: pushLog({ ...state, challenge: null }, 'Não há uma composição pronta para gravar. Componha uma música primeiro.') };
  const [balance, effects] = selections;
  const bonus = (balance === 'Equilibrada' ? 7 : 5) + (effects === 'Ambiente' ? 4 : effects === 'Saturada' ? 3 : 2) + (choice === 'Dinâmica' ? 5 : choice === 'Quente' ? 4 : 2);
  const songs = state.songs.map((song, i) => i === index ? { ...song, quality: Math.min(100, song.quality + bonus), recorded: true, mix: [balance,effects,choice].join(' · ') } : song);
  const next = pushLog({ ...state, challenge: null, songs, energy: Math.max(0, state.energy - 18), production: Math.min(100, state.production + 6) }, `"${songs[index].title}" foi gravada. Mix: ${balance} · ${effects} · ${choice}. Ganho de qualidade: +${bonus}%.`);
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
  const member: BandMember = { ...candidate, bond: 50 };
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
  if (state.currentLocation !== 'apartment' || state.challenge || state.pendingEvent || !(id in SUBSTANCES)) return save;
  const item = SUBSTANCES[id as SubstanceId];
  const health = { ...INITIAL_HEALTH, ...(state.health ?? {}) };
  health.physical = Math.max(0, Math.min(100, health.physical + item.physical));
  health.mental = Math.max(0, Math.min(100, health.mental + item.mental));
  health.dependency = Math.max(0, Math.min(100, health.dependency + item.dependency));
  health.intoxication = Math.max(0, Math.min(100, health.intoxication + item.intoxication));
  health.coordination = Math.max(0, Math.min(100, health.coordination + item.coordination));
  health.lastUseDay = save.day;
  const next = pushLog({ ...state, health, energy: Math.max(0,Math.min(100,state.energy+item.energy)), mood: Math.max(0,Math.min(100,state.mood+item.mood)), substanceHistory: [...(state.substanceHistory ?? []),{id:id as SubstanceId,day:save.day,label:item.label}].slice(-20) }, 'Consumo registrado: ' + item.label + '. Os efeitos e riscos foram aplicados à saúde.');
  return spendTime(save,next,15);
}

export function buyInstrument(save: CareerSave, id: string): CareerSave {
  const state=getSimulation(save); if(state.currentLocation!=='music-shop'||state.challenge||state.pendingEvent)return save;
  const catalog:Record<string,{label:string;price:number}>={guitar:{label:'Guitarra de estudo',price:180},bass:{label:'Baixo de estudo',price:160},drums:{label:'Kit de bateria básico',price:220},keyboard:{label:'Teclado básico',price:200},microphone:{label:'Microfone dinâmico',price:90}};
  const item=catalog[id]; if(!item||(state.ownedInstruments??[]).includes(id))return save;
  if(save.cash<item.price)return {...save,gameplay:pushLog(state,'Dinheiro insuficiente para comprar '+item.label+'.')};
  const next=pushLog({...state,ownedInstruments:[...(state.ownedInstruments??[]),id]},item.label+' comprado e adicionado ao equipamento.');
  return spendTime({...save,cash:save.cash-item.price},next,25);
}

export function releaseAlbum(save: CareerSave, title: string): CareerSave {
  const state=getSimulation(save), tracks=state.songs.filter(song=>song.recorded).slice(-3);
  const alreadyReleased = new Set((state.albums ?? []).flatMap(album => album.trackIds));
  if(state.currentLocation!=='studio'||state.challenge||state.pendingEvent||tracks.length<3||tracks.some(track=>alreadyReleased.has(track.id))||!title.trim()||title.trim().length>40)return save;
  const album={id:'album-'+Date.now(),title:title.trim(),trackIds:tracks.map(song=>song.id),quality:Math.round(tracks.reduce((sum,song)=>sum+song.quality,0)/3),released:true};
  const next=pushLog({...state,albums:[...(state.albums??[]),album]},'Álbum lançado: '+album.title+'.');
  const advanced=spendTime(save,next,120);
  const fameState=awardFame(getSimulation(advanced),15+Math.round(album.quality*0.25),advanced.day,'lançamento de álbum');
  const royalty = getManagerRoyaltyPercent(fameState);
  const albumPayout = Math.round(250 * (1 - royalty / 100));
  return {...advanced,gameplay:fameState,reputation:Math.min(100,advanced.reputation+8),cash:advanced.cash+albumPayout};
}

export function saveSimulation(save: CareerSave): CareerSave {
  const state = getSimulation(save);
  return { ...save, gameplay: state, updatedAt: new Date().toISOString() };
}


export type RomanceAction = 'meet' | 'talk' | 'flirt' | 'date' | 'gift' | 'commit' | 'serious' | 'apologize' | 'breakup';
export type RomanceApproach = 'talk' | 'flirt' | 'date';
export interface RomanceCharacter { id: string; name: string; age: number; occupation: string; style: string; bio: string; location: 'venue' | 'record-store'; preferredApproach: RomanceApproach; preferredGenres: string[]; }
export const ROMANCE_CHARACTERS: RomanceCharacter[] = [
  { id: 'romance-luna', name: 'Luna', age: 23, occupation: 'Fotógrafa de shows', style: 'Alternativa', bio: 'Costuma fotografar bandas independentes e prefere conversas sinceras.', location: 'venue', preferredApproach: 'talk', preferredGenres: ['Rock', 'Alternative', 'Indie'] },
  { id: 'romance-marina', name: 'Marina', age: 25, occupation: 'Ilustradora', style: 'Indie', bio: 'Trabalha com capas de discos e frequenta a loja em busca de raridades.', location: 'record-store', preferredApproach: 'date', preferredGenres: ['Indie', 'MPB', 'Alternative'] },
  { id: 'romance-bianca', name: 'Bianca', age: 24, occupation: 'Bartender e estudante de música', style: 'Rock', bio: 'Conhece a cena local e gosta de pessoas que cumprem o que prometem.', location: 'venue', preferredApproach: 'talk', preferredGenres: ['Rock', 'Punk', 'Heavy Metal'] },
  { id: 'romance-enzo', name: 'Enzo', age: 24, occupation: 'Baixista', style: 'Punk', bio: 'Toca em uma banda de garagem e tem humor direto, mas leal.', location: 'record-store', preferredApproach: 'flirt', preferredGenres: ['Punk', 'Alternative', 'Heavy Metal'] },
  { id: 'romance-theo', name: 'Theo', age: 26, occupation: 'Técnico de som', style: 'Heavy Metal', bio: 'Trabalha nos bastidores dos shows e valoriza dedicação e respeito.', location: 'venue', preferredApproach: 'talk', preferredGenres: ['Heavy Metal', 'Rock'] },
  { id: 'romance-davi', name: 'Davi', age: 22, occupation: 'DJ e colecionador', style: 'Alternativo', bio: 'Garimpa vinis e organiza pequenas festas independentes.', location: 'record-store', preferredApproach: 'date', preferredGenres: ['Electronic', 'Hip-hop', 'Pop'] }
];

export function getRomanceRoster(save: CareerSave) {
  const state = getSimulation(save);
  const romance = state.romance ?? { bonds: [], partnerId: null };
  return ROMANCE_CHARACTERS.map((character) => ({
    character,
    bond: romance.bonds.find((item) => item.characterId === character.id) ?? null,
    isPartner: romance.partnerId === character.id
  }));
}

export function interactWithRomance(save: CareerSave, characterId: string, action: string): CareerSave {
  const state = getSimulation(save);
  const character = ROMANCE_CHARACTERS.find((item) => item.id === characterId);
  const allowed: RomanceAction[] = ['meet', 'talk', 'flirt', 'date', 'gift', 'commit', 'serious', 'apologize', 'breakup'];
  if (!character || !allowed.includes(action as RomanceAction) || state.challenge || state.pendingEvent) return save;
  if (save.character.age < 18 || (state.romance?.partnerId && state.romance.partnerId !== characterId)) return save;
  const romance = state.romance ?? { bonds: [], partnerId: null };
  const existing = romance.bonds.find((item) => item.characterId === characterId);
  const bond: RomanceBond = existing ?? { characterId, affection: 0, trust: 0, chemistry: 0, status: 'known', lastInteractionDay: save.day, lastDecayDay: save.day, conflicts: 0, gifts: 0 };
  const atSocialLocation = state.currentLocation === 'venue' || state.currentLocation === 'record-store';
  const atDateLocation = atSocialLocation || state.currentLocation === 'apartment';
  const fail = (message: string) => ({ ...save, gameplay: pushLog(state, message) });
  if (!existing && action !== 'meet') return save;
  if (action === 'meet') {
    if (existing || !atSocialLocation || (romance.partnerId && romance.partnerId !== characterId)) return save;
    const genreMatch = character.preferredGenres.includes(save.character.genre);
    const nextBond: RomanceBond = { ...bond, affection: 8, trust: 10, chemistry: genreMatch ? 12 : 7, lastInteractionDay: save.day, lastDecayDay: save.day };
    const next = pushLog({ ...state, romance: { ...romance, bonds: [...romance.bonds, nextBond] } }, 'Você conheceu ' + character.name + ', ' + character.occupation.toLowerCase() + '. A conversa foi breve, mas deixou uma boa impressão.');
    return spendTime(save, next, 15);
  }
  const updatedBond: RomanceBond = { ...bond, lastInteractionDay: save.day, lastDecayDay: save.day };
  let message = '';
  let minutes = 15;
  let cash = save.cash;
  switch (action as RomanceAction) {
    case 'talk':
      updatedBond.affection = Math.min(100, updatedBond.affection + 4);
      updatedBond.trust = Math.min(100, updatedBond.trust + 6);
      updatedBond.chemistry = Math.min(100, updatedBond.chemistry + 2);
      if (character.preferredApproach === 'talk') { updatedBond.trust = Math.min(100, updatedBond.trust + 3); updatedBond.affection = Math.min(100, updatedBond.affection + 1); }
      message = character.preferredApproach === 'talk' ? character.name + ' aprecia conversas sinceras. Vocês se entenderam melhor.' : 'Você teve uma conversa tranquila com ' + character.name + '. A confiança cresceu.';
      break;
    case 'flirt':
      if (!atSocialLocation || updatedBond.status === 'ex') return save;
      updatedBond.affection = Math.min(100, updatedBond.affection + 9);
      updatedBond.chemistry = Math.min(100, updatedBond.chemistry + 7);
      updatedBond.trust = Math.min(100, updatedBond.trust + 1);
      if (character.preferredApproach === 'flirt') updatedBond.chemistry = Math.min(100, updatedBond.chemistry + 4);
      if (updatedBond.affection >= 25) updatedBond.status = 'crush';
      message = character.preferredApproach === 'flirt' ? character.name + ' entrou no clima. A química entre vocês aumentou.' : character.preferredApproach === 'talk' ? character.name + ' prefere ir com calma e conversar antes de flertar.' : 'O flerte abriu espaço para vocês se conhecerem melhor.';
      break;
    case 'date':
      if (!atDateLocation) return fail('Encontros acontecem no apartamento, no Porão 84 ou na Discos & Ruído.');
      if (updatedBond.status === 'ex' || updatedBond.affection < 20 || updatedBond.trust < 15) return fail('Ainda falta intimidade e confiança para convidar essa pessoa para um encontro.');
      if (save.cash < 25) return fail('Você precisa de R$ 25 para pagar o encontro.');
      cash -= 25; minutes = 90;
      updatedBond.affection = Math.min(100, updatedBond.affection + 12);
      updatedBond.trust = Math.min(100, updatedBond.trust + 10);
      updatedBond.chemistry = Math.min(100, updatedBond.chemistry + 12);
      if (character.preferredApproach === 'date') { updatedBond.affection = Math.min(100, updatedBond.affection + 3); updatedBond.trust = Math.min(100, updatedBond.trust + 2); }
      message = character.preferredApproach === 'date' ? 'O encontro foi exatamente o tipo de programa que ' + character.name + ' aprecia. A conexão cresceu.' : 'O encontro com ' + character.name + ' foi especial. Vocês conversaram sem pressa e se conheceram melhor.';
      break;
    case 'gift':
      if (updatedBond.status === 'ex' || save.cash < 35) return fail('Um presente simples custa R$ 35. Verifique seu dinheiro e o estado da relação.');
      cash -= 35;
      updatedBond.affection = Math.min(100, updatedBond.affection + 10);
      updatedBond.trust = Math.min(100, updatedBond.trust + 4);
      updatedBond.gifts += 1;
      message = 'Você deu um presente a ' + character.name + '. O gesto foi apreciado.';
      break;
    case 'commit':
      if (romance.partnerId || updatedBond.status === 'ex' || updatedBond.affection < 45 || updatedBond.trust < 35 || updatedBond.chemistry < 25) return fail('É preciso construir afeto, confiança e química antes de propor um namoro. Também não é possível manter dois relacionamentos ao mesmo tempo.');
      const compatibility = updatedBond.affection * 0.35 + updatedBond.trust * 0.4 + updatedBond.chemistry * 0.25;
      const mutualInterest = compatibility + (character.preferredGenres.includes(save.character.genre) ? 5 : 0);
      minutes = 20;
      if (mutualInterest < 62) {
        updatedBond.chemistry = Math.max(0, updatedBond.chemistry - 4);
        updatedBond.conflicts = Math.min(10, updatedBond.conflicts + 1);
        message = character.name + ' não está pronto(a) para assumir um namoro. A pessoa prefere continuar se conhecendo, sem pressão.';
      } else {
        updatedBond.status = 'dating';
        message = character.name + ' aceitou o pedido. Vocês decidiram começar um namoro.';
      }
      break;
    case 'serious':
      if (romance.partnerId !== characterId || updatedBond.status !== 'dating' || updatedBond.affection < 65 || updatedBond.trust < 60 || updatedBond.chemistry < 55) return fail('A relação ainda precisa de mais afeto, confiança e experiências compartilhadas para dar esse passo.');
      updatedBond.status = 'serious';
      message = 'Você e ' + character.name + ' decidiram levar o relacionamento mais a sério.';
      break;
    case 'apologize':
      if (updatedBond.conflicts < 1) return save;
      updatedBond.conflicts -= 1;
      updatedBond.trust = Math.min(100, updatedBond.trust + 12);
      updatedBond.affection = Math.min(100, updatedBond.affection + 2);
      message = 'Você reconheceu sua parte no desentendimento e pediu desculpas a ' + character.name + '. A conversa ajudou a reconstruir a confiança.';
      break;
    case 'breakup':
      if (romance.partnerId !== characterId || !['dating', 'serious'].includes(updatedBond.status)) return save;
      updatedBond.status = 'ex';
      updatedBond.affection = Math.max(0, updatedBond.affection - 18);
      message = 'Você e ' + character.name + ' decidiram terminar o relacionamento. O vínculo permanece como parte da história.';
      break;
  }
  const nextRomance = {
    bonds: romance.bonds.some((item) => item.characterId === characterId)
      ? romance.bonds.map((item) => item.characterId === characterId ? updatedBond : item)
      : [...romance.bonds, updatedBond],
    partnerId: action === 'commit' && updatedBond.status === 'dating' ? characterId : action === 'breakup' ? null : romance.partnerId
  };
  return spendTime({ ...save, cash }, pushLog({ ...state, romance: nextRomance }, message), minutes);
}

