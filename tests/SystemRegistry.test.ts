import { describe, expect, it, vi } from 'vitest';
import { SystemRegistry } from '../src/game/systems/SystemRegistry';

describe('SystemRegistry', () => {
  it('starts systems in registration order and shuts them down in reverse order', () => {
    const calls: string[] = [];
    const registry = new SystemRegistry();

    registry.register('input', {
      start: () => calls.push('start-input'),
      shutdown: () => calls.push('stop-input')
    });
    registry.register('viewport', {
      start: () => calls.push('start-viewport'),
      shutdown: () => calls.push('stop-viewport')
    });

    registry.startAll();
    registry.shutdownAll();

    expect(calls).toEqual([
      'start-input',
      'start-viewport',
      'stop-viewport',
      'stop-input'
    ]);
  });

  it('does not start the same registry twice', () => {
    const start = vi.fn();
    const registry = new SystemRegistry();
    registry.register('sample', { start, shutdown: vi.fn() });

    registry.startAll();
    registry.startAll();

    expect(start).toHaveBeenCalledTimes(1);
  });

  it('rejects duplicate names and registration after startup', () => {
    const registry = new SystemRegistry();
    const system = { start: vi.fn(), shutdown: vi.fn() };
    registry.register('sample', system);

    expect(() => registry.register('sample', system)).toThrow('already registered');
    registry.startAll();
    expect(() => registry.register('late', system)).toThrow('after the registry has started');
  });

  it('rolls back already-started systems if a later system fails', () => {
    const shutdown = vi.fn();
    const registry = new SystemRegistry();
    registry.register('first', { start: vi.fn(), shutdown });
    registry.register('second', {
      start: () => { throw new Error('startup failed'); },
      shutdown: vi.fn()
    });

    expect(() => registry.startAll()).toThrow('startup failed');
    expect(shutdown).toHaveBeenCalledTimes(1);
  });
});
