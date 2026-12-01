import type { SupabaseClient } from '@supabase/supabase-js';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { rolesFromToken } from '../lib/supabase';
import {
  authErrorKey,
  provideSupabase,
  supabaseCloudSaves,
  useAccountStore,
  useFeature,
} from './account';

const MIGRATIONS = resolve(process.cwd(), '../../supabase/migrations');
const sql = readdirSync(MIGRATIONS)
  .map((f) => readFileSync(resolve(MIGRATIONS, f), 'utf8'))
  .join('\n');

/** Jeton factice (seule la charge utile compte ici). */
function token(claims: object): string {
  const b64 = (o: object) =>
    btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${b64({ alg: 'none' })}.${b64(claims)}.sig`;
}

/** Client Supabase imité : enregistre les appels et répond comme le serveur. */
function fakeClient(opts: { roles?: string[]; features?: string[] } = {}) {
  const calls: { schema: string; op: string; name: string; args?: unknown }[] = [];
  const session = {
    access_token: token({ sub: 'u1', user_roles: opts.roles ?? ['user'] }),
    user: { id: 'u1', email: 'user@inkbound.local' },
  };
  let current: typeof session | null = null;
  const query = (schema: string, table: string) => {
    const q = {
      _op: 'select',
      select: () => q,
      eq: () => q,
      match: (m: unknown) => (
        calls.push({ schema, op: 'delete', name: table, args: m }),
        Promise.resolve({ error: null })
      ),
      update: (patch: unknown) => (
        calls.push({ schema, op: 'update', name: table, args: patch }),
        q
      ),
      delete: () => q,
      insert: (row: unknown) => (
        calls.push({ schema, op: 'insert', name: table, args: row }),
        Promise.resolve({ error: null })
      ),
      maybeSingle: () =>
        Promise.resolve({
          data: { user_id: 'u1', display_name: 'Joueur', avatar_url: null, locale: 'fr' },
          error: null,
        }),
      single: () =>
        Promise.resolve({
          data: { user_id: 'u1', display_name: 'Gu Yue Fang', avatar_url: null, locale: 'en' },
          error: null,
        }),
      then: (res: (v: unknown) => void) => res({ data: [], error: null }),
    };
    return q;
  };
  const client = {
    calls,
    auth: {
      getSession: async () => ({ data: { session: current } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signInWithPassword: async ({ password }: { password: string }) =>
        password === 'inkbound-local'
          ? ((current = session), { data: { session }, error: null })
          : { data: { session: null }, error: { message: 'Invalid login credentials' } },
      signUp: async () => ((current = session), { data: { session }, error: null }),
      signOut: async () => ((current = null), { error: null }),
    },
    schema: (schema: string) => ({
      from: (table: string) => query(schema, table),
      rpc: (name: string, args?: unknown) => {
        calls.push({ schema, op: 'rpc', name, args });
        if (name === 'my_features')
          return Promise.resolve({ data: opts.features ?? ['cloud_saves'], error: null });
        return Promise.resolve({
          data: { revision: 2, conflict: true, overwritten_revision: 1 },
          error: null,
        });
      },
    }),
  };
  return client as unknown as SupabaseClient & { calls: typeof calls };
}

describe('compte', () => {
  beforeEach(() => setActivePinia(createPinia()));

  it('sans serveur : le jeu reste jouable, la Carrière aussi', async () => {
    provideSupabase(null);
    const a = useAccountStore();
    await a.init();
    expect(a.available).toBe(false);
    expect(a.ready).toBe(true);
    expect(useFeature('career').value).toBe(true);
    expect(a.cloudSaves()).toBeNull();
    expect(await a.signIn('x@y.z', 'pw')).toBe(false);
    expect(a.error).toBe('account.errNetwork');
  });

  it('connexion : profil, rôles du jeton et flags du serveur', async () => {
    const c = fakeClient({
      roles: ['beta_tester', 'user'],
      features: ['cloud_saves', 'bug_report_button'],
    });
    provideSupabase(c);
    const a = useAccountStore();
    await a.init();
    expect(a.signedIn).toBe(false);
    expect(await a.signIn('user@inkbound.local', 'faux')).toBe(false);
    expect(a.error).toBe('account.errWrong');
    expect(await a.signIn('user@inkbound.local', 'inkbound-local')).toBe(true);
    expect(a.profile?.display_name).toBe('Joueur');
    expect(a.roles).toEqual(['beta_tester', 'user']);
    expect(a.features).toEqual(['career', 'cloud_saves', 'bug_report_button']);
    expect(a.cloudSaves()).not.toBeNull();
    expect(await a.updateProfile({ display_name: 'Gu Yue Fang', locale: 'en' })).toBe(true);
    expect(a.profile?.locale).toBe('en');
    expect(
      await a.reportBug('Le bouton ne répond pas', { seed: 's', engineVersion: '0.1.0' }),
    ).toBe(true);
    expect(c.calls.find((x) => x.op === 'insert')).toMatchObject({
      schema: 'ops',
      name: 'bug_reports',
    });
    await a.signOut();
    expect(a.signedIn).toBe(false);
    expect(a.features).toEqual(['career']);
  });

  it('pas de flag cloud_saves : pas de synchro', async () => {
    provideSupabase(fakeClient({ features: [] }));
    const a = useAccountStore();
    await a.signIn('user@inkbound.local', 'inkbound-local');
    expect(a.cloudSaves()).toBeNull();
  });

  it('les appels correspondent exactement aux fonctions SQL des migrations', async () => {
    const c = fakeClient();
    const cloud = supabaseCloudSaves(c);
    const r = await cloud.put({
      mode: 'life',
      slot: 0,
      packKey: 'demo',
      seed: 's',
      state: {},
      engineVersion: '0.1.0',
      baseRevision: 1,
    });
    expect(r).toEqual({ revision: 2, conflict: true, overwrittenRevision: 1 });
    const call = c.calls.find((x) => x.name === 'put_save')!;
    expect(call.schema).toBe('player');
    const params = /create or replace function player\.put_save\(([\s\S]*?)\)\s*returns/.exec(
      sql,
    )![1]!;
    const sqlNames = [...params.matchAll(/(p_[a-z_]+)/g)].map((m) => m[1]);
    expect(Object.keys(call.args as object).sort()).toEqual([...sqlNames].sort());
    expect(sql).toContain('create or replace function ops.my_features()');
    expect(sql).toContain('create table ops.bug_reports');
  });

  it('lit les rôles dans le jeton et traduit les erreurs', () => {
    expect(rolesFromToken(token({ user_roles: ['admin', 'user'] }))).toEqual(['admin', 'user']);
    expect(rolesFromToken('pas.un.jeton')).toEqual([]);
    expect(rolesFromToken(undefined)).toEqual([]);
    expect(authErrorKey('User already registered')).toBe('account.errTaken');
    expect(authErrorKey('Password should be at least 8 characters')).toBe('account.errPassword');
    expect(authErrorKey('Failed to fetch')).toBe('account.errNetwork');
  });
});
