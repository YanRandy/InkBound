import {
  availableActions,
  careerAct,
  careerGrade,
  careerScore,
  newCareer,
  nextObjective,
  objectiveNow,
  previewTraining,
  trialChance,
  type CareerAction,
  type CareerLogEntry,
  type CareerState,
  type TrainingPreview,
} from '@inkbound/engine';
import type { ContentPack } from '@inkbound/content-schema';
import { defineStore } from 'pinia';
import { computed, shallowRef } from 'vue';
import { idbRepo, type SaveRepo } from '../lib/save-repo';

/** Clé de la sauvegarde automatique de la carrière en cours. */
export const CAREER_SAVE_KEY = 'inkbound.career.autosave';

let repo: SaveRepo = idbRepo;
let packRef: ContentPack | null = null;

/** Le pack à utiliser (l'app : le pack de démo ; les tests : un pack chargé à la main). */
export function provideCareerPack(p: ContentPack): void {
  packRef = p;
}
export function provideCareerRepo(r: SaveRepo): void {
  repo = r;
}
function pack(): ContentPack {
  if (!packRef) throw new Error('pack non fourni : appelle provideCareerPack()');
  return packRef;
}

/**
 * Carrière en cours. Le moteur de carrière est pur et rapide (quelques microsecondes par tour) :
 * il tourne directement dans le thread de l'interface.
 */
export const useCareerStore = defineStore('career', () => {
  const state = shallowRef<CareerState | null>(null);
  /** Dernier résultat (pour l'animation « +12 Corps »). */
  const last = shallowRef<CareerLogEntry | null>(null);

  const ended = computed(() => state.value?.ended ?? null);
  const scenario = computed(() =>
    state.value
      ? (pack().careerScenarios.find((s) => s.key === state.value!.scenario) ?? null)
      : null,
  );
  const actions = computed(() => (state.value ? availableActions(pack(), state.value) : []));
  const objective = computed(() => (state.value ? objectiveNow(pack(), state.value) : null));
  const upcoming = computed(() => (state.value ? nextObjective(pack(), state.value) : null));
  const chance = computed(() =>
    state.value && objective.value ? trialChance(pack(), state.value, objective.value.key) : 0,
  );
  const score = computed(() => (state.value ? careerScore(pack(), state.value) : 0));
  const grade = computed(() => (state.value ? careerGrade(pack(), state.value) : 'G'));

  function preview(facility: string): TrainingPreview | null {
    return state.value ? previewTraining(pack(), state.value, facility) : null;
  }

  async function persist(): Promise<void> {
    if (state.value) await repo.set(CAREER_SAVE_KEY, JSON.stringify(state.value));
  }

  async function start(trainee: string, seed: string): Promise<void> {
    const p = pack();
    const sc = p.careerScenarios[0];
    if (!sc) throw new Error('ce pack n’a pas de scénario de carrière');
    // Deck : les cartes du pack, sans celle de la stagiaire (règle §5.1), 6 au plus.
    const deck = p.supportCards
      .filter((c) => c.character !== trainee)
      .slice(0, 6)
      .map((c) => c.key);
    state.value = newCareer(p, { scenario: sc.key, trainee, deck, seed });
    last.value = null;
    await persist();
  }

  async function act(action: CareerAction): Promise<void> {
    if (!state.value) return;
    const r = careerAct(pack(), state.value, action);
    state.value = r.state;
    last.value = r.entry;
    await persist();
  }

  async function hydrate(): Promise<boolean> {
    const raw = await repo.get(CAREER_SAVE_KEY);
    if (!raw) return false;
    try {
      const s = JSON.parse(raw) as CareerState;
      // Vérifie que la sauvegarde correspond au pack actuel.
      availableActions(pack(), s);
      state.value = s;
      return true;
    } catch {
      await repo.del(CAREER_SAVE_KEY);
      return false;
    }
  }

  async function reset(): Promise<void> {
    state.value = null;
    last.value = null;
    await repo.del(CAREER_SAVE_KEY);
  }

  return {
    state,
    last,
    ended,
    scenario,
    actions,
    objective,
    upcoming,
    chance,
    score,
    grade,
    preview,
    start,
    act,
    hydrate,
    reset,
  };
});
