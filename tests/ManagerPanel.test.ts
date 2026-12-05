import { describe, expect, it } from 'vitest';
import type { CareerSave } from '../src/data/types';
import { createInitialSimulation } from '../src/gameplay/Simulation';
import { unlockBandManager } from '../src/gameplay/ManagerSystem';
import { renderManagerPanel } from '../src/ui/ManagerPanel';

const saveWithOffers = (count: number): CareerSave => {
  const gameplay = unlockBandManager({ ...createInitialSimulation(), fame:2200 }, 1);
  const manager = gameplay.manager!;
  const offers = Array.from({ length:count }, (_, index) => ({
    ...manager.offers[0],
    id:'queued-' + index,
    title:'Proposta enfileirada ' + index,
    createdDay:index + 1,
    expiresDay:index + 20,
    status:'pending' as const
  }));
  return {
    schemaVersion:1,
    slotId:'A',
    character:{ realName:'Teste', stageName:'Teste', age:22, genre:'Rock', instrument:'Guitarra', portrait:'ember', difficulty:'Clássica' },
    createdAt:'2026-12-04T00:00:00.000Z',
    updatedAt:'2026-12-04T00:00:00.000Z',
    day:10,
    cash:250,
    reputation:0,
    careerStage:'Desconhecido',
    playTimeSeconds:0,
    gameplay:{ ...gameplay, manager:{ ...manager, offers } }
  };
};

describe('manager panel offer visibility', () => {
  it('renders every pending offer instead of hiding proposals after the fourth', () => {
    const markup = renderManagerPanel(saveWithOffers(20));
    for (let index = 0; index < 20; index += 1) {
      expect(markup).toContain('data-offer="queued-' + index + '"');
    }
    expect(markup.match(/data-choice="accept"/g)).toHaveLength(20);
    expect(markup).toContain('<small>PROPOSTAS PENDENTES</small><b>20</b>');
  });

  it('renders the complete retained history, not only the last four entries', () => {
    const save = saveWithOffers(1);
    const manager = save.gameplay!.manager!;
    const history = Array.from({ length:8 }, (_, index) => ({
      ...manager.offers[0],
      id:'history-' + index,
      title:'Histórico ' + index,
      status:'completed' as const
    }));
    const markup = renderManagerPanel({
      ...save,
      gameplay:{ ...save.gameplay!, manager:{ ...manager, offers:history } }
    });
    for (let index = 0; index < 8; index += 1) expect(markup).toContain('Histórico ' + index);
  });
});
