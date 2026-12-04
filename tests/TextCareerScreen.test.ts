import { describe, expect, it } from 'vitest';
import type { CharacterProfile } from '../src/data/types';
import { SaveService, type StorageLike } from '../src/services/SaveService';
import { beginActivity, recruitMember } from '../src/gameplay/Simulation';
import { renderTextCareer } from '../src/ui/TextCareerScreen';

class MemoryStorage implements StorageLike {
  private readonly values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
  removeItem(key: string): void { this.values.delete(key); }
}

const character: CharacterProfile = {
  realName: 'Alex Silva', stageName: 'Aster', age: 22,
  genre: 'Rock', instrument: 'Guitarra', portrait: 'ember', difficulty: 'Clássica'
};

describe('career screen event rendering', () => {
  it('renders a pending band event and its available choices', () => {
    const saveService = new SaveService(new MemoryStorage());
    let save = saveService.createCareer('A', character);
    save = recruitMember(save, 'member-guitar');
    save = beginActivity(save, 'socialize');
    save = beginActivity(save, 'socialize');
    save = beginActivity(save, 'socialize');

    const html = renderTextCareer(save);
    expect(html).toContain('ACONTECIMENTO DA BANDA');
    expect(html).toContain('Duas ideias para a mesma música');
    expect(html).toContain('data-action="sim-event"');
  });
});
