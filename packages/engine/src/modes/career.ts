/**
 * Mode Carrière (esprit Uma Musume) : moteur pur et déterministe.
 * Formules : docs/02-game-design.md §5. Tout l'aléa passe par le RNG de l'état (sérialisable).
 */
import type { CareerScenario, ContentPack, SupportCard } from '@inkbound/content-schema';
import { Rng, type RngState } from '../core/rng.js';

export const CAREER_FORMAT = 1;

/** Motivation de -2 (au plus bas) à +2 (au top), comme les 5 niveaux d'Uma. */
export type Motivation = -2 | -1 | 0 | 1 | 2;
export const MOTIVATION_MULT: Record<Motivation, number> = {
  [-2]: -0.2,
  [-1]: -0.1,
  0: 0,
  1: 0.1,
  2: 0.2,
};

export const MAX_ENERGY = 100;
/** Liens ≥ ce seuil : entraînement d'amitié à la spécialité de la carte. */
export const FRIENDSHIP_THRESHOLD = 80;
/** Entraînements nécessaires pour monter une installation d'un niveau (max 5). */
export const TRAININGS_PER_LEVEL = 4;
export const MAX_FACILITY_LEVEL = 5;

export interface CareerLogEntry {
  readonly turn: number;
  readonly action: CareerAction['type'];
  readonly facility?: string;
  readonly deltas: Readonly<Record<string, number>>;
  readonly energy: number;
  readonly outcome: 'ok' | 'fail' | 'friendship' | 'passed' | 'failed' | 'retried';
}

export interface CareerState {
  readonly v: typeof CAREER_FORMAT;
  readonly scenario: string;
  readonly trainee: string;
  readonly deck: readonly string[];
  readonly seed: string;
  readonly rng: RngState;
  /** Tour en cours (0 = premier). */
  readonly turn: number;
  readonly stats: Readonly<Record<string, number>>;
  readonly energy: number;
  readonly motivation: Motivation;
  readonly injured: boolean;
  readonly bonds: Readonly<Record<string, number>>;
  readonly facilityCounts: Readonly<Record<string, number>>;
  /** Cartes présentes à chaque installation pour ce tour. */
  readonly placement: Readonly<Record<string, readonly string[]>>;
  readonly objectivesPassed: readonly string[];
  readonly retriesLeft: number;
  readonly log: readonly CareerLogEntry[];
  readonly ended: {
    readonly reason: 'complete' | 'failed_objective';
    readonly turn: number;
  } | null;
}

export type CareerAction =
  | { type: 'train'; facility: string }
  | { type: 'rest' }
  | { type: 'outing' }
  | { type: 'infirmary' }
  | { type: 'trial' }
  | { type: 'retry' }
  | { type: 'giveup' };

export interface TrainingPreview {
  readonly facility: string;
  readonly level: number;
  readonly gains: Readonly<Record<string, number>>;
  readonly energy: number;
  /** Risque d'échec en % (0-99). */
  readonly failRate: number;
  readonly cards: readonly string[];
  /** Cartes en entraînement d'amitié (lien au max, à leur spécialité). */
  readonly friendship: readonly string[];
}

export class CareerError extends Error {}

interface Ctx {
  readonly scenario: CareerScenario;
  readonly cards: ReadonlyMap<string, SupportCard>;
  readonly growth: Readonly<Record<string, number>>;
  readonly statKeys: readonly string[];
}

function context(
  pack: ContentPack,
  state: Pick<CareerState, 'scenario' | 'trainee' | 'deck'>,
): Ctx {
  const scenario = pack.careerScenarios.find((s) => s.key === state.scenario);
  if (!scenario) throw new CareerError(`scénario inconnu : ${state.scenario}`);
  const trainee = pack.characters.find((c) => c.key === state.trainee);
  if (!trainee) throw new CareerError(`personnage inconnu : ${state.trainee}`);
  const cards = new Map(
    pack.supportCards.filter((c) => state.deck.includes(c.key)).map((c) => [c.key, c]),
  );
  return {
    scenario,
    cards,
    growth: trainee.variants[0]?.growth ?? {},
    statKeys: pack.stats.map((s) => s.key),
  };
}

/** Répartit les cartes du deck sur les installations (ou absentes) pour le tour. */
function placeCards(ctx: Ctx, deck: readonly string[], rng: Rng): Record<string, string[]> {
  const placement: Record<string, string[]> = Object.fromEntries(
    ctx.scenario.facilities.map((f) => [f.key, []]),
  );
  const others = ctx.scenario.facilities.length - 1;
  for (const key of deck) {
    const card = ctx.cards.get(key);
    if (!card) continue;
    const entries = ctx.scenario.facilities.map((f) => ({
      value: f.key as string | null,
      weight:
        f.stat === card.specialty
          ? card.specialtyRate
          : (100 - card.specialtyRate) / Math.max(1, others),
    }));
    // La carte peut aussi être absente ce tour-ci (comme dans Uma).
    entries.push({ value: null, weight: 25 });
    const where = rng.weighted(entries);
    if (where) placement[where]!.push(key);
  }
  return placement;
}

