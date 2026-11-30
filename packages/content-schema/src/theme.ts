import { z } from 'zod';

/**
 * Thème visuel d'un content pack, en deux couches :
 * - le **style** fixe la mise en page, les décors, les polices et les fonds ;
 * - la **palette** colore ce style (accents, sceaux, couleurs des stats).
 * Les deux sont choisis selon les **genres** du livre : par l'IA à l'ingestion
 * (voir docs/prompts/theme-selection.md), puis relus par un admin.
 */
export const ThemeStyle = z.enum([
  /** Chronique (esprit 1in8billion) : sombre, scène pixel-art, fiche du destin, police slab. */
  'chronique',
  /** Académie (esprit Uma Musume) : lumineux, personnage, dialogue, rangs en lettres. */
  'academie',
  /** Rouleau d'encre (xianxia) : papier de riz, lavis, calligraphie, sceaux. */
  'rouleau',
]);
export type ThemeStyle = z.infer<typeof ThemeStyle>;

export const ThemePreset = z.enum([
  /** Jade, vermillon, or — cultivation, wuxia (Reverend Insanity…). */
  'xianxia',
  /** Émeraude et ambre — fantasy occidentale, isekai. */
  'fantasy',
  /** Cyan néon et magenta — science-fiction, cyberpunk. */
  'scifi',
  /** Rose et pêche — romance, harem, slice of life. */
  'romance',
  /** Ambre et ardoise — monde moderne, thriller. */
  'modern',
  /** Sang et laiton — dark fantasy, horreur (Lord of the Mysteries…). */
  'gothic',
]);
export type ThemePreset = z.infer<typeof ThemePreset>;

/** Genres reconnus. L'IA doit choisir dans cette liste (le premier est le genre principal). */
export const BookGenre = z.enum([
  'xianxia',
  'wuxia',
  'historical_asian',
  'mythology_asian',
  'fantasy',
  'isekai',
  'litrpg',
  'school',
  'sports',
  'idol',
  'romance',
  'harem',
  'slice_of_life',
  'scifi',
  'cyberpunk',
  'modern',
  'thriller',
  'mystery',
  'literary',
  'realistic',
  'horror',
  'gothic',
  'dark_fantasy',
]);
export type BookGenre = z.infer<typeof BookGenre>;

/** Règles par défaut : genre → style + palette. Source de vérité, aussi donnée à l'IA. */
export const THEME_RULES: Record<BookGenre, { style: ThemeStyle; preset: ThemePreset }> = {
  xianxia: { style: 'rouleau', preset: 'xianxia' },
  wuxia: { style: 'rouleau', preset: 'xianxia' },
  historical_asian: { style: 'rouleau', preset: 'xianxia' },
  mythology_asian: { style: 'rouleau', preset: 'xianxia' },
  fantasy: { style: 'academie', preset: 'fantasy' },
  isekai: { style: 'academie', preset: 'fantasy' },
  litrpg: { style: 'academie', preset: 'fantasy' },
  school: { style: 'academie', preset: 'fantasy' },
  sports: { style: 'academie', preset: 'fantasy' },
  idol: { style: 'academie', preset: 'romance' },
  romance: { style: 'academie', preset: 'romance' },
  harem: { style: 'academie', preset: 'romance' },
  slice_of_life: { style: 'academie', preset: 'romance' },
  scifi: { style: 'chronique', preset: 'scifi' },
  cyberpunk: { style: 'chronique', preset: 'scifi' },
  modern: { style: 'chronique', preset: 'modern' },
  thriller: { style: 'chronique', preset: 'modern' },
  mystery: { style: 'chronique', preset: 'modern' },
  literary: { style: 'chronique', preset: 'modern' },
  realistic: { style: 'chronique', preset: 'modern' },
  horror: { style: 'chronique', preset: 'gothic' },
  gothic: { style: 'chronique', preset: 'gothic' },
  dark_fantasy: { style: 'chronique', preset: 'gothic' },
};

/** Style naturel d'une palette, quand un pack ne donne que la palette. */
export const STYLE_OF_PRESET: Record<ThemePreset, ThemeStyle> = {
  xianxia: 'rouleau',
  fantasy: 'academie',
  scifi: 'chronique',
  romance: 'academie',
  modern: 'chronique',
  gothic: 'chronique',
};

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

/** Qui a choisi le thème : l'IA à l'ingestion, un admin, ou la valeur par défaut. */
export const ThemeSource = z.enum(['ai', 'admin', 'default']);

