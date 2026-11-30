import {
  availableChoices,
  compilePack,
  createGameState,
  step,
  type CompiledPack,
  type GameModeId,
  type GameState,
} from '@inkbound/engine';
import type { LoadedPack } from '@inkbound/pack-tools';

/** Stratégie de choix d'un bot : reçoit les ids des choix possibles, renvoie l'index choisi. */
export type Picker = (choiceIds: readonly string[], state: GameState) => number;

/** Bot pseudo-aléatoire reproductible (indépendant du RNG de la partie). */
export function randomPicker(seed: number): Picker {
  let x = (Math.abs(seed) % 2147483646) + 1;
  return (ids) => {
    x = (x * 48271) % 2147483647;
    return x % ids.length;
  };
}

export const firstPicker: Picker = () => 0;

export interface RunOptions {
  readonly mode: GameModeId;
  readonly seed: string | number;
  readonly maxTurns?: number;
}

/** Joue une partie complète avec un bot. */
export function runGame(cp: CompiledPack, picker: Picker, o: RunOptions): GameState {
  const meta = cp.pack.meta;
  let s = createGameState({
    pack: { slug: meta.slug, version: meta.version },
    mode: o.mode,
    seed: o.seed,
  });
  const maxTurns = o.maxTurns ?? 500;
  for (let guard = 0; guard < maxTurns * 10 && !s.ended && s.turn < maxTurns; guard++) {
    if (!s.currentEvent) {
      const d = step(s, { type: 'draw' }, cp);
      s = d.currentEvent ? d : step(d, { type: 'advance' }, cp);
      continue;
    }
    const ids = availableChoices(s, cp).map((c) => c.def.id);
    if (ids.length === 0)
      throw new Error(`impasse : aucun choix pour ${s.currentEvent} au tour ${s.turn}`);
    const id = ids[picker(ids, s)] ?? ids[0]!;
    s = step(s, { type: 'choose', choice: id }, cp);
  }
  return s;
}

export interface AutoReport {
  readonly runs: number;
  readonly ms: number;
  readonly turns: { readonly min: number; readonly avg: number; readonly max: number };
  readonly endReasons: Readonly<Record<string, number>>;
  /** % des parties où chaque drapeau a été levé. */
  readonly flags: Readonly<Record<string, number>>;
  /** Nombre moyen d'apparitions de chaque événement par partie. */
  readonly events: Readonly<Record<string, number>>;
  /** Moyenne finale de chaque stat. */
  readonly stats: Readonly<Record<string, number>>;
  /** Événements du pack jamais vus (contenu mort ou trop rare). */
  readonly neverSeen: readonly string[];
  readonly errors: readonly { readonly seed: number; readonly message: string }[];
}

export interface AutoOptions {
  readonly runs: number;
  readonly mode: GameModeId;
  readonly seed?: number;
  readonly bot?: 'random' | 'first';
  /** Horloge injectée (tests) ; par défaut performance.now. */
  readonly now?: () => number;
}

/** Simule N parties et agrège les résultats (équilibrage, détection d'impasses). */
export function runAuto(loaded: LoadedPack, o: AutoOptions): AutoReport {
  const cp = compilePack(loaded.pack);
  const now = o.now ?? (() => performance.now());
  const t0 = now();
  const base = o.seed ?? 1;
  const turns: number[] = [];
  const endReasons: Record<string, number> = {};
  const flagCount: Record<string, number> = {};
  const eventCount: Record<string, number> = {};
  const statSum: Record<string, number> = {};
  const errors: { seed: number; message: string }[] = [];

  for (let i = 0; i < o.runs; i++) {
    const seed = base + i;
    try {
      const picker = o.bot === 'first' ? firstPicker : randomPicker(seed);
      const s = runGame(cp, picker, { mode: o.mode, seed });
      turns.push(s.turn);
      const reason = s.ended?.reason ?? '(limite de tours)';
      endReasons[reason] = (endReasons[reason] ?? 0) + 1;
      for (const [f, v] of Object.entries(s.flags)) if (v) flagCount[f] = (flagCount[f] ?? 0) + 1;
      for (const e of s.log) eventCount[e.event] = (eventCount[e.event] ?? 0) + 1;
      for (const [k, v] of Object.entries(s.stats)) statSum[k] = (statSum[k] ?? 0) + v;
    } catch (e) {
      errors.push({ seed, message: (e as Error).message });
    }
  }

  const ok = Math.max(1, turns.length);
  const pct = (n: number) => Math.round((n / ok) * 1000) / 10;
  const avg = (n: number) => Math.round((n / ok) * 100) / 100;
  const sortDesc = (r: Record<string, number>, f: (n: number) => number) =>
    Object.fromEntries(
      Object.entries(r)
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => [k, f(v)]),
    );

  return {
    runs: o.runs,
    ms: Math.round(now() - t0),
    turns: {
      min: turns.length ? Math.min(...turns) : 0,
      avg: avg(turns.reduce((a, b) => a + b, 0)),
      max: turns.length ? Math.max(...turns) : 0,
    },
    endReasons: sortDesc(endReasons, (n) => n),
    flags: sortDesc(flagCount, pct),
    events: sortDesc(eventCount, avg),
    stats: sortDesc(statSum, avg),
    neverSeen: loaded.pack.events
      .filter((e) => e.modes.includes(o.mode) && !(e.key in eventCount))
      .map((e) => e.key),
    errors,
  };
}
