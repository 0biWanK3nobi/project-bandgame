import { describe, expect, it } from 'vitest';
import { renderPortrait } from '../src/ui/Portrait';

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

  it('falls back to the first portrait for unknown identifiers', () => {
    expect(renderPortrait('unknown')).toContain('portrait-bg-ember');
  });

  it('escapes no user data because the accessible label is supplied by trusted UI text', () => {
    expect(renderPortrait('ember', '', 'Retrato do músico')).toContain('aria-label="Retrato do músico"');
  });
});
