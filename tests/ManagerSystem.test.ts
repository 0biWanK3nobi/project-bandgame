import { describe, expect, it } from 'vitest';
import type { BandManagerOffer, CareerSave } from '../src/data/types';
import { createInitialSimulation } from '../src/gameplay/Simulation';
import {
  advanceManagerDay,
  ensureBandManager,
  getManagerRoyaltyPercent,
  respondToManagerOffer,
  unlockBandManager
} from '../src/gameplay/ManagerSystem';

const makeSave = (fame = 2200, day = 1, cash = 250): CareerSave => ({
  schemaVersion: 1,
  slotId: 'A',
  character: { realName: 'Teste', stageName: 'The Testers', age: 22, genre: 'Rock', instrument: 'Guitarra', portrait: 'ember', difficulty: 'Clássica' },
  createdAt: '2026-12-04T00:00:00.000Z',
  updatedAt: '2026-12-04T00:00:00.000Z',
  day,
  cash,
  reputation: 0,
  careerStage: 'Desconhecido',
  playTimeSeconds: 0,
  gameplay: { ...createInitialSimulation(), fame, fameDay: day, fameEarnedToday: 0, albums: fame >= 2200 ? [{ id:'test-first-album', title:'Primeiro álbum', trackIds:['a','b','c'], quality:75, released:true, releaseDay:1 }] : [] }
});

const offer = (overrides: Partial<BandManagerOffer> = {}): BandManagerOffer => ({
  id: 'test-offer',
  type: 'record-label',
  title: 'Contrato de selo independente',
  source: 'Selo Teste',
  description: 'Contrato para um lançamento.',
  terms: 'Adiantamento de R$ 400 e comissão de 18%.',
  createdDay: 1,
  expiresDay: 31,
  status: 'active',
  cashReward: 400,
  fameReward: 20,
  weeklyPayout: 0,
  commissionPercent: 18,
  durationDays: 30,
  requiredShows: 0,
  completedShows: 0,
  ...overrides
});

