import { describe, expect, it } from 'vitest';
import { Rng, seedFromString } from './rng.js';

const take = (r: Rng, n: number) => Array.from({ length: n }, () => r.nextUint32());

describe('Rng — déterminisme', () => {
  it('même graine → même suite', () => {
    expect(take(Rng.fromSeed('fang-yuan'), 100)).toEqual(take(Rng.fromSeed('fang-yuan'), 100));
  });

  it('graines différentes → suites différentes', () => {
    expect(take(Rng.fromSeed('a'), 10)).not.toEqual(take(Rng.fromSeed('b'), 10));
  });

  it('graine numérique et texte équivalente', () => {
    expect(take(Rng.fromSeed(42), 5)).toEqual(take(Rng.fromSeed('42'), 5));
  });

  it("sauvegarde/restauration de l'état reprend exactement la suite", () => {
    const r = Rng.fromSeed('save');
    take(r, 37);
    const saved = r.getState();
    const expected = take(r, 50);
    expect(take(Rng.fromState(saved), 50)).toEqual(expected);
  });

  it("l'état est sérialisable en JSON", () => {
    const r = Rng.fromSeed('json');
    const restored = Rng.fromState(JSON.parse(JSON.stringify(r.getState())));
    expect(take(restored, 10)).toEqual(take(r, 10));
  });

  it('clone() est indépendant', () => {
    const r = Rng.fromSeed('clone');
    const c = r.clone();
    expect(take(c, 5)).toEqual(take(r, 5));
    c.nextUint32();
    expect(c.getState()).not.toEqual(r.getState());
  });

  it('seedFromString produit 4 entiers 32 bits non signés', () => {
    for (const x of seedFromString('test')) {
      expect(Number.isInteger(x) && x >= 0 && x <= 0xffffffff).toBe(true);
    }
  });
});

describe('Rng — distributions', () => {
  it('next() reste dans [0, 1) et a une moyenne ≈ 0,5', () => {
    const r = Rng.fromSeed('mean');
    let sum = 0;
    const n = 100_000;
    for (let i = 0; i < n; i++) {
      const x = r.next();
      expect(x >= 0 && x < 1).toBe(true);
      sum += x;
    }
    expect(Math.abs(sum / n - 0.5)).toBeLessThan(0.01);
  });

  it('int() couvre les bornes de façon uniforme (dé à 6 faces)', () => {
    const r = Rng.fromSeed('dice');
    const counts = [0, 0, 0, 0, 0, 0];
    const n = 60_000;
    for (let i = 0; i < n; i++) counts[r.int(1, 6) - 1]!++;
    for (const c of counts) expect(Math.abs(c / n - 1 / 6)).toBeLessThan(0.01);
  });

  it('int() rejette des bornes invalides', () => {
    expect(() => Rng.fromSeed('x').int(5, 1)).toThrow(RangeError);
    expect(() => Rng.fromSeed('x').int(0.5, 2)).toThrow(RangeError);
  });

  it('chance(p) respecte p (taux de base du gacha : 1 %)', () => {
    const r = Rng.fromSeed('chance');
    let hits = 0;
    const n = 200_000;
    for (let i = 0; i < n; i++) if (r.chance(0.01)) hits++;
    expect(Math.abs(hits / n - 0.01)).toBeLessThan(0.001);
    expect(r.chance(0)).toBe(false);
    expect(r.chance(1)).toBe(true);
  });

  it('weighted() respecte les poids et ignore les poids nuls', () => {
    const r = Rng.fromSeed('weights');
    const tally: Record<string, number> = { a: 0, b: 0, z: 0 };
    const n = 100_000;
    for (let i = 0; i < n; i++) {
      const v = r.weighted([
        { value: 'a', weight: 1 },
        { value: 'b', weight: 3 },
        { value: 'z', weight: 0 },
      ]);
      tally[v]!++;
    }
    expect(tally.z).toBe(0);
    expect(Math.abs(tally.b! / n - 0.75)).toBeLessThan(0.01);
    expect(() => r.weighted([{ value: 'x', weight: 0 }])).toThrow(RangeError);
  });

  it('shuffle() garde les mêmes éléments et ne modifie pas l’original', () => {
    const r = Rng.fromSeed('shuffle');
    const src = [1, 2, 3, 4, 5, 6, 7, 8];
    const out = r.shuffle(src);
    expect([...out].sort((a, b) => a - b)).toEqual(src);
    expect(src).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});
