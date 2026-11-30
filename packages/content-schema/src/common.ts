import { z } from 'zod';

/** Identifiant de contenu : snake_case avec des points, ex. `ri.fang_yuan.qing_mao`. */
export const ContentKey = z
  .string()
  .regex(/^[a-z0-9]+(?:[._][a-z0-9]+)*$/, 'clé de contenu invalide (snake_case et points)');
export type ContentKey = z.infer<typeof ContentKey>;

/** Clé de traduction (i18n). Même format qu'une clé de contenu. */
export const I18nKey = ContentKey;

/** Étoile universelle, de 1 à 10. Un livre n'est pas obligé d'atteindre 10. */
export const UniversalStar = z.number().int().min(1).max(10);
export type UniversalStar = z.infer<typeof UniversalStar>;

/** Expression du DSL de conditions (compilée par le moteur, jamais `eval`). */
export const DslExpr = z.string().min(1);

/** Référence vers la source : édition et chapitre(s) du livre. */
export const SourceRef = z.object({
  edition: z.string().min(1),
  chapters: z.array(z.number().int().positive()).min(1),
});
export type SourceRef = z.infer<typeof SourceRef>;

/** Classe de tirage au gacha (découplée de la puissance max). */
export const PullClass = z.enum(['high', 'mid', 'common']);
export type PullClass = z.infer<typeof PullClass>;
