import { BANNER_PRESETS, BannerRules } from '@inkbound/content-schema';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { Rng } from '../core/rng.js';
import {
  applyCopies,
  expectedPullsPerHigh,
  highChance,
  newGachaAccount,
  pull,
  pullOnce,
  type BannerPool,
  type GachaAccount,
  type PullResult,
} from './gacha.js';

const CHAR = BannerRules.parse(BANNER_PRESETS.char_limited);
const ART = BannerRules.parse(BANNER_PRESETS.artifact_limited);
const STD = BannerRules.parse(BANNER_PRESETS.standard);
const BEG = BannerRules.parse(BANNER_PRESETS.beginner);
const POOL: BannerPool = {
  featuredHigh: 'mei.lantern',
  featuredMid: ['bao.a', 'lin.a', 'zhu.a'],
  high: ['hu.std', 'mei.std'],
  mid: ['wen.a', 'su.a'],
  common: ['bandit', 'panda'],
};
const STD_POOL: BannerPool = {
  featuredMid: [],
  high: ['hu.std', 'mei.std'],
  mid: ['wen.a', 'su.a'],
  common: ['bandit'],
};

/** Tire jusqu'au prochain haut rang (au plus hardPity tirages). */
function untilHigh(rules: BannerRules, pool: BannerPool, acc: GachaAccount, rng: Rng) {
  const res: PullResult[] = [];
  for (;;) {
    const r = pullOnce(rules, pool, acc, rng);
    acc = r.account;
    res.push(r.result);
    if (r.result.rank === 'high') return { res, acc };
  }
}

describe('taux', () => {
  it('1 % de base, +7 % par tirage dès le 46e, certain au 60e', () => {
    expect(highChance(CHAR, 1)).toBe(0.01);
    expect(highChance(CHAR, 45)).toBe(0.01);
    expect(highChance(CHAR, 46)).toBeCloseTo(0.08);
    expect(highChance(CHAR, 59)).toBeCloseTo(0.99);
    expect(highChance(CHAR, 60)).toBe(1);
  });

  it('espérance ≈ 39 tirages, taux consolidé ≈ 2,5 % (docs §3.3)', () => {
    const { mean, consolidated } = expectedPullsPerHigh(CHAR);
    expect(mean).toBeGreaterThan(38);
    expect(mean).toBeLessThan(40);
    expect(consolidated).toBeGreaterThan(0.025);
    expect(consolidated).toBeLessThan(0.027);
    expect(expectedPullsPerHigh(BEG).mean).toBeLessThan(mean);
  });

  it('100 000 tirages simulés : taux observé conforme au calcul', () => {
    const rng = Rng.fromSeed('simulation-100k');
    let acc = newGachaAccount();
    let high = 0;
    let mid = 0;
    let featured = 0;
    let maxGap = 0;
    let gap = 0;
    for (let i = 0; i < 10_000; i++) {
      const r = pull(CHAR, POOL, acc, rng, 10);
      acc = r.account;
      for (const x of r.results) {
        gap++;
        if (x.rank === 'high') {
          high++;
          if (x.featured) featured++;
          maxGap = Math.max(maxGap, gap);
          gap = 0;
        } else if (x.rank === 'mid') mid++;
      }
    }
    const { consolidated } = expectedPullsPerHigh(CHAR);
    expect(high / 100_000).toBeGreaterThan(consolidated * 0.95);
    expect(high / 100_000).toBeLessThan(consolidated * 1.05);
    expect(maxGap).toBeLessThanOrEqual(59);
    // 50/50 + garantie : environ 2 hauts rangs sur 3 sont mis en avant.
    expect(featured / high).toBeGreaterThan(0.62);
    expect(featured / high).toBeLessThan(0.71);
    expect(mid / 100_000).toBeGreaterThan(0.1);
  });
});

