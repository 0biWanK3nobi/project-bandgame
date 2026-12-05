import { describe, expect, it } from 'vitest';
import type { CareerSave } from '../src/data/types';
import { createInitialSimulation } from '../src/gameplay/Simulation';
import { unlockBandManager } from '../src/gameplay/ManagerSystem';
import { renderManagerPanel } from '../src/ui/ManagerPanel';

const makeSave = (fame = 0): CareerSave => ({
  schemaVersion: 1,
  slotId: 'A',
  character: { realName:'Teste', stageName:'The Testers', age:22, genre:'Rock', instrument:'Guitarra', portrait:'ember', difficulty:'Clássica' },
  createdAt:'2026-12-04T00:00:00.000Z',
  updatedAt:'2026-12-04T00:00:00.000Z',
  day:1,
  cash:250,
  reputation:0,
  careerStage:'Desconhecido',
  playTimeSeconds:0,
  gameplay:{ ...createInitialSimulation(), fame }
});

describe('manager panel', () => {
  it('shows the level four unlock progress before representation is available', () => {
    const html = renderManagerPanel(makeSave(250));
    expect(html).toContain('Empresário da banda');
    expect(html).toContain('NÍVEL 4');
    expect(html).toContain('250 / 2.200 FAMA');
    expect(html).not.toContain('Caio Valença');
  });

  it('shows completed, declined and expired deals in recent history', () => {
    const save = makeSave(2200);
    const unlocked = unlockBandManager(save.gameplay!, save.day);
    const manager = { ...unlocked.manager!, offers: [...unlocked.manager!.offers, { ...unlocked.manager!.offers[0], id: 'expired-test' }].map((item, index) => ({ ...item, status: (['completed', 'declined', 'expired'] as const)[index] })) };
    const html = renderManagerPanel({ ...save, gameplay: { ...unlocked, manager } });
    expect(html).toContain('Histórico recente');
    expect(html).toContain('CONCLUÍDO');
    expect(html).toContain('RECUSADO');
    expect(html).toContain('EXPIRADO');
  });

  it('renders the manager inbox, contract status and maintenance report after unlock', () => {
    const save = makeSave(2200);
    const manager = unlockBandManager(save.gameplay!, save.day);
    const html = renderManagerPanel({ ...save, gameplay: manager });
    expect(html).toContain('Caio Valença');
    expect(html).toContain('Valença Management');
    expect(html).toContain('Propostas recebidas');
    expect(html).toContain('Entrevista no Frequência Local');
    expect(html).toContain('data-action="manager-offer"');
    expect(html).toContain('RELATÓRIO DE MANUTENÇÃO');
  });
});
