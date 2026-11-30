import { SAVE_FORMAT, SaveMigrationError, migrateSave, type RawSave } from './migrations.js';
import type { RngState } from './rng.js';
import { Rng } from './rng.js';

export const ENGINE_VERSION = '0.1.0';

export type GameModeId = 'story_basic' | 'story_interactive' | 'life' | 'career';

export interface EventLogEntry {
  readonly turn: number;
  readonly event: string;
  readonly choice: string;
}

/**
 * État complet d'une partie. 100 % sérialisable en JSON :
 * c'est exactement ce qui est sauvegardé (local ou cloud).
 */
export interface GameState {
  /** Format de sauvegarde (voir migrations.ts). */
  readonly saveFormat: number;
  readonly engineVersion: string;
  readonly pack: { readonly slug: string; readonly version: string };
  readonly mode: GameModeId;
  readonly seed: string;
  readonly rng: RngState;
  readonly turn: number;
  readonly stats: Readonly<Record<string, number>>;
  readonly flags: Readonly<Record<string, boolean>>;
  readonly currencies: Readonly<Record<string, number>>;
  readonly items: Readonly<Record<string, number>>;
  readonly relations: Readonly<Record<string, number>>;
  /** Variables libres (résultats de `roll_table`, ex. vars.region = 'south'). */
  readonly vars: Readonly<Record<string, string | number>>;
  /** Écart au canon, de 0 à 100 (mode Histoire interactive). */
  readonly divergence: number;
  /** Événement affiché au joueur, en attente d'un choix. */
  readonly currentEvent: string | null;
  /** Dernier tour où chaque événement a eu lieu (cooldowns, événements uniques). */
  readonly lastSeen: Readonly<Record<string, number>>;
  readonly log: readonly EventLogEntry[];
  readonly ended: { readonly reason: string; readonly turn: number } | null;
}

export interface NewGameParams {
  pack: { slug: string; version: string };
  mode: GameModeId;
  seed: string | number;
  stats?: Record<string, number>;
  currencies?: Record<string, number>;
}

export function createGameState(p: NewGameParams): GameState {
  const seed = String(p.seed);
  return {
    saveFormat: SAVE_FORMAT,
    engineVersion: ENGINE_VERSION,
    pack: { ...p.pack },
    mode: p.mode,
    seed,
    rng: Rng.fromSeed(seed).getState(),
    turn: 0,
    stats: { ...p.stats },
    flags: {},
    currencies: { ...p.currencies },
    items: {},
    relations: {},
    vars: {},
    divergence: 0,
    currentEvent: null,
    lastSeen: {},
    log: [],
    ended: null,
  };
}

/** JSON stable : clés triées, pour des hash et des diffs reproductibles. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_k, v: unknown) => {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      return Object.fromEntries(
        Object.entries(v as Record<string, unknown>).sort(([a], [b]) =>
          a < b ? -1 : a > b ? 1 : 0,
        ),
      );
    }
    return v;
  });
}

/** Empreinte FNV-1a 32 bits de l'état (tests de déterminisme, validation serveur). */
export function stateHash(state: GameState): string {
  const s = canonicalJson(state);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function serializeState(state: GameState): string {
  return canonicalJson(state);
}

export class SaveVersionError extends Error {
  override name = 'SaveVersionError';
}

const REQUIRED_KEYS = [
  'engineVersion',
  'pack',
  'mode',
  'seed',
  'rng',
  'turn',
  'stats',
  'flags',
  'log',
] as const;

/**
 * Recharge une sauvegarde : migration éventuelle vers le format actuel, puis contrôle de forme.
 * `migrated` liste les migrations appliquées (vide si la sauvegarde était à jour).
 */
export function loadSave(json: string): { state: GameState; migrated: string[] } {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new SaveVersionError('sauvegarde illisible (JSON invalide)');
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    throw new SaveVersionError('sauvegarde invalide');
  let res: { save: RawSave; applied: string[] };
  try {
    res = migrateSave(raw as RawSave);
  } catch (e) {
    if (e instanceof SaveMigrationError) throw new SaveVersionError(e.message);
    throw e;
  }
  for (const k of REQUIRED_KEYS) {
    if (!(k in res.save))
      throw new SaveVersionError(`sauvegarde incomplète : champ « ${k} » absent`);
  }
  return { state: res.save as unknown as GameState, migrated: res.applied };
}

/** Raccourci : recharge une sauvegarde et renvoie seulement l'état. */
export function deserializeState(json: string): GameState {
  return loadSave(json).state;
}
