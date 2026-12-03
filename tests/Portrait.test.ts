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

  it('uses unique SVG gradient identifiers for repeated portraits', () => {
    const first = renderPortrait('ember');
    const second = renderPortrait('ember');
    const firstId = first.match(/id="(portrait-ember-\\d+-bg)"/)?.[1];
    const secondId = second.match(/id="(portrait-ember-\\d+-bg)"/)?.[1];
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
