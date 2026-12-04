import { describe, expect, it } from 'vitest';
import { OPEN_PEEPS_MASK_PROBABILITY, renderOpenPeepsPortrait, renderPortrait } from '../src/ui/Portrait';
import { DEFAULT_OPEN_PEEPS_APPEARANCE, isOpenPeepsAppearance } from '../src/data/appearance';

describe('renderPortrait', () => {
  it('renders a complete accessible SVG portrait for every preset', () => {
    for (const id of ['ember', 'midnight', 'moss', 'violet', 'ivory', 'crimson']) {
      const markup = renderPortrait(id, 'test-portrait', 'Test musician');
      expect(markup).toContain('<svg');
      expect(markup).toContain('aria-label="Test musician"');
      expect(markup).toContain('viewBox="0 0 128 144"');
      expect(markup).toContain('class="portrait-art test-portrait"');
    }
  });

  it('renders bundled Open Peeps presets as accessible portraits', () => {
    for (const id of ['peep-84', 'peep-86', 'peep-101', 'peep-105', 'peep-53', 'peep-29']) {
      const markup = renderPortrait(id, 'test-portrait', 'Open Peeps musician');
      expect(markup).toContain('class="portrait-art test-portrait open-peeps-portrait"');
      expect(markup).toContain('role="img"');
      expect(markup).toContain('aria-label="Open Peeps musician"');
      expect(markup).toContain('background-image:url(');
    }
  });

  it('disables the built-in medical mask component for musician portraits', () => {
    expect(OPEN_PEEPS_MASK_PROBABILITY).toBe(0);
  });

  it('generates deterministic local Open Peeps SVG from modular options', () => {
    const first = renderOpenPeepsPortrait(DEFAULT_OPEN_PEEPS_APPEARANCE, 'Preview musician');
    const second = renderOpenPeepsPortrait(DEFAULT_OPEN_PEEPS_APPEARANCE, 'Preview musician');
    expect(first).toContain('<svg');
    expect(first).toContain('Preview musician');
    expect(first).toBe(second);
  });

  it('validates appearance options and rejects unsupported variants', () => {
    expect(isOpenPeepsAppearance(DEFAULT_OPEN_PEEPS_APPEARANCE)).toBe(true);
    expect(isOpenPeepsAppearance({ ...DEFAULT_OPEN_PEEPS_APPEARANCE, headVariant: 'unknown' })).toBe(false);
    expect(isOpenPeepsAppearance({ ...DEFAULT_OPEN_PEEPS_APPEARANCE, skinColor: 'red' })).toBe(false);
  });

  it('uses unique SVG gradient identifiers for repeated portraits', () => {
    const first = renderPortrait('ember');
    const second = renderPortrait('ember');
    const firstId = first.match(/id="(portrait-ember-\d+-bg)"/)?.[1];
    const secondId = second.match(/id="(portrait-ember-\d+-bg)"/)?.[1];
    expect(firstId).toBeTruthy();
    expect(secondId).toBeTruthy();
    expect(firstId).not.toBe(secondId);
  });

  it('falls back to the first portrait for unknown identifiers', () => {
    expect(renderPortrait('unknown')).toContain('portrait-ember-');
  });

  it('escapes accessible labels and sanitizes CSS class names', () => {
    const markup = renderPortrait('ember', 'safe" onclick="alert(1)', 'A&B <musician>');
    expect(markup).toContain('aria-label="A&amp;B &lt;musician&gt;"');
    expect(markup).not.toContain('onclick=');
  });
});
