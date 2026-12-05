import { describe, expect, it } from 'vitest';
import type { BandManagerOffer, CareerSave } from '../data/types';
import { beginActivity, createInitialSimulation } from './Simulation';
import { advanceManagerDay, ensureBandManager, respondToManagerOffer } from './ManagerSystem';

function makeSave(day = 1): CareerSave {
  const gameplay = ensureBandManager({ ...createInitialSimulation(), fame: 2200, members: [{ id: 'member-1', name: 'Rafa', instrument: 'Baixo', trait: 'disciplinado', skill: 35, bond: 80, fatigue: 0 }] }, day);
  return {
    schemaVersion: 1, slotId: 'A', character: {} as CareerSave['character'],
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
    day, cash: 1000, reputation: 0, careerStage: 'independent', playTimeSeconds: 0, gameplay
  };
}

function pendingTour(kind: 'standard' | 'album-release'): BandManagerOffer {
  return {
    id: 'tour-test', type: 'tour', tourKind: kind,
    ...(kind === 'album-release' ? { tourAlbumId: 'album-1', fansReward: 9000, reputationReward: 20 } : {}),
    title: 'Turnê de teste', source: 'Valença Management', description: 'Campanha de estrada.',
    terms: 'Conclusão automática ao aceitar.', createdDay: 1, expiresDay: 5, status: 'pending',
    cashReward: kind === 'album-release' ? 18000 : 620, fameReward: kind === 'album-release' ? 1800 : 58,
    weeklyPayout: 0, commissionPercent: 0, durationDays: kind === 'album-release' ? 120 : 90,
    requiredShows: kind === 'album-release' ? 4 : 3, completedShows: 0
  };
}

describe('turnês do empresário', () => {
  it('não oferece turnês antes de existir um álbum lançado', () => {
    let save = makeSave();
    for (let day = 2; day <= 45; day += 1) save = advanceManagerDay({ ...save, day });
    expect(save.gameplay?.manager?.offers.some((offer) => offer.type === 'tour')).toBe(false);
  });

  it('oferece uma campanha de lançamento vinculada a um álbum e calculada por qualidade', () => {
    let save = makeSave();
    save = { ...save, gameplay: { ...save.gameplay!, albums: [{ id: 'album-1', title: 'Primeiro Disco', trackIds: ['a','b','c'], quality: 100, grade: 'A', released: true }] } };
    let found: BandManagerOffer | undefined;
    for (let day = 2; day <= 90 && !found; day += 1) {
      save = advanceManagerDay({ ...save, day });
      found = save.gameplay?.manager?.offers.find((offer) => offer.type === 'tour' && offer.tourKind === 'album-release');
    }
    expect(found?.tourAlbumId).toBe('album-1');
    expect(found?.requiredShows).toBe(4);
    expect(found?.cashReward).toBeGreaterThan(620);
  });

  it('conclui automaticamente a turnê regular ao aceitar, avança três meses e esgota a banda', () => {
    const save = makeSave();
    const offer = pendingTour('standard');
    const pending = { ...save, gameplay: { ...save.gameplay!, manager: { ...save.gameplay!.manager!, offers: [offer] } } };
    const accepted = respondToManagerOffer(pending, offer.id, 'accept');
    expect(accepted.day).toBe(91);
    expect(accepted.cash).toBe(save.cash + offer.cashReward);
    expect(accepted.gameplay?.manager?.offers[0].status).toBe('completed');
    expect(accepted.gameplay?.manager?.offers[0].completedShows).toBe(3);
    expect(accepted.gameplay?.energy).toBe(0);
    expect(accepted.gameplay?.mood).toBe(0);
    expect(accepted.gameplay?.chemistry).toBe(0);
    expect(accepted.gameplay?.health?.physical).toBe(15);
    expect(accepted.gameplay?.health?.mental).toBe(15);
    expect(accepted.gameplay?.members[0].fatigue).toBe(100);
    expect(accepted.gameplay?.members[0].bond).toBe(60);
    expect(beginActivity(accepted, 'rehearse').gameplay?.challenge).toBeNull();
    expect(accepted.gameplay?.log.some((line) => line.includes('concluída automaticamente'))).toBe(true);
  });

  it('conclui automaticamente a turnê de lançamento, avança quatro meses e entrega todas as recompensas', () => {
    const save = makeSave();
    const offer = pendingTour('album-release');
    const pending = { ...save, gameplay: { ...save.gameplay!, manager: { ...save.gameplay!.manager!, offers: [offer] } } };
    const accepted = respondToManagerOffer(pending, offer.id, 'accept');
    expect(accepted.day).toBe(121);
    expect(accepted.cash).toBe(save.cash + offer.cashReward);
    expect(accepted.gameplay?.fame).toBe((save.gameplay?.fame ?? 0) + offer.fameReward);
    expect(accepted.gameplay?.fans).toBe(offer.fansReward);
    expect(accepted.reputation).toBe(offer.reputationReward);
    expect(accepted.gameplay?.manager?.offers[0].status).toBe('completed');
    expect(accepted.gameplay?.manager?.offers[0].completedShows).toBe(4);
    expect(accepted.gameplay?.energy).toBe(0);
  });


  it('reduz a fadiga de todos os integrantes ao descansar depois da turnê', () => {
    const save = makeSave();
    const offer = pendingTour('standard');
    const pending = { ...save, gameplay: { ...save.gameplay!, manager: { ...save.gameplay!.manager!, offers: [offer] } } };
    const exhausted = respondToManagerOffer(pending, offer.id, 'accept');
    const rested = beginActivity(exhausted, 'rest');
    expect(rested.gameplay?.members[0].fatigue).toBe(60);
    expect(rested.gameplay?.health?.physical).toBeGreaterThan(15);
    expect(rested.gameplay?.health?.mental).toBeGreaterThan(15);
    expect(rested.gameplay?.chemistry).toBe(12);
    expect(beginActivity(rested, 'rehearse').gameplay?.challenge?.type).toBe('rhythm');
  });


  it('soma royalties mensais de todos os álbuns e mantém a receita depois das turnês', () => {
    const save = makeSave(1);
    const albums = [
      { id: 'album-1', title: 'Primeiro Disco', trackIds: ['a','b','c'], quality: 90, grade: 'A', released: true, releaseDay: 1 },
      { id: 'album-2', title: 'Segundo Disco', trackIds: ['d','e','f'], quality: 75, grade: 'B', released: true, releaseDay: 1 }
    ];
    const withAlbums = { ...save, gameplay: { ...save.gameplay!, albums, albumRevenueProcessedDay: 1 } };
    const monthPaid = advanceManagerDay({ ...withAlbums, day: 32 });
    expect(monthPaid.cash).toBeGreaterThan(save.cash);
    expect(monthPaid.gameplay?.log.some((line) => line.includes('Royalties mensais dos álbuns') && line.includes('Primeiro Disco') && line.includes('Segundo Disco'))).toBe(true);
    const sameMonth = advanceManagerDay({ ...monthPaid, day: 40 });
    expect(sameMonth.cash).toBe(monthPaid.cash);
    const nextMonth = advanceManagerDay({ ...sameMonth, day: 60 });
    expect(nextMonth.cash).toBeGreaterThan(monthPaid.cash);
  });

});