export interface NewCareerParams {
  scenario: string;
  trainee: string;
  /** 5 cartes à soi + 1 empruntée (6 au plus). */
  deck: readonly string[];
  seed: string;
  /** Stats de départ (sinon : base de 80 par stat, pour un ★1). */
  startStats?: Record<string, number>;
}

export function newCareer(pack: ContentPack, p: NewCareerParams): CareerState {
  if (p.deck.length > 6) throw new CareerError('6 cartes au plus (5 + 1 empruntée)');
  const ctx = context(pack, p);
  const rng = Rng.fromSeed(`career:${p.seed}`);
  const stats = Object.fromEntries(ctx.statKeys.map((k) => [k, p.startStats?.[k] ?? 80]));
  const bonds = Object.fromEntries([...ctx.cards.values()].map((c) => [c.key, c.startBond]));
  const state: CareerState = {
    v: CAREER_FORMAT,
    scenario: p.scenario,
    trainee: p.trainee,
    deck: [...p.deck],
    seed: p.seed,
    rng: rng.getState(),
    turn: 0,
    stats,
    energy: MAX_ENERGY,
    motivation: 0,
    injured: false,
    bonds,
    facilityCounts: Object.fromEntries(ctx.scenario.facilities.map((f) => [f.key, 0])),
    placement: placeCards(ctx, p.deck, rng),
    objectivesPassed: [],
    retriesLeft: ctx.scenario.retries,
    log: [],
    ended: null,
  };
  return { ...state, rng: rng.getState() };
}

export function facilityLevel(state: CareerState, facility: string): number {
  return Math.min(
    MAX_FACILITY_LEVEL,
    1 + Math.floor((state.facilityCounts[facility] ?? 0) / TRAININGS_PER_LEVEL),
  );
}

/** Risque d'échec (%) selon l'énergie : nul au-dessus de 50, puis monte vite. */
export function failRate(energy: number, injured: boolean): number {
  const base = energy >= 50 ? 0 : (50 - energy) * 1.8;
  return Math.min(99, Math.round(base + (injured ? 15 : 0)));
}

/** Objectif du tour en cours, s'il y en a un (ce tour est alors réservé à l'épreuve). */
export function objectiveNow(pack: ContentPack, state: CareerState) {
  const sc = context(pack, state).scenario;
  return (
    sc.objectives.find((o) => o.turn === state.turn && !state.objectivesPassed.includes(o.key)) ??
    null
  );
}

/** Prochain objectif (pour l'afficher : « dans N tours »). */
export function nextObjective(pack: ContentPack, state: CareerState) {
  const sc = context(pack, state).scenario;
  return (
    sc.objectives
      .filter((o) => o.turn >= state.turn && !state.objectivesPassed.includes(o.key))
      .sort((a, b) => a.turn - b.turn)[0] ?? null
  );
}

/** Aperçu d'un entraînement : gains, énergie, risque d'échec, cartes présentes. */
export function previewTraining(
  pack: ContentPack,
  state: CareerState,
  facilityKey: string,
): TrainingPreview {
  const ctx = context(pack, state);
  const facility = ctx.scenario.facilities.find((f) => f.key === facilityKey);
  if (!facility) throw new CareerError(`installation inconnue : ${facilityKey}`);
  const level = facilityLevel(state, facilityKey);
  const cards = state.placement[facilityKey] ?? [];
  let trainingBonus = 0;
  let friendshipMult = 1;
  const friendship: string[] = [];
  for (const key of cards) {
    const card = ctx.cards.get(key)!;
    trainingBonus += card.trainingBonus;
    if (card.specialty === facility.stat && (state.bonds[key] ?? 0) >= FRIENDSHIP_THRESHOLD) {
      friendshipMult *= 1 + card.friendshipBonus;
      friendship.push(key);
    }
  }
  const levelMult = 1 + 0.12 * (level - 1);
  const mot = MOTIVATION_MULT[state.motivation];
  const injury = state.injured ? 0.8 : 1;
  const gains: Record<string, number> = {};
  for (const [stat, base] of Object.entries(facility.gains)) {
    const growth = 1 + (ctx.growth[stat] ?? 0);
    // Chaque carte présente ajoute aussi +1 à chaque stat de l'installation (« soutien »).
    const raw =
      (base * levelMult + cards.length) *
      (1 + trainingBonus) *
      (1 + mot) *
      growth *
      friendshipMult *
      injury;
    const room = ctx.scenario.statCap - (state.stats[stat] ?? 0);
    gains[stat] = Math.max(0, Math.min(room, Math.round(raw)));
  }
  return {
    facility: facilityKey,
    level,
    gains,
    energy: facility.energy,
    failRate: failRate(state.energy, state.injured),
    cards,
    friendship,
  };
}

