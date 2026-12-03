import type { GameSystem } from './GameSystem';

export class SystemRegistry {
  private readonly systems = new Map<string, GameSystem>();
  private startedSystems: GameSystem[] = [];
  private started = false;

  register(name: string, system: GameSystem): void {
    if (this.started) {
      throw new Error('Systems cannot be registered after the registry has started.');
    }
    if (this.systems.has(name)) {
      throw new Error(`A game system named "${name}" is already registered.`);
    }
    this.systems.set(name, system);
  }

  startAll(): void {
    if (this.started) return;

    const started: GameSystem[] = [];
    try {
      for (const system of this.systems.values()) {
        system.start();
        started.push(system);
      }
      this.startedSystems = started;
      this.started = true;
    } catch (error) {
      for (const system of started.reverse()) system.shutdown();
      throw error;
    }
  }

  shutdownAll(): void {
    if (!this.started && this.startedSystems.length === 0) return;

    for (const system of [...this.startedSystems].reverse()) {
      system.shutdown();
    }
    this.startedSystems = [];
    this.started = false;
  }

  has(name: string): boolean {
    return this.systems.has(name);
  }
}
