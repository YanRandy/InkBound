export { Rng, seedFromString } from './core/rng.js';
export type { RngState, WeightedEntry } from './core/rng.js';

export {
  ENGINE_VERSION,
  SaveVersionError,
  canonicalJson,
  createGameState,
  deserializeState,
  serializeState,
  stateHash,
} from './core/state.js';
export type { EventLogEntry, GameModeId, GameState, NewGameParams } from './core/state.js';

export * from './dsl/index.js';

export { STATE_FUNCTION_NAMES, stateContext, stateFunctions } from './core/context.js';
export { EffectError, applyEffects } from './core/effects.js';
export type { EffectEnv, EffectResult } from './core/effects.js';
