import { bannerPool, type CatalogEntry } from '@inkbound/content-db';
import { BANNER_PRESETS, BannerRules, type ContentPack } from '@inkbound/content-schema';
import { Rng, newGachaAccount, pullOnce, type BannerPool } from '@inkbound/engine';
import type { SupabaseClient } from '@supabase/supabase-js';

export type BannerType = BannerRules['type'];

export interface BannerDraft {
  id?: string;
  key: string;
  type: BannerType;
  title: { fr: string; en: string };
  featuredHigh?: string;
  featuredMid: string[];
  startsAt: string; // ISO
  endsAt: string | null;
  rerunOf?: string | null;
}

export interface BannerRow extends BannerDraft {
  id: string;
  rules: BannerRules;
  pool: BannerPool;
  catalog: Record<string, CatalogEntry>;
}

/** Bannière complète (règles + pool + catalogue) à partir du brouillon de l'admin. */
export function buildBanner(
  pack: ContentPack,
  d: BannerDraft,
): { row?: Omit<BannerRow, 'id'>; problems: string[] } {
  const problems: string[] = [];
  if (!/^[a-z][a-z0-9_.]*$/.test(d.key))
    problems.push('clé invalide (minuscules, chiffres, « _ » et « . »)');
  if (!d.title.fr.trim()) problems.push('titre français manquant');
  if (d.endsAt && new Date(d.endsAt) <= new Date(d.startsAt))
    problems.push('la fin doit suivre le début');
  const limited = d.type === 'char_limited' || d.type === 'artifact_limited';
  if (limited && !d.endsAt) problems.push('une bannière limitée a une date de fin');
  const spec = {
    type: d.type,
    ...(d.featuredHigh ? { featuredHigh: d.featuredHigh } : {}),
    featuredMid: d.featuredMid,
    limitedOnly: limitedVariants(pack),
  };
  const { pool, catalog, problems: p2 } = bannerPool(pack, spec);
  problems.push(...p2);
  if (problems.length) return { problems };
  const rules = BannerRules.parse(BANNER_PRESETS[d.type]);
  return { row: { ...d, featuredMid: d.featuredMid, rules, pool, catalog }, problems };
}

/**
 * Variantes « limitées » : les hauts rangs non-MC qui ont une forme de base > 1★ ou qui sont
 * des alts (2e variante et suivantes). Elles ne tombent pas dans la bannière permanente.
 */
export function limitedVariants(pack: ContentPack): string[] {
  return pack.characters.flatMap((c) =>
    c.variants
      .filter((v, i) => v.isGacha && v.pullClass === 'high' && (i > 0 || c.category === 'mc'))
      .map((v) => v.key),
  );
}

/** Ce que l'admin peut mettre en avant, et l'état de chacun (§3.6 : jamais sortis, sortis, rerun). */
export function roster(
  pack: ContentPack,
  banners: readonly BannerRow[],
  now = new Date(),
): {
  key: string;
  status: 'never' | 'released' | 'rerun_ready';
  lastEnd: string | null;
  runs: number;
}[] {
  const highs = pack.characters.flatMap((c) =>
    c.variants.filter((v) => v.isGacha && v.pullClass === 'high').map((v) => v.key),
  );
  const highArtifacts = pack.artifacts.filter((a) => a.pullClass === 'high').map((a) => a.key);
  return [...highs, ...highArtifacts].map((key) => {
    const runs = banners.filter((b) => b.featuredHigh === key);
    const lastEnd =
      runs
        .map((b) => b.endsAt)
        .filter(Boolean)
        .sort()
        .pop() ?? null;
    // Pas de rerun avant 2 cycles de 3 semaines après la dernière sortie.
    const ready =
      lastEnd !== null && now.getTime() - new Date(lastEnd).getTime() >= 42 * 86_400_000;
    return {
      key,
      status: runs.length === 0 ? 'never' : ready ? 'rerun_ready' : 'released',
      lastEnd,
      runs: runs.length,
    };
  });
}

