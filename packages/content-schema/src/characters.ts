import { z } from 'zod';
import { Appearance } from './appearance.js';
import { ContentKey, I18nKey, PullClass, SourceRef, UniversalStar } from './common.js';

export const CharacterCategory = z.enum([
  'mc',
  'main',
  'secondary',
  'npc',
  'antagonist',
  'fodder_unit',
  'beast',
]);
export type CharacterCategory = z.infer<typeof CharacterCategory>;

/** Une forme = un palier canonique = une étoile. 1 copie = forme suivante. */
export const VariantForm = z.object({
  index: z.number().int().positive(),
  star: UniversalStar,
  powerTier: ContentKey,
  name: I18nKey.optional(),
  art: z.string().optional(),
  skills: z.array(ContentKey).default([]),
  /** Surcharge facultative des plafonds calculés par la formule. */
  statCaps: z.record(z.string(), z.number().positive()).optional(),
});
export type VariantForm = z.infer<typeof VariantForm>;

/** Une variante (« alt » à la Uma) : même personnage, autre kit. */
export const CharacterVariant = z
  .object({
    key: ContentKey,
    name: I18nKey,
    pullClass: PullClass,
    baseStar: UniversalStar,
    maxStar: UniversalStar,
    /** Sous-ensemble du registre de stats du livre (3 à 7). */
    statsUsed: z.array(ContentKey).min(3).max(7),
    /** Bonus de croissance par stat, ex. { soul: 0.2 } = +20 %. */
    growth: z.record(z.string(), z.number().min(-0.5).max(1)).default({}),
    forms: z.array(VariantForm).min(1),
    careerScenarios: z.array(ContentKey).default([]),
    isGacha: z.boolean().default(true),
    source: SourceRef.optional(),
  })
  .superRefine((v, ctx) => {
    if (v.maxStar < v.baseStar) {
      ctx.addIssue({ code: 'custom', message: `${v.key} : maxStar < baseStar` });
    }
    const first = v.forms[0];
    const last = v.forms[v.forms.length - 1];
    if (first && first.star !== v.baseStar) {
      ctx.addIssue({ code: 'custom', message: `${v.key} : la forme 1 doit être à ★${v.baseStar}` });
    }
    if (last && last.star !== v.maxStar) {
      ctx.addIssue({
        code: 'custom',
        message: `${v.key} : la dernière forme doit être à ★${v.maxStar}`,
      });
    }
    v.forms.forEach((f, i) => {
      if (f.index !== i + 1) {
        ctx.addIssue({
          code: 'custom',
          message: `${v.key} : formes non contiguës (index ${f.index})`,
        });
      }
      const prev = v.forms[i - 1];
      if (prev && f.star < prev.star) {
        ctx.addIssue({ code: 'custom', message: `${v.key} : étoiles de forme décroissantes` });
      }
    });
    for (const g of Object.keys(v.growth)) {
      if (!v.statsUsed.includes(g)) {
        ctx.addIssue({
          code: 'custom',
          message: `${v.key} : croissance sur une stat non utilisée (${g})`,
        });
      }
    }
  });
export type CharacterVariant = z.infer<typeof CharacterVariant>;

export const Character = z.object({
  key: ContentKey,
  /** Entité extraite du livre (facultatif pour le pack de démo). */
  entity: z.string().optional(),
  category: CharacterCategory,
  isCollective: z.boolean().default(false),
  /** Apparence (décrite par l'IA, relue par l'admin) : sert au portrait 3D. */
  appearance: Appearance.optional(),
  variants: z.array(CharacterVariant).min(1),
});
export type Character = z.infer<typeof Character>;
