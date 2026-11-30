import { describe, expect, it } from 'vitest';
import {
  BookGenre,
  PackMeta,
  PackTheme,
  THEME_RULES,
  ThemePreset,
  ThemeStyle,
  ThemeSuggestion,
  reviewThemeSuggestion,
  themeForGenres,
  themeFromSuggestion,
  themeStyle,
} from './index.js';

const meta = { slug: 'demo_bamboo', title: 'demo.pack.title', version: '0.1.0', book: null };

describe('PackTheme', () => {
  it('propose trois styles et six palettes', () => {
    expect(ThemeStyle.options).toEqual(['chronique', 'academie', 'rouleau']);
    expect(ThemePreset.options).toEqual([
      'xianxia',
      'fantasy',
      'scifi',
      'romance',
      'modern',
      'gothic',
    ]);
  });

  it('applique le thème fantasy (style académie) par défaut', () => {
    const t = PackMeta.parse(meta).theme;
    expect(t).toEqual({ preset: 'fantasy' });
    expect(themeStyle(t)).toBe('academie');
  });

  it('accepte style, genres, couleurs et rayon', () => {
    const t = PackTheme.parse({
      style: 'rouleau',
      preset: 'xianxia',
      genres: ['xianxia', 'dark_fantasy'],
      source: 'admin',
      colors: { accent: '#E2BE6A' },
      radius: 18,
    });
    expect(themeStyle(t)).toBe('rouleau');
  });

  it('refuse un style, une palette ou un genre inconnus', () => {
    expect(PackTheme.safeParse({ preset: 'steampunk' }).success).toBe(false);
    expect(PackTheme.safeParse({ preset: 'scifi', style: 'manga' }).success).toBe(false);
    expect(PackTheme.safeParse({ preset: 'scifi', genres: ['western'] }).success).toBe(false);
  });

  it('refuse une valeur CSS arbitraire et les clés en trop', () => {
    expect(
      PackTheme.safeParse({ preset: 'scifi', colors: { bg: 'red; background:url(x)' } }).success,
    ).toBe(false);
    expect(PackTheme.safeParse({ preset: 'scifi', css: 'body{}' }).success).toBe(false);
  });
});

describe('règles genre → thème', () => {
  it('couvrent chaque genre', () => {
    expect(Object.keys(THEME_RULES).sort()).toEqual([...BookGenre.options].sort());
  });

  it('le genre principal décide', () => {
    expect(themeForGenres(['xianxia', 'romance'])).toMatchObject({
      style: 'rouleau',
      preset: 'xianxia',
    });
    expect(themeForGenres(['harem', 'xianxia'])).toMatchObject({
      style: 'academie',
      preset: 'romance',
    });
    expect(themeForGenres(['dark_fantasy'])).toMatchObject({
      style: 'chronique',
      preset: 'gothic',
    });
    expect(themeForGenres([])).toEqual({ preset: 'fantasy', source: 'default' });
  });
});

describe('proposition de l’IA', () => {
  const ri = {
    genres: ['xianxia', 'dark_fantasy'],
    style: 'rouleau',
    preset: 'xianxia',
    confidence: 0.92,
    reasons: 'Cultivation chinoise, Gu, sectes et clans ; ton sombre.',
  } as const;

  it('valide une réponse conforme et ne signale rien', () => {
    const s = ThemeSuggestion.parse(ri);
    expect(reviewThemeSuggestion(s)).toEqual([]);
    expect(themeFromSuggestion(s)).toEqual({
      style: 'rouleau',
      preset: 'xianxia',
      genres: ['xianxia', 'dark_fantasy'],
      source: 'ai',
    });
  });

  it('signale à l’admin un écart avec les règles ou une confiance faible', () => {
    const s = ThemeSuggestion.parse({ ...ri, preset: 'gothic', confidence: 0.4 });
    expect(reviewThemeSuggestion(s)).toHaveLength(2);
  });

  it('refuse une réponse mal formée', () => {
    expect(ThemeSuggestion.safeParse({ ...ri, genres: [] }).success).toBe(false);
    expect(ThemeSuggestion.safeParse({ ...ri, confidence: 2 }).success).toBe(false);
    expect(ThemeSuggestion.safeParse({ ...ri, extra: 1 }).success).toBe(false);
  });
});

describe('instructions de l’IA', () => {
  it('reprennent chaque genre, chaque style et le format JSON', async () => {
    const { themeSelectionPrompt } = await import('./index.js');
    const p = themeSelectionPrompt();
    for (const g of BookGenre.options)
      expect(p).toContain(`- ${g} → style ${THEME_RULES[g].style}`);
    for (const s of ThemeStyle.options) expect(p).toContain(`- ${s} :`);
    expect(p).toContain('"confidence"');
  });
});
