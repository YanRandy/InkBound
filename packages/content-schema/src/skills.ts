import { z } from 'zod';
import { ContentKey, DslExpr, I18nKey } from './common.js';

/**
 * Compétence débloquée par une forme (VariantForm.skills) ou achetée en carrière.
 * `effect` reste libre tant que le moteur de combat n'existe pas (Sprint 9).
 */
export const Skill = z
  .object({
    key: ContentKey,
    name: I18nKey,
    kind: z.enum(['passive', 'active', 'unique', 'career']),
    /** Coût en points de compétence (carrière) ; 0 = gratuite. */
    cost: z.number().int().nonnegative().default(0),
    /** Condition de déclenchement (DSL), ex. `stat("essence") > 300`. */
    when: DslExpr.optional(),
    effect: z.record(z.string(), z.unknown()).default({}),
  })
  .strict();
export type Skill = z.infer<typeof Skill>;
