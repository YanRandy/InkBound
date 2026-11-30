import type { DslContext, DslFn, DslValue } from '../dsl/index.js';
import type { GameState } from './state.js';

/**
 * Fait le lien entre le DSL et l'état de partie.
 *
 * | Chemin          | Source                         | Absent  |
 * |-----------------|--------------------------------|---------|
 * | `stat.x`        | stats                          | 0       |
 * | `flag.x`        | flags                          | false   |
 * | `cur.x`         | monnaies                       | 0       |
 * | `item.x`        | objets (quantité)              | 0       |
 * | `rel.x`         | relations                      | 0       |
 * | `var.x` ou `x`  | variables libres (age, region) | absent  |
 * | `mode`, `turn`, `divergence` | champs de l'état  |         |
 */
export function stateContext(state: GameState): DslContext {
  return {
    fns: stateFunctions(state),
    resolve(path: string): DslValue {
      const dot = path.indexOf('.');
      if (dot === -1) {
        if (path === 'mode') return state.mode;
        if (path === 'turn') return state.turn;
        if (path === 'divergence') return state.divergence;
        return state.vars[path];
      }
      const root = path.slice(0, dot);
      const key = path.slice(dot + 1);
      switch (root) {
        case 'stat':
          return state.stats[key] ?? 0;
        case 'flag':
          return state.flags[key] ?? false;
        case 'cur':
          return state.currencies[key] ?? 0;
        case 'item':
          return state.items[key] ?? 0;
        case 'rel':
          return state.relations[key] ?? 0;
        case 'var':
          return state.vars[key];
        default:
          return undefined;
      }
    },
  };
}

/** Fonctions DSL qui dépendent de l'état : `has('objet')`, `seen('evenement')`. */
export function stateFunctions(state: GameState): Record<string, DslFn> {
  return {
    has: (k) => typeof k === 'string' && (state.items[k] ?? 0) > 0,
    seen: (k) => typeof k === 'string' && state.lastSeen[k] !== undefined,
  };
}

/** Noms des fonctions d'état, à déclarer à la compilation du pack. */
export const STATE_FUNCTION_NAMES = ['has', 'seen'] as const;
