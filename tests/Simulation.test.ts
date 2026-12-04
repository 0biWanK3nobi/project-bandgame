import { describe, expect, it } from 'vitest';
import { SaveService, type StorageLike } from '../src/services/SaveService';
import type { CharacterProfile } from '../src/data/types';
import { beginActivity, chooseSongTheme, finishRecording, getSimulation, getRecruitableMembers, interactWithMember, recruitMember, resolveBandEvent, playRhythmNote } from '../src/gameplay/Simulation';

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

function createCareer() {
  const service = new SaveService(new MemoryStorage());
  return service.createCareer('A', character);
}

describe('text-driven band simulation', () => {
  it('starts activities as explicit interactive challenges', () => {
    const save = beginActivity(createCareer(), 'rehearse');
    expect(getSimulation(save).challenge).toMatchObject({ type: 'rhythm', step: 0, score: 0 });
  });

  it('scores the rhythm minigame and improves musicianship', () => {
    let save = beginActivity(createCareer(), 'rehearse');
    for (const note of ['E', 'A', 'D', 'G', 'E']) save = playRhythmNote(save, note);
    expect(getSimulation(save).challenge).toBeNull();
    expect(getSimulation(save).musicianship).toBeGreaterThan(10);
    expect(save.apartment?.energy).toBe(68);
  });

  it('creates a persistent song from a composition choice', () => {
    const started = beginActivity(createCareer(), 'compose');
    const composed = chooseSongTheme(started, 'Liberdade');
    expect(getSimulation(composed).songs).toHaveLength(1);
    expect(getSimulation(composed).songs[0]).toMatchObject({ title: 'Sem Correntes', theme: 'Liberdade', recorded: false });
  });

  it('records an existing song and improves its quality', () => {
    let save = chooseSongTheme(beginActivity(createCareer(), 'compose'), 'Cidade');
    const initialQuality = getSimulation(save).songs[0].quality;
    save = finishRecording(beginActivity(save, 'record'), 'Equilibrada');
    expect(getSimulation(save).songs[0].recorded).toBe(true);
    expect(getSimulation(save).songs[0].quality).toBeGreaterThan(initialQuality);
  });

  it('does not start a second challenge while one is active', () => {
    const save = beginActivity(createCareer(), 'compose');
    const unchanged = beginActivity(save, 'rehearse');
    expect(getSimulation(unchanged).challenge?.type).toBe('composition');
  });

  it('persists simulation state through the save service', () => {
    const storage = new MemoryStorage();
    const service = new SaveService(storage);
    const save = service.createCareer('A', character);
    const progressed = chooseSongTheme(beginActivity(save, 'compose'), 'Memórias');
    service.updateCareer(progressed);
    expect(getSimulation(new SaveService(storage).getSlot('A')!).songs).toHaveLength(1);
  });
});
