import { z } from 'zod';
import type { CareerObjective, CareerScenario, Facility, SupportCard } from './career.js';
import { ContentKey } from './common.js';

/**
 * Ce que l'IA tire d'un livre pour le mode Carrière (docs/prompts/career.md).
 *
 * L'IA décrit seulement le *récit* : où l'on s'entraîne, quelles épreuves jalonnent le parcours,
 * qui aide le héros. Elle ne fixe **aucun nombre d'équilibrage** : gains, cibles, raretés et
 * énergie sont calculés ici par `careerFromSuggestion()`, de façon déterministe, à partir des
 * valeurs testées sur le scénario démo (≈ 90 % de carrières réussies en jouant correctement).
 */
export const CareerSuggestion = z
  .object({
    /** Titre du scénario (dans la langue du livre ; l'admin le traduit). */
    title: z.string().min(1).max(80),
    /** Lieux d'entraînement : 3 à 6, chacun lié à une stat du pack. */
    facilities: z
      .array(
        z
          .object({
            name: z.string().min(1).max(40),
            stat: ContentKey,
            /** Stats secondaires (0 à 2) qu'un tel lieu entraîne aussi. */
            also: z.array(ContentKey).max(2).default([]),
            /** Lieu reposant (bibliothèque, méditation) : coûte moins d'énergie. */
            calm: z.boolean().default(false),
            chapters: z.array(z.number().int().positive()).max(10).default([]),
          })
          .strict(),
      )
      .min(3)
      .max(6),
    /** Épreuves du parcours, dans l'ordre du livre ; la dernière est la plus dure. */
    objectives: z
      .array(
        z
          .object({
            name: z.string().min(1).max(60),
            /** Position dans l'arc, de 0 (début) à 1 (fin). */
            at: z.number().min(0.1).max(1),
            stats: z.array(ContentKey).min(1),
            chapters: z.array(z.number().int().positive()).max(10).default([]),
          })
          .strict(),
      )
      .min(1)
      .max(6),
    /** Personnages qui aident le héros à progresser (futures cartes de soutien). */
    supporters: z
      .array(
        z
          .object({
            character: ContentKey,
            specialty: ContentKey,
            /** Poids dans l'histoire : 3 = mentor majeur, 1 = figurant utile. */
            importance: z.number().int().min(1).max(3),
          })
          .strict(),
      )
      .max(12)
      .default([]),
    confidence: z.number().min(0).max(1),
  })
  .strict();
export type CareerSuggestion = z.infer<typeof CareerSuggestion>;

/** Problèmes qui exigent une relecture avant de compiler (stats ou personnages inconnus, etc.). */
export function reviewCareerSuggestion(
  s: CareerSuggestion,
  ctx: { stats: readonly string[]; characters: readonly string[] },
): string[] {
  const issues: string[] = [];
  const stat = (k: string, where: string): void => {
    if (!ctx.stats.includes(k)) issues.push(`${where} : stat inconnue « ${k} »`);
  };
  s.facilities.forEach((f, i) => {
    stat(f.stat, `lieu ${i + 1}`);
    f.also.forEach((k) => stat(k, `lieu ${i + 1}`));
  });
  s.objectives.forEach((o, i) => o.stats.forEach((k) => stat(k, `épreuve ${i + 1}`)));
  s.supporters.forEach((c) => {
    if (!ctx.characters.includes(c.character)) issues.push(`personnage inconnu « ${c.character} »`);
    stat(c.specialty, `soutien ${c.character}`);
  });
  const ats = s.objectives.map((o) => o.at);
  if (ats.some((a, i) => i > 0 && a <= ats[i - 1]!)) issues.push('épreuves pas dans l’ordre');
  const covered = new Set(s.facilities.map((f) => f.stat));
  const missing = ctx.stats.filter((k) => !covered.has(k));
  if (missing.length > 0 && s.facilities.length < ctx.stats.length)
    issues.push(`stats sans lieu d’entraînement : ${missing.join(', ')}`);
  if (s.confidence < 0.6) issues.push('confiance faible : relire tout le scénario');
  return issues;
}

/** Cible par stat d'une épreuve placée à la position `p` (0-1) de la carrière, ×1 au plafond 1200. */
export function objectiveTargetPerStat(p: number, statCap = 1200): number {
  // Calé sur la démo : 120 vers 25 %, 175 vers 50 %, 270 à la fin.
  return Math.round(((80 + 195 * p) * statCap) / 1200 / 5) * 5;
}

/**
 * Transforme la suggestion relue en données de pack. Les clés de texte (`label`, `title`)
 * sont produites sous `prefix` ; l'outil d'ingestion écrit les textes dans les fichiers i18n.
 */