describe('pity et garanties (propriétés)', () => {
  const seeds = fc.string({ minLength: 1, maxLength: 12 });

  it('jamais plus de hardPity tirages sans haut rang', () => {
    fc.assert(
      fc.property(seeds, (s) => {
        const rng = Rng.fromSeed(s);
        let acc = newGachaAccount();
        for (let k = 0; k < 5; k++) {
          const r = untilHigh(STD, STD_POOL, acc, rng);
          acc = r.acc;
          if (r.res.length > STD.hardPity) return false;
        }
        return true;
      }),
      { numRuns: 200 },
    );
  });

  it('jamais 10 tirages de suite sans rang moyen ou mieux', () => {
    fc.assert(
      fc.property(seeds, (s) => {
        const rng = Rng.fromSeed(s);
        let acc = newGachaAccount();
        let run = 0;
        for (let i = 0; i < 200; i++) {
          const r = pullOnce(CHAR, POOL, acc, rng);
          acc = r.account;
          run = r.result.rank === 'common' ? run + 1 : 0;
          if (run >= CHAR.midPity) return false;
        }
        return true;
      }),
      { numRuns: 200 },
    );
  });

  it('bonus de bienvenue : le 1er haut rang sur une limitée est le mis en avant, une seule fois par compte', () => {
    fc.assert(
      fc.property(seeds, fc.boolean(), (s, artifactFirst) => {
        const rng = Rng.fromSeed(s);
        let acc = newGachaAccount();
        const first = untilHigh(artifactFirst ? ART : CHAR, POOL, acc, rng);
        acc = first.acc;
        const h = first.res[first.res.length - 1]!;
        if (!(h.featured && h.welcome) || !acc.welcomeUsed) return false;
        // Sur l'autre type de bannière, le bonus n'existe plus.
        for (let k = 0; k < 6; k++) {
          const r = untilHigh(artifactFirst ? CHAR : ART, POOL, acc, rng);
          acc = r.acc;
          if (r.res.some((x) => x.welcome)) return false;
        }
        return true;
      }),
      { numRuns: 150 },
    );
  });

  it('après une perte au 50/50, le haut rang suivant est forcément le mis en avant', () => {
    fc.assert(
      fc.property(seeds, (s) => {
        const rng = Rng.fromSeed(s);
        let acc: GachaAccount = { ...newGachaAccount(), welcomeUsed: true };
        let lostBefore = false;
        for (let k = 0; k < 8; k++) {
          const r = untilHigh(CHAR, POOL, acc, rng);
          acc = r.acc;
          const h = r.res[r.res.length - 1]!;
          if (lostBefore && !h.featured) return false;
          lostBefore = Boolean(h.lost);
        }
        return true;
      }),
      { numRuns: 150 },
    );
  });

  it('la standard ne donne jamais de bonus de bienvenue ni de mis en avant', () => {
    const rng = Rng.fromSeed('std');
    let acc = newGachaAccount();
    for (let k = 0; k < 20; k++) {
      const r = untilHigh(STD, STD_POOL, acc, rng);
      acc = r.acc;
      expect(r.res.every((x) => !x.featured && !x.welcome)).toBe(true);
    }
    expect(acc.welcomeUsed).toBe(false);
  });

  it('les compteurs sont séparés par type et conservés entre bannières', () => {
    const rng = Rng.fromSeed('groups');
    let acc = newGachaAccount();
    acc = pull(STD, STD_POOL, acc, rng, 7).account;
    acc = pull(CHAR, POOL, acc, rng, 3).account;
    expect(acc.pity.standard.sinceHigh + acc.pity.character.sinceHigh).toBeGreaterThan(0);
    expect(acc.pity.artifact.sinceHigh).toBe(0);
  });

  it('même graine, mêmes tirages (déterministe)', () => {
    const a = pull(CHAR, POOL, newGachaAccount(), Rng.fromSeed('x'), 10);
    const b = pull(CHAR, POOL, newGachaAccount(), Rng.fromSeed('x'), 10);
    expect(a).toEqual(b);
    expect(() => pull(CHAR, POOL, newGachaAccount(), Rng.fromSeed('x'), 11)).toThrow();
    expect(() =>
      pull(
        CHAR,
        { featuredMid: POOL.featuredMid, high: POOL.high, mid: POOL.mid, common: POOL.common },
        newGachaAccount(),
        Rng.fromSeed('x'),
        1,
      ),
    ).toThrow();
  });
});

describe('copies', () => {
  const catalog = {
    'mei.lantern': { kind: 'variant' as const, rank: 'high' as const, maxSteps: 2 },
    'bao.a': { kind: 'variant' as const, rank: 'mid' as const, maxSteps: 1 },
    bandit: { kind: 'variant' as const, rank: 'common' as const, maxSteps: 0 },
  };

  it('1re copie = obtenu, puis forme +1, puis éclats au-delà du maximum', () => {
    const r = applyCopies(
      {},
      [
        'mei.lantern',
        'mei.lantern',
        'mei.lantern',
        'mei.lantern',
        'bao.a',
        'bao.a',
        'bao.a',
        'bandit',
      ],
      catalog,
    );
    expect(r.collection).toEqual({ 'mei.lantern': 2, 'bao.a': 1, bandit: 0 });
    expect(r.outcomes.map((o) => [o.step, o.shards])).toEqual([
      [0, 0],
      [1, 10],
      [2, 10],
      [null, 40],
      [0, 0],
      [1, 2],
      [null, 8],
      [0, 0],
    ]);
    expect(r.shards).toBe(70);
    expect(() => applyCopies({}, ['inconnu'], catalog)).toThrow();
  });
});
