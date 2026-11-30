import { z } from 'zod';
import { ContentKey } from './common.js';

/**
 * Apparence d'un personnage, décrite par l'IA à partir du livre (jamais de citation),
 * puis relue par l'admin. Le générateur de portraits (tools/portraits, Blender + MPFB2)
 * transforme ces traits en buste 3D cel-shading.
 * Les valeurs sont des listes fermées : chacune correspond à un réglage du générateur.
 */
export const SkinTone = z.enum([
  'porcelain',
  'fair',
  'light',
  'medium',
  'olive',
  'tan',
  'brown',
  'dark',
]);
export const HairColor = z.enum([
  'black',
  'dark_brown',
  'brown',
  'auburn',
  'red',
  'blonde',
  'platinum',
  'white',
  'grey',
  'silver',
  'blue',
  'green',
  'purple',
  'pink',
]);
export const EyeColor = z.enum([
  'black',
  'brown',
  'hazel',
  'amber',
  'green',
  'blue',
  'grey',
  'red',
  'gold',
  'purple',
  'silver',
]);
export const OutfitColor = z.enum([
  'white',
  'black',
  'grey',
  'silver',
  'red',
  'crimson',
  'orange',
  'gold',
  'yellow',
  'green',
  'jade',
  'teal',
  'blue',
  'navy',
  'purple',
  'pink',
  'brown',
  'beige',
]);
export const Accessory = z.enum(['eyepatch', 'scar', 'earrings', 'hairpin']);

export const Appearance = z
  .object({
    /** `creature` : bête, monstre, esprit — pas de portrait humain (icône à la place). */
    kind: z.enum(['human', 'creature']).default('human'),
    sex: z.enum(['female', 'male', 'other']),
    /** Âge apparent en années (le portrait suit l'âge). */
    age: z.number().int().min(1).max(150),
    build: z.enum(['slim', 'average', 'athletic', 'muscular', 'heavy']).default('average'),
    height: z.enum(['short', 'average', 'tall']).default('average'),
    /** Origine visuelle (mélange des morphologies MakeHuman), valeurs de 0 à 1. */
    origin: z
      .object({
        asian: z.number().min(0).max(1).optional(),
        caucasian: z.number().min(0).max(1).optional(),
        african: z.number().min(0).max(1).optional(),
      })
      .strict()
      .refine(
        (o) => (o.asian ?? 0) + (o.caucasian ?? 0) + (o.african ?? 0) > 0,
        'au moins une origine',
      ),
    skinTone: SkinTone,
    hairColor: HairColor,
    hairLength: z.enum(['bald', 'buzz', 'short', 'medium', 'long', 'very_long']),
    hairStyle: z
      .enum(['loose', 'bun', 'topknot', 'twin_buns', 'ponytail', 'spiky'])
      .default('loose'),
    fringe: z.enum(['none', 'full', 'parted', 'side']).default('full'),
    eyeColor: EyeColor,
    brows: z.enum(['thin', 'normal', 'thick']).default('normal'),
    facialHair: z.enum(['none', 'mustache', 'goatee', 'beard', 'long_beard']).default('none'),
    /** Expression habituelle (le caractère du personnage). */
    expression: z.enum(['neutral', 'smile', 'stern', 'smirk']).default('neutral'),
    outfit: z
      .object({
        kind: z.enum(['robe', 'hanfu', 'noble', 'armor', 'modern', 'rags']),
        color: OutfitColor,
        trim: OutfitColor,
        sash: OutfitColor.optional(),
      })
      .strict(),
    accessories: z.array(Accessory).max(4).default([]),
    accentColor: OutfitColor.optional(),
    /** Rendu : `anime` (grands yeux) ou `semi` (plus réaliste). */
    style: z.enum(['anime', 'semi']).default('anime'),
  })
  .strict();
export type Appearance = z.infer<typeof Appearance>;

/** Réponse de l'IA pour un personnage. */
export const AppearanceSuggestion = z
  .object({
    character: ContentKey,
    appearance: Appearance,
    confidence: z.number().min(0).max(1),
    /** Chapitres où l'apparence est décrite (pour la relecture), sans citation. */
    chapters: z.array(z.number().int().positive()).max(20).default([]),
    /** Traits devinés faute de description (l'admin vérifie ceux-là en priorité). */
    guessed: z.array(z.string()).max(20).default([]),
  })
  .strict();
export type AppearanceSuggestion = z.infer<typeof AppearanceSuggestion>;

const list = (e: { options: readonly string[] }): string => e.options.join(', ');

/** Instructions données à l'IA pour décrire l'apparence d'un personnage (générées depuis le schéma). */
export function appearancePrompt(): string {
  const shape = Appearance.shape;
  return `Tu décris l'apparence physique d'un personnage de livre pour générer son portrait 3D.
Tu reçois les fiches extraites (nom, rôle, chapitres) et de courts résumés de passages qui le décrivent, jamais le texte intégral.

Règles :
- Réponds UNIQUEMENT par un objet JSON : {"character":"<clé>","appearance":{…},"confidence":0.0,"chapters":[…],"guessed":[…]}.
- Chaque valeur doit venir de ces listes, sans en inventer :
  kind : ${list(shape.kind.unwrap())} · sex : ${list(shape.sex)} · build : ${list(shape.build.unwrap())} · height : ${list(shape.height.unwrap())}
  skinTone : ${list(SkinTone)}
  hairColor : ${list(HairColor)} · hairLength : ${list(shape.hairLength)} · hairStyle : ${list(shape.hairStyle.unwrap())} · fringe : ${list(shape.fringe.unwrap())}
  eyeColor : ${list(EyeColor)} · brows : ${list(shape.brows.unwrap())} · facialHair : ${list(shape.facialHair.unwrap())} · expression : ${list(shape.expression.unwrap())}
  outfit.kind : ${list(shape.outfit.shape.kind)} · couleurs (outfit.color, outfit.trim, outfit.sash, accentColor) : ${list(OutfitColor)}
  accessories (4 au plus) : ${list(Accessory)}
- age : âge apparent au moment où le joueur le rencontre (entier).
- origin : mélange asian / caucasian / african entre 0 et 1, d'après le cadre du livre (un monde de xianxia chinois → asian: 1).
- Ce que le livre ne dit pas, devine-le de façon cohérente avec le rôle et le cadre, et liste ces clés dans "guessed".
- confidence : entre 0 et 1 (sous 0.6 si l'apparence est surtout devinée).
- Bête, monstre ou esprit non humain : kind "creature" (les autres champs restent remplis au plus proche).
- Jamais de citation du livre.`;
}