function clampEnergy(e: number): number {
  return Math.max(0, Math.min(MAX_ENERGY, e));
}
function motivationStep(m: Motivation, d: number): Motivation {
  return Math.max(-2, Math.min(2, m + d)) as Motivation;
}

/** Actions possibles à ce tour. */
export function availableActions(pack: ContentPack, state: CareerState): CareerAction['type'][] {
  if (state.ended) return [];
  if (objectiveNow(pack, state)) {
    const last = state.log.at(-1);
    // Épreuve ratée à ce tour : réessayer (réveil) ou abandonner.
    if (last && last.turn === state.turn && last.outcome === 'failed') return ['retry', 'giveup'];
    return ['trial'];
  }
  const out: CareerAction['type'][] = ['train', 'rest', 'outing'];
  if (state.injured) out.push('infirmary');
  return out;
}

/** Chance de réussir une épreuve : la somme des stats comparée à la cible (5 %… 98 %). */
export function trialChance(pack: ContentPack, state: CareerState, objectiveKey: string): number {
  const sc = context(pack, state).scenario;
  const o = sc.objectives.find((x) => x.key === objectiveKey);
  if (!o) throw new CareerError(`objectif inconnu : ${objectiveKey}`);
  const power = o.stats.reduce((sum, k) => sum + (state.stats[k] ?? 0), 0);
  const ratio = power / o.target;
  return Math.max(0.05, Math.min(0.98, 0.5 + (ratio - 1) * 2.2));
}

export interface CareerStepResult {
  readonly state: CareerState;
  readonly entry: CareerLogEntry;
}

/** Joue une action et passe au tour suivant. */
export function careerAct(
  pack: ContentPack,
  state: CareerState,
  action: CareerAction,
): CareerStepResult {
  if (state.ended) throw new CareerError('la carrière est terminée');
  const ctx = context(pack, state);
  const allowed = availableActions(pack, state);
  if (!allowed.includes(action.type)) {
    throw new CareerError(`action impossible à ce tour : ${action.type}`);
  }
  const rng = Rng.fromState(state.rng);
  const stats = { ...state.stats };
  let energy = state.energy;
  let motivation = state.motivation;
  let injured = state.injured;
  const bonds = { ...state.bonds };
  const counts = { ...state.facilityCounts };
  let passed = state.objectivesPassed;
  let retriesLeft = state.retriesLeft;
  let ended: CareerState['ended'] = null;
  const deltas: Record<string, number> = {};
  let outcome: CareerLogEntry['outcome'] = 'ok';
  let facilityKey: string | undefined;
  let advance = true;

  switch (action.type) {
    case 'train': {
      const pv = previewTraining(pack, state, action.facility);
      facilityKey = action.facility;
      energy = clampEnergy(energy + pv.energy);
      if (rng.chance(pv.failRate / 100)) {
        // Échec : perte sur la stat principale, moral en baisse, risque de blessure.
        outcome = 'fail';
        const main = ctx.scenario.facilities.find((f) => f.key === action.facility)!.stat;
        const loss = Math.min(stats[main] ?? 0, 5 + rng.int(0, 5));
        stats[main] = (stats[main] ?? 0) - loss;
        deltas[main] = -loss;
        motivation = motivationStep(motivation, -1);
        if (rng.chance(0.35)) injured = true;
      } else {
        outcome = pv.friendship.length ? 'friendship' : 'ok';
        for (const [k, g] of Object.entries(pv.gains)) {
          stats[k] = (stats[k] ?? 0) + g;
          deltas[k] = g;
        }
        counts[action.facility] = (counts[action.facility] ?? 0) + 1;
        for (const c of pv.cards) bonds[c] = Math.min(100, (bonds[c] ?? 0) + 7);
      }
      break;
    }
    case 'rest': {
      const gain = rng.weighted([
        { value: 30, weight: 25 },
        { value: 50, weight: 50 },
        { value: 70, weight: 25 },
      ]);
      energy = clampEnergy(energy + gain);
      break;
    }
    case 'outing': {
      motivation = motivationStep(motivation, 1);
      energy = clampEnergy(energy + 10);
      break;
    }
    case 'infirmary': {
      injured = false;
      energy = clampEnergy(energy + 20);
      break;
    }
    case 'giveup': {
      outcome = 'failed';
      ended = { reason: 'failed_objective', turn: state.turn };
      advance = false;
      break;
    }
    case 'trial':
    case 'retry': {
      const o = objectiveNow(pack, state);
      if (!o) throw new CareerError('aucune épreuve à ce tour');
      if (action.type === 'retry') retriesLeft -= 1;
      energy = clampEnergy(energy - (action.type === 'retry' ? 5 : 15));
      if (rng.chance(trialChance(pack, state, o.key))) {
        outcome = 'passed';
        passed = [...passed, o.key];
        // Victoire : bonus de toutes les stats de l'épreuve et du moral.
        for (const k of o.stats) {
          const g = Math.min(ctx.scenario.statCap - (stats[k] ?? 0), 10);
          stats[k] = (stats[k] ?? 0) + g;
          deltas[k] = g;
        }
        motivation = motivationStep(motivation, 1);
      } else {
        // Échec : on reste sur ce tour ; sans réveil restant, la carrière s'arrête.
        outcome = 'failed';
        advance = false;
        if (retriesLeft <= 0) ended = { reason: 'failed_objective', turn: state.turn };
      }
      break;
    }
  }

  const nextTurn = advance ? state.turn + 1 : state.turn;
  if (!ended && nextTurn >= ctx.scenario.turns) ended = { reason: 'complete', turn: state.turn };
  const entry: CareerLogEntry = {
    turn: state.turn,
    action: action.type,
    ...(facilityKey ? { facility: facilityKey } : {}),
    deltas,
    energy,
    outcome,
  };
  const next: CareerState = {
    ...state,
    turn: ended ? state.turn : nextTurn,
    stats,
    energy,
    motivation,
    injured,
    bonds,
    facilityCounts: counts,
    objectivesPassed: passed,
    retriesLeft,
    log: [...state.log, entry],
    ended,
    placement: advance && !ended ? placeCards(ctx, state.deck, rng) : state.placement,
  };
  return { state: { ...next, rng: rng.getState() }, entry };
}

