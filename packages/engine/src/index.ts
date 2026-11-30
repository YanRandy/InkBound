/** Version du moteur, stockée dans chaque sauvegarde (migrations futures). */
export const ENGINE_VERSION = '0.0.0';

export { Rng, seedFromString } from './core/rng.js';
export type { RngState, WeightedEntry } from './core/rng.js';
