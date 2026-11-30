export { Rng, seedFromString } from './core/rng.js';
export type { RngState, WeightedEntry } from './core/rng.js';

export {
  ENGINE_VERSION,
  SaveVersionError,
  canonicalJson,
  createGameState,
  deserializeState,
  loadSave,
  serializeState,
  stateHash,
} from './core/state.js';
export type { EventLogEntry, GameModeId, GameState, NewGameParams } from './core/state.js';

export * from './dsl/index.js';

export { STATE_FUNCTION_NAMES, stateContext, stateFunctions } from './core/context.js';
export { EffectError, applyEffects } from './core/effects.js';
export type { EffectEnv, EffectResult } from './core/effects.js';

export { PackCompileError, compilePack } from './core/pack.js';
export type { CompiledChoice, CompiledEvent, CompiledPack } from './core/pack.js';
export { StepError, availableChoices, availableEvents, nextEvent, step } from './core/step.js';
export type { Action } from './core/step.js';

export {
  MIGRATIONS,
  SAVE_FORMAT,
  SaveMigrationError,
  migrateSave,
  saveFormatOf,
} from './core/migrations.js';
export type { Migration, RawSave } from './core/migrations.js';
