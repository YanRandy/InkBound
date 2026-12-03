import type { BannerRules, BannerType } from '@inkbound/content-schema';
import type { Rng } from '../core/rng.js';

/**
 * Gacha pur et déterministe (docs/02-game-design.md §3).
 *
 * - Haut rang : `baseHigh`, +`softStep` par tirage à partir de `softStart`, certain à `hardPity`.
 * - Rang moyen (ou mieux) garanti tous les `midPity` tirages.
 * - Limitées : bonus de bienvenue (1er haut rang du compte sur une limitée = mis en avant),
 *   puis `featuredRate` (50/50 persos, 75/25 artefacts) et garantie après une perte.
 * - Un compteur par groupe de bannières (persos, artefacts, standard, débutant), conservé entre bannières.
 *
 * Le serveur (supabase/migrations/*_gacha.sql) applique exactement ces règles ; ce module sert au
 * simulateur de l'admin, au mode hors ligne et aux tests de propriété.
 */

export type PityGroup = 'character' | 'artifact' | 'standard' | 'beginner';
export type Rank = 'high' | 'mid' | 'common';

export interface PityState {
  /** Tirages depuis le dernier haut rang. */
  sinceHigh: number;
  /** Tirages depuis le dernier rang moyen ou haut. */
  sinceMid: number;
  /** Le prochain haut rang sera le mis en avant (perte au 50/50 précédent). */
  guaranteed: boolean;
}

export interface GachaAccount {
  pity: Record<PityGroup, PityState>;
  /** Bonus de bienvenue consommé (une fois par compte, toutes limitées confondues). */
  welcomeUsed: boolean;
}

export interface BannerPool {
  /** Le haut rang mis en avant (limitées). */
  featuredHigh?: string;
  /** Jusqu'à 3 rangs moyens mis en avant. */
  featuredMid: string[];
  /** Hauts rangs « standard » (perdus au 50/50, ou tout le pool d'une standard). */
  high: string[];
  mid: string[];
  common: string[];
}

export interface PullResult {
  item: string;
  rank: Rank;
  featured: boolean;
  /** Numéro du tirage dans la série du compteur (1 = juste après un haut rang). */
  at: number;
  /** Haut rang mis en avant obtenu grâce au bonus de bienvenue. */
  welcome?: true;
  /** Haut rang non mis en avant sur une limitée : le prochain est garanti. */
  lost?: true;
}

export const PITY_OF: Record<BannerType, PityGroup> = {
  char_limited: 'character',
  artifact_limited: 'artifact',
  standard: 'standard',
  beginner: 'beginner',
};

export function newGachaAccount(): GachaAccount {
  const z = (): PityState => ({ sinceHigh: 0, sinceMid: 0, guaranteed: false });
  return {
    pity: { character: z(), artifact: z(), standard: z(), beginner: z() },
    welcomeUsed: false,
  };
}

/** Chance de haut rang au n-ième tirage depuis le dernier (n ≥ 1). */
export function highChance(rules: BannerRules, n: number): number {
  if (n >= rules.hardPity) return 1;
  const soft = n >= rules.softStart ? (n - rules.softStart + 1) * rules.softStep : 0;
  return Math.min(1, rules.baseHigh + soft);
}

/**
 * Espérance exacte du nombre de tirages pour un haut rang, et taux consolidé (1 / espérance).
 * Affiché au joueur à côté des taux de base, comme l'exigent les stores.
 */
export function expectedPullsPerHigh(rules: BannerRules): { mean: number; consolidated: number } {
  let survive = 1;
  let mean = 0;
  for (let n = 1; n <= rules.hardPity; n++) {
    const p = highChance(rules, n);
    mean += n * survive * p;
    survive *= 1 - p;
  }
  return { mean, consolidated: 1 / mean };
}

function validatePool(rules: BannerRules, pool: BannerPool): void {
  const limited = rules.featuredRate !== null;
  if (limited && !pool.featuredHigh)
    throw new Error('bannière limitée sans haut rang mis en avant');
  if (pool.high.length === 0 && !pool.featuredHigh) throw new Error('aucun haut rang dans le pool');
  if (pool.mid.length === 0 && pool.featuredMid.length === 0)
    throw new Error('aucun rang moyen dans le pool');
  if (pool.common.length === 0) throw new Error('aucun commun dans le pool');
}

