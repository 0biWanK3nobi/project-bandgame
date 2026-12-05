import { DEFAULT_APARTMENT_STATE, type BandSimulationState, type CareerSave } from '../data/types';
import { advanceApartmentTime } from './ApartmentTime';
import { advanceManagerDay, unlockBandManager } from './ManagerSystem';

export type FameTier = { level: number; title: string; min: number; next: number | null; unlocks: string[] };

export const FAME_TIERS: FameTier[] = [
  { level: 1, title: 'Desconhecidos', min: 0, next: 300, unlocks: ['Circuito local'] },
  { level: 2, title: 'Iniciantes', min: 300, next: 900, unlocks: ['Mais convites locais'] },
  { level: 3, title: 'Conhecidos localmente', min: 900, next: 2200, unlocks: ['Público recorrente', 'Entrevistas locais'] },
  { level: 4, title: 'Promessas locais', min: 2200, next: 5000, unlocks: ['Empresário da banda', 'Contratações melhores', 'Novos eventos locais'] },
  { level: 5, title: 'Revelação regional', min: 5000, next: 9000, unlocks: ['Porto Vesper', 'Festivais regionais'] },
  { level: 6, title: 'Em ascensão', min: 9000, next: 15000, unlocks: ['Turnês regionais', 'Patrocínios'] },
  { level: 7, title: 'Nome nacional', min: 15000, next: 24000, unlocks: ['Serra Brava', 'Festivais nacionais'] },
  { level: 8, title: 'Grandes nomes', min: 24000, next: 36000, unlocks: ['Grandes gravadoras', 'Contratos exclusivos'] },
  { level: 9, title: 'Estrelas do cenário', min: 36000, next: 55000, unlocks: ['Turnês nacionais', 'Colaborações especiais'] },
  { level: 10, title: 'Lendas', min: 55000, next: null, unlocks: ['Circuito internacional', 'Eventos históricos'] }
];

export type CityId = 'hometown' | 'porto-vesper' | 'serra-brava';
export const CITY_MARKETS: Array<{ id: CityId; name: string; subtitle: string; description: string; unlockFame: number; travelCost: number; travelMinutes: number; identity: string }> = [
  { id: 'hometown', name: 'Cidade natal', subtitle: 'O começo de tudo', description: 'A cena local onde a banda começou e conquistou seu primeiro público.', unlockFame: 0, travelCost: 0, travelMinutes: 0, identity: 'CIRCUITO LOCAL' },
  { id: 'porto-vesper', name: 'Porto Vesper', subtitle: 'Noites, cais e cultura independente', description: 'Cidade portuária de vida noturna intensa, clubes pequenos, casas independentes e uma cena alternativa que valoriza identidade e experimentação.', unlockFame: 5000, travelCost: 35, travelMinutes: 120, identity: 'MERCADO REGIONAL' },
  { id: 'serra-brava', name: 'Serra Brava', subtitle: 'Indústria, universidade e grandes palcos', description: 'Polo industrial e universitário com circuito de rock e metal competitivo, festivais de grande porte, produtoras e gravadoras.', unlockFame: 15000, travelCost: 60, travelMinutes: 180, identity: 'MERCADO NACIONAL' }
];

export function getFameTier(fame: number): FameTier {
  const safeFame = Number.isFinite(fame) ? Math.max(0, fame) : 0;
  return [...FAME_TIERS].reverse().find((tier) => safeFame >= tier.min) ?? FAME_TIERS[0];
}

export function getFameProgress(fame: number): { tier: FameTier; progress: number; remaining: number; next: FameTier | null } {
  const tier = getFameTier(fame);
  if (tier.next === null) return { tier, progress: 100, remaining: 0, next: null };
  const next = FAME_TIERS.find((item) => item.min === tier.next) ?? null;
  const progress = Math.max(0, Math.min(100, ((fame - tier.min) / (tier.next - tier.min)) * 100));
  return { tier, progress, remaining: Math.max(0, tier.next - fame), next };
}

export function getFameRewardMultiplier(state: BandSimulationState): number {
  const level = getFameTier(state.fame ?? 0).level;
  const bandSize = Math.max(1, Math.min(4, (state.members?.length ?? 0) + 1));
  return 1 + (level - 1) * 0.12 + (bandSize - 1) * 0.03;
}

