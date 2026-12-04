import type { BandMember, BandSimulationState, CareerSave } from '../data/types';

export type ChallengeType = 'rhythm' | 'composition' | 'mixing' | 'performance';
export type Activity = 'rehearse' | 'compose' | 'record' | 'show' | 'rest' | 'socialize';

export const createInitialSimulation = (): BandSimulationState => ({
  version: 1,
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
  return {
    ...createInitialSimulation(),
    ...state,
    songs: Array.isArray(state.songs) ? state.songs : [],
    members: Array.isArray(state.members) ? state.members : [],
    activityCount: Number.isInteger(state.activityCount) ? state.activityCount : 0,
    pendingEvent: state.pendingEvent ?? null,
    log: Array.isArray(state.log) ? state.log.slice(-8) : []
  };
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
  const total = (save.day - 1) * 1440 + (stateTime(save) + minutes);
  const day = Math.floor(total / 1440) + 1;
  const minute = total % 1440;
  const progressed = maybeQueueEvent(state);
  return {
    ...save,
    day,
    gameplay: progressed,
    playTimeSeconds: save.playTimeSeconds + minutes * 60,
    updatedAt: new Date().toISOString(),
    apartment: save.apartment ? { ...save.apartment, energy: progressed.energy, mood: progressed.mood, bandChemistry: progressed.chemistry, clockMinutes: minute } : save.apartment
  };
}

function stateTime(save: CareerSave): number {
  return save.apartment?.clockMinutes ?? 9 * 60;
}

export function beginActivity(save: CareerSave, activity: Activity): CareerSave {
  if (!['rehearse', 'compose', 'record', 'show', 'rest', 'socialize'].includes(activity)) return save;
  let state = getSimulation(save);
  if (state.challenge || state.pendingEvent) return save;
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
    ? { type: 'rhythm' as const, step: 0, score: 0, pattern: ['E', 'A', 'D', 'G', 'E'] }
    : activity === 'compose'
      ? { type: 'composition' as const, step: 0, score: 0 }
      : activity === 'record'
        ? { type: 'mixing' as const, step: 0, score: 0 }
        : { type: 'performance' as const, step: 0, score: 0, pattern: ['E', 'G', 'D', 'A', 'E', 'G'] };
  state = pushLog({ ...state, challenge }, activity === 'rehearse'
    ? 'Ensaio iniciado. Siga a sequência de notas para praticar.'
    : activity === 'compose'
      ? 'Hora de compor. Escolha uma ideia central para sua música.'
      : activity === 'record'
        ? 'A sessão de gravação começou. Escolha a mixagem que melhor representa a faixa.'
        : 'O show começou. Mantenha o ritmo e conquiste o público.');
  return { ...save, gameplay: state };
}

export function playRhythmNote(save: CareerSave, note: string): CareerSave {
  const state = getSimulation(save);
  const challenge = state.challenge;
  if (!challenge || !['rhythm', 'performance'].includes(challenge.type) || !challenge.pattern || !['E', 'A', 'D', 'G'].includes(note)) return save;
  const correct = challenge.pattern[challenge.step] === note;
  const step = challenge.step + 1;
  const score = challenge.score + (correct ? 1 : 0);
  if (step < challenge.pattern.length) {
    return { ...save, gameplay: { ...state, challenge: { ...challenge, step, score }, log: [...state.log, correct ? 'Nota certa.' : 'Nota fora do tempo.'].slice(-8) } };
  }
  const accuracy = Math.round((score / challenge.pattern.length) * 100);
  const isShow = challenge.type === 'performance';
  const next = pushLog({
    ...state,
    challenge: null,
    energy: Math.max(0, state.energy - (isShow ? 22 : 14)),
    musicianship: Math.min(100, state.musicianship + (accuracy >= 60 ? 3 : 1)),
    mood: Math.min(100, state.mood + (accuracy >= 60 ? 5 : 1)),
    chemistry: Math.min(100, state.chemistry + (isShow ? 4 : 2))
  }, isShow
    ? `Apresentação concluída com ${accuracy}% de precisão. A reputação aumentou.`
    : `Ensaio concluído com ${accuracy}% de precisão. Sua técnica está evoluindo.`);
  const updated = spendTime(save, next, isShow ? 45 : 35);
  return isShow ? { ...updated, reputation: Math.min(100, updated.reputation + Math.max(1, Math.round(accuracy / 20))), cash: updated.cash + Math.round(accuracy * 0.35) } : updated;
}

export function chooseSongTheme(save: CareerSave, theme: string): CareerSave {
  const state = getSimulation(save);
  if (state.challenge?.type !== 'composition' || !['Cidade', 'Liberdade', 'Memórias', 'Conflito'].includes(theme)) return save;
  const title = theme === 'Cidade' ? 'Luzes da Cidade' : theme === 'Liberdade' ? 'Sem Correntes' : theme === 'Memórias' ? 'O Que Ficou' : 'Vozes em Choque';
  const quality = Math.min(100, Math.round(25 + state.songwriting * 0.45 + state.mood * 0.2));
  const song = { id: `song-${Date.now()}`, title, theme, quality, recorded: false };
  const next = pushLog({
    ...state,
    challenge: null,
    songs: [...state.songs, song],
    energy: Math.max(0, state.energy - 12),
    songwriting: Math.min(100, state.songwriting + 4),
    mood: Math.max(0, state.mood - 2)
  }, `Você começou "${title}". A composição tem qualidade inicial de ${quality}%.`);
  return spendTime(save, next, 60);
}

export function finishRecording(save: CareerSave, mix: string): CareerSave {
  const state = getSimulation(save);
  if (state.challenge?.type !== 'mixing' || !['Equilibrada', 'Voz em destaque', 'Guitarras à frente'].includes(mix)) return save;
  const index = state.songs.findIndex((song) => !song.recorded);
  if (index < 0) {
    const next = pushLog({ ...state, challenge: null }, 'Não há uma composição pronta para gravar. Componha uma música primeiro.');
    return { ...save, gameplay: next };
  }
  const bonus = mix === 'Equilibrada' ? 12 : mix === 'Voz em destaque' ? 8 : 6;
  const songs = state.songs.map((song, i) => i === index ? { ...song, quality: Math.min(100, song.quality + bonus), recorded: true } : song);
  const next = pushLog({
    ...state,
    challenge: null,
    songs,
    energy: Math.max(0, state.energy - 18),
    production: Math.min(100, state.production + 5)
  }, `"${songs[index].title}" foi gravada com mixagem ${mix.toLowerCase()}.`);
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
  let next = { ...state, pendingEvent: null };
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

export function saveSimulation(save: CareerSave): CareerSave {
  const state = getSimulation(save);
  return { ...save, gameplay: state, updatedAt: new Date().toISOString() };
}
