import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Client Supabase, ou `null` quand l'app tourne sans serveur (variables absentes) :
 * tout le jeu fonctionne alors hors ligne, comme avant le Sprint 3.
 *
 * `.env.local` (voir `.env.example`) :
 *   VITE_SUPABASE_URL=http://127.0.0.1:54321
 *   VITE_SUPABASE_KEY=<clé publishable ou anon affichée par « supabase start »>
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_KEY as string | undefined;

export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      })
    : null;

export const cloudAvailable = supabase !== null;

/** Rôles du jeton (claim `user_roles` posé par core.custom_access_token_hook). */
export function rolesFromToken(accessToken: string | undefined): string[] {
  if (!accessToken) return [];
  try {
    const part = accessToken.split('.')[1] ?? '';
    const json = atob(
      part
        .replace(/-/g, '+')
        .replace(/_/g, '/')
        .padEnd(Math.ceil(part.length / 4) * 4, '='),
    );
    const roles = (JSON.parse(json) as { user_roles?: unknown }).user_roles;
    return Array.isArray(roles) ? roles.filter((r): r is string => typeof r === 'string') : [];
  } catch {
    return [];
  }
}

/** Identifiant stable de cet appareil (pour reconnaître un conflit venu d'un autre appareil). */
export function deviceId(): string {
  const K = 'inkbound.device';
  try {
    let id = localStorage.getItem(K);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(K, id);
    }
    return id;
  } catch {
    return 'inconnu';
  }
}
