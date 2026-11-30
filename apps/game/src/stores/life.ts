import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import type { TurnView } from '../engine/core';

/** Ce dont le store a besoin du moteur (le Web Worker en vrai, EngineCore direct en test). */
export interface LifeEngine {
  newGame(mode: 'life', seed: string): Promise<TurnView> | TurnView;
  choose(state: TurnView['state'], choiceId: string): Promise<TurnView> | TurnView;
}

let engineFactory: () => LifeEngine = () => {
  throw new Error('moteur non initialisé : appelle provideLifeEngine()');
};

export function provideLifeEngine(factory: () => LifeEngine): void {
  engineFactory = factory;
}

/** Une entrée du journal de vie, prête à afficher (clés i18n du pack). */
export interface LogLine {
  readonly turn: number;
  readonly eventText: string;
  readonly choiceText: string;
}

export const useLifeStore = defineStore('life', () => {
  const view = shallowRef<TurnView | null>(null);
  const busy = ref(false);
  /** Textes des choix faits (le moteur ne garde que les ids). */
  const lines = ref<LogLine[]>([]);
  const error = ref<string | null>(null);

  const state = computed(() => view.value?.state ?? null);
  const ended = computed(() => view.value?.ended ?? null);

  async function run(fn: () => Promise<TurnView> | TurnView): Promise<void> {
    busy.value = true;
    error.value = null;
    try {
      view.value = await fn();
    } catch (e) {
      error.value = (e as Error).message;
      throw e;
    } finally {
      busy.value = false;
    }
  }

  async function start(seed: string): Promise<void> {
    lines.value = [];
    await run(() => engineFactory().newGame('life', seed));
  }

  async function choose(choiceId: string): Promise<void> {
    const v = view.value;
    if (!v || busy.value || v.ended) return;
    const choice = v.choices.find((c) => c.id === choiceId);
    if (!choice || !v.event) return;
    const line: LogLine = { turn: v.state.turn, eventText: v.event.text, choiceText: choice.text };
    await run(() => engineFactory().choose(v.state, choiceId));
    lines.value = [...lines.value, line];
  }

  /** Remplace la partie courante (chargement d'une sauvegarde). */
  function restore(v: TurnView, savedLines: LogLine[] = []): void {
    view.value = v;
    lines.value = savedLines;
  }

  function reset(): void {
    view.value = null;
    lines.value = [];
    error.value = null;
  }

  return { view, busy, lines, error, state, ended, start, choose, restore, reset };
});
