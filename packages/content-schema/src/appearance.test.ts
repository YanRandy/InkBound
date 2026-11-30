import { describe, expect, it } from 'vitest';
import { Appearance, AppearanceSuggestion, appearancePrompt } from './index.js';

const hermit = {
  sex: 'male',
  age: 72,
  build: 'slim',
  origin: { asian: 1 },
  skinTone: 'light',
  hairColor: 'white',
  hairLength: 'medium',
  hairStyle: 'topknot',
  fringe: 'none',
  eyeColor: 'grey',
  facialHair: 'long_beard',
  expression: 'stern',
  outfit: { kind: 'robe', color: 'grey', trim: 'navy', sash: 'brown' },
};

describe('Appearance', () => {
  it('accepte une apparence complète et remplit les valeurs par défaut', () => {
    const a = Appearance.parse(hermit);
    expect(a.kind).toBe('human');
    expect(a.style).toBe('anime');
    expect(a.accessories).toEqual([]);
  });

  it('refuse les valeurs hors des listes du générateur', () => {
    expect(Appearance.safeParse({ ...hermit, hairColor: 'teal' }).success).toBe(false);
    expect(
      Appearance.safeParse({ ...hermit, outfit: { ...hermit.outfit, kind: 'tuxedo' } }).success,
    ).toBe(false);
    expect(Appearance.safeParse({ ...hermit, origin: {} }).success).toBe(false);
    expect(Appearance.safeParse({ ...hermit, wings: true }).success).toBe(false);
    expect(
      Appearance.safeParse({ ...hermit, accessories: ['scar', 'scar', 'scar', 'scar', 'scar'] })
        .success,
    ).toBe(false);
  });

  it('valide une réponse de l’IA', () => {
    const s = AppearanceSuggestion.parse({
      character: 'master_hu',
      appearance: hermit,
      confidence: 0.8,
      chapters: [3, 4],
      guessed: ['eyeColor'],
    });
    expect(s.guessed).toEqual(['eyeColor']);
  });
});

describe('appearancePrompt', () => {
  it('liste toutes les valeurs possibles et le format JSON', () => {
    const p = appearancePrompt();
    for (const v of [
      'long_beard',
      'twin_buns',
      'porcelain',
      'hanfu',
      'eyepatch',
      'creature',
      'jade',
    ])
      expect(p).toContain(v);
    expect(p).toContain('"guessed"');
  });
});
