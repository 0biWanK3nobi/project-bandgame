import { describe, expect, it } from 'vitest';
import type { CareerSave } from '../src/data/types';
import { createInitialSimulation, interactWithRomance, getSimulation, travelToLocation } from '../src/gameplay/Simulation';

function createCareer(): CareerSave {
  return {
    schemaVersion: 1,
    slotId: 'A',
    character: { realName: 'Alex Silva', stageName: 'Alex', age: 24, genre: 'Rock', instrument: 'Guitarra', portrait: 'ember', difficulty: 'Clássica' },
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
    day: 1,
    cash: 250,
    reputation: 0,
    careerStage: 'Desconhecido',
    playTimeSeconds: 0,
    gameplay: createInitialSimulation()
  };
}

describe('romance and dating simulation', () => {
  it('only allows meeting a character at their social location', () => {
    const initial = createCareer();
    expect(interactWithRomance(initial, 'romance-luna', 'meet')).toBe(initial);
    const atVenue = travelToLocation(initial, 'venue');
    const met = interactWithRomance(atVenue, 'romance-luna', 'meet');
    expect(getSimulation(met).romance?.bonds).toHaveLength(1);
    expect(getSimulation(met).romance?.bonds[0]).toMatchObject({ characterId: 'romance-luna', status: 'known', affection: 8, trust: 10 });
  });

  it('requires mutual affinity before dating and charges for dates', () => {
    let save = travelToLocation(createCareer(), 'venue');
    save = interactWithRomance(save, 'romance-luna', 'meet');
    for (let index = 0; index < 5; index += 1) save = interactWithRomance(save, 'romance-luna', 'flirt');
    for (let index = 0; index < 2; index += 1) save = interactWithRomance(save, 'romance-luna', 'talk');
    expect(getSimulation(interactWithRomance(save, 'romance-luna', 'date')).romance?.bonds[0].affection).toBeGreaterThan(50);
    const beforeCash = save.cash;
    save = interactWithRomance(save, 'romance-luna', 'date');
    expect(save.cash).toBe(beforeCash - 25);
    expect(getSimulation(save).romance?.bonds[0].chemistry).toBeGreaterThan(40);
  });

  it('starts an exclusive relationship only after affinity and trust thresholds', () => {
    let save = travelToLocation(createCareer(), 'venue');
    save = interactWithRomance(save, 'romance-luna', 'meet');
    for (let index = 0; index < 5; index += 1) save = interactWithRomance(save, 'romance-luna', 'flirt');
    save = interactWithRomance(save, 'romance-luna', 'talk');
    save = interactWithRomance(save, 'romance-luna', 'talk');
    save = interactWithRomance(save, 'romance-luna', 'talk');
    save = interactWithRomance(save, 'romance-luna', 'talk');
    save = interactWithRomance(save, 'romance-luna', 'commit');
    expect(getSimulation(save).romance).toMatchObject({ partnerId: 'romance-luna' });
    expect(getSimulation(save).romance?.bonds[0].status).toBe('dating');
    const second = interactWithRomance(save, 'romance-marina', 'meet');
    expect(second).toBe(save);
  });

  it('keeps the relationship record after a breakup', () => {
    let save = travelToLocation(createCareer(), 'venue');
    save = interactWithRomance(save, 'romance-luna', 'meet');
    for (let index = 0; index < 5; index += 1) save = interactWithRomance(save, 'romance-luna', 'flirt');
    save = interactWithRomance(save, 'romance-luna', 'talk');
    save = interactWithRomance(save, 'romance-luna', 'talk');
    save = interactWithRomance(save, 'romance-luna', 'talk');
    save = interactWithRomance(save, 'romance-luna', 'talk');
    save = interactWithRomance(save, 'romance-luna', 'commit');
    save = interactWithRomance(save, 'romance-luna', 'breakup');
    expect(getSimulation(save).romance).toMatchObject({ partnerId: null });
    expect(getSimulation(save).romance?.bonds[0].status).toBe('ex');
  });
});
