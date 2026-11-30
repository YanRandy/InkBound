import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import type { TurnView } from '../engine/core';
import { idbRepo, type SaveRepo } from '../lib/save-repo';

/** Clé de la sauvegarde automatique de la Vie libre (un emplacement pour l'instant). */
export const LIFE_SAVE_KEY = 'inkbound.life.autosave';

/** Ce qui est écrit dans le stockage : l'état du moteur + le journal affiché. */
interface StoredLife {
  readonly v: 1;
  readonly engine: string;
  readonly lines: LogLine[];
  readonly savedAt: string;
}

/** Ce dont le store a besoin du moteur (le Web Worker en vrai, EngineCore direct en test). */
export interface LifeEngine {
  newGame(mode: 'life', seed: string): Promise<TurnView> | TurnView;
  choose(state: TurnView['state'], choiceId: string): Promise<TurnView> | TurnView;
  save(state: TurnView['state']): Promise<string> | string;
  load(
    json: string,
  ): Promise<{ view: TurnView; migrated: string[] }> | { view: TurnView; migrated: string[] };
}

let engineFactory: () => LifeEngine = () => {
  throw new Error('moteur non initialisé : appelle provideLifeEngine()');
};

let repo: SaveRepo = idbRepo;

export function provideLifeEngine(factory: () => LifeEngine): void {
  engineFactory = factory;
}

/** Change le stockage (tests : memoryRepo()). */
export function provideSaveRepo(r: SaveRepo): void {
  repo = r;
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
  /** Migrations appliquées au dernier chargement (pour prévenir le joueur). */
  const migrated = ref<string[]>([]);
  const savedAt = ref<string | null>(null);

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

  /** Sauvegarde automatique : après chaque naissance et chaque choix. */
  async function persist(): Promise<void> {
    if (!view.value) return;
    const stored: StoredLife = {
      v: 1,
      engine: await engineFactory().save(view.value.state),
      lines: lines.value,
      savedAt: new Date().toISOString(),
    };
    await repo.set(LIFE_SAVE_KEY, JSON.stringify(stored));
    savedAt.value = stored.savedAt;
  }

  /** Au lancement de l'app : reprend la vie sauvegardée s'il y en a une. */
  async function hydrate(): Promise<boolean> {
    const raw = await repo.get(LIFE_SAVE_KEY);
    if (!raw) return false;
    try {
      const stored = JSON.parse(raw) as StoredLife;
      const res = await engineFactory().load(stored.engine);
      view.value = res.view;
      lines.value = stored.lines ?? [];
      migrated.value = res.migrated;
      savedAt.value = stored.savedAt ?? null;
      return true;
    } catch (e) {
      // Sauvegarde illisible : on la retire plutôt que de bloquer le jeu à chaque lancement.
      error.value = `sauvegarde ignorée : ${(e as Error).message}`;
      await repo.del(LIFE_SAVE_KEY);
      return false;
    }
  }

  async function start(seed: string): Promise<void> {
    lines.value = [];
    await run(() => engineFactory().newGame('life', seed));
    await persist();
  }

  async function choose(choiceId: string): Promise<void> {
    const v = view.value;
    if (!v || busy.value || v.ended) return;
    const choice = v.choices.find((c) => c.id === choiceId);
    if (!choice || !v.event) return;
    const line: LogLine = { turn: v.state.turn, eventText: v.event.text, choiceText: choice.text };
    await run(() => engineFactory().choose(v.state, choiceId));
    lines.value = [...lines.value, line];
    await persist();
  }

  /** Remplace la partie courante (chargement d'une sauvegarde). */
  function restore(v: TurnView, savedLines: LogLine[] = []): void {
    view.value = v;
    lines.value = savedLines;
  }

  /** Quitte la vie (après le bilan) : efface aussi la sauvegarde. */
  async function reset(): Promise<void> {
    view.value = null;
    lines.value = [];
    error.value = null;
    migrated.value = [];
    savedAt.value = null;
    await repo.del(LIFE_SAVE_KEY);
  }

  return {
    view,
    busy,
    lines,
    error,
    migrated,
    savedAt,
    state,
    ended,
    start,
    choose,
    restore,
    reset,
    hydrate,
  };
});
