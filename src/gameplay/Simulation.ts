import type { CareerSave } from '../data/types';

export type ChallengeType = 'rhythm' | 'composition' | 'mixing' | 'performance';
export type Activity = 'rehearse' | 'compose' | 'record' | 'show' | 'rest' | 'socialize';

export interface BandSimulationState {
  version: 1;
  energy: number;
  mood: number;
  chemistry: number;
  musicianship: number;
  songwriting: number;
  production: number;
  songs: Array<{ id: string; title: string; theme: string; quality: number; recorded: boolean }>;
  log: string[];
  challenge: null | {
    type: ChallengeType;
    step: number;
    score: number;
    pattern?: string[];
    theme?: string;
  };
}

export const createInitialSimulation = (): BandSimulationState => ({
  version: 1,
  energy: 82,
  mood: 68,
  chemistry: 10,
  musicianship: 10,
  songwriting: 8,
  production: 5,
  songs: [],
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
    log: Array.isArray(state.log) ? state.log.slice(-8) : []
  };
}

function pushLog(state: BandSimulationState, message: string): BandSimulationState {
  return { ...state, log: [...state.log, message].slice(-8) };
}

function spendTime(save: CareerSave, state: BandSimulationState, minutes: number): CareerSave {
  const total = (save.day - 1) * 1440 + (stateTime(save) + minutes);
  const day = Math.floor(total / 1440) + 1;
  const minute = total % 1440;
  return {
    ...save,
    day,
    gameplay: { ...state, log: state.log },
    playTimeSeconds: save.playTimeSeconds + minutes * 60,
    updatedAt: new Date().toISOString(),
    apartment: save.apartment ? { ...save.apartment, energy: state.energy, mood: state.mood, bandChemistry: state.chemistry, clockMinutes: minute } : save.apartment
  };
}

function stateTime(save: CareerSave): number {
  return save.apartment?.clockMinutes ?? 9 * 60;
}

export function beginActivity(save: CareerSave, activity: Activity): CareerSave {
  let state = getSimulation(save);
  if (state.challenge) return save;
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
  if (!challenge || !['rhythm', 'performance'].includes(challenge.type) || !challenge.pattern) return save;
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
  if (state.challenge?.type !== 'composition') return save;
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
  if (state.challenge?.type !== 'mixing') return save;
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

export function saveSimulation(save: CareerSave): CareerSave {
  const state = getSimulation(save);
  return { ...save, gameplay: state, updatedAt: new Date().toISOString() };
}
