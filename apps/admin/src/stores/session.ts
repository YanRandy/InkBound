import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { defineStore } from 'pinia';
import { computed, shallowRef } from 'vue';
import { memoryRepo } from '../lib/memory-repo';
import type { ContentRepo } from '../lib/repo';
import { supabaseRepo } from '../lib/supabase-repo';
import { memoryBanners, supabaseBanners, type BannerRepo } from '../lib/banners';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_KEY as string | undefined;
const client: SupabaseClient | null = url && key ? createClient(url, key) : null;

export type Role = 'admin' | 'dev' | 'beta_tester' | 'user';

export function rolesFromToken(token: string | undefined): Role[] {
  if (!token) return [];
  try {
    const p = token.split('.')[1] ?? '';
    const json = atob(
      p
        .replace(/-/g, '+')
        .replace(/_/g, '/')
        .padEnd(Math.ceil(p.length / 4) * 4, '='),
    );
    const r = (JSON.parse(json) as { user_roles?: unknown }).user_roles;
    return Array.isArray(r) ? (r.filter((x) => typeof x === 'string') as Role[]) : [];
  } catch {
    return [];
  }
}

let demoRepo: ContentRepo | null = null;
let demoBanners: BannerRepo | null = null;
async function demoBannerRepo(): Promise<BannerRepo> {
  if (!demoBanners) {
    const { default: d } = await import('virtual:inkbound/pack/demo-bamboo-village');
    demoBanners = memoryBanners(d.pack);
  }
  return demoBanners;
}
/** Mode démo : le pack YAML chargé en mémoire (rien n'est enregistré). */
async function demo(): Promise<ContentRepo> {
  if (!demoRepo) {
    const [{ default: d }, { splitPack }] = await Promise.all([
      import('virtual:inkbound/pack/demo-bamboo-village'),
      import('@inkbound/content-db'),
    ]);
    demoRepo = memoryRepo([
      { slug: d.pack.meta.slug, book: d.pack.meta.book, rows: splitPack(d.pack, d.i18n) },
    ]);
  }
  return demoRepo;
}

/** Session de l'admin : connexion Supabase réservée aux rôles admin et dev, ou mode démo. */
export const useSession = defineStore('session', () => {
  const session = shallowRef<Session | null>(null);
  const repo = shallowRef<ContentRepo | null>(null);
  const banners = shallowRef<BannerRepo | null>(null);
  const error = shallowRef<string | null>(null);
  const roles = computed<Role[]>(() =>
    client ? rolesFromToken(session.value?.access_token) : ['admin'],
  );
  const isStaff = computed(() => roles.value.includes('admin') || roles.value.includes('dev'));
  const canPublish = computed(() => roles.value.includes('admin'));
  const serverless = client === null;
  const email = computed(() => (client ? (session.value?.user.email ?? null) : 'mode démo'));

  async function init(): Promise<void> {
    if (!client) {
      repo.value = await demo();
      banners.value = await demoBannerRepo();
      return;
    }
    session.value = (await client.auth.getSession()).data.session;
    client.auth.onAuthStateChange((_e, s) => (session.value = s));
    if (session.value && isStaff.value) {
      repo.value = supabaseRepo(client);
      banners.value = supabaseBanners(client);
    }
  }

  async function signIn(mail: string, password: string): Promise<boolean> {
    error.value = null;
    if (!client) return true;
    const { data, error: e } = await client.auth.signInWithPassword({ email: mail, password });
    if (e) {
      error.value = e.message.toLowerCase().includes('invalid')
        ? 'E-mail ou mot de passe incorrect.'
        : e.message;
      return false;
    }
    session.value = data.session;
    if (!isStaff.value) {
      error.value = 'Ce compte n’a pas accès à l’admin (rôle admin ou dev requis).';
      await client.auth.signOut();
      session.value = null;
      return false;
    }
    repo.value = supabaseRepo(client);
    banners.value = supabaseBanners(client);
    return true;
  }

  async function signOut(): Promise<void> {
    if (client) await client.auth.signOut();
    session.value = null;
    repo.value = client ? null : await demo();
    banners.value = client ? null : await demoBannerRepo();
  }

  return {
    session,
    banners,
    repo,
    error,
    roles,
    isStaff,
    canPublish,
    serverless,
    email,
    init,
    signIn,
    signOut,
  };
});
