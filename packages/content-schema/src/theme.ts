import { z } from 'zod';

/**
 * Thème visuel d'un content pack. Chaque livre choisit un préréglage selon son
 * genre ; il peut ensuite surcharger quelques couleurs. Les polices restent
 * liées au préréglage (pas de chargement de police arbitraire depuis un pack).
 */
export const ThemePreset = z.enum([
  /** Encre & Or — cultivation, wuxia, xianxia (Reverend Insanity…). */
  'xianxia',
  /** Parchemin & Émeraude — fantasy occidentale, isekai médiéval. */
  'fantasy',
  /** Néon & Acier — science-fiction, cyberpunk, space opera. */
  'scifi',
  /** Rose & Nacre — romance, harem, slice of life. */
  'romance',
  /** Ardoise & Ambre — monde moderne, urbain, thriller. */
  'modern',
  /** Sang & Ébène — dark fantasy, horreur, gothique (Lord of the Mysteries…). */
  'gothic',
]);
export type ThemePreset = z.infer<typeof ThemePreset>;

/** Jetons de couleur qu'un pack a le droit de surcharger. */
export const ThemeColorToken = z.enum([
  'bg',
  'surface',
  'text',
  'muted',
  'accent',
  'accentBright',
  'seal',
  'success',
  'border',
]);
export type ThemeColorToken = z.infer<typeof ThemeColorToken>;

/** Couleur hexadécimale stricte (#rgb, #rrggbb ou #rrggbbaa). */
export const HexColor = z
  .string()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/, 'couleur hexadécimale attendue');

export const PackTheme = z
  .object({
    preset: ThemePreset,
    /** Surcharges de couleurs, appliquées par-dessus le préréglage. */
    colors: z.partialRecord(ThemeColorToken, HexColor).optional(),
    /** Rayon des cartes en pixels. */
    radius: z.number().int().min(0).max(32).optional(),
  })
  .strict();
export type PackTheme = z.infer<typeof PackTheme>;

/** Thème appliqué quand un pack n'en déclare aucun. */
export const DEFAULT_THEME: PackTheme = { preset: 'fantasy' };
