import { describe, expect, it } from 'vitest';
import {
  DslRuntimeError,
  DslSyntaxError,
  compileExpr,
  objectContext,
  type DslValue,
} from './index.js';

const ctx = objectContext({
  'stat.soul': 520,
  'stat.body': 80,
  'stat.zero': 0,
  'flag.awakened': true,
  'flag.exiled': false,
  'cur.primeval_stone': 12,
  mode: 'story_interactive',
  'var.region': 'south_border',
  age: 16,
  divergence: 35.5,
  name: 'Fang Yuan',
});

const ev = (src: string): DslValue => compileExpr(src).evaluate(ctx);
const ok = (src: string): boolean => compileExpr(src).test(ctx);

describe('DSL — littéraux et chemins', () => {
  it.each([
    ['42', 42],
    ['3.5', 3.5],
    ['.5', 0.5],
    ['1_000', 1000],
    ["'texte'", 'texte'],
    ['"double"', 'double'],
    ["'l\\'apostrophe'", "l'apostrophe"],
    ['true', true],
    ['false', false],
    ['stat.soul', 520],
    ['mode', 'story_interactive'],
    ['stat.inconnue', undefined],
  ] as const)('%s → %j', (src, expected) => {
    expect(ev(src)).toEqual(expected);
  });

  it('liste', () => {
    expect(ev("[1, 'a', true]")).toEqual([1, 'a', true]);
    expect(ev('[]')).toEqual([]);
  });
});

describe('DSL — arithmétique', () => {
  it.each([
    ['1 + 2 * 3', 7],
    ['(1 + 2) * 3', 9],
    ['10 - 4 - 3', 3],
    ['20 / 4 / 5', 1],
    ['7 % 3', 1],
    ['-5 + 2', -3],
    ['--5', 5],
    ['stat.soul + stat.body', 600],
    ['stat.inconnue + 5', 5],
    ['stat.soul * 2 >= 1000', true],
  ] as const)('%s → %j', (src, expected) => {
    expect(ev(src)).toBe(expected);
  });

  it('division et modulo par zéro → erreur', () => {
    expect(() => ev('1 / stat.zero')).toThrow(DslRuntimeError);
    expect(() => ev('1 % 0')).toThrow(DslRuntimeError);
  });

  it('arithmétique sur un texte ou un booléen → erreur', () => {
    expect(() => ev('mode + 1')).toThrow(DslRuntimeError);
    expect(() => ev('flag.awakened * 2')).toThrow(DslRuntimeError);
  });
});

describe('DSL — comparaisons', () => {
  it.each([
    ['stat.soul >= 500', true],
    ['stat.soul > 520', false],
    ['stat.soul <= 520', true],
    ['stat.body < 50', false],
    ["mode == 'story_interactive'", true],
    ["mode != 'life'", true],
    ['stat.inconnue >= 0', true],
    ['stat.inconnue > 0', false],
    ["name < 'Z'", true],
    ['flag.awakened == true', true],
    ['mode > 3', false],
  ] as const)('%s → %s', (src, expected) => {
    expect(ok(src)).toBe(expected);
  });
});

describe('DSL — logique', () => {
  it.each([
    ['flag.awakened && stat.soul >= 500', true],
    ['flag.awakened and flag.exiled', false],
    ['flag.exiled || stat.body > 50', true],
    ['flag.exiled or false', false],
    ['!flag.exiled', true],
    ['not flag.awakened', false],
    ['!flag.inconnu', true],
    ['flag.inconnu', false],
    ['not not flag.awakened', true],
    ['flag.exiled || flag.awakened && stat.body > 100', false],
    ['(flag.exiled || flag.awakened) && stat.body > 50', true],
  ] as const)('%s → %s', (src, expected) => {
    expect(ok(src)).toBe(expected);
  });

  it('court-circuit : la partie droite n’est pas évaluée', () => {
    expect(ok('false && 1 / 0 > 1')).toBe(false);
    expect(ok('true || 1 / 0 > 1')).toBe(true);
  });
});

describe('DSL — between / in / fonctions', () => {
  it.each([
    ['age between 15 and 20', true],
    ['age between 17 and 20', false],
    ['age between 15 and 20 and flag.awakened', true],
    ['divergence between 0 and 35.5', true],
    ["var.region in ['south_border', 'east_sea']", true],
    ["mode in ['life', 'career']", false],
    ['3 in [1, 2, 3]', true],
    ['max(stat.soul, stat.body) == 520', true],
    ['min(1, 2, 3) == 1', true],
    ['abs(-4) == 4', true],
    ['clamp(stat.soul, 0, 100) == 100', true],
    ['floor(divergence) == 35 && ceil(divergence) == 36', true],
  ] as const)('%s → %s', (src, expected) => {
    expect(ok(src)).toBe(expected);
  });

  it('fonctions supplémentaires fournies par le moteur', () => {
    const e = compileExpr("has('liquor_worm')", { fns: { has: (k) => k === 'liquor_worm' } });
    expect(e.test(ctx)).toBe(true);
  });

  it('fonctions fournies par le contexte à l’évaluation', () => {
    const e = compileExpr("has('liquor_worm')", { contextFns: ['has'] });
    expect(e.test({ resolve: () => undefined, fns: { has: () => true } })).toBe(true);
    expect(e.test({ resolve: () => undefined, fns: { has: () => false } })).toBe(false);
    expect(() => e.test({ resolve: () => undefined })).toThrow(DslRuntimeError);
  });

  it('fonction inconnue → erreur dès la compilation', () => {
    expect(() => compileExpr('boom(1)')).toThrow(DslRuntimeError);
  });

  it('`in` sans liste → erreur', () => {
    expect(() => ev('1 in 2')).toThrow(DslRuntimeError);
  });
});

describe('DSL — erreurs de syntaxe (messages en français, avec position)', () => {
  it.each([
    [''],
    ['stat.soul >='],
    ['(1 + 2'],
    ['1 2'],
    ["'non terminée"],
    ['stat.'],
    ['stat..soul'],
    ['a @ b'],
    ['age between 1 or 2'],
    ['[1, 2'],
  ])('« %s » est rejetée', (src) => {
    expect(() => compileExpr(src)).toThrow(DslSyntaxError);
  });

  it('le message pointe la position', () => {
    try {
      compileExpr('stat.soul >= ) ');
      expect.unreachable();
    } catch (e) {
      expect((e as DslSyntaxError).pos).toBe(13);
      expect((e as Error).message).toContain('^');
    }
  });
});

describe('DSL — métadonnées', () => {
  it('liste les chemins lus (pour pré-indexer les événements)', () => {
    const e = compileExpr(
      "age >= 15 && !flag.awakened && location == 'qing_mao' && max(stat.soul, 1) > 0",
    );
    expect([...e.paths].sort()).toEqual(['age', 'flag.awakened', 'location', 'stat.soul']);
  });

  it('compiler une fois, évaluer plusieurs fois avec des contextes différents', () => {
    const e = compileExpr('stat.soul >= 500');
    expect(e.test(objectContext({ 'stat.soul': 499 }))).toBe(false);
    expect(e.test(objectContext({ 'stat.soul': 500 }))).toBe(true);
  });
});
