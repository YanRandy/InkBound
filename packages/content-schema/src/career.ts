import { z } from 'zod';
import { ContentKey, I18nKey } from './common.js';

/**
 * Mode Carrière (esprit Uma Musume) : un scénario de N tours où l'on entraîne un personnage.
 * Voir docs/02-game-design.md §5.
 */

/** Installation d'entraînement : gains de base par stat (une principale, des secondaires). */
export const Facility = z
  .object({
    key: ContentKey,
    label: I18nKey,
    /** Stat principale (les cartes de cette spécialité y apparaissent plus souvent). */
    stat: ContentKey,
    /** Gains de base au niveau 1, par stat. */
    gains: z.record(ContentKey, z.number().positive()),
    /** Énergie consommée (négatif) ou rendue (positif). */
    energy: z.number().int().min(-40).max(10).default(-20),
  })
  .strict();
export type Facility = z.infer<typeof Facility>;

/** Objectif daté : une épreuve à passer au tour indiqué (rater = fin de carrière, sauf réessai). */
export const CareerObjective = z
  .object({
    key: ContentKey,
    label: I18nKey,
    /** Tour (0 = premier) où l'épreuve a lieu. */
    turn: z.number().int().nonnegative(),
    /** Stats qui comptent pour l'épreuve (leur somme est comparée à la cible). */
    stats: z.array(ContentKey).min(1),
    target: z.number().positive(),
  })
  .strict();
export type CareerObjective = z.infer<typeof CareerObjective>;

export const CareerScenario = z
  .object({
    key: ContentKey,
    title: I18nKey,
    turns: z.number().int().min(6).max(120),
    /** Tours par « année » du calendrier (24 = demi-mois, comme Uma). */
    turnsPerYear: z.number().int().min(4).max(48).default(24),
    facilities: z.array(Facility).min(3).max(6),
    objectives: z.array(CareerObjective).min(1),
    /** Plafond des stats pendant la carrière (×1,6 par étoile au-delà de ★1, voir §6.2). */
    statCap: z.number().positive().default(1200),
    /** Réessais d'épreuve par carrière (les « réveils » d'Uma). */
    retries: z.number().int().min(0).max(5).default(1),
  })
  .strict();
export type CareerScenario = z.infer<typeof CareerScenario>;

/** Carte de soutien : un personnage qui aide à l'entraînement (comme les cartes de soutien d'Uma). */
export const SupportCard = z
  .object({
    key: ContentKey,
    /** Personnage représenté (portrait, nom). */
    character: ContentKey,
    title: I18nKey.optional(),
    rarity: z.enum(['R', 'SR', 'SSR']).default('SR'),
    /** Stat de spécialité : la carte apparaît surtout à l'installation de cette stat. */
    specialty: ContentKey,
    /** Bonus d'entraînement quand la carte est présente (+10 % = 0.1). */
    trainingBonus: z.number().min(0).max(1).default(0.1),
    /** Bonus d'entraînement d'amitié (lien ≥ 80, à sa spécialité). */
    friendshipBonus: z.number().min(0).max(2).default(0.25),
    /** Lien de départ (0-100). */
    startBond: z.number().int().min(0).max(100).default(10),
    /** Chance (en %) d'apparaître à sa spécialité plutôt qu'ailleurs. */
    specialtyRate: z.number().int().min(0).max(100).default(40),
  })
  .strict();
export type SupportCard = z.infer<typeof SupportCard>;
