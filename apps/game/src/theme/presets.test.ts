import { describe, expect, it } from 'vitest';
import { ThemePreset } from '@inkbound/content-schema';
import { THEME_PRESETS, hexToRgb, resolveTheme, themeToCssVars } from './presets';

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

describe('préréglages de thème', () => {
  it('existe pour chaque genre du schéma', () => {
    expect(Object.keys(THEME_PRESETS).sort()).toEqual([...ThemePreset.options].sort());
  });

  it.each(ThemePreset.options)('%s : texte lisible sur le fond et les cartes (WCAG AA)', (p) => {
    const c = THEME_PRESETS[p].colors;
    expect(contrast(c.text, c.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.text, c.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.muted, c.bg)).toBeGreaterThanOrEqual(3);
  });

  it('applique les surcharges du pack par-dessus le préréglage', () => {
    const t = resolveTheme({ preset: 'xianxia', colors: { accent: '#123456' }, radius: 3 });
    expect(t.colors.accent).toBe('#123456');
    expect(t.colors.bg).toBe(THEME_PRESETS.xianxia.colors.bg);
    expect(t.radius).toBe(3);
  });

  it('produit les variables CSS du jeu et d’Ionic', () => {
    const v = themeToCssVars({ preset: 'scifi' });
    expect(v['--ink-gold']).toBe('#3DD6F5');
    expect(v['--ion-color-primary-rgb']).toBe('61, 214, 245');
    expect(v['--ink-radius']).toBe('6px');
  });

  it('convertit les couleurs courtes et avec alpha', () => {
    expect(hexToRgb('#fff')).toBe('255, 255, 255');
    expect(hexToRgb('#E2BE6A40')).toBe('226, 190, 106');
  });
});

describe('polices', () => {
  it('le texte narratif reste lisible : jamais la police d’affichage scifi', () => {
    expect(THEME_PRESETS.scifi.fontStory).not.toBe(THEME_PRESETS.scifi.fontTitle);
    expect(themeToCssVars({ preset: 'xianxia' })['--ink-font-story']).toContain(
      'Cormorant Garamond',
    );
  });
});
