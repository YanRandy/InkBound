import { wrap, type Remote } from 'comlink';
import type { EngineCore } from './core';

let engine: Remote<EngineCore> | null = null;

/** Accès unique au moteur (Web Worker). Toutes les méthodes deviennent asynchrones. */
export function useEngine(): Remote<EngineCore> {
  if (!engine) {
    const worker = new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' });
    engine = wrap<EngineCore>(worker);
  }
  return engine;
}
