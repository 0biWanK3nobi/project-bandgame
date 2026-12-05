import { describe, expect, it } from 'vitest';
import { createInitialSimulation, awardFans } from './Simulation';
import { FAME_TIERS, getFameProgress, getFameTier, getUnlockedCities, awardFame } from './FameSystem';

describe('progressão escalonada de fama e fãs', () => {
  it('usa marcos de fama progressivamente maiores', () => {
    expect(FAME_TIERS.map((tier) => tier.min)).toEqual([0, 300, 900, 2200, 5000, 9000, 15000, 24000, 36000, 55000]);
    expect(getFameTier(2199).level).toBe(3);
    expect(getFameTier(2200).level).toBe(4);
    expect(getFameTier(55000).level).toBe(10);
  });

  it('calcula corretamente o progresso entre os novos marcos', () => {
    const progress = getFameProgress(650);
    expect(progress.tier.level).toBe(2);
    expect(progress.remaining).toBe(250);
    expect(progress.progress).toBeCloseTo(58.333, 2);
  });

  it('desbloqueia cidades somente nos novos patamares', () => {
    expect(getUnlockedCities(4999)).toEqual(['hometown']);
    expect(getUnlockedCities(5000)).toEqual(['hometown', 'porto-vesper']);
    expect(getUnlockedCities(15000)).toEqual(['hometown', 'porto-vesper', 'serra-brava']);
  });

  it('aumenta a recompensa de fama conforme a carreira e o tamanho da formação', () => {
    const starter = createInitialSimulation();
    const established = { ...starter, fame: 24000, members: [{ id: 'a', name: 'A', instrument: 'Guitarra', trait: 'criativo' as const, skill: 50, bond: 50 }, { id: 'b', name: 'B', instrument: 'Baixo', trait: 'disciplinado' as const, skill: 50, bond: 50 }, { id: 'c', name: 'C', instrument: 'Bateria', trait: 'tranquilo' as const, skill: 50, bond: 50 }] };
    expect(awardFame(established, 100, 1, 'teste').fame).toBeGreaterThan(awardFame(starter, 100, 1, 'teste').fame ?? 0);
  });

  it('faz a aquisição de fãs crescer com fama e audiência já existente', () => {
    const starter = createInitialSimulation();
    const established = { ...starter, fame: 55000, fans: 100000, members: [{ id: 'a', name: 'A', instrument: 'Guitarra', trait: 'criativo' as const, skill: 50, bond: 50 }, { id: 'b', name: 'B', instrument: 'Baixo', trait: 'disciplinado' as const, skill: 50, bond: 50 }, { id: 'c', name: 'C', instrument: 'Bateria', trait: 'tranquilo' as const, skill: 50, bond: 50 }] };
    const starterResult = awardFans(starter, 50, 1, 'teste');
    const establishedResult = awardFans(established, 50, 1, 'teste');
    expect((establishedResult.fans ?? 0) - (established.fans ?? 0)).toBeGreaterThan((starterResult.fans ?? 0) - (starter.fans ?? 0));
  });
});