describe('band manager', () => {
  it('unlocks only after the first album is released and creates an initial inbox', () => {
    const locked = unlockBandManager({ ...createInitialSimulation(), fame: 2199 }, 1);
    expect(locked.manager).toBeUndefined();

    const unlocked = unlockBandManager({ ...createInitialSimulation(), fame: 2200, albums:[{ id:'test-first-album', title:'Primeiro álbum', trackIds:['a','b','c'], quality:75, released:true, releaseDay:1 }] }, 1);
    expect(unlocked.manager?.name).toBe('Caio Valença');
    expect(unlocked.manager?.offers.map((item) => item.type)).toEqual(['interview', 'radio']);
  });

  it('backfills the manager for older saves that already released an album', () => {
    const state = ensureBandManager({ ...createInitialSimulation(), fame: 2200, albums:[{ id:'test-first-album', title:'Primeiro álbum', trackIds:['a','b','c'], quality:75, released:true, releaseDay:1 }] }, 4);
    expect(state.manager?.hiredDay).toBe(4);
  });

  it('accepts one-off opportunities and applies their cash and fame rewards', () => {
    const save = makeSave();
    const manager = unlockBandManager(save.gameplay!, save.day).manager!;
    const result = respondToManagerOffer({ ...save, gameplay: { ...save.gameplay!, manager } }, manager.offers[0].id, 'accept');
    expect(result.cash).toBe(320);
    expect(result.gameplay?.fame).toBe(2222);
    expect(result.gameplay?.manager?.offers.find((item) => item.id === manager.offers[0].id)?.status).toBe('completed');
    expect(result.gameplay?.manager?.completedDeals).toBe(1);
  });

  it('allows proposals to be declined without paying or awarding fame', () => {
    const save = makeSave();
    const manager = unlockBandManager(save.gameplay!, save.day).manager!;
    const result = respondToManagerOffer({ ...save, gameplay: { ...save.gameplay!, manager } }, manager.offers[0].id, 'decline');
    expect(result.cash).toBe(save.cash);
    expect(result.gameplay?.fame).toBe(2200);
    expect(result.gameplay?.manager?.trust).toBe(49);
    expect(result.gameplay?.manager?.declinedDeals).toBe(1);
  });

  it('activates label contracts and applies their royalty to album revenue', () => {
    const save = makeSave(2200);
    const manager = unlockBandManager(save.gameplay!, save.day).manager!;
    const label = offer({ status:'pending' });
    const withOffer = { ...save, gameplay: { ...save.gameplay!, manager: { ...manager, offers: [label] } } };
    const accepted = respondToManagerOffer(withOffer, label.id, 'accept');
    expect(accepted.cash).toBe(650);
    expect(accepted.gameplay?.manager?.offers[0].status).toBe('active');
    expect(accepted.gameplay?.fame).toBe(2227);
    expect(accepted.gameplay?.manager?.completedDeals).toBe(1);
    expect(getManagerRoyaltyPercent(accepted.gameplay!)).toBe(18);
  });

  it('prevents the band from accepting more than four active long-term contracts', () => {
    const save = makeSave();
    const manager = unlockBandManager(save.gameplay!, save.day).manager!;
    const active = Array.from({ length:4 }, (_, index) => offer({ id:'active-' + index, status:'active' }));
    const pending = offer({ id:'fifth', status:'pending', type:'distribution', commissionPercent:10 });
    const withOffers = { ...save, gameplay: { ...save.gameplay!, manager: { ...manager, offers:[...active, pending] } } };
    const result = respondToManagerOffer(withOffers, pending.id, 'accept');
    expect(result.cash).toBe(save.cash);
    expect(result.gameplay?.manager?.offers.find((item) => item.id === pending.id)?.status).toBe('pending');
    expect(result.gameplay?.log.at(-1)).toContain('quatro contratos ativos');
  });

  it('pays sponsorship installments and performs weekly maintenance reviews', () => {
    const save = makeSave();
    const manager = unlockBandManager(save.gameplay!, save.day).manager!;
    const sponsorship = offer({ id:'sponsor', type:'sponsorship', title:'Apoio semanal', status:'active', createdDay:1, expiresDay:29, cashReward:0, fameReward:0, weeklyPayout:85, commissionPercent:0, durationDays:28 });
    const withContract = { ...save, day:8, gameplay: { ...save.gameplay!, manager: { ...manager, offers:[sponsorship], lastProcessedDay:1 } } };
    const result = advanceManagerDay({ ...withContract, day:29 });
    expect(result.cash).toBe(590);
    expect(result.gameplay?.manager?.offers.some((item) => item.id === 'sponsor' && item.status === 'active')).toBe(false);
    expect(result.gameplay?.log.some((entry) => entry.includes('Apoio semanal') && entry.includes('chegou ao fim'))).toBe(true);
    expect(result.gameplay?.manager?.lastMaintenanceDay).toBe(29);
    expect(result.gameplay?.manager?.maintenanceReport).toContain('sintonia da banda precisa de atenção');
  });

  it('expires unanswered proposals and records the status', () => {
    const save = makeSave();
    const manager = unlockBandManager(save.gameplay!, save.day).manager!;
    const pending = { ...manager.offers[0], expiresDay:2 };
    const result = advanceManagerDay({ ...save, day:3, gameplay: { ...save.gameplay!, manager: { ...manager, offers:[pending], lastProcessedDay:1 } } });
    expect(result.gameplay?.manager?.offers.find((item) => item.id === pending.id)?.status).toBe('expired');
  });

  it('never keeps or accepts tour proposals before the first album is released', () => {
    const save = makeSave();
    const manager = unlockBandManager(save.gameplay!, save.day).manager!;
    const tour = offer({ id:'legacy-tour', type:'tour', tourKind:'standard', status:'pending', requiredShows:3 });
    const activeTour = offer({ id:'legacy-active-tour', type:'tour', tourKind:'standard', status:'active', requiredShows:3 });
    const withLegacyOffer = { ...save, gameplay: { ...save.gameplay!, albums: [], manager: { ...manager, offers:[...manager.offers, tour, activeTour], lastProcessedDay:1 } } };

    const accepted = respondToManagerOffer(withLegacyOffer, tour.id, 'accept');
    expect(accepted).toBe(withLegacyOffer);

    const processed = advanceManagerDay({ ...withLegacyOffer, day:20 });
    expect(processed.gameplay?.manager?.offers.some((item) => item.type === 'tour' && ['pending','active'].includes(item.status))).toBe(false);
  });

  it('completes a regular tour immediately when accepted and advances five calendar months', () => {
    const save = makeSave();
    const manager = unlockBandManager(save.gameplay!, save.day).manager!;
    const tour = offer({ id:'tour', type:'tour', tourKind:'standard', title:'Mini turnê', status:'pending', expiresDay:5, cashReward:620, fameReward:58, commissionPercent:0, durationDays:150, requiredShows:3, completedShows:0 });
    const withOffer = { ...save, gameplay: { ...save.gameplay!, albums: [{ id:'album-1', title:'Primeiro Disco', trackIds:['a','b','c'], quality:80, grade:'A', released:true }], manager: { ...manager, offers:[tour] } } };
    const result = respondToManagerOffer(withOffer, tour.id, 'accept');
    expect(result.day).toBeGreaterThan(140);
    expect(result.day).toBeLessThan(170);
    expect(result.cash).toBeGreaterThanOrEqual(save.cash + 620);
    expect(result.gameplay?.manager?.offers.find((item) => item.id === tour.id)?.status).toBe('completed');
    expect(result.gameplay?.manager?.offers.find((item) => item.id === tour.id)?.completedShows).toBe(3);
    expect(result.gameplay?.energy).toBe(0);
    expect(result.gameplay?.members).toEqual([]);
    expect(result.gameplay?.log.some((entry) => entry.includes('concluída automaticamente'))).toBe(true);
  });


  it('credits tour rewards after the tour simulation and records completion only once', () => {
    const save = makeSave(2200, 10, 1000);
    const manager = unlockBandManager(save.gameplay!, save.day).manager!;
    const album = { id:'album-ledger', title:'Álbum', trackIds:['a','b','c'], quality:80, released:true, releaseDay:1 };
    const buildSave = (id: string, cashReward: number, fameReward: number, fansReward: number, reputationReward: number): CareerSave => {
      const tour = offer({
        id, type:'tour', tourKind:'album-release', tourAlbumId:album.id, status:'pending',
        requiredShows:4, cashReward, fameReward, fansReward, reputationReward
      });
      return {
        ...save,
        gameplay:{
          ...save.gameplay!,
          albums:[album],
          manager:{ ...manager, offers:[tour] }
        }
      };
    };
    const noRewards = respondToManagerOffer(buildSave('tour-no-rewards', 0, 0, 0, 0), 'tour-no-rewards', 'accept');
    const rewarded = respondToManagerOffer(buildSave('tour-with-rewards', 45000, 2500, 15000, 20), 'tour-with-rewards', 'accept');
    expect(rewarded.cash - noRewards.cash).toBe(45000);
    expect((rewarded.gameplay?.fans ?? 0) - (noRewards.gameplay?.fans ?? 0)).toBe(15000);
    expect((rewarded.gameplay?.fame ?? 0) - (noRewards.gameplay?.fame ?? 0)).toBe(2500);
    expect(rewarded.reputation - noRewards.reputation).toBe(20);
    expect(rewarded.gameplay?.log.filter((entry) => entry.includes('Turnê de lançamento concluída automaticamente'))).toHaveLength(1);
  });



  it('does not pay a full month of royalties on the album release day itself', () => {
    const save = makeSave(1000, 32, 250);
    const album = { id:'release-day-album', title:'Lançado hoje', trackIds:['a','b','c'], quality:80, released:true, releaseDay:32 };
    const releaseDay = advanceManagerDay({
      ...save,
      gameplay:{ ...save.gameplay!, albums:[album], albumRevenueProcessedDay:31 }
    });
    expect(releaseDay.cash).toBe(250);
    const nextMonth = advanceManagerDay({
      ...releaseDay,
      day:60,
      gameplay:{ ...releaseDay.gameplay!, albumRevenueProcessedDay:32 }
    });
    expect(nextMonth.cash).toBeGreaterThan(250);
  });

  it('pays monthly album royalties even before the band unlocks a manager', () => {
    const save = makeSave(1000, 32, 250);
    const album = { id:'independent-album', title:'Lançamento Independente', trackIds:['a','b','c'], quality:80, released:true, releaseDay:1 };
    const withoutManager = {
      ...save,
      gameplay:{ ...save.gameplay!, albums:[album], albumRevenueProcessedDay:undefined }
    };
    const result = advanceManagerDay(withoutManager);
    expect(result.cash).toBeGreaterThan(250);
    expect(result.gameplay?.manager?.name).toBe('Caio Valença');
    expect(result.gameplay?.albumRevenueProcessedDay).toBe(32);
  });


  it('backfills royalties with the commission from a contract that has since expired', () => {
    const save = makeSave(2200, 32, 250);
    const manager = unlockBandManager(save.gameplay!, 1).manager!;
    const album = { id:'backfill-album', title:'Álbum antigo', trackIds:['a','b','c'], quality:80, released:true, releaseDay:1 };
    const completedContract = offer({
      id:'completed-label', type:'record-label', status:'completed',
      createdDay:1, expiresDay:40, commissionPercent:25
    });
    const withContract = {
      ...save,
      day:32,
      gameplay:{
        ...save.gameplay!,
        albums:[album],
        albumRevenueProcessedDay:31,
        manager:{ ...manager, offers:[completedContract], lastProcessedDay:32 }
      }
    };
    const withoutContract = advanceManagerDay({
      ...withContract,
      gameplay:{ ...withContract.gameplay!, manager:{ ...manager, offers:[], lastProcessedDay:32 } }
    });
    const backfilled = advanceManagerDay(withContract);
    expect(backfilled.cash).toBeLessThan(withoutContract.cash);
  });

  it('does not charge royalties on the day a label contract expires', () => {
    const save = makeSave(2200, 32, 250);
    const manager = unlockBandManager(save.gameplay!, 1).manager!;
    const album = { id:'album-royalty', title:'Disco', trackIds:['a','b','c'], quality:80, released:true, releaseDay:1 };
    const expiredAtMonthBoundary = offer({
      id:'label-expiring', type:'record-label', status:'active',
      createdDay:1, expiresDay:32, commissionPercent:25
    });
    const base = {
      ...save,
      day:32,
      gameplay: {
        ...save.gameplay!,
        albums:[album],
        albumRevenueProcessedDay:31,
        manager:{ ...manager, offers:[expiredAtMonthBoundary], lastProcessedDay:31 }
      }
    };
    const withoutContract = advanceManagerDay({
      ...base,
      gameplay:{ ...base.gameplay!, manager:{ ...manager, offers:[], lastProcessedDay:31 } }
    });
    const withExpiredContract = advanceManagerDay(base);
    expect(withExpiredContract.cash).toBe(withoutContract.cash);
    expect(withExpiredContract.gameplay?.manager?.offers.find((item) => item.id === 'label-expiring')?.status).toBe('completed');
  });

  it('starts album-release promotion when the tour is accepted, not after returning', () => {
    const save = makeSave(2200, 10);
    const manager = unlockBandManager(save.gameplay!, save.day).manager!;
    const tour = offer({
      id:'launch-tour', type:'tour', tourKind:'album-release', tourAlbumId:'album-1',
      status:'pending', requiredShows:4, cashReward:45000, fameReward:2500,
      fansReward:15000, reputationReward:20
    });
    const withAlbum = {
      ...save,
      gameplay:{
        ...save.gameplay!,
        albums:[{ id:'album-1', title:'Primeiro Disco', trackIds:['a','b','c'], quality:80, released:true, releaseDay:1 }],
        manager:{ ...manager, offers:[tour] }
      }
    };
    const result = respondToManagerOffer(withAlbum, tour.id, 'accept');
    const promoted = result.gameplay?.albums?.find((album) => album.id === 'album-1');
    expect(promoted?.promotionBoostFromDay).toBe(save.day);
    expect(promoted?.promotionBoostUntilDay).toBeGreaterThan(result.day);
    expect(promoted?.promotionBoostMultiplier).toBe(1.45);
  });

  it('does not pay a weekly sponsorship installment twice when an album triggers same-day offer processing', () => {
    const save = makeSave(2200, 8, 250);
    const manager = unlockBandManager(save.gameplay!, 1).manager!;
    const sponsorship = offer({
      id:'same-day-sponsor', type:'sponsorship', status:'active',
      createdDay:1, expiresDay:29, cashReward:0, fameReward:0, weeklyPayout:85,
      commissionPercent:0, durationDays:28
    });
    const album = { id:'new-album', title:'Novo Disco', trackIds:['a','b','c'], quality:80, released:true, releaseDay:1 };
    const saveWithRelease = {
      ...save,
      day:8,
      gameplay:{
        ...save.gameplay!,
        albums:[album],
        manager:{ ...manager, offers:[sponsorship], lastProcessedDay:8 }
      }
    };
    const processed = advanceManagerDay(saveWithRelease);
    expect(processed.cash).toBe(250);
    expect(processed.gameplay?.manager?.offers.some((item) => item.tourKind === 'album-release' && item.tourAlbumId === album.id)).toBe(true);
  });
});
