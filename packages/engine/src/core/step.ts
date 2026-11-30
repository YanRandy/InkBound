import { stateContext } from './context.js';
import { applyEffects } from './effects.js';
import type { CompiledChoice, CompiledEvent, CompiledPack } from './pack.js';
import { Rng } from './rng.js';
import type { GameState } from './state.js';

/** Actions possibles du joueur (ou d'un bot). */
export type Action =
  /** Tirer l'événement du tour parmi ceux qui sont possibles. */
  | { readonly type: 'draw' }
  /** Répondre à l'événement en cours. */
  | { readonly type: 'choose'; readonly choice: string }
  /** Passer le tour quand aucun événement n'est en attente. */
  | { readonly type: 'advance' };

export class StepError extends Error {
  override name = 'StepError';
}

/** Événements possibles maintenant : bon mode, conditions vraies, cooldown écoulé, pas déjà vus si uniques. */
export function availableEvents(state: GameState, cp: CompiledPack): CompiledEvent[] {
  const ctx = stateContext(state);
  const candidates = cp.eventsByMode.get(state.mode) ?? [];
  return candidates.filter((e) => {
    const last = state.lastSeen[e.def.key];
    if (last !== undefined) {
      if (e.def.once) return false;
      if (state.turn - last < e.def.cooldown) return false;
    }
    return e.when ? e.when.test(ctx) : true;
  });
}

/** Choix visibles pour l'événement en cours. */
export function availableChoices(state: GameState, cp: CompiledPack): CompiledChoice[] {
  if (!state.currentEvent) return [];
  const ev = cp.events.get(state.currentEvent);
  if (!ev) throw new StepError(`événement en cours inconnu « ${state.currentEvent} »`);
  const ctx = stateContext(state);
  return ev.choices.filter((c) => (c.when ? c.when.test(ctx) : true));
}

/**
 * Fonction centrale du moteur : `nouvelÉtat = step(état, action, pack)`.
 * Pure et déterministe : tout l'aléa vient du RNG stocké dans l'état.
 */
export function step(state: GameState, action: Action, cp: CompiledPack): GameState {
  if (state.ended) throw new StepError('la partie est terminée');

  switch (action.type) {
    case 'draw': {
      if (state.currentEvent) throw new StepError('un événement attend déjà une réponse');
      const pool = availableEvents(state, cp);
      if (pool.length === 0) return state;
      const rng = Rng.fromState(state.rng);
      const picked = rng.weighted(pool.map((e) => ({ value: e.def.key, weight: e.def.weight })));
      return { ...state, rng: rng.getState(), currentEvent: picked };
    }

    case 'choose': {
      const eventKey = state.currentEvent;
      if (!eventKey) throw new StepError('aucun événement en cours');
      const choice = availableChoices(state, cp).find((c) => c.def.id === action.choice);
      if (!choice) throw new StepError(`choix « ${action.choice} » indisponible pour ${eventKey}`);

      const { state: after, goto } = applyEffects(state, choice.def.effects, { tables: cp.tables });
      let s: GameState = {
        ...after,
        lastSeen: { ...after.lastSeen, [eventKey]: state.turn },
        log: [...after.log, { turn: state.turn, event: eventKey, choice: action.choice }],
      };
      if (s.ended) return s;
      if (goto) {
        if (!cp.events.has(goto)) throw new StepError(`goto vers un événement inconnu « ${goto} »`);
        return { ...s, currentEvent: goto }; // enchaînement dans le même tour
      }
      s = { ...s, currentEvent: null, turn: s.turn + 1 };
      return s;
    }

    case 'advance': {
      if (state.currentEvent) throw new StepError('réponds d’abord à l’événement en cours');
      return { ...state, turn: state.turn + 1 };
    }
  }
}

/**
 * Avance jusqu'au prochain événement à afficher : tire un événement, ou passe le tour
 * si rien n'est possible, jusqu'à `maxSkips` tours vides. Ne fait rien si un événement
 * attend déjà une réponse ou si la partie est finie.
 */
export function nextEvent(state: GameState, cp: CompiledPack, maxSkips = 100): GameState {
  let s = state;
  for (let i = 0; i <= maxSkips; i++) {
    if (s.ended || s.currentEvent) return s;
    const drawn = step(s, { type: 'draw' }, cp);
    if (drawn.currentEvent) return drawn;
    s = step(drawn, { type: 'advance' }, cp);
  }
  throw new StepError(
    `aucun événement possible pendant ${maxSkips} tours (tour ${s.turn}) : contenu bloqué ?`,
  );
}
