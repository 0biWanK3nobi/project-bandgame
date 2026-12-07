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
  gameplay:{ ...createInitialSimulation(), fame, albums: fame >= 2200 ? [{ id:'test-first-album', title:'Primeiro álbum', trackIds:['a','b','c'], quality:75, released:true, releaseDay:1 }] : [] }
});

const saveWithOffers = (count: number): CareerSave => {
  const gameplay = unlockBandManager({ ...createInitialSimulation(), fame:2200, albums:[{ id:'test-first-album', title:'Primeiro álbum', trackIds:['a','b','c'], quality:75, released:true, releaseDay:1 }] }, 1);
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
    ...makeSave(2200),
    gameplay:{ ...gameplay, manager:{ ...manager, offers } }
  };
};

describe('manager panel', () => {
  it('shows the first-album unlock requirement before representation is available', () => {
    const html = renderManagerPanel(makeSave(250));
    expect(html).toContain('Empresário da banda');
    expect(html).toContain('0 / 1 ÁLBUM LANÇADO');
    expect(html).not.toContain('2.200 FAMA');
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


  it('hides legacy pending and active tour offers until an album has been released', () => {
    const save = makeSave(2200);
    const gameplay = unlockBandManager(save.gameplay!, save.day);
    const manager = gameplay.manager!;
    const legacyOffers = [
      { ...manager.offers[0], id:'legacy-pending-tour', title:'Turnê antiga pendente', type:'tour' as const, status:'pending' as const },
      { ...manager.offers[0], id:'legacy-active-tour', title:'Turnê antiga ativa', type:'tour' as const, status:'active' as const }
    ];
    const markup = renderManagerPanel({
      ...save,
      gameplay:{ ...gameplay, albums:[], manager:{ ...manager, offers:[...manager.offers, ...legacyOffers] } }
    });
    expect(markup).not.toContain('legacy-pending-tour');
    expect(markup).not.toContain('legacy-active-tour');
    expect(markup).not.toContain('Turnê antiga pendente');
    expect(markup).not.toContain('Turnê antiga ativa');
  });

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
