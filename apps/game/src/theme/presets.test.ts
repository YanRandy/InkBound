import { describe, expect, it } from 'vitest';
import { ThemePreset, ThemeStyle } from '@inkbound/content-schema';
import {
  PALETTES,
  STYLE_BASES,
  applyTheme,
  currentTheme,
  hexToRgb,
  resolveTheme,
  themeToCssVars,
} from './presets';

/** Luminance relative WCAG. */
function lum(hex: string): number {
  const [r, g, b] = hexToRgb(hex)
    .split(', ')
    .map((v) => {
      const c = Number(v) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const combos = ThemeStyle.options.flatMap((style) =>
  ThemePreset.options.map((preset) => [style, preset] as const),
);

describe('styles et palettes', () => {
  it('chaque style a sa base, chaque palette ses deux teintes', () => {
    expect(Object.keys(STYLE_BASES).sort()).toEqual([...ThemeStyle.options].sort());
    expect(Object.keys(PALETTES).sort()).toEqual([...ThemePreset.options].sort());
  });

  it.each(ThemeStyle.options)('%s : texte lisible sur le fond et les cartes (WCAG AA)', (s) => {
    const b = STYLE_BASES[s];
    expect(contrast(b.text, b.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(b.text, b.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(b.muted, b.bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(combos)(
    '%s × %s : accent, sceau et stats visibles sur le fond (≥ 3:1)',
    (style, preset) => {
      const t = resolveTheme({ style, preset });
      expect(contrast(t.colors.accent, t.colors.bg)).toBeGreaterThanOrEqual(3);
      expect(contrast(t.colors.seal, t.colors.bg)).toBeGreaterThanOrEqual(3);
      expect(contrast(t.colors.accent, t.colors.surface)).toBeGreaterThanOrEqual(3);
      for (const c of t.stats) expect(contrast(c, t.colors.surface)).toBeGreaterThanOrEqual(2.5);
    },
  );

  it('prend le style naturel de la palette quand le pack ne le donne pas', () => {
    expect(resolveTheme({ preset: 'xianxia' }).style).toBe('rouleau');
    expect(resolveTheme({ preset: 'gothic' }).style).toBe('chronique');
    expect(resolveTheme({ preset: 'romance' }).style).toBe('academie');
  });

  it('applique les surcharges du pack par-dessus le style et la palette', () => {
    const t = resolveTheme({
      style: 'chronique',
      preset: 'xianxia',
      colors: { accent: '#123456' },
      radius: 3,
    });
    expect(t.colors.accent).toBe('#123456');
    expect(t.colors.bg).toBe(STYLE_BASES.chronique.bg);
    expect(t.radius).toBe(3);
  });

  it('produit les variables CSS du jeu, des stats et d’Ionic', () => {
    const v = themeToCssVars({ style: 'chronique', preset: 'scifi' });
    expect(v['--ink-gold']).toBe('#3DD6F5');
    expect(v['--ion-color-primary-rgb']).toBe('61, 214, 245');
    expect(v['--ink-stat-1']).toBe('#FF5C8A');
    expect(v['--ink-font-title']).toContain('Zilla Slab');
  });

  it('applyTheme pose data-style et met à jour le thème courant', () => {
    const el = document.createElement('div');
    applyTheme({ style: 'academie', preset: 'romance' }, el);
    expect(el.dataset.style).toBe('academie');
    expect(el.dataset.theme).toBe('romance');
    expect(currentTheme.value.style).toBe('academie');
  });

  it('convertit les couleurs courtes et avec alpha', () => {
    expect(hexToRgb('#fff')).toBe('255, 255, 255');
    expect(hexToRgb('#E2BE6A40')).toBe('226, 190, 106');
  });
});