export function careerFromSuggestion(
  s: CareerSuggestion,
  opts: { key: string; prefix: string; turns?: number; statCap?: number },
): { scenario: CareerScenario; supportCards: SupportCard[]; texts: Record<string, string> } {
  const turns = opts.turns ?? 48;
  const statCap = opts.statCap ?? 1200;
  const texts: Record<string, string> = {};
  const slug = (t: string): string =>
    t
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 32) || 'x';
  const text = (k: string, v: string): string => {
    texts[k] = v;
    return k;
  };

  const used = new Set<string>();
  const uniq = (base: string): string => {
    let k = base;
    for (let n = 2; used.has(k); n++) k = `${base}_${n}`;
    used.add(k);
    return k;
  };

  const facilities: Facility[] = s.facilities.map((f) => {
    const id = uniq(slug(f.name));
    const gains: Record<string, number> = { [f.stat]: f.calm ? 12 : 13 };
    f.also.filter((k) => k !== f.stat).forEach((k, i) => (gains[k] = i === 0 ? 4 : 3));
    return {
      key: `${opts.key}.fac.${id}`,
      label: text(`${opts.prefix}.fac.${id}`, f.name),
      stat: f.stat,
      gains,
      energy: f.calm ? -6 : -20,
    };
  });

  const objectives: CareerObjective[] = s.objectives.map((o, i, all) => {
    const id = uniq(slug(o.name));
    // La dernière épreuve tombe au dernier tour ; les autres juste avant leur position.
    const turn = i === all.length - 1 ? turns - 1 : Math.max(2, Math.round(o.at * turns) - 1);
    return {
      key: `${opts.key}.obj.${id}`,
      label: text(`${opts.prefix}.obj.${id}`, o.name),
      turn: Math.min(turn, turns - 1),
      stats: [...new Set(o.stats)],
      target: objectiveTargetPerStat(turn / turns, statCap) * new Set(o.stats).size,
    };
  });

  // Raretés : les 2 soutiens les plus importants en SSR, les 3 suivants en SR, le reste en R.
  const ranked = [...s.supporters].sort((a, b) => b.importance - a.importance);
  const supportCards: SupportCard[] = ranked.map((c, i) => {
    const rarity = i < 2 && c.importance >= 2 ? 'SSR' : i < 5 && c.importance >= 2 ? 'SR' : 'R';
    const bonus = { SSR: [0.15, 0.35], SR: [0.1, 0.25], R: [0.05, 0.15] }[rarity];
    return {
      key: `${opts.key}.card.${slug(c.character)}`,
      character: c.character,
      rarity,
      specialty: c.specialty,
      trainingBonus: bonus[0]!,
      friendshipBonus: bonus[1]!,
      startBond: rarity === 'SSR' ? 20 : 10,
      specialtyRate: 40,
    };
  });

  const scenario: CareerScenario = {
    key: opts.key,
    title: text(`${opts.prefix}.title`, s.title),
    turns,
    turnsPerYear: 24,
    facilities,
    objectives,
    statCap,
    retries: 1,
  };
  return { scenario, supportCards, texts };
}

/** Instructions données à l'IA pour tirer un scénario de carrière d'un livre. */
export function careerPrompt(stats: readonly { key: string; label: string }[]): string {
  const statList = stats.map((s) => `${s.key} (${s.label})`).join(', ');
  return `Tu prépares le mode Carrière d'un jeu tiré d'un livre : le joueur entraîne un personnage pendant un arc du récit, comme dans Uma Musume.
Tu reçois les fiches extraites (lieux, personnages, événements, chapitres) et de courts résumés, jamais le texte intégral.

Réponds UNIQUEMENT par un objet JSON :
{"title":"…","facilities":[{"name":"…","stat":"…","also":["…"],"calm":false,"chapters":[…]}],
 "objectives":[{"name":"…","at":0.25,"stats":["…"],"chapters":[…]}],
 "supporters":[{"character":"<clé>","specialty":"…","importance":1}],"confidence":0.0}

Règles :
- Stats du jeu (utilise seulement ces clés) : ${statList}.
- title : le nom de l'arc ou du lieu de formation (une école, une secte, un tournoi…).
- facilities : 3 à 6 lieux où l'on s'entraîne vraiment dans le livre. Chacun entraîne une stat principale ("stat") et 0 à 2 secondaires ("also"). Ensemble, ils couvrent si possible toutes les stats. "calm": true pour un lieu reposant (bibliothèque, méditation).
- objectives : 1 à 6 épreuves marquantes de l'arc (examen, duel, tournoi, tribulation), dans l'ordre. "at" = position dans l'arc entre 0.1 et 1 ; la dernière vaut 1. "stats" = ce que l'épreuve met à l'épreuve.
- supporters : jusqu'à 12 personnages qui aident le héros à progresser (maître, rival, ami, marchand). Clé du personnage telle que dans les fiches. "importance" : 3 = mentor majeur, 2 = soutien récurrent, 1 = aide ponctuelle.
- Ne donne AUCUN nombre d'équilibrage (gains, cibles, énergie, rareté) : le jeu les calcule.
- Le héros lui-même n'est pas un soutien.
- confidence entre 0 et 1 (sous 0.6 si l'arc d'entraînement est surtout inventé).
- Jamais de citation du livre.`;
}