export const PackTheme = z
  .object({
    preset: ThemePreset,
    /** Style de l'interface. Absent : celui de la palette (STYLE_OF_PRESET). */
    style: ThemeStyle.optional(),
    /** Genres du livre, du principal au secondaire (au plus 4). */
    genres: z.array(BookGenre).max(4).optional(),
    source: ThemeSource.optional(),
    /** Surcharges de couleurs, appliquées par-dessus le style et la palette. */
    colors: z.partialRecord(ThemeColorToken, HexColor).optional(),
    /** Rayon des cartes en pixels. */
    radius: z.number().int().min(0).max(32).optional(),
  })
  .strict();
export type PackTheme = z.infer<typeof PackTheme>;

/** Thème appliqué quand un pack n'en déclare aucun. */
export const DEFAULT_THEME: PackTheme = { preset: 'fantasy' };

/** Style effectif d'un thème. */
export function themeStyle(theme: PackTheme): ThemeStyle {
  return theme.style ?? STYLE_OF_PRESET[theme.preset];
}

/**
 * Thème par défaut pour une liste de genres : le genre principal (le premier) décide.
 * Liste vide : le thème par défaut.
 */
export function themeForGenres(genres: readonly BookGenre[]): PackTheme {
  const main = genres[0];
  if (!main) return { ...DEFAULT_THEME, source: 'default' };
  const rule = THEME_RULES[main];
  return { ...rule, genres: [...genres].slice(0, 4), source: 'default' };
}

/**
 * Réponse attendue de l'IA quand elle classe un livre (docs/prompts/theme-selection.md).
 * Validée avant d'être proposée à l'admin.
 */
export const ThemeSuggestion = z
  .object({
    genres: z.array(BookGenre).min(1).max(4),
    style: ThemeStyle,
    preset: ThemePreset,
    /** Confiance de l'IA, de 0 à 1. Sous 0,6 l'admin doit trancher. */
    confidence: z.number().min(0).max(1),
    /** Justification courte, sans citation du livre. */
    reasons: z.string().min(1).max(400),
  })
  .strict();
export type ThemeSuggestion = z.infer<typeof ThemeSuggestion>;

/** Points à signaler à l'admin dans une proposition de l'IA (vide : rien à signaler). */
export function reviewThemeSuggestion(s: ThemeSuggestion): string[] {
  const notes: string[] = [];
  const rule = THEME_RULES[s.genres[0]!];
  if (s.style !== rule.style)
    notes.push(
      `style « ${s.style} » différent de la règle (« ${rule.style} » pour ${s.genres[0]})`,
    );
  if (s.preset !== rule.preset)
    notes.push(
      `palette « ${s.preset} » différente de la règle (« ${rule.preset} » pour ${s.genres[0]})`,
    );
  if (s.confidence < 0.6) notes.push(`confiance faible (${s.confidence})`);
  return notes;
}

/** Thème final à partir d'une proposition de l'IA acceptée. */
export function themeFromSuggestion(s: ThemeSuggestion): PackTheme {
  return { style: s.style, preset: s.preset, genres: s.genres, source: 'ai' };
}

const STYLE_LABELS: Record<ThemeStyle, string> = {
  chronique:
    'Chronique — sombre et documentaire (esprit 1in8billion) : scène pixel-art, fiche du destin, police slab.',
  academie:
    'Académie — lumineux et énergique (esprit Uma Musume) : personnage, boîte de dialogue, rangs en lettres.',
  rouleau: "Rouleau d'encre — xianxia : papier de riz, lavis, calligraphie, sceaux.",
};

/**
 * Instructions données à l'IA pour classer un livre. Générées depuis THEME_RULES :
 * le texte ne peut pas diverger des règles du code.
 */
export function themeSelectionPrompt(): string {
  const rules = BookGenre.options
    .map((g) => `- ${g} → style ${THEME_RULES[g].style}, palette ${THEME_RULES[g].preset}`)
    .join('\n');
  const styles = ThemeStyle.options.map((s) => `- ${s} : ${STYLE_LABELS[s]}`).join('\n');
  return `Tu classes un livre pour choisir le thème visuel de son jeu.
Tu reçois des métadonnées extraites (titre, synopsis court, système de puissance, lieux, personnages principaux), jamais le texte intégral.

1. Choisis de 1 à 4 genres, du principal au secondaire, UNIQUEMENT dans cette liste :
${BookGenre.options.join(', ')}.
2. Le genre principal fixe le style et la palette selon ces règles :
${rules}
3. Tu peux t'écarter des règles seulement si le ton du livre le justifie clairement (ex. une romance très sombre → palette gothic). Explique-le dans « reasons ».
4. Styles disponibles :
${styles}
5. Réponds UNIQUEMENT par un objet JSON, sans texte autour :
{"genres":["…"],"style":"…","preset":"…","confidence":0.0,"reasons":"…"}
- confidence entre 0 et 1 (sous 0.6 si le livre est ambigu) ;
- reasons : 400 caractères au plus, en français, sans citer le livre.`;
}
