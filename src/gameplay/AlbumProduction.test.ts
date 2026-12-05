import { describe, expect, it } from 'vitest';
import { DEFAULT_APARTMENT_STATE, type CareerSave } from '../data/types';
import { createInitialSimulation, buyInstrument, releaseAlbum, getSimulation } from './Simulation';
import { getAlbumProductionCost } from './MusicIndustry';

function makeSave(city: 'hometown' | 'porto-vesper' | 'serra-brava' = 'porto-vesper', fame = 0): CareerSave {
  const gameplay = createInitialSimulation();
  gameplay.currentLocation = 'studio';
  gameplay.currentCity = city;
  gameplay.fame = fame;
  gameplay.songs = [1, 2, 3].map((index) => ({
    id: 'track-' + index,
    title: 'Faixa ' + index,
    theme: 'Cidade',
    quality: 75 + index,
    recorded: true,
    recordingType: 'Faixa de álbum'
  }));
  return {
    schemaVersion: 1,
    slotId: 'A',
    character: {
      realName: 'Teste',
      stageName: 'Banda Teste',
      age: 20,
      genre: 'Rock',
      instrument: 'Guitarra',
      portrait: 'ember',
      difficulty: 'Clássica'
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    day: 1,
    cash: 100000,
    reputation: 0,
    careerStage: 'Início',
    playTimeSeconds: 0,
    apartment: { ...DEFAULT_APARTMENT_STATE },
    gameplay
  };
}

describe('economia de produção musical', () => {
  it('usa R$ 18.000 como custo inicial de álbum em Porto Vesper', () => {
    expect(getAlbumProductionCost('porto-vesper', 1)).toBe(18000);
  });

  it('aplica os custos-base corretos em todas as cidades', () => {
    expect(getAlbumProductionCost('hometown', 1)).toBe(12000);
    expect(getAlbumProductionCost('porto-vesper', 1)).toBe(18000);
    expect(getAlbumProductionCost('serra-brava', 1)).toBe(27000);
  });

  it('aumenta o custo do álbum a cada nível de fama', () => {
    expect(getAlbumProductionCost('porto-vesper', 2)).toBeGreaterThan(getAlbumProductionCost('porto-vesper', 1));
    expect(getAlbumProductionCost('porto-vesper', 10)).toBeGreaterThan(getAlbumProductionCost('porto-vesper', 9));
  });

  it('avança exatamente 21 dias ao produzir e lançar um álbum', () => {
    const save = makeSave('porto-vesper', 0);
    const result = releaseAlbum(save, 'Primeiro Horizonte');
    const state = getSimulation(result);
    expect(result.day).toBe(22);
    expect(state.albums).toHaveLength(1);
    expect(state.albums[0].productionCost).toBe(18000);
  });

  it('não permite lançar um álbum com saldo insuficiente', () => {
    const save = makeSave();
    save.cash = 17999;
    const result = releaseAlbum(save, 'Primeiro Horizonte');
    expect(result.cash).toBe(17999);
    expect(getSimulation(result).albums).toHaveLength(0);
    expect(result.gameplay?.log?.at(-1)).toContain('Saldo insuficiente');
  });

  it('compra instrumentos na loja e os registra no inventário', () => {
    const save = makeSave();
    save.gameplay!.currentLocation = 'music-shop';
    save.cash = 500;
    const result = buyInstrument(save, 'guitar-entry');
    const state = getSimulation(result);
    expect(result.cash).toBe(320);
    expect(state.instrumentInventory?.some((item) => item.id === 'guitar-entry')).toBe(true);
    expect(state.ownedInstruments).toContain('guitar-entry');
  });
});
