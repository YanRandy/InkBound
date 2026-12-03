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

export {
  CAREER_FORMAT,
  CAREER_GRADES,
  CareerError,
  FRIENDSHIP_THRESHOLD,
  MAX_ENERGY,
  MAX_FACILITY_LEVEL,
  MOTIVATION_MULT,
  TRAININGS_PER_LEVEL,
  availableActions,
  careerAct,
  careerDate,
  careerGrade,
  careerScore,
  facilityLevel,
  failRate,
  newCareer,
  nextObjective,
  objectiveNow,
  previewTraining,
  toVeteran,
  trialChance,
} from './modes/career.js';
export type {
  CareerAction,
  CareerGrade,
  CareerLogEntry,
  CareerState,
  CareerStepResult,
  Motivation,
  NewCareerParams,
  TrainingPreview,
  Veteran,
} from './modes/career.js';
export {
  PITY_OF,
  SHARDS,
  applyCopies,
  expectedPullsPerHigh,
  highChance,
  newGachaAccount,
  pull,
  pullOnce,
} from './modes/gacha.js';
export type {
  BannerPool,
  CatalogItem,
  Collection,
  CopyOutcome,
  GachaAccount,
  PityGroup,
  PityState,
  PullResult,
  Rank,
} from './modes/gacha.js';