/**
 * Propose les prochains cycles (3 semaines, pattern par défaut §3.6) : d'abord les personnages jamais
 * sortis, puis les reruns prêts. Les rangs moyens mis en avant tournent dans le pool.
 */
export function proposeSchedule(
  pack: ContentPack,
  banners: readonly BannerRow[],
  cycles: number,
  from = new Date(),
): BannerDraft[] {
  const r = roster(pack, banners, from);
  const chars = new Set(pack.characters.flatMap((c) => c.variants.map((v) => v.key)));
  const queue = [
    ...r.filter((x) => x.status === 'never'),
    ...r.filter((x) => x.status === 'rerun_ready'),
  ].filter((x) => chars.has(x.key));
  const mids = pack.characters.flatMap((c) =>
    c.variants.filter((v) => v.isGacha && v.pullClass === 'mid').map((v) => v.key),
  );
  const lastEnd = banners
    .filter((b) => b.type === 'char_limited' && b.endsAt)
    .map((b) => new Date(b.endsAt!))
    .sort((a, b) => b.getTime() - a.getTime())[0];
  let start = lastEnd && lastEnd > from ? lastEnd : from;
  const out: BannerDraft[] = [];
  for (let i = 0; i < Math.min(cycles, queue.length); i++) {
    const end = new Date(start.getTime() + 21 * 86_400_000);
    const featuredMid = Array.from(
      { length: Math.min(3, mids.length) },
      (_, k) => mids[(i * 3 + k) % mids.length]!,
    );
    const key = queue[i]!.key.replace(/[^a-z0-9_]/g, '_');
    out.push({
      key: `${key}_${start.toISOString().slice(0, 10).replace(/-/g, '')}`,
      type: 'char_limited',
      title: { fr: '', en: '' },
      featuredHigh: queue[i]!.key,
      featuredMid: [...new Set(featuredMid)],
      startsAt: start.toISOString(),
      endsAt: end.toISOString(),
      rerunOf: null,
    });
    start = end;
  }
  return out;
}

/** Simulateur (§3.6) : combien de tirages pour obtenir le mis en avant (ou un haut rang). */
export function simulate(
  rules: BannerRules,
  pool: BannerPool,
  runs = 20_000,
  seed = 'admin-sim',
  welcomeUsed = true,
): { mean: number; median: number; p90: number; max: number; histogram: number[] } {
  const rng = Rng.fromSeed(seed);
  const target = pool.featuredHigh;
  const counts: number[] = [];
  for (let r = 0; r < runs; r++) {
    let acc = { ...newGachaAccount(), welcomeUsed };
    let n = 0;
    for (;;) {
      n++;
      const x = pullOnce(rules, pool, acc, rng);
      acc = x.account;
      if (x.result.rank === 'high' && (!target || x.result.item === target)) break;
    }
    counts.push(n);
  }
  counts.sort((a, b) => a - b);
  const bucket = 10;
  const histogram: number[] = [];
  for (const c of counts)
    histogram[Math.floor((c - 1) / bucket)] = (histogram[Math.floor((c - 1) / bucket)] ?? 0) + 1;
  return {
    mean: counts.reduce((a, b) => a + b, 0) / runs,
    median: counts[Math.floor(runs / 2)]!,
    p90: counts[Math.floor(runs * 0.9)]!,
    max: counts[runs - 1]!,
    histogram: Array.from(histogram, (v) => v ?? 0),
  };
}

// ─────────────────────────────── Accès aux données ───────────────────────────────

export interface BannerRepo {
  pack(slug: string): Promise<ContentPack>;
  list(slug: string): Promise<BannerRow[]>;
  save(slug: string, b: Omit<BannerRow, 'id'> & { id?: string }): Promise<string>;
  remove(id: string): Promise<void>;
}

