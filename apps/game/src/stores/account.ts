import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import type { CloudSaves } from '../lib/cloud-sync';
import { deviceId, rolesFromToken, supabase as defaultClient } from '../lib/supabase';

export type AppRole = 'admin' | 'dev' | 'beta_tester' | 'user';

export interface Profile {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  locale: 'fr' | 'en';
}

/** Fonctions activées sans compte (ou sans serveur) : le jeu complet hors ligne. */
export const OFFLINE_FEATURES = ['career'] as const;

let client: SupabaseClient | null = defaultClient;
/** Tests : un autre client (ou null pour simuler l'absence de serveur). */
export function provideSupabase(c: SupabaseClient | null): void {
  client = c;
}

/** Messages d'erreur de Supabase Auth → clés i18n compréhensibles par un joueur. */
export function authErrorKey(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login')) return 'account.errWrong';
  if (m.includes('already registered') || m.includes('already been registered'))
    return 'account.errTaken';
  if (m.includes('password')) return 'account.errPassword';
  if (m.includes('email')) return 'account.errEmail';
  if (m.includes('fetch') || m.includes('network')) return 'account.errNetwork';
  return 'account.errOther';
}

/** Adaptateur entre la synchronisation et les tables/RPC de supabase/migrations. */
export function supabaseCloudSaves(c: SupabaseClient): CloudSaves {
  const device = deviceId();
  return {
    async put(r) {
      const { data, error } = await c.schema('player').rpc('put_save', {
        p_mode: r.mode,
        p_slot: r.slot,
        p_pack_key: r.packKey,
        p_seed: r.seed,
        p_state: r.state,
        p_engine_version: r.engineVersion,
        p_base_revision: r.baseRevision,
        p_device_id: device,
      });
      if (error) throw new Error(error.message);
      const d = data as {
        revision: number;
        conflict: boolean;
        overwritten_revision: number | null;
      };
      return {
        revision: d.revision,
        conflict: d.conflict,
        overwrittenRevision: d.overwritten_revision,
      };
    },
    async list() {
      const { data, error } = await c
        .schema('player')
        .from('saves')
        .select('mode, slot, state, revision, updated_at');
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => ({
        mode: r.mode as string,
        slot: r.slot as number,
        state: r.state as unknown,
        revision: r.revision as number,
        updatedAt: r.updated_at as string,
      }));
    },
    async remove(mode, slot) {
      const { error } = await c.schema('player').from('saves').delete().match({ mode, slot });
      if (error) throw new Error(error.message);
    },
  };
}

/**
 * Compte du joueur : session Supabase, profil, rôles (lus dans le jeton) et feature flags.
 * Sans serveur configuré, `available` vaut false et tout le reste du jeu marche hors ligne.
 */
