import { describe, expect, it } from 'vitest';
import { PackMeta, PackTheme, ThemePreset } from './index.js';

const meta = { slug: 'demo_bamboo', title: 'demo.pack.title', version: '0.1.0', book: null };

describe('PackTheme', () => {
  it('propose six préréglages de genre', () => {
    expect(ThemePreset.options).toEqual([
      'xianxia',
      'fantasy',
      'scifi',
      'romance',
      'modern',
      'gothic',
    ]);
  });

  it('applique le thème fantasy par défaut quand le pack n’en déclare pas', () => {
    expect(PackMeta.parse(meta).theme).toEqual({ preset: 'fantasy' });
  });

  it('accepte un préréglage avec des couleurs et un rayon surchargés', () => {
    const t = PackTheme.parse({
      preset: 'xianxia',
      colors: { accent: '#E2BE6A', seal: '#b3261e' },
      radius: 18,
    });
    expect(t.colors?.accent).toBe('#E2BE6A');
  });

  it('refuse un préréglage inconnu', () => {
    expect(PackTheme.safeParse({ preset: 'steampunk' }).success).toBe(false);
  });

  it('refuse une valeur CSS arbitraire dans les couleurs', () => {
    expect(
      PackTheme.safeParse({ preset: 'scifi', colors: { bg: 'red; background:url(x)' } }).success,
    ).toBe(false);
  });

  it('refuse un jeton de couleur inconnu et les clés en trop', () => {
    expect(PackTheme.safeParse({ preset: 'scifi', colors: { font: '#fff' } }).success).toBe(false);
    expect(PackTheme.safeParse({ preset: 'scifi', css: 'body{}' }).success).toBe(false);
  });
});
