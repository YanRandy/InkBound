import type { ContentPack, PullClass } from '@inkbound/content-schema';

export type Rank = 'high' | 'mid' | 'common';
const RANK: Record<PullClass, Rank> = { high: 'high', mid: 'mid', common: 'common' };

/** Ce qu'un tirage peut donner, avec le nombre d'étapes au-delà de la 1re copie. */
export interface CatalogEntry {
  kind: 'variant' | 'artifact';
  rank: Rank;
  maxSteps: number;
  star: number;
}

/** Tout ce qui est au gacha dans un pack (variantes `isGacha`, artefacts). */
export function gachaCatalog(pack: ContentPack): Record<string, CatalogEntry> {
  const out: Record<string, CatalogEntry> = {};
  for (const c of pack.characters)
    for (const v of c.variants)
      if (v.isGacha)
        out[v.key] = {
          kind: 'variant',
          rank: RANK[v.pullClass],
          maxSteps: v.forms.length - 1,
          star: v.baseStar,
        };
  for (const a of pack.artifacts)
    out[a.key] = { kind: 'artifact', rank: RANK[a.pullClass], maxSteps: 4, star: a.star };
  return out;
}

export interface BannerPoolSpec {
  type: 'char_limited' | 'artifact_limited' | 'standard' | 'beginner';
  featuredHigh?: string;
  featuredMid?: string[];
  /** Objets limités (exclus des pools standard). */
  limitedOnly?: string[];
}

/**
 * Pool d'une bannière : une limitée de personnages tire ses rangs moyens et communs parmi les
 * personnages, une limitée d'artefacts parmi les artefacts ; la standard prend tout le standard.
 * Les mis en avant ne sont pas dans le pool « perdu au 50/50 ».
 */
export function bannerPool(
  pack: ContentPack,
  spec: BannerPoolSpec,
): {
  pool: {
    featuredHigh?: string;
    featuredMid: string[];
    high: string[];
    mid: string[];
    common: string[];
  };
  catalog: Record<string, CatalogEntry>;
  problems: string[];
} {
  const all = gachaCatalog(pack);
  const featured = new Set(
    [spec.featuredHigh, ...(spec.featuredMid ?? [])].filter(Boolean) as string[],
  );
  const limitedOnly = new Set(spec.limitedOnly ?? []);
  const kind = spec.type === 'artifact_limited' ? 'artifact' : 'variant';
  const standard = Object.entries(all).filter(
    ([k, e]) =>
      !featured.has(k) &&
      !limitedOnly.has(k) &&
      (spec.type === 'standard' || spec.type === 'beginner' || e.kind === kind),
  );
  const keys = (r: Rank) => standard.filter(([, e]) => e.rank === r).map(([k]) => k);
  const pool = {
    ...(spec.featuredHigh ? { featuredHigh: spec.featuredHigh } : {}),
    featuredMid: spec.featuredMid ?? [],
    high: keys('high'),
    mid: keys('mid'),
    common: keys('common'),
  };
  const problems: string[] = [];
  const limited = spec.type === 'char_limited' || spec.type === 'artifact_limited';
  if (limited && !spec.featuredHigh)
    problems.push('une bannière limitée a besoin d’un haut rang mis en avant');
  if (spec.featuredHigh) {
    const e = all[spec.featuredHigh];
    if (!e) problems.push(`« ${spec.featuredHigh} » n’est pas au gacha`);
    else if (e.rank !== 'high') problems.push(`« ${spec.featuredHigh} » n’est pas un haut rang`);
    else if (e.kind !== kind)
      problems.push(
        `« ${spec.featuredHigh} » n’est pas un ${kind === 'variant' ? 'personnage' : 'artefact'}`,
      );
  }
  for (const m of spec.featuredMid ?? []) {
    const e = all[m];
    if (!e || e.rank !== 'mid') problems.push(`« ${m} » n’est pas un rang moyen au gacha`);
  }
  if ((spec.featuredMid?.length ?? 0) > 3) problems.push('3 rangs moyens mis en avant au plus');
  if (pool.high.length === 0 && !spec.featuredHigh) problems.push('aucun haut rang dans le pool');
  if (pool.mid.length + pool.featuredMid.length === 0)
    problems.push('aucun rang moyen dans le pool');
  if (pool.common.length === 0) problems.push('aucun commun dans le pool');
  const catalog = Object.fromEntries(
    [...new Set([...featured, ...pool.high, ...pool.mid, ...pool.common])]
      .filter((k) => all[k])
      .map((k) => [k, all[k]!]),
  );
  return { pool, catalog, problems };
}
