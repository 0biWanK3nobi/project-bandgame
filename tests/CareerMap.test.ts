import { describe, expect, it } from 'vitest';
import type { CareerSave } from '../src/data/types';
import { renderCareerMap } from '../src/ui/CareerMap';
import { createInitialSimulation } from '../src/gameplay/Simulation';

const save: CareerSave = {
  schemaVersion: 1,
  slotId: 'A',
  character: {
    realName: 'Teste',
    stageName: 'The Testers',
    age: 22,
    genre: 'Rock',
    instrument: 'Guitarra',
    portrait: 'ember',
    difficulty: 'Clássica'
  },
  createdAt: '2026-12-02T12:00:00.000Z',
  updatedAt: '2026-12-02T12:00:00.000Z',
  day: 1,
  cash: 1200,
  reputation: 0,
  careerStage: 'independent',
  playTimeSeconds: 0
};

describe('renderCareerMap', () => {
  it('renders the city, artist details and selectable destinations', () => {
    const html = renderCareerMap(save, 'home', 'all');
    expect(html).toContain('The Testers');
    expect(html).toContain('Seu apartamento');
    expect(html).toContain('data-action="map-place"');
    expect(html).toContain('data-action="map-filter"');
  });

  it('filters locations by category and draws the selected route', () => {
    const html = renderCareerMap(save, 'venue', 'culture');
    expect(html).toContain('Porão 84');
    expect(html).toContain('Discos &amp; Ruído');
    expect(html).not.toContain('Garagem 27');
    expect(html).toContain('selected-route');
  });

  it('falls back to the first visible destination when the selected item is filtered out', () => {
    const html = renderCareerMap(save, 'venue', 'music');
    expect(html).toContain('Garagem 27');
    expect(html).not.toContain('Porão 84');
    expect(html).toContain('Estúdio Horizonte');
  });

  it('shows Porto Vesper only after the band reaches its fame threshold', () => {
    const locked = renderCareerMap(save, 'home', 'all');
    expect(locked).toContain('REQUER 5000 FAMA');
    expect(locked).toContain('data-city="porto-vesper" disabled');

    const portoSave = { ...save, gameplay: { ...createInitialSimulation(), fame: 5000, currentCity: 'porto-vesper' as const } };
    const unlocked = renderCareerMap(portoSave, 'venue', 'all');
    expect(unlocked).toContain('Porto Vesper');
    expect(unlocked).toContain('Clube Maré Alta');
    expect(unlocked).toContain('Armazém 12');
  });

  it('renders Serra Brava as a distinct national market at 15,000 fame', () => {
    const serraSave = { ...save, gameplay: { ...createInitialSimulation(), fame: 15000, currentCity: 'serra-brava' as const } };
    const html = renderCareerMap(serraSave, 'venue', 'all');
    expect(html).toContain('Serra Brava');
    expect(html).toContain('Arena Subsolo');
    expect(html).toContain('Estúdio Granito');
  });

  it('escapes user-controlled artist names before rendering HTML', () => {
    const unsafeSave = { ...save, character: { ...save.character, stageName: '<script>alert(1)</script>' } };
    const html = renderCareerMap(unsafeSave, 'home', 'all');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>alert(1)</script>');
  });
});
