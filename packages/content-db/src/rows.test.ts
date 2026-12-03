import { loadPackDir } from '@inkbound/pack-tools';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  assembleRows,
  bumpSemver,
  compareSemver,
  compileRows,
  missingTexts,
  rowsToSql,
  splitPack,
} from './index.js';
import { starMapping, tierWarnings } from './stars.js';

const { pack, i18n } = loadPackDir(resolve(process.cwd(), '../../content/demo-bamboo-village'));

describe('pack ↔ lignes de tables', () => {
  it('découper puis réassembler redonne exactement le même pack', () => {
    const rows = splitPack(pack, i18n);
    expect(rows.characters.length).toBe(pack.characters.length);
    expect(rows.character_variants.length).toBe(
      pack.characters.reduce((n, c) => n + c.variants.length, 0),
    );
    const r = compileRows(rows);
    expect(r.errors).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.pack).toEqual(pack);
    expect(assembleRows(rows).i18n).toEqual(i18n);
  });

  it('une modification invalide est refusée avec un message lisible', () => {
    const rows = splitPack(pack, i18n);
    rows.power_tiers[1]!.data = { ...rows.power_tiers[1]!.data, star: 1, powerIndex: 0.5 };
    rows.characters = rows.characters.map((c) => ({
      ...c,
      data: { ...c.data, category: 'main' as const },
    }));
    const r = compileRows(rows);
    expect(r.ok).toBe(false);
    const msgs = r.errors.map((e) => e.message).join('\n');
    expect(msgs).toContain('exactement 1 MC');
    expect(msgs).toContain('powerIndex');
  });

  it('un texte manquant dans la langue par défaut bloque, ailleurs il prévient', () => {
    const rows = splitPack(pack, i18n);
    const key = rows.stat_defs[0]!.data.label;
    rows.texts = rows.texts.filter((t) => !(t.key === key && t.locale === 'en'));
    let r = compileRows(rows);
    expect(r.ok).toBe(true);
    expect(r.warnings).toEqual([{ path: 'i18n.en', message: `texte manquant : ${key}` }]);
    rows.texts = rows.texts.filter((t) => t.key !== key);
    r = compileRows(rows);
    expect(r.ok).toBe(false);
    expect(missingTexts({ label: 'x' }, {}, ['fr'])).toHaveLength(1);
  });

  it('correspondance des paliers et des étoiles', () => {
    const m = starMapping(pack.power.tiers);
    expect(m).toHaveLength(10);
    expect(m.flatMap((s) => s.tiers)).toHaveLength(pack.power.tiers.length);
    expect(tierWarnings(pack.power.tiers)).toEqual([]);
    expect(
      tierWarnings([
        { key: 'a', label: 'a', ord: 0, star: 1, powerIndex: 1 },
        { key: 'b', label: 'b', ord: 1, star: 3, powerIndex: 1 },
      ]),
    ).toEqual(['aucun palier à ★2', 'b : indice de puissance pas croissant']);
  });

  it('SemVer et SQL de seed', () => {
    expect(bumpSemver('0.3.9', 'patch')).toBe('0.3.10');
    expect(bumpSemver('0.3.9', 'minor')).toBe('0.4.0');
    expect(bumpSemver('0.3.9', 'major')).toBe('1.0.0');
    expect(compareSemver('0.10.0', '0.9.9')).toBeGreaterThan(0);
    const sql = rowsToSql(
      pack.meta.slug,
      splitPack(pack, i18n),
      pack,
      '00000000-0000-4000-b000-000000000001',
    );
    expect(sql).toContain("insert into content.packs (slug, book) values ('demo_bamboo'");
    expect(sql).toContain("status = 'published'");
    expect(sql.match(/insert into content\.characters/g)).toHaveLength(1);
  });
});

describe('pool de bannière', () => {
  it('limitée de personnages : mis en avant à part, MC de base exclu', async () => {
    const { bannerPool, gachaCatalog } = await import('./gacha.js');
    const cat = gachaCatalog(pack);
    expect(cat['mei.village']).toBeUndefined();
    expect(cat['mei.lantern_festival']).toEqual({
      kind: 'variant',
      rank: 'high',
      maxSteps: 3,
      star: 2,
    });
    const b = bannerPool(pack, {
      type: 'char_limited',
      featuredHigh: 'mei.lantern_festival',
      featuredMid: ['zhu.merchant'],
    });
    expect(b.problems).toEqual([]);
    expect(b.pool.high).not.toContain('mei.lantern_festival');
    expect(b.pool.high).toContain('master_hu.hermit');
    expect(b.pool.mid).not.toContain('zhu.merchant');
    expect(Object.keys(b.catalog)).toContain('granny_su.tea_house');
    expect(
      bannerPool(pack, { type: 'char_limited', featuredHigh: 'zhu.merchant' }).problems[0],
    ).toContain('pas un haut rang');
    expect(bannerPool(pack, { type: 'char_limited' }).problems[0]).toContain('mis en avant');
  });
});
