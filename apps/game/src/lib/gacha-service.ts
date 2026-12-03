import { bannerPool, type CatalogEntry } from '@inkbound/content-db';
import { BANNER_PRESETS, BannerRules, type ContentPack } from '@inkbound/content-schema';
import {
  Rng,
  applyCopies,
  newGachaAccount,
  pull as enginePull,
  type BannerPool,
  type GachaAccount,
} from '@inkbound/engine';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { SaveRepo } from './save-repo';

export interface Banner {
  id: string;
  key: string;
  type: BannerRules['type'];
  title: Record<string, string>;
  rules: BannerRules;
  pool: BannerPool;
  catalog: Record<string, CatalogEntry>;
  startsAt: string;
  endsAt: string | null;
}

export interface PullOutcome {
  item: string;
  rank: 'high' | 'mid' | 'common';
  featured: boolean;
  at: number;
  welcome: boolean;
  lost: boolean;
  /** Nouvelle étape (forme − 1), null si déjà au maximum. */
  step: number | null;
  isNew: boolean;
  shards: number;
}

export interface GachaState {
  wallet: Record<string, number>;
  welcomeUsed: boolean;
  pity: Partial<Record<string, { sinceHigh: number; sinceMid: number; guaranteed: boolean }>>;
  collection: Record<string, number>;
}

export interface ShopItem {
  id: string;
  kind: 'currency' | 'copy';
  itemKey: string;
  amount: number;
  priceCurrency: string;
  price: number;
  perUserLimit: number | null;
  bought: number;
  catalog: CatalogEntry | null;
}

/** Erreurs connues du serveur, traduites par l'écran. */
export type GachaErrorCode =
  'insufficient_funds' | 'banner_closed' | 'limit' | 'maxed' | 'unavailable' | 'network';