const fromDb = (r: Record<string, unknown>): BannerRow => {
  const pool = r.pool as BannerPool;
  return {
    id: r.id as string,
    key: r.key as string,
    type: r.type as BannerType,
    title: { fr: '', en: '', ...(r.title as object) },
    ...(pool.featuredHigh ? { featuredHigh: pool.featuredHigh } : {}),
    featuredMid: pool.featuredMid ?? [],
    startsAt: r.starts_at as string,
    endsAt: (r.ends_at as string | null) ?? null,
    rerunOf: (r.rerun_of as string | null) ?? null,
    rules: BannerRules.parse(r.rules),
    pool,
    catalog: r.catalog as Record<string, CatalogEntry>,
  };
};

export function supabaseBanners(c: SupabaseClient): BannerRepo {
  return {
    async pack(slug) {
      const { data, error } = await c.schema('content').rpc('published_pack', { p_slug: slug });
      if (error) throw new Error(error.message);
      if (!data) throw new Error('aucune version publiée');
      const { ContentPack } = await import('@inkbound/content-schema');
      return ContentPack.parse(data);
    },
    async list(slug) {
      const { data, error } = await c
        .schema('gacha')
        .from('banners')
        .select('*')
        .eq('pack_slug', slug)
        .order('starts_at');
      if (error) throw new Error(error.message);
      return (data ?? []).map(fromDb);
    },
    async save(slug, b) {
      const row = {
        ...(b.id ? { id: b.id } : {}),
        pack_slug: slug,
        key: b.key,
        type: b.type,
        title: b.title,
        rules: b.rules,
        pool: b.pool,
        catalog: b.catalog,
        starts_at: b.startsAt,
        ends_at: b.endsAt,
        rerun_of: b.rerunOf ?? null,
      };
      const { data, error } = await c
        .schema('gacha')
        .from('banners')
        .upsert(row)
        .select('id')
        .single();
      if (error) throw new Error(error.message);
      return (data as { id: string }).id;
    },
    async remove(id) {
      const { error } = await c.schema('gacha').from('banners').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },
  };
}

/** Mode démo : en mémoire, les deux bannières du seed. */
export function memoryBanners(pack: ContentPack, now = new Date()): BannerRepo {
  const day = 86_400_000;
  const rows: BannerRow[] = [];
  const seed: BannerDraft[] = [
    {
      key: 'lanterns_2026',
      type: 'char_limited',
      title: { fr: 'Nuit des lanternes', en: 'Night of Lanterns' },
      featuredHigh: 'mei.lantern_festival',
      featuredMid: ['zhu.merchant', 'xiao_long.rival', 'mist_fox.spirit'],
      startsAt: new Date(now.getTime() - day).toISOString(),
      endsAt: new Date(now.getTime() + 20 * day).toISOString(),
    },
    {
      key: 'standard',
      type: 'standard',
      title: { fr: 'Appel du village', en: 'Call of the Village' },
      featuredMid: [],
      startsAt: new Date(now.getTime() - 30 * day).toISOString(),
      endsAt: null,
    },
  ];
  let n = 0;
  for (const d of seed) {
    const r = buildBanner(pack, d);
    if (r.row) rows.push({ ...r.row, id: `b${++n}` });
  }
  return {
    pack: async () => pack,
    list: async () => [...rows].sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    async save(_slug, b) {
      if (rows.some((x) => x.key === b.key && x.id !== b.id))
        throw new Error(`clé déjà utilisée : ${b.key}`);
      const id = b.id ?? `b${++n}`;
      const i = rows.findIndex((x) => x.id === id);
      const row = { ...b, id } as BannerRow;
      if (i >= 0) rows.splice(i, 1, row);
      else rows.push(row);
      return id;
    },
    async remove(id) {
      const i = rows.findIndex((x) => x.id === id);
      if (i >= 0) rows.splice(i, 1);
    },
  };
}
