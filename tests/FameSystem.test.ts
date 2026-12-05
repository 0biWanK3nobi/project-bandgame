import { describe, expect, it } from 'vitest';
import type { CareerSave } from '../src/data/types';
import { createInitialSimulation } from '../src/gameplay/Simulation';
import { awardFame, getFameProgress, getFameTier, getUnlockedCities, travelToCity } from '../src/gameplay/FameSystem';

const makeSave = (fame = 0, cash = 250): CareerSave => ({
  schemaVersion: 1,
  slotId: 'A',
  character: { realName: 'Teste', stageName: 'Teste', age: 24, genre: 'Rock', instrument: 'Guitarra', portrait: 'ember', difficulty: 'Clássica' },
  createdAt: '2026-12-04T00:00:00.000Z',
  updatedAt: '2026-12-04T00:00:00.000Z',
  day: 1,
  cash,
  reputation: 0,
  careerStage: 'Desconhecido',
  playTimeSeconds: 0,
  gameplay: { ...createInitialSimulation(), fame, fameDay: 1, fameEarnedToday: 0 }
});

describe('global band fame', () => {
  it('maps fame points to the ten progression tiers', () => {
    expect(getFameTier(0).level).toBe(1);
    expect(getFameTier(900).level).toBe(3);
    expect(getFameTier(2400).level).toBe(4);
    expect(getFameTier(7500).level).toBe(5);
  });

  it('unlocks the band manager when global fame reaches level four', () => {
    const state = { ...createInitialSimulation(), fame: 2199, fameDay: 1, fameEarnedToday: 0 };
    const result = awardFame(state, 1, 1, 'show');
    expect(result.fame).toBe(2200);
    expect(result.manager?.name).toBe('Caio Valença');
    expect(result.manager?.offers).toHaveLength(2);
  });

  it('calculates progress to the next tier without resetting total fame', () => {
    const progress = getFameProgress(450);
    expect(progress.tier.level).toBe(2);
    expect(progress.remaining).toBe(450);
    expect(progress.progress).toBe(25);
  });

  it('awards the full fame reward repeatedly on the same in-game day', () => {
    let state = createInitialSimulation();
    state = awardFame(state, 30, 1, 'show');
    state = awardFame(state, 30, 1, 'show');
    state = awardFame(state, 30, 1, 'show');
    expect(state.fame).toBe(90);
    expect(state.fameEarnedToday).toBe(90);
    state = awardFame(state, 30, 1, 'show');
    expect(state.fame).toBe(120);
    expect(state.fameEarnedToday).toBe(120);
  });

  it('unlocks Porto Vesper and Serra Brava at their global fame thresholds', () => {
    expect(getUnlockedCities(4999)).toEqual(['hometown']);
    expect(getUnlockedCities(5000)).toEqual(['hometown', 'porto-vesper']);
    expect(getUnlockedCities(15000)).toEqual(['hometown', 'porto-vesper', 'serra-brava']);
  });

  it('blocks locked travel and charges the fare for unlocked cities', () => {
    const locked = travelToCity(makeSave(4999), 'porto-vesper');
    expect(locked.gameplay?.currentCity).toBe('hometown');

    const traveled = travelToCity(makeSave(5000, 100), 'porto-vesper');
    expect(traveled.gameplay?.currentCity).toBe('porto-vesper');
    expect(traveled.cash).toBe(65);
    expect(traveled.gameplay?.currentLocation).toBe('apartment');
    expect(traveled.playTimeSeconds).toBe(7200);
    expect(traveled.apartment?.clockMinutes).toBe(11 * 60);
  });

  it('does not allow travel when the band cannot afford the fare', () => {
    const save = makeSave(15000, 20);
    const result = travelToCity(save, 'serra-brava');
    expect(result.cash).toBe(20);
    expect(result.gameplay?.currentCity).toBe('hometown');
    expect(result.gameplay?.log.at(-1)).toContain('R$ 60');
  });
});
