import { describe, expect, it } from 'vitest';
import { createInitialSimulation, getShowEconomics } from './Simulation';

describe('lotação e alcance de público por cidade', () => {
  it('usa capacidades coerentes com o porte de cada mercado', () => {
    const base = createInitialSimulation();
    expect(getShowEconomics({ ...base, currentCity: 'hometown' }).capacity).toBe(180);
    expect(getShowEconomics({ ...base, currentCity: 'porto-vesper' }).capacity).toBe(900);
    expect(getShowEconomics({ ...base, currentCity: 'serra-brava' }).capacity).toBe(3000);
  });

  it('não lota uma casa automaticamente para uma banda iniciante', () => {
    const economics = getShowEconomics(createInitialSimulation(), 75);
    expect(economics.expectedAttendance).toBe(5);
    expect(economics.occupancyPercent).toBeLessThan(10);
    expect(economics.soldOut).toBe(false);
  });

  it('permite lotar a casa da cidade natal quando a banda constrói público local', () => {
    const base = createInitialSimulation();
    const economics = getShowEconomics({ ...base, currentCity: 'hometown', fame: 2200, fans: 1800 }, 90);
    expect(economics.expectedAttendance).toBe(180);
    expect(economics.occupancyPercent).toBe(100);
    expect(economics.soldOut).toBe(true);
  });

  it('exige uma base maior para lotar casas em mercados maiores', () => {
    const base = createInitialSimulation();
    const porto = getShowEconomics({ ...base, currentCity: 'porto-vesper', fame: 5000, fans: 5000 }, 90);
    const serra = getShowEconomics({ ...base, currentCity: 'serra-brava', fame: 15000, fans: 15000 }, 90);
    expect(porto.expectedAttendance).toBeLessThan(porto.capacity);
    expect(serra.expectedAttendance).toBeLessThan(serra.capacity);
    expect(porto.expectedAttendance).toBeGreaterThan(180);
    expect(serra.expectedAttendance).toBeGreaterThan(porto.expectedAttendance);
  });

  it('uma banda com alcance nacional pode esgotar uma grande casa', () => {
    const base = createInitialSimulation();
    const economics = getShowEconomics({ ...base, currentCity: 'serra-brava', fame: 55000, fans: 100000 }, 95);
    expect(economics.soldOut).toBe(true);
    expect(economics.expectedAttendance).toBe(3000);
  });

  it('a performance influencia a demanda sem alterar a capacidade física', () => {
    const base = createInitialSimulation();
    const state = { ...base, currentCity: 'porto-vesper' as const, fame: 5000, fans: 5000 };
    expect(getShowEconomics(state, 100).expectedAttendance).toBeGreaterThan(getShowEconomics(state, 0).expectedAttendance);
    expect(getShowEconomics(state, 100).capacity).toBe(900);
  });
});
