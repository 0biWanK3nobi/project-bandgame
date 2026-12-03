import { describe, expect, it } from 'vitest';
import { SaveService, type StorageLike } from '../src/services/SaveService';
import type { CharacterProfile } from '../src/data/types';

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

  it('falls back safely when stored JSON is corrupted', () => {
    const storage = new MemoryStorage();
    storage.setItem('bandgame:save-slots:v1', '{broken');
    expect(new SaveService(storage).listSlots().every((slot) => slot.save === null)).toBe(true);
  });
});