export const useAccountStore = defineStore('account', () => {
  const session = shallowRef<Session | null>(null);
  const profile = ref<Profile | null>(null);
  const features = ref<string[]>([...OFFLINE_FEATURES]);
  const ready = ref(false);
  const busy = ref(false);
  const error = ref<string | null>(null);
  const syncedAt = ref<string | null>(null);
  const conflict = ref(false);

  const available = computed(() => client !== null);
  const signedIn = computed(() => session.value !== null);
  const email = computed(() => session.value?.user.email ?? null);
  const roles = computed(() => rolesFromToken(session.value?.access_token) as AppRole[]);
  const isStaff = computed(() => roles.value.some((r) => r === 'admin' || r === 'dev'));

  /** Un flag est actif ? Hors connexion : seulement les fonctions du jeu hors ligne. */
  function hasFeature(key: string): boolean {
    return features.value.includes(key);
  }

  // Connexion + événement SIGNED_IN arrivent ensemble : un seul chargement par compte.
  let loading: { uid: string; p: Promise<void> } | null = null;
  function loadProfileAndFeatures(): Promise<void> {
    const uid = session.value?.user.id ?? '';
    if (loading && loading.uid === uid) return loading.p;
    const p = doLoad().finally(() => setTimeout(() => loading?.p === p && (loading = null), 2000));
    loading = { uid, p };
    return p;
  }
  async function doLoad(): Promise<void> {
    if (!client || !session.value) {
      profile.value = null;
      features.value = [...OFFLINE_FEATURES];
      return;
    }
    const [p, f] = await Promise.all([
      client
        .schema('core')
        .from('profiles')
        .select('user_id, display_name, avatar_url, locale')
        .eq('user_id', session.value.user.id)
        .maybeSingle(),
      client.schema('ops').rpc('my_features'),
    ]);
    if (!p.error) profile.value = (p.data as Profile | null) ?? null;
    // Les fonctions hors ligne restent toujours là, même si le serveur ne les liste pas.
    features.value = [
      ...new Set([...OFFLINE_FEATURES, ...(f.error ? [] : ((f.data as string[]) ?? []))]),
    ];
  }

  let listening = false;
  /** Au lancement : reprend la session enregistrée et suit les connexions/déconnexions. */
  async function init(onSignedIn?: () => Promise<void>): Promise<void> {
    if (!client) {
      ready.value = true;
      return;
    }
    const { data } = await client.auth.getSession();
    session.value = data.session;
    await loadProfileAndFeatures().catch(() => undefined);
    if (!listening) {
      listening = true;
      client.auth.onAuthStateChange((event, s) => {
        const was = session.value?.user.id;
        session.value = s;
        if (event === 'SIGNED_OUT' || event === 'SIGNED_IN' || event === 'USER_UPDATED') {
          void loadProfileAndFeatures().catch(() => undefined);
        }
        if (s && s.user.id !== was && onSignedIn) void onSignedIn();
      });
    }
    if (session.value && onSignedIn) await onSignedIn().catch(() => undefined);
    ready.value = true;
  }

  async function guarded(fn: () => Promise<void>): Promise<boolean> {
    busy.value = true;
    error.value = null;
    try {
      await fn();
      return true;
    } catch (e) {
      error.value = authErrorKey((e as Error).message);
      return false;
    } finally {
      busy.value = false;
    }
  }

  function signIn(mail: string, password: string): Promise<boolean> {
    return guarded(async () => {
      if (!client) throw new Error('network');
      const { data, error: e } = await client.auth.signInWithPassword({ email: mail, password });
      if (e) throw e;
      session.value = data.session;
      await loadProfileAndFeatures();
    });
  }

  function signUp(
    mail: string,
    password: string,
    displayName: string,
    locale: string,
  ): Promise<boolean> {
    return guarded(async () => {
      if (!client) throw new Error('network');
      const { data, error: e } = await client.auth.signUp({
        email: mail,
        password,
        options: { data: { display_name: displayName.trim(), locale } },
      });
      if (e) throw e;
      session.value = data.session;
      await loadProfileAndFeatures();
    });
  }

  async function signOut(): Promise<void> {
    loading = null;
    if (client) await client.auth.signOut();
    session.value = null;
    profile.value = null;
    features.value = [...OFFLINE_FEATURES];
  }

  function updateProfile(
    patch: Partial<Pick<Profile, 'display_name' | 'locale'>>,
  ): Promise<boolean> {
    return guarded(async () => {
      if (!client || !session.value) throw new Error('network');
      const { data, error: e } = await client
        .schema('core')
        .from('profiles')
        .update(patch)
        .eq('user_id', session.value.user.id)
        .select('user_id, display_name, avatar_url, locale')
        .single();
      if (e) throw e;
      profile.value = data as Profile;
    });
  }

  /** « Signaler un bug » (rôle bêta, dev ou admin) : contexte de partie joint automatiquement. */
  async function reportBug(
    description: string,
    context: Record<string, unknown>,
  ): Promise<boolean> {
    return guarded(async () => {
      if (!client || !session.value) throw new Error('network');
      const { error: e } = await client
        .schema('ops')
        .from('bug_reports')
        .insert({
          description,
          context,
          engine_version: typeof context.engineVersion === 'string' ? context.engineVersion : null,
          seed: typeof context.seed === 'string' ? context.seed : null,
        });
      if (e) throw e;
    });
  }

  return {
    session,
    profile,
    features,
    ready,
    busy,
    error,
    syncedAt,
    conflict,
    available,
    signedIn,
    email,
    roles,
    isStaff,
    hasFeature,
    init,
    signIn,
    signUp,
    signOut,
    updateProfile,
    reportBug,
    cloudSaves: (): CloudSaves | null =>
      client && session.value && features.value.includes('cloud_saves')
        ? supabaseCloudSaves(client)
        : null,
  };
});

/** Composable demandé par le TODO : `const career = useFeature('career')`. */
export function useFeature(key: string) {
  const account = useAccountStore();
  return computed(() => account.hasFeature(key));
}
