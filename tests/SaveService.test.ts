import { describe, expect, it } from 'vitest';
import { SaveService, type StorageLike } from '../src/services/SaveService';
import type { CharacterProfile } from '../src/data/types';
import { createInitialSimulation } from '../src/gameplay/Simulation';
import { unlockBandManager } from '../src/gameplay/ManagerSystem';

class MemoryStorage implements StorageLike {
  private readonly values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
  removeItem(key: string): void { this.values.delete(key); }
}

const character: CharacterProfile = {
  realName: 'Alex Silva',
  stageName: 'Aster',
  age: 22,
  genre: 'Rock',
  instrument: 'Guitarra',
  portrait: 'ember',
  difficulty: 'Clássica'
};

describe('SaveService', () => {
  it('starts with three empty independent slots', () => {
    const service = new SaveService(new MemoryStorage());
    expect(service.listSlots().map((slot) => slot.save)).toEqual([null, null, null]);
  });

  it('creates and reloads a career from its slot', () => {
    const storage = new MemoryStorage();
    const service = new SaveService(storage);
    const created = service.createCareer('B', character);

    expect(created.slotId).toBe('B');
    expect(created.day).toBe(1);
    expect(new SaveService(storage).getSlot('B')?.character.stageName).toBe('Aster');
    expect(new SaveService(storage).getSlot('A')).toBeNull();
  });

  it('initializes and persists apartment simulation state with the career', () => {
    const storage = new MemoryStorage();
    const service = new SaveService(storage);
    const created = service.createCareer('A', character);

    expect(created.apartment).toMatchObject({ energy: 82, hunger: 72, mood: 68, fridgeStock: 5 });
    service.updateCareer({
      ...created,
      apartment: { ...created.apartment!, energy: 54, bandChemistry: 26, practiceSessions: 2 }
    });
    expect(new SaveService(storage).getSlot('A')?.apartment).toMatchObject({
      energy: 54, bandChemistry: 26, practiceSessions: 2
    });
  });

  it('rejects invalid apartment simulation state', () => {
    const service = new SaveService(new MemoryStorage());
    const created = service.createCareer('A', character);
    expect(() => service.updateCareer({
      ...created,
      apartment: { ...created.apartment!, energy: 101 }
    })).toThrow('Dados de carreira inválidos');
  });

  it('rejects invalid character profiles at the persistence boundary', () => {
    const service = new SaveService(new MemoryStorage());
    expect(() => service.createCareer('A', { ...character, age: 12 })).toThrow('dados do músico');
    expect(service.getSlot('A')).toBeNull();
  });

  it('prevents accidental replacement unless explicitly allowed', () => {
    const service = new SaveService(new MemoryStorage());
    service.createCareer('A', character);
    expect(() => service.createCareer('A', character)).toThrow('já possui');
    expect(service.createCareer('A', { ...character, stageName: 'North' }, true).character.stageName).toBe('North');
  });

  it('deletes only the selected slot', () => {
    const service = new SaveService(new MemoryStorage());
    service.createCareer('A', character);
    service.createCareer('C', { ...character, stageName: 'Echo' });
    service.deleteCareer('A');
    expect(service.getSlot('A')).toBeNull();
    expect(service.getSlot('C')?.character.stageName).toBe('Echo');
  });

  it('rejects malformed career records instead of rendering invalid save data', () => {
    const storage = new MemoryStorage();
    storage.setItem('bandgame:save-slots:v1', JSON.stringify({
      schemaVersion: 1,
      slots: {
        A: {
          schemaVersion: 1,
          slotId: 'A',
          character: {
            realName: 'A',
            stageName: 'Invalid',
            age: 12,
            genre: 'Unknown Genre',
            instrument: 'Guitarra',
            portrait: 'not-a-portrait',
            difficulty: 'Clássica'
          },
          createdAt: 'not-a-date',
          updatedAt: 'not-a-date',
          day: -4,
          cash: -100,
          reputation: 200,
          careerStage: 'Desconhecido',
          playTimeSeconds: -1
        }
      }
    }));
    expect(new SaveService(storage).getSlot('A')).toBeNull();
  });

  it('persists manager details, proposal status and contract data', () => {
    const storage = new MemoryStorage();
    const service = new SaveService(storage);
    const created = service.createCareer('A', character);
    const managerState = unlockBandManager({ ...createInitialSimulation(), fame:2200, albums:[{ id:'test-first-album', title:'Primeiro álbum', trackIds:['a','b','c'], quality:75, released:true, releaseDay:1 }] }, 1);
    service.updateCareer({ ...created, gameplay: managerState });
    const reloaded = new SaveService(storage).getSlot('A');
    expect(reloaded?.gameplay?.manager?.name).toBe('Caio Valença');
    expect(reloaded?.gameplay?.manager?.offers[0].status).toBe('pending');
  });

  it('persists the full queue of offers accumulated during a long tour', () => {
    const storage = new MemoryStorage();
    const service = new SaveService(storage);
    const created = service.createCareer('A', character);
    const managerState = unlockBandManager({ ...createInitialSimulation(), fame:2200, albums:[{ id:'test-first-album', title:'Primeiro álbum', trackIds:['a','b','c'], quality:75, released:true, releaseDay:1 }] }, 1);
    const base = managerState.manager!.offers[0];
    const offers = Array.from({ length:40 }, (_, index) => ({
      ...base,
      id: 'queued-offer-' + index,
      createdDay: index + 1,
      expiresDay: index + 5,
      status: 'pending' as const
    }));
    service.updateCareer({ ...created, day:45, gameplay: {
      ...managerState,
      manager: { ...managerState.manager!, offers, lastProcessedDay:45 }
    } });
    expect(new SaveService(storage).getSlot('A')?.gameplay?.manager?.offers).toHaveLength(40);
  });


  it('persists up to 120 pending offers accumulated from album campaigns and long tours', () => {
    const storage = new MemoryStorage();
    const service = new SaveService(storage);
    const created = service.createCareer('A', character);
    const managerState = unlockBandManager({ ...createInitialSimulation(), fame:2200, albums:[{ id:'test-first-album', title:'Primeiro álbum', trackIds:['a','b','c'], quality:75, released:true, releaseDay:1 }] }, 1);
    const base = managerState.manager!.offers[0];
    const offers = Array.from({ length:120 }, (_, index) => ({
      ...base,
      id:'large-queue-' + index,
      createdDay:index + 1,
      expiresDay:index + 5,
      status:'pending' as const
    }));
    service.updateCareer({
      ...created,
      day:120,
      gameplay:{
        ...managerState,
        manager:{ ...managerState.manager!, offers, lastProcessedDay:120 }
      }
    });
    expect(new SaveService(storage).getSlot('A')?.gameplay?.manager?.offers).toHaveLength(120);
  });

  it('rejects malformed manager offers at the persistence boundary', () => {
    const service = new SaveService(new MemoryStorage());
    const created = service.createCareer('A', character);
    const managerState = unlockBandManager({ ...createInitialSimulation(), fame:500 }, 1);
    const invalid = { ...managerState, manager: { ...managerState.manager!, trust:101 } };
    expect(() => service.updateCareer({ ...created, gameplay: invalid })).toThrow('Dados de carreira inválidos');
  });

  it('falls back safely when stored JSON is corrupted', () => {
    const storage = new MemoryStorage();
    storage.setItem('bandgame:save-slots:v1', '{broken');
    expect(new SaveService(storage).listSlots().every((slot) => slot.save === null)).toBe(true);
  });
});