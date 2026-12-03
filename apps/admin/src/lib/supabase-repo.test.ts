import type { SupabaseClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { supabaseRepo } from './supabase-repo';

const sql = readFileSync(
  resolve(process.cwd(), '../../supabase/migrations/20261201120000_content.sql'),
  'utf8',
);
const sqlParams = (fn: string) =>
  [...new RegExp(`function content\\.${fn}\\(([^)]*)\\)`).exec(sql)![1]!.matchAll(/(p_[a-z_]+)/g)]
    .map((m) => m[1])
    .sort();

/** Client imité : enregistre schéma, table, opération et arguments. */
function fake() {
  const calls: { schema: string; op: string; target: string; args?: unknown }[] = [];
  const q = (schema: string, table: string) => {
    const b = {
      select: () => b,
      order: () => b,
      eq: () => b,
      range: () => Promise.resolve({ data: [], error: null }),
      single: () => Promise.resolve({ data: { meta: { slug: 'demo' } }, error: null }),
      upsert: (row: unknown) => (
        calls.push({ schema, op: 'upsert', target: table, args: row }),
        Promise.resolve({ data: null, error: null })
      ),
      delete: () => b,
      update: (row: unknown) => (calls.push({ schema, op: 'update', target: table, args: row }), b),
      match: (m: unknown) => (
        calls.push({ schema, op: 'delete', target: table, args: m }),
        Promise.resolve({ data: null, error: null })
      ),
      then: (res: (v: unknown) => void) => res({ data: [], error: null }),
    };
    return b;
  };
  const client = {
    calls,
    schema: (schema: string) => ({
      from: (t: string) => q(schema, t),
      rpc: (fn: string, args: unknown) => (
        calls.push({ schema, op: 'rpc', target: fn, args }),
        Promise.resolve({ data: 'id-1', error: null })
      ),
    }),
  };
  return client as unknown as SupabaseClient & { calls: typeof calls };
}

describe('dépôt Supabase de l’admin', () => {
  it('RPC : noms et paramètres identiques aux fonctions SQL', async () => {
    const c = fake();
    const r = supabaseRepo(c);
    expect(await r.createDraft('demo')).toBe('id-1');
    await r.publish('v1', '0.2.0', {}, 'notes');
    const [draft, pub] = c.calls;
    expect(draft).toMatchObject({ schema: 'content', target: 'create_draft' });
    expect(Object.keys(draft!.args as object)).toEqual(['p_pack_slug']);
    expect(Object.keys(pub!.args as object).sort()).toEqual(sqlParams('publish_version'));
  });

  it('écritures : table du schéma content, version jointe, clés composées', async () => {
    const c = fake();
    const r = supabaseRepo(c);
    await r.upsert('v1', 'stat_defs', { key: 'body', ord: 0, data: {} });
    await r.remove('v1', 'texts', { locale: 'fr', key: 'demo.x', text: 'ignoré' });
    await r.updateMeta('v1', { slug: 'demo' } as never);
    expect(c.calls[0]).toMatchObject({
      schema: 'content',
      op: 'upsert',
      target: 'stat_defs',
      args: { pack_version_id: 'v1', key: 'body' },
    });
    expect(c.calls[1]).toMatchObject({
      op: 'delete',
      target: 'texts',
      args: { locale: 'fr', key: 'demo.x', pack_version_id: 'v1' },
    });
    expect((c.calls[1]!.args as Record<string, unknown>).text).toBeUndefined();
    expect(c.calls[2]).toMatchObject({ op: 'update', target: 'pack_versions' });
    for (const t of ['stat_defs', 'texts', 'pack_versions']) expect(sql).toContain(`content.${t}`);
  });

  it('chargement : toutes les tables de la version', async () => {
    const rows = await supabaseRepo(fake()).loadRows('v1');
    expect(Object.keys(rows).sort()).toEqual(
      [
        'artifacts',
        'character_variants',
        'characters',
        'currency_defs',
        'flag_defs',
        'items',
        'meta',
        'power_tiers',
        'skills',
        'stat_defs',
        'texts',
      ].sort(),
    );
  });
});
