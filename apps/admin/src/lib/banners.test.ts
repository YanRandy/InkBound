import { loadPackDir } from '@inkbound/pack-tools';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildBanner,
  memoryBanners,
  proposeSchedule,
  roster,
  simulate,
  type BannerDraft,
} from './banners';

const { pack } = loadPackDir(resolve(process.cwd(), '../../content/demo-bamboo-village'));
const DAY = 86_400_000;
const now = new Date('2026-12-04T00:00:00Z');

const draft = (over: Partial<BannerDraft> = {}): BannerDraft => ({
  key: 'test_banner',
  type: 'char_limited',
  title: { fr: 'Test', en: 'Test' },
  featuredHigh: 'mei.lantern_festival',
  featuredMid: ['zhu.merchant'],
  startsAt: now.toISOString(),
  endsAt: new Date(now.getTime() + 21 * DAY).toISOString(),
  ...over,
});

describe('bannières (admin)', () => {
  it('construit une bannière limitée valide', () => {
    const r = buildBanner(pack, draft());
    expect(r.problems).toEqual([]);
    expect(r.row!.pool.featuredHigh).toBe('mei.lantern_festival');
    expect(r.row!.rules.type).toBe('char_limited');
    expect(r.row!.catalog['mei.lantern_festival']).toBeDefined();
  });

  it('refuse les brouillons incohérents', () => {
    expect(buildBanner(pack, draft({ key: 'Bad Key' })).problems.join()).toMatch(/clé invalide/);
    expect(buildBanner(pack, draft({ endsAt: null })).problems.join()).toMatch(/date de fin/);
    expect(buildBanner(pack, draft({ endsAt: now.toISOString() })).problems.join()).toMatch(
      /suivre le début/,
    );
    expect(
      buildBanner(pack, draft({ featuredHigh: 'mei.village' })).problems.length,
    ).toBeGreaterThan(0);
  });

  it('la bannière permanente exclut les variantes limitées', () => {
    const r = buildBanner(
      pack,
      draft({ type: 'standard', featuredHigh: undefined, featuredMid: [], endsAt: null }),
    );
    expect(r.problems).toEqual([]);
    expect(r.row!.pool.high).not.toContain('mei.lantern_festival');
  });

  it('roster et planning proposent les jamais-sortis d’abord, sans chevauchement', async () => {
    const repo = memoryBanners(pack, now);
    const list = await repo.list(pack.meta.slug);
    const r = roster(pack, list, now);
    expect(r.find((x) => x.key === 'mei.lantern_festival')!.status).toBe('released');
    const plan = proposeSchedule(pack, list, 3, now);
    expect(plan.every((p) => p.featuredHigh !== 'mei.lantern_festival')).toBe(true);
    for (let i = 1; i < plan.length; i++) expect(plan[i]!.startsAt).toBe(plan[i - 1]!.endsAt);
    const cur = list.find((b) => b.type === 'char_limited')!;
    if (plan[0])
      expect(new Date(plan[0].startsAt).getTime()).toBeGreaterThanOrEqual(
        new Date(cur.endsAt!).getTime(),
      );
  });

  it('le simulateur respecte le pity dur (×2 avec le 50/50)', () => {
    const r = buildBanner(pack, draft()).row!;
    const s = simulate(r.rules, r.pool, 3000, 'test');
    expect(s.max).toBeLessThanOrEqual(r.rules.hardPity * 2);
    expect(s.mean).toBeGreaterThan(30);
    expect(s.mean).toBeLessThan(80);
    expect(s.histogram.reduce((a, b) => a + b, 0)).toBe(3000);
  });

  it('le dépôt mémoire refuse une clé en double', async () => {
    const repo = memoryBanners(pack, now);
    const r = buildBanner(
      pack,
      draft({
        key: 'standard',
        type: 'standard',
        featuredHigh: undefined,
        featuredMid: [],
        endsAt: null,
      }),
    ).row!;
    await expect(repo.save(pack.meta.slug, r)).rejects.toThrow(/déjà utilisée/);
  });
});