/** Rangs universels, du plus faible au plus fort (affichés dans le vocabulaire du livre plus tard). */
export const CAREER_GRADES = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS'] as const;
export type CareerGrade = (typeof CAREER_GRADES)[number];

/** Note finale : f(x) = x^1.35 par stat (se spécialiser paie) + bonus d'objectifs. */
export function careerScore(pack: ContentPack, state: CareerState): number {
  const sc = context(pack, state).scenario;
  const statPart = Object.values(state.stats).reduce(
    (s, x) => s + Math.pow(Math.max(0, x), 1.35),
    0,
  );
  return Math.round(statPart + state.objectivesPassed.length * 0.05 * Math.pow(sc.statCap, 1.35));
}

/** Rang de la note, relatif au plafond du scénario. */
export function careerGrade(pack: ContentPack, state: CareerState): CareerGrade {
  const ctx = context(pack, state);
  const ref = ctx.statKeys.length * Math.pow(ctx.scenario.statCap, 1.35) * 0.55;
  const r = careerScore(pack, state) / ref;
  const steps = [0.04, 0.08, 0.14, 0.22, 0.32, 0.45, 0.6, 0.78];
  let i = 0;
  while (i < steps.length && r >= steps[i]!) i++;
  return CAREER_GRADES[i]!;
}

/** Instantané de fin de carrière : le Vétéran. */
export interface Veteran {
  readonly character: string;
  readonly scenario: string;
  readonly stats: Readonly<Record<string, number>>;
  readonly score: number;
  readonly grade: CareerGrade;
  readonly objectivesPassed: readonly string[];
  readonly seed: string;
}

export function toVeteran(pack: ContentPack, state: CareerState): Veteran {
  if (!state.ended) throw new CareerError('la carrière n’est pas terminée');
  return {
    character: state.trainee,
    scenario: state.scenario,
    stats: state.stats,
    score: careerScore(pack, state),
    grade: careerGrade(pack, state),
    objectivesPassed: state.objectivesPassed,
    seed: state.seed,
  };
}

/** Calendrier : année, mois (0-11) et moitié (début / fin) du tour. */
export function careerDate(scenario: Pick<CareerScenario, 'turnsPerYear'>, turn: number) {
  const perYear = scenario.turnsPerYear;
  const inYear = turn % perYear;
  const perMonth = perYear / 12;
  return {
    year: Math.floor(turn / perYear) + 1,
    month: Math.floor(inYear / Math.max(1, perMonth)) % 12,
    late: perMonth >= 2 ? inYear % perMonth >= perMonth / 2 : false,
  };
}