/** Un tirage. Ne modifie rien : renvoie le résultat et le nouvel état du compte. */
export function pullOnce(
  rules: BannerRules,
  pool: BannerPool,
  account: GachaAccount,
  rng: Rng,
): { result: PullResult; account: GachaAccount } {
  validatePool(rules, pool);
  const group = PITY_OF[rules.type];
  const cur = account.pity[group];
  const n = cur.sinceHigh + 1;
  const limited = rules.featuredRate !== null;
  let welcomeUsed = account.welcomeUsed;
  let next: PityState;
  let result: PullResult;

  if (rng.chance(highChance(rules, n))) {
    // ── Haut rang ──
    let featured: boolean;
    let welcome = false;
    let lost = false;
    let guaranteed = false;
    if (!limited) {
      featured = false;
    } else if (rules.welcomeGuaranteeEligible && !welcomeUsed) {
      featured = true;
      welcome = true;
      welcomeUsed = true;
    } else if (cur.guaranteed) {
      featured = true;
    } else {
      featured = rng.chance(rules.featuredRate!);
      lost = !featured;
      guaranteed = lost;
    }
    // Une limitée ne donne jamais son mis en avant hors haut rang mis en avant ; une perte pioche dans le standard.
    const item = featured
      ? pool.featuredHigh!
      : rng.pick(pool.high.length ? pool.high : [pool.featuredHigh!]);
    result = {
      item,
      rank: 'high',
      featured,
      at: n,
      ...(welcome ? { welcome: true } : {}),
      ...(lost ? { lost: true } : {}),
    };
    next = { sinceHigh: 0, sinceMid: 0, guaranteed };
  } else if (cur.sinceMid + 1 >= rules.midPity || rng.chance(rules.baseMid)) {
    // ── Rang moyen (garanti tous les midPity tirages) ──
    const featured = pool.featuredMid.length > 0 && (pool.mid.length === 0 || rng.chance(0.5));
    const item = rng.pick(featured ? pool.featuredMid : pool.mid);
    result = { item, rank: 'mid', featured, at: n };
    next = { ...cur, sinceHigh: n, sinceMid: 0 };
  } else {
    result = { item: rng.pick(pool.common), rank: 'common', featured: false, at: n };
    next = { ...cur, sinceHigh: n, sinceMid: cur.sinceMid + 1 };
  }

  return { result, account: { welcomeUsed, pity: { ...account.pity, [group]: next } } };
}

/** Série de tirages (x1, x10…). */
export function pull(
  rules: BannerRules,
  pool: BannerPool,
  account: GachaAccount,
  rng: Rng,
  count: number,
): { results: PullResult[]; account: GachaAccount } {
  if (!Number.isInteger(count) || count < 1 || count > 10)
    throw new Error('1 à 10 tirages à la fois');
  const results: PullResult[] = [];
  let acc = account;
  for (let i = 0; i < count; i++) {
    const r = pullOnce(rules, pool, acc, rng);
    results.push(r.result);
    acc = r.account;
  }
  return { results, account: acc };
}

// ─────────────────────────────── Copies → formes, doublons → éclats ───────────────────────────────

export interface CatalogItem {
  kind: 'variant' | 'artifact';
  rank: Rank;
  /** Nombre d'étapes au-delà de la 1re copie : formes − 1 (variante) ou 4 (limit break d'artefact). */
  maxSteps: number;
}

/** Collection : étape actuelle par objet (0 = première copie). */
export type Collection = Record<string, number>;

/** Éclats d'échange par copie (§3.5). */
export const SHARDS = {
  high: { step: 10, overflow: 40 },
  mid: { step: 2, overflow: 8 },
  common: { step: 0, overflow: 0 },
} as const;

export interface CopyOutcome {
  item: string;
  /** Nouvelle étape (forme − 1, ou limit break), ou null si l'objet était déjà au max. */
  step: number | null;
  isNew: boolean;
  shards: number;
}

/**
 * Applique des tirages à la collection : 1re copie = obtenu ; copies suivantes = forme +1 (ou LB +1)
 * et quelques éclats ; au-delà du maximum = davantage d'éclats.
 */
export function applyCopies(
  collection: Collection,
  items: readonly string[],
  catalog: Readonly<Record<string, CatalogItem>>,
): { collection: Collection; outcomes: CopyOutcome[]; shards: number } {
  const col: Collection = { ...collection };
  const outcomes: CopyOutcome[] = [];
  let total = 0;
  for (const item of items) {
    const c = catalog[item];
    if (!c) throw new Error(`objet inconnu du catalogue : ${item}`);
    const cur = col[item];
    let o: CopyOutcome;
    if (cur === undefined) {
      col[item] = 0;
      o = { item, step: 0, isNew: true, shards: 0 };
    } else if (cur < c.maxSteps) {
      col[item] = cur + 1;
      o = { item, step: cur + 1, isNew: false, shards: SHARDS[c.rank].step };
    } else {
      o = { item, step: null, isNew: false, shards: SHARDS[c.rank].overflow };
    }
    total += o.shards;
    outcomes.push(o);
  }
  return { collection: col, outcomes, shards: total };
}