export class GachaError extends Error {
  constructor(
    public code: GachaErrorCode,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Le gacha côté jeu. `server` : Supabase fait foi (comptes connectés). `local` : mode essai hors ligne,
 * mêmes règles (moteur partagé), portefeuille et collection gardés sur l'appareil.
 */
export interface GachaService {
  readonly mode: 'server' | 'local';
  banners(): Promise<Banner[]>;
  state(): Promise<GachaState>;
  pull(bannerId: string, count: 1 | 10): Promise<{ results: PullOutcome[]; state: GachaState }>;
  shop(): Promise<ShopItem[]>;
  buy(itemId: string, qty: number): Promise<GachaState>;
  /** Derniers tirages du joueur, du plus récent au plus ancien. */
  history(limit?: number): Promise<HistoryEntry[]>;
}

export interface HistoryEntry extends PullOutcome {
  bannerId: string;
  at: number;
  time: string;
}

function newKey(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function toError(e: { message: string; hint?: string } | null): GachaError | null {
  if (!e) return null;
  const known: GachaErrorCode[] = [
    'insufficient_funds',
    'banner_closed',
    'limit',
    'maxed',
    'unavailable',
  ];
  const code =
    known.find((k) => e.hint === k) ?? (/fetch|network/i.test(e.message) ? 'network' : null);
  return new GachaError(code ?? 'network', e.message);
}

// ─────────────────────────────── Serveur (Supabase) ───────────────────────────────

export function serverGacha(c: SupabaseClient, packSlug: string): GachaService {
  const g = c.schema('gacha');
  const ec = c.schema('economy');
  let collection: Record<string, number> = {};
  const norm = (s: Record<string, unknown>): GachaState => {
    collection = (s.collection as Record<string, number> | undefined) ?? collection;
    return {
      wallet: (s.wallet as Record<string, number>) ?? {},
      welcomeUsed: Boolean(s.welcomeUsed),
      pity: (s.pity as GachaState['pity']) ?? {},
      collection,
    };
  };
  return {
    mode: 'server',
    async banners() {
      const { data, error } = await g
        .from('banners')
        .select('id, key, type, title, rules, pool, catalog, starts_at, ends_at')
        .eq('pack_slug', packSlug)
        .order('starts_at');
      const err = toError(error);
      if (err) throw err;
      return (data ?? []).map((b) => ({
        id: b.id as string,
        key: b.key as string,
        type: b.type as Banner['type'],
        title: b.title as Record<string, string>,
        rules: BannerRules.parse(b.rules),
        pool: b.pool as BannerPool,
        catalog: b.catalog as Record<string, CatalogEntry>,
        startsAt: b.starts_at as string,
        endsAt: b.ends_at as string | null,
      }));
    },
    async state() {
      const { data, error } = await g.rpc('my_state', { p_pack: packSlug });
      const err = toError(error);
      if (err) throw err;
      return norm(data as Record<string, unknown>);
    },
    async pull(bannerId, count) {
      const { data, error } = await g.rpc('pull', {
        p_banner: bannerId,
        p_count: count,
        p_key: newKey(),
      });
      const err = toError(error);
      if (err) throw err;
      const d = data as {
        results: PullOutcome[];
        wallet: Record<string, number>;
        pity: unknown;
        welcomeUsed: boolean;
      };
      for (const r of d.results) collection[r.item] = r.step ?? collection[r.item] ?? 0;
      // La pity renvoyée est celle du groupe de la bannière ; on relit l'état complet ensuite.
      const s = await this.state();
      return { results: d.results, state: s };
    },
    async shop() {
      const [{ data, error }, mine] = await Promise.all([
        ec.from('shop_items').select('*').eq('pack_slug', packSlug).order('ord'),
        ec.from('purchases').select('shop_item, qty'),
      ]);
      const err = toError(error);
      if (err) throw err;
      const bought = new Map<string, number>();
      for (const p of (mine.data ?? []) as { shop_item: string; qty: number }[])
        bought.set(p.shop_item, (bought.get(p.shop_item) ?? 0) + p.qty);
      return (data ?? []).map((i) => ({
        id: i.id as string,
        kind: i.kind as ShopItem['kind'],
        itemKey: i.item_key as string,
        amount: i.amount as number,
        priceCurrency: i.price_currency as string,
        price: i.price as number,
        perUserLimit: i.per_user_limit as number | null,
        bought: bought.get(i.id as string) ?? 0,
        catalog: (i.catalog as CatalogEntry | null) ?? null,
      }));
    },
    async buy(itemId, qty) {
      const { error } = await ec.rpc('buy', { p_item: itemId, p_qty: qty, p_key: newKey() });
      const err = toError(error);
      if (err) throw err;
      return this.state();
    },
    async history(limit = 50) {
      const { data, error } = await g
        .from('pulls')
        .select('banner_id, item_key, rank, featured, at, welcome, lost, step, shards, created_at')
        .order('id', { ascending: false })
        .limit(limit);
      const err = toError(error);
      if (err) throw err;
      return (data ?? []).map((r) => ({
        bannerId: r.banner_id as string,
        item: r.item_key as string,
        rank: r.rank as PullOutcome['rank'],
        featured: r.featured as boolean,
        at: r.at as number,
        welcome: r.welcome as boolean,
        lost: r.lost as boolean,
        step: r.step as number | null,
        isNew: false,
        shards: r.shards as number,
        time: r.created_at as string,
      }));
    },
  };
}

// ─────────────────────────────── Mode essai (hors ligne) ───────────────────────────────

const LOCAL_KEY = 'inkbound.gacha.local';
interface LocalSave {
  v: 1;
  wallet: Record<string, number>;
  account: GachaAccount;
  collection: Record<string, number>;
  bought: Record<string, number>;
  history?: HistoryEntry[];
  seed: string;
  rng: string;
}

/** Bannières de démonstration : les mêmes que le seed du serveur (tools/db/gen-seed.ts). */
export function localBanners(pack: ContentPack, now = new Date()): Banner[] {
  const day = 86_400_000;
  const specs = [
    {
      id: 'local-limited',
      key: 'lanterns_2026',
      title: { fr: 'Nuit des lanternes', en: 'Night of Lanterns' },
      spec: {
        type: 'char_limited' as const,
        featuredHigh: 'mei.lantern_festival',
        featuredMid: ['zhu.merchant', 'xiao_long.rival', 'mist_fox.spirit'],
      },
      ends: new Date(now.getTime() + 21 * day).toISOString(),
    },
    {
      id: 'local-standard',
      key: 'standard',
      title: { fr: 'Appel du village', en: 'Call of the Village' },
      spec: { type: 'standard' as const, limitedOnly: ['mei.lantern_festival'] },
      ends: null,
    },
  ];
  return specs
    .filter(
      (s) =>
        pack.characters.some((c) => c.variants.some((v) => v.key === s.spec.featuredHigh)) ||
        s.spec.type === 'standard',
    )
    .map((s) => {
      const { pool, catalog } = bannerPool(pack, s.spec);
      return {
        id: s.id,
        key: s.key,
        type: s.spec.type,
        title: s.title,
        rules: BannerRules.parse(BANNER_PRESETS[s.spec.type]),
        pool,
        catalog,
        startsAt: new Date(now.getTime() - day).toISOString(),
        endsAt: s.ends,
      };
    });
}

export function localGacha(pack: ContentPack, repo: SaveRepo): GachaService {
  const cur = (role: string) => pack.currencies.find((c) => c.role === role)?.key ?? role;
  const banners = localBanners(pack);
  const catalog = Object.assign({}, ...banners.map((b) => b.catalog)) as Record<
    string,
    CatalogEntry
  >;
  const shopItems: Omit<ShopItem, 'bought'>[] = [
    {
      id: 'l-ticket',
      kind: 'currency',
      itemKey: cur('pull_ticket_limited'),
      amount: 1,
      priceCurrency: cur('premium'),
      price: 160,
      perUserLimit: null,
      catalog: null,
    },
    {
      id: 's-ticket',
      kind: 'currency',
      itemKey: cur('pull_ticket_standard'),
      amount: 1,
      priceCurrency: cur('premium'),
      price: 160,
      perUserLimit: null,
      catalog: null,
    },
    {
      id: 'l-ticket-shards',
      kind: 'currency',
      itemKey: cur('pull_ticket_limited'),
      amount: 1,
      priceCurrency: cur('exchange'),
      price: 80,
      perUserLimit: 5,
      catalog: null,
    },
    ...['master_hu.hermit', 'zhu.merchant', 'giant_panda.grove']
      .filter((k) => catalog[k])
      .map((k) => ({
        id: `copy-${k}`,
        kind: 'copy' as const,
        itemKey: k,
        amount: 1,
        priceCurrency: cur('exchange'),
        price: catalog[k]!.rank === 'high' ? 160 : 40,
        perUserLimit: catalog[k]!.rank === 'high' ? 1 : 5,
        catalog: catalog[k]!,
      })),
  ];
  const mcBase = pack.characters.find((c) => c.category === 'mc')?.variants[0]?.key;

  async function load(): Promise<LocalSave> {
    const raw = await repo.get(LOCAL_KEY);
    if (raw) {
      try {
        return JSON.parse(raw) as LocalSave;
      } catch {
        /* sauvegarde illisible : on repart du bundle de bienvenue */
      }
    }
    const seed = newKey();
    const fresh: LocalSave = {
      v: 1,
      wallet: {
        [cur('premium')]: 1600,
        [cur('pull_ticket_limited')]: 10,
        [cur('pull_ticket_standard')]: 10,
        [cur('soft')]: 5000,
      },
      account: newGachaAccount(),
      collection: mcBase ? { [mcBase]: 0 } : {},
      bought: {},
      seed,
      rng: JSON.stringify(Rng.fromSeed(seed).getState()),
    };
    // Gardé tout de suite : la graine et le bundle ne changent plus d'une visite à l'autre.
    await repo.set(LOCAL_KEY, JSON.stringify(fresh));
    return fresh;
  }
  const save = (s: LocalSave) => repo.set(LOCAL_KEY, JSON.stringify(s));
  const view = (s: LocalSave): GachaState => ({
    wallet: { ...s.wallet },
    welcomeUsed: s.account.welcomeUsed,
    pity: { ...s.account.pity },
    collection: { ...s.collection },
  });
  const spend = (s: LocalSave, currency: string, n: number) => {
    if ((s.wallet[currency] ?? 0) < n)
      throw new GachaError('insufficient_funds', `solde insuffisant : ${currency}`);
    s.wallet[currency] = (s.wallet[currency] ?? 0) - n;
  };

  return {
    mode: 'local',
    banners: async () => banners,
    state: async () => view(await load()),
    async pull(bannerId, count) {
      const b = banners.find((x) => x.id === bannerId);
      if (!b) throw new GachaError('banner_closed', 'bannière inconnue');
      const s = await load();
      spend(s, cur(b.rules.costCurrencyRole), count);
      const rng = Rng.fromState(JSON.parse(s.rng));
      const r = enginePull(b.rules, b.pool, s.account, rng, count);
      const copies = applyCopies(
        s.collection,
        r.results.map((x) => x.item),
        b.catalog,
      );
      s.account = r.account;
      s.collection = copies.collection;
      s.rng = JSON.stringify(rng.getState());
      if (copies.shards)
        s.wallet[cur('exchange')] = (s.wallet[cur('exchange')] ?? 0) + copies.shards;
      const results: PullOutcome[] = r.results.map((x, i) => ({
        item: x.item,
        rank: x.rank,
        featured: x.featured,
        at: x.at,
        welcome: Boolean(x.welcome),
        lost: Boolean(x.lost),
        step: copies.outcomes[i]!.step,
        isNew: copies.outcomes[i]!.isNew,
        shards: copies.outcomes[i]!.shards,
      }));
      const time = new Date().toISOString();
      s.history = [
        ...results.map((x) => ({ ...x, bannerId, time })).reverse(),
        ...(s.history ?? []),
      ].slice(0, 100);
      await save(s);
      return { results, state: view(s) };
    },
    async history(limit = 50) {
      return ((await load()).history ?? []).slice(0, limit);
    },
    async shop() {
      const s = await load();
      return shopItems.map((i) => ({ ...i, bought: s.bought[i.id] ?? 0 }));
    },
    async buy(itemId, qty) {
      const it = shopItems.find((i) => i.id === itemId);
      if (!it) throw new GachaError('unavailable', 'article indisponible');
      const s = await load();
      const bought = s.bought[it.id] ?? 0;
      if (it.perUserLimit !== null && bought + qty > it.perUserLimit)
        throw new GachaError('limit', 'limite d’achat');
      if (it.kind === 'copy') {
        const step = s.collection[it.itemKey];
        if (step !== undefined && step + qty > it.catalog!.maxSteps)
          throw new GachaError('maxed', 'déjà au maximum');
      }
      spend(s, it.priceCurrency, it.price * qty);
      if (it.kind === 'currency')
        s.wallet[it.itemKey] = (s.wallet[it.itemKey] ?? 0) + it.amount * qty;
      else
        for (let i = 0; i < qty; i++)
          s.collection[it.itemKey] =
            s.collection[it.itemKey] === undefined ? 0 : s.collection[it.itemKey]! + 1;
      s.bought[it.id] = bought + qty;
      await save(s);
      return view(s);
    },
  };
}