export function getUnlockedCities(fame: number): CityId[] {
  return CITY_MARKETS.filter((city) => fame >= city.unlockFame).map((city) => city.id);
}

export function awardFame(state: BandSimulationState, basePoints: number, day: number, source: string): BandSimulationState {
  const currentFame = Number.isFinite(state.fame) ? Math.max(0, state.fame ?? 0) : 0;
  const currentDay = state.fameDay ?? day;
  const earnedToday = currentDay === day ? (state.fameEarnedToday ?? 0) : 0;
  if (!Number.isFinite(basePoints) || basePoints <= 0) return state;
  const points = Math.max(1, Math.round(basePoints * getFameRewardMultiplier(state)));
  if (points <= 0) return state;
  const previousTier = getFameTier(currentFame);
  const fame = currentFame + points;
  const nextTier = getFameTier(fame);
  const log = [...(state.log ?? []), `+${points} fama · ${source}.`];
  if (nextTier.level > previousTier.level) {
    log.push(`A banda alcançou o nível ${nextTier.level}: ${nextTier.title}.`);
    if (nextTier.level === 5) log.push('Novo mercado desbloqueado: Porto Vesper.');
    if (nextTier.level === 7) log.push('Novo mercado desbloqueado: Serra Brava.');
  }
  let updated: BandSimulationState = { ...state, fame, fameDay: day, fameEarnedToday: earnedToday + points, log: log.slice(-8) };
  if (fame >= 2200 && !updated.manager) updated = unlockBandManager(updated, day);
  return updated;
}

export function travelToCity(save: CareerSave, cityId: string): CareerSave {
  const state = save.gameplay;
  const city = CITY_MARKETS.find((item) => item.id === cityId);
  if (!state || !city) return save;
  const fame = Number.isFinite(state.fame) ? state.fame ?? 0 : 0;
  if (fame < city.unlockFame || state.challenge || state.pendingEvent || state.currentCity === city.id) return save;
  if (save.cash < city.travelCost) {
    return { ...save, gameplay: { ...state, log: [...state.log, `Você precisa de R$ ${city.travelCost} para viajar até ${city.name}.`].slice(-8) } };
  }
  const advanced = advanceApartmentTime(save, save.apartment ?? { ...DEFAULT_APARTMENT_STATE }, city.travelMinutes);
  const traveled: CareerSave = {
    ...advanced.save,
    cash: save.cash - city.travelCost,
    apartment: advanced.apartment,
    gameplay: { ...state, currentCity: city.id, currentLocation: 'apartment', log: [...state.log, `Viagem de ${Math.round(city.travelMinutes / 60)}h concluída: a banda chegou a ${city.name}. O circuito musical local está disponível.`].slice(-8) },
    updatedAt: new Date().toISOString()
  };
  return advanceManagerDay(traveled);
}

/** Major album launches are deliberately exempt from the routine daily activity cap. */
export function awardReleaseFame(state: BandSimulationState, basePoints: number, day: number, source: string): BandSimulationState {
  const rawPoints = Math.max(250, Math.round(Number.isFinite(basePoints) ? basePoints : 250));
  const points = Math.round(rawPoints * getFameRewardMultiplier(state));
  const currentFame = Math.max(0, Math.floor(state.fame ?? 0));
  const previousTier = getFameTier(currentFame);
  const fame = currentFame + points;
  const nextTier = getFameTier(fame);
  const earnedToday = (state.fameDay === day ? state.fameEarnedToday ?? 0 : 0) + points;
  const log = [...(state.log ?? []), `+${points} fama · ${source}.`];
  if (nextTier.level > previousTier.level) {
    log.push(`A banda alcançou o nível ${nextTier.level}: ${nextTier.title}.`);
    if (nextTier.level === 5) log.push('Novo mercado desbloqueado: Porto Vesper.');
    if (nextTier.level === 7) log.push('Novo mercado desbloqueado: Serra Brava.');
  }
  let updated: BandSimulationState = { ...state, fame, fameDay: day, fameEarnedToday: earnedToday, log: log.slice(-8) };
  if (fame >= 2200 && !updated.manager) updated = unlockBandManager(updated, day);
  return updated;
}
