import type { Effect, RollTable } from '@inkbound/content-schema';
import { Rng } from './rng.js';
import type { GameState } from './state.js';

export class EffectError extends Error {
  override name = 'EffectError';
}

export interface EffectEnv {
  /** Tables de tirage du pack, indexées par clé. */
  readonly tables: ReadonlyMap<string, RollTable>;
}

export interface EffectResult {
  readonly state: GameState;
  /** Événement à enchaîner directement (effet `goto`), sinon null. */
  readonly goto: string | null;
}

const add = (rec: Readonly<Record<string, number>>, key: string, delta: number) => ({
  ...rec,
  [key]: (rec[key] ?? 0) + delta,
});

/**
 * Applique une liste d'effets dans l'ordre. Fonction pure : renvoie un nouvel état.
 * L'aléa (roll_table) consomme le RNG stocké dans l'état, donc reste déterministe.
 */
export function applyEffects(
  state: GameState,
  effects: readonly Effect[],
  env: EffectEnv,
): EffectResult {
  let s = state;
  let goto: string | null = null;

  for (const e of effects) {
    if (s.ended) break; // plus rien ne s'applique après une fin
    switch (e.type) {
      case 'set_flag':
        s = { ...s, flags: { ...s.flags, [e.flag]: e.value } };
        break;

      case 'stat_add':
        // Les plafonds liés aux étoiles arriveront avec le module `power` (Sprint 6).
        s = {
          ...s,
          stats: { ...s.stats, [e.stat]: Math.max(0, (s.stats[e.stat] ?? 0) + e.amount) },
        };
        break;

      case 'give': {
        const q = (s.items[e.item] ?? 0) + e.amount;
        if (q < 0)
          throw new EffectError(
            `impossible de retirer ${-e.amount} × « ${e.item} » (possédé : ${s.items[e.item] ?? 0})`,
          );
        s = { ...s, items: { ...s.items, [e.item]: q } };
        break;
      }

      case 'currency_add': {
        const v = (s.currencies[e.currency] ?? 0) + e.amount;
        if (v < 0) throw new EffectError(`solde insuffisant en « ${e.currency} »`);
        s = { ...s, currencies: { ...s.currencies, [e.currency]: v } };
        break;
      }

      case 'relation_add':
        s = { ...s, relations: add(s.relations, e.target, e.amount) };
        break;

      case 'divergence':
        s = { ...s, divergence: Math.min(100, Math.max(0, s.divergence + e.amount)) };
        break;

      case 'roll_table': {
        const table = env.tables.get(e.table);
        if (!table) throw new EffectError(`table inconnue « ${e.table} »`);
        const rng = Rng.fromState(s.rng);
        const value = rng.weighted(table.entries);
        s = { ...s, rng: rng.getState(), vars: { ...s.vars, [e.into]: value } };
        break;
      }

      case 'goto':
        goto = e.event;
        break;

      case 'end':
        s = { ...s, ended: { reason: e.reason, turn: s.turn }, currentEvent: null };
        goto = null;
        break;
    }
  }
  return { state: s, goto };
}
