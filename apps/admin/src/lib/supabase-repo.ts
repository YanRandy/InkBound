import type { PackRows } from '@inkbound/content-db';
import type { SupabaseClient } from '@supabase/supabase-js';
import { rowKey, type ContentRepo, type PackInfo, type RowTable } from './repo';

const TABLES: RowTable[] = [
  'power_tiers',
  'stat_defs',
  'currency_defs',
  'flag_defs',
  'characters',
  'character_variants',
  'artifacts',
  'skills',
  'items',
  'texts',
];

function check<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

/** Contenu dans Supabase (schéma `content`, droits vérifiés par RLS et par les RPC). */
export function supabaseRepo(c: SupabaseClient): ContentRepo {
  const db = c.schema('content');
  return {
    mode: 'supabase',
    async listPacks() {
      const packs = check(await db.from('packs').select('id, slug, book').order('slug')) as {
        id: string;
        slug: string;
        book: string | null;
      }[];
      const vs = check(
        await db
          .from('pack_versions')
          .select('id, pack_id, semver, status, notes, published_at, updated_at'),
      ) as {
        id: string;
        pack_id: string;
        semver: string;
        status: 'draft' | 'published' | 'archived';
        notes: string;
        published_at: string | null;
        updated_at: string;
      }[];
      return packs.map<PackInfo>((p) => ({
        slug: p.slug,
        book: p.book,
        versions: vs
          .filter((v) => v.pack_id === p.id)
          .map((v) => ({
            id: v.id,
            semver: v.semver,
            status: v.status,
            notes: v.notes,
            publishedAt: v.published_at,
            updatedAt: v.updated_at,
          }))
          .sort((a, b) => b.semver.localeCompare(a.semver, undefined, { numeric: true })),
      }));
    },
    async loadRows(versionId) {
      const meta = check(
        await db.from('pack_versions').select('meta').eq('id', versionId).single(),
      ) as { meta: PackRows['meta'] };
      const parts = await Promise.all(
        TABLES.map(async (t) => {
          // Les textes peuvent dépasser la limite par page : on lit par tranches.
          const all: Record<string, unknown>[] = [];
          for (let from = 0; ; from += 1000) {
            const page = check(
              await db
                .from(t)
                .select('*')
                .eq('pack_version_id', versionId)
                .range(from, from + 999),
            ) as Record<string, unknown>[];
            all.push(
              ...page.map((r) => {
                const { pack_version_id: _, ...rest } = r;
                void _;
                return rest;
              }),
            );
            if (page.length < 1000) break;
          }
          return [t, all] as const;
        }),
      );
      return { meta: meta.meta, ...Object.fromEntries(parts) } as unknown as PackRows;
    },
    async createDraft(slug) {
      return check(await c.schema('content').rpc('create_draft', { p_pack_slug: slug })) as string;
    },
    async upsert(versionId, table, row) {
      check(await db.from(table).upsert({ ...row, pack_version_id: versionId }));
    },
    async remove(versionId, table, key) {
      check(
        await db
          .from(table)
          .delete()
          .match({ ...rowKey(table, key), pack_version_id: versionId }),
      );
    },
    async updateMeta(versionId, meta) {
      check(await db.from('pack_versions').update({ meta }).eq('id', versionId));
    },
    async publish(versionId, semver, compiled, notes) {
      check(
        await c.schema('content').rpc('publish_version', {
          p_version_id: versionId,
          p_semver: semver,
          p_compiled: compiled,
          p_notes: notes,
        }),
      );
    },
  };
}
