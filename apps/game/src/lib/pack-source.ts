import { ContentPack } from '@inkbound/content-schema';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { SaveRepo } from './save-repo';

export type I18n = Record<string, Record<string, string>>;
export interface LoadedPack {
  pack: ContentPack;
  i18n: I18n;
  /** D'où vient le pack : serveur (version publiée), cache local (dernière version reçue) ou app. */
  source: 'remote' | 'cache' | 'bundled';
}

/** Comparaison semver simple (`1.2.10` > `1.2.9`). */
export function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return (pa[i] ?? 0) - (pb[i] ?? 0);
  return 0;
}

/** Valide un pack compilé (`{ ...pack, i18n }`) reçu du serveur ou du cache. `null` s'il ne convient pas. */
export function parseCompiled(
  raw: unknown,
  slug: string,
): { pack: ContentPack; i18n: I18n } | null {
  if (!raw || typeof raw !== 'object') return null;
  const { i18n, ...rest } = raw as { i18n?: I18n };
  const r = ContentPack.safeParse(rest);
  if (!r.success || r.data.meta.slug !== slug) return null;
  return { pack: r.data, i18n: i18n && typeof i18n === 'object' ? i18n : {} };
}

const cacheKey = (slug: string) => `inkbound.pack.${slug}`;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    p.then(
      (v) => (clearTimeout(t), resolve(v)),
      (e) => (clearTimeout(t), reject(e)),
    );
  });
}

/**
 * Choisit le pack à jouer (docs/04 §6) : la dernière version publiée si le serveur répond vite,
 * sinon la dernière reçue (cache), sinon celle livrée avec l'app. On ne descend jamais sous
 * la version livrée : une app plus récente que le serveur garde son pack.
 */
export async function resolvePack(opts: {
  bundled: { pack: ContentPack; i18n: I18n };
  fetchRemote?: (slug: string) => Promise<unknown>;
  cache: SaveRepo;
  timeoutMs?: number;
}): Promise<LoadedPack> {
  const { bundled, cache } = opts;
  const slug = bundled.pack.meta.slug;
  const newer = (p: { pack: ContentPack }) =>
    compareSemver(p.pack.meta.version, bundled.pack.meta.version) > 0;

  if (opts.fetchRemote) {
    try {
      const remote = parseCompiled(
        await withTimeout(opts.fetchRemote(slug), opts.timeoutMs ?? 2500),
        slug,
      );
      if (remote) {
        await cache
          .set(cacheKey(slug), JSON.stringify({ ...remote.pack, i18n: remote.i18n }))
          .catch(() => {});
        if (newer(remote)) return { ...remote, source: 'remote' };
        return { ...bundled, source: 'bundled' };
      }
    } catch {
      // Hors ligne, serveur lent ou réponse invalide : on retombe sur le cache.
    }
  }
  try {
    const raw = await cache.get(cacheKey(slug));
    const cached = raw ? parseCompiled(JSON.parse(raw), slug) : null;
    if (cached && newer(cached)) return { ...cached, source: 'cache' };
  } catch {
    // Cache illisible : ignoré.
  }
  return { ...bundled, source: 'bundled' };
}

/** Lecture de `content.published_pack` (accessible sans compte). */
export function supabasePackFetcher(client: SupabaseClient): (slug: string) => Promise<unknown> {
  return async (slug) => {
    const { data, error } = await client.schema('content').rpc('published_pack', { p_slug: slug });
    if (error) throw new Error(error.message);
    return data;
  };
}
