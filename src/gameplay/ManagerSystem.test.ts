import { describe, expect, it } from 'vitest';
import type { BandManagerOffer, BandManagerState, BandSimulationState, CareerSave } from '../data/types';
import { createInitialSimulation } from './Simulation';
import { advanceManagerDay, ensureBandManager, respondToManagerOffer } from './ManagerSystem';

function makeSave(gameplay: BandSimulationState, day = 40): CareerSave {
  if ((gameplay.fame ?? 0) >= 2200 && !(gameplay.albums ?? []).some((album) => album.released)) {
    gameplay = { ...gameplay, albums: [{ id:'fixture-album', title:'Álbum de teste', trackIds:['a','b','c'], quality:75, released:true, releaseDay:1 }] };
  }
  return {
    schemaVersion: 1,
    slotId: 'A',
    character: {
      realName: 'Teste',
      stageName: 'Banda Teste',
      age: 24,
      genre: 'Rock',
      instrument: 'Guitarra',
      portrait: 'ember',
      difficulty: 'Clássica'
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    day,
    cash: 10000,
    reputation: 0,
    careerStage: 'emerging',
    playTimeSeconds: 0,
    gameplay
  };
}

function makeTourOffer(overrides: Partial<BandManagerOffer> = {}): BandManagerOffer {
  return {
    id: 'tour-pending',
    type: 'tour',
    title: 'Turnê regular',
    source: 'Agência',
    description: 'Campanha de shows',
    terms: 'Cinco meses de estrada',
    createdDay: 10,
    expiresDay: 100,
    status: 'pending',
    cashReward: 20000,
    fameReward: 1000,
    weeklyPayout: 0,
    commissionPercent: 0,
    durationDays: 150,
    requiredShows: 3,
    completedShows: 0,
    tourKind: 'standard',
    ...overrides
  };
}

function makeManager(offers: BandManagerOffer[], day: number, nextTourEligibleDay = 0): BandManagerState {
  return {
    name: 'Caio Valença',
    agency: 'Valença Management',
    hiredDay: 20,
    trust: 50,
    offers,
    nextOfferDay: day + 7,
    nextTourEligibleDay,
    lastProcessedDay: day,
    lastMaintenanceDay: day,
    maintenanceReport: 'Em dia',
    completedDeals: 0,
    declinedDeals: 0
  };
}

describe('manager unlock and tour pacing', () => {
  it('unlocks the manager only after an album has been released', () => {
    const withoutAlbum = { ...createInitialSimulation(), fame: 12000 };
    expect(ensureBandManager(withoutAlbum, 40).manager).toBeUndefined();

    const withAlbum = {
      ...withoutAlbum,
      albums: [{
        id: 'album-first',
        title: 'Primeiro Disco',
        trackIds: ['a', 'b', 'c'],
        quality: 75,
        released: true,
        releaseDay: 40
      }]
    };
    expect(ensureBandManager(withAlbum, 40).manager?.name).toBe('Caio Valença');
  });

  it('does not allow a second tour before the recovery day', () => {
    const base = createInitialSimulation();
    const album = {
      id: 'album-first',
      title: 'Primeiro Disco',
      trackIds: ['a', 'b', 'c'],
      quality: 75,
      released: true,
      releaseDay: 10
    };
    const pendingTour = makeTourOffer();
    const state = {
      ...base,
      albums: [album],
      manager: makeManager([pendingTour], 40, 200)
    };
    const save = makeSave(state, 40);
    const result = respondToManagerOffer(save, pendingTour.id, 'accept');

    expect(result.day).toBe(40);
    expect(result.cash).toBe(save.cash);
    expect(result.gameplay?.manager?.offers[0].status).toBe('pending');
    expect(result.gameplay?.log.slice(-1)[0]).toContain('recuperação');
  });

  it('recreates an expired album launch offer instead of silently treating it as promoted', () => {
    const base = createInitialSimulation();
    const album = {
      id: 'album-first',
      title: 'Primeiro Disco',
      trackIds: ['a', 'b', 'c'],
      quality: 75,
      released: true,
      releaseDay: 10
    };
    const expiredLaunch = makeTourOffer({
      id: 'old-launch',
      title: 'Turnê de lançamento: Primeiro Disco',
      tourKind: 'album-release',
      tourAlbumId: album.id,
      status: 'expired',
      expiresDay: 30
    });
    const state = {
      ...base,
      albums: [album],
      manager: makeManager([expiredLaunch], 40)
    };
    const result = advanceManagerDay(makeSave(state, 40));
    const launchOffers = (result.gameplay?.manager?.offers ?? []).filter(
      (offer) => offer.tourKind === 'album-release' && offer.tourAlbumId === album.id && offer.status === 'pending'
    );

    expect(launchOffers).toHaveLength(1);
  });
});
