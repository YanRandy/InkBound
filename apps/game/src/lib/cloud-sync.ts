import type { SaveRepo } from './save-repo';

/** Ce que la synchronisation attend du serveur (Supabase dans l'app, une imitation dans les tests). */
export interface CloudSaves {
  /** Rappel de player.put_save. */
  put(row: {
    mode: string;
    slot: number;
    packKey: string;
    seed: string | null;
    state: unknown;
    engineVersion: string;
    baseRevision: number | null;
  }): Promise<{ revision: number; conflict: boolean; overwrittenRevision: number | null }>;
  /** Sauvegardes du joueur connecté. */
  list(): Promise<
    { mode: string; slot: number; state: unknown; revision: number; updatedAt: string }[]
  >;
  remove(mode: string, slot: number): Promise<void>;
}

/** Une clé locale (IndexedDB) synchronisée avec un emplacement du serveur. */
export interface SyncedSlot {
  key: string;
  mode: 'life' | 'career' | 'story_basic' | 'story_interactive';
  slot: number;
  packKey: string;
  /** Graine et version du moteur, lues dans la sauvegarde (affichage et débogage côté admin). */
  describe(value: unknown): { seed: string | null; engineVersion: string };
}

interface Meta {
  revision: number | null;
  dirty: boolean;
  syncedAt: string | null;
}

export interface SyncEvents {
  /** Un autre appareil avait écrit entre-temps : sa version est gardée côté serveur. */
  onConflict?(slot: SyncedSlot, overwrittenRevision: number | null): void;
  onError?(e: Error): void;
  onSynced?(at: string): void;
}

const META = (key: string): string => `inkbound.sync.${key}`;

/**
 * Stockage local + copie dans le cloud.
 * - Écrire : toujours en local d'abord (le jeu reste instantané et marche hors ligne), puis envoi
 *   groupé après `delay` ms si un compte est connecté.
 * - Le dernier qui écrit gagne ; un écrasement entre appareils est signalé (`onConflict`).
 * - `pull()` : au démarrage ou à la connexion, récupère les versions plus récentes du serveur
 *   (sauf si la copie locale a des changements pas encore envoyés : elle partira au prochain envoi).
 */
export function createSyncedRepo(
  local: SaveRepo,
  slots: readonly SyncedSlot[],
  opts: { cloud: () => CloudSaves | null; delay?: number; events?: SyncEvents },
): SaveRepo & {
  pull(): Promise<string[]>;
  flush(): Promise<void>;
  pending(): number;
} {
  const delay = opts.delay ?? 1500;
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const inflight = new Set<Promise<void>>();
  const bySlot = new Map(slots.map((s) => [s.key, s]));

  async function readMeta(key: string): Promise<Meta> {
    const raw = await local.get(META(key));
    if (!raw) return { revision: null, dirty: false, syncedAt: null };
    try {
      return JSON.parse(raw) as Meta;
    } catch {
      return { revision: null, dirty: false, syncedAt: null };
    }
  }
  const writeMeta = (key: string, m: Meta): Promise<void> =>
    local.set(META(key), JSON.stringify(m));

  async function push(slot: SyncedSlot): Promise<void> {
    const cloud = opts.cloud();
    if (!cloud) return;
    const raw = await local.get(slot.key);
    const meta = await readMeta(slot.key);
    if (!meta.dirty) return;
    try {
      if (raw === undefined) {
        await cloud.remove(slot.mode, slot.slot);
        await writeMeta(slot.key, {
          revision: null,
          dirty: false,
          syncedAt: new Date().toISOString(),
        });
        return;
      }
      const state = JSON.parse(raw) as unknown;
      const d = slot.describe(state);
      const r = await cloud.put({
        mode: slot.mode,
        slot: slot.slot,
        packKey: slot.packKey,
        seed: d.seed,
        state,
        engineVersion: d.engineVersion,
        baseRevision: meta.revision,
      });
      // Une écriture locale a pu arriver pendant l'envoi : elle reste « à envoyer ».
      const still = (await local.get(slot.key)) !== raw;
      const at = new Date().toISOString();
      await writeMeta(slot.key, { revision: r.revision, dirty: still, syncedAt: at });
      if (r.conflict) opts.events?.onConflict?.(slot, r.overwrittenRevision);
      opts.events?.onSynced?.(at);
      if (still) schedule(slot);
    } catch (e) {
      opts.events?.onError?.(e as Error);
    }
  }

  function schedule(slot: SyncedSlot): void {
    clearTimeout(timers.get(slot.key));
    timers.set(
      slot.key,
      setTimeout(() => {
        timers.delete(slot.key);
        const p = push(slot).finally(() => inflight.delete(p));
        inflight.add(p);
      }, delay),
    );
  }

  async function markDirty(key: string): Promise<void> {
    const slot = bySlot.get(key);
    if (!slot) return;
    const m = await readMeta(key);
    await writeMeta(key, { ...m, dirty: true });
    if (opts.cloud()) schedule(slot);
  }

  return {
    get: (k) => local.get(k),
    async set(k, v) {
      await local.set(k, v);
      await markDirty(k);
    },
    async del(k) {
      await local.del(k);
      await markDirty(k);
    },

    async pull() {
      const cloud = opts.cloud();
      if (!cloud) return [];
      const changed: string[] = [];
      try {
        const rows = await cloud.list();
        for (const slot of slots) {
          const row = rows.find((r) => r.mode === slot.mode && r.slot === slot.slot);
          const meta = await readMeta(slot.key);
          if (meta.dirty) {
            schedule(slot);
            continue;
          }
          if (row && row.revision !== meta.revision) {
            await local.set(slot.key, JSON.stringify(row.state));
            await writeMeta(slot.key, {
              revision: row.revision,
              dirty: false,
              syncedAt: row.updatedAt,
            });
            changed.push(slot.key);
          } else if (!row && meta.revision === null && (await local.get(slot.key)) !== undefined) {
            // Partie commencée avant la connexion : on l'envoie.
            await writeMeta(slot.key, { ...meta, dirty: true });
            schedule(slot);
          }
        }
        opts.events?.onSynced?.(new Date().toISOString());
      } catch (e) {
        opts.events?.onError?.(e as Error);
      }
      return changed;
    },

    async flush() {
      for (const [key, t] of timers) {
        clearTimeout(t);
        timers.delete(key);
        const slot = bySlot.get(key);
        if (slot) await push(slot);
      }
      await Promise.all(inflight);
    },

    pending: () => timers.size + inflight.size,
  };
}
