import { z } from 'zod';

/**
 * Règles d'une bannière (docs/02-game-design.md §3).
 * Valeurs par défaut = décisions du brief v0.3.
 */
export const BannerType = z.enum(['char_limited', 'artifact_limited', 'standard', 'beginner']);
export type BannerType = z.infer<typeof BannerType>;

export const BannerRules = z
  .object({
    type: BannerType,
    hardPity: z.number().int().positive().default(60),
    softStart: z.number().int().positive().default(46),
    softStep: z.number().min(0).max(1).default(0.07),
    baseHigh: z.number().min(0).max(1).default(0.01),
    baseMid: z.number().min(0).max(1).default(0.09),
    midPity: z.number().int().positive().default(10),
    /** 0.5 persos, 0.75 artefacts, null = pas de mis en avant (standard). */
    featuredRate: z.number().min(0).max(1).nullable(),
    /** Le bonus de bienvenue (1 fois par compte) peut-il s'appliquer ici ? */
    welcomeGuaranteeEligible: z.boolean(),
    costCurrencyRole: z.enum(['pull_ticket_limited', 'pull_ticket_standard']),
  })
  .superRefine((r, ctx) => {
    const limited = r.type === 'char_limited' || r.type === 'artifact_limited';
    if (r.softStart > r.hardPity) {
      ctx.addIssue({ code: 'custom', message: 'softStart doit être ≤ hardPity' });
    }
    if (limited && r.featuredRate === null) {
      ctx.addIssue({ code: 'custom', message: 'une bannière limitée doit avoir un featuredRate' });
    }
    if (!limited && r.welcomeGuaranteeEligible) {
      ctx.addIssue({
        code: 'custom',
        message: 'le bonus de bienvenue ne s’applique pas hors bannière limitée',
      });
    }
    if (limited !== (r.costCurrencyRole === 'pull_ticket_limited')) {
      ctx.addIssue({
        code: 'custom',
        message: 'limitée ⇔ ticket limité ; standard/débutant ⇔ ticket standard',
      });
    }
  });
export type BannerRules = z.infer<typeof BannerRules>;

/** Préréglages conformes au brief v0.3. */
export const BANNER_PRESETS = {
  char_limited: {
    type: 'char_limited',
    featuredRate: 0.5,
    welcomeGuaranteeEligible: true,
    costCurrencyRole: 'pull_ticket_limited',
  },
  artifact_limited: {
    type: 'artifact_limited',
    featuredRate: 0.75,
    welcomeGuaranteeEligible: true,
    costCurrencyRole: 'pull_ticket_limited',
  },
  standard: {
    type: 'standard',
    featuredRate: null,
    welcomeGuaranteeEligible: false,
    costCurrencyRole: 'pull_ticket_standard',
  },
  beginner: {
    type: 'beginner',
    hardPity: 40,
    // Même rampe que les autres (14 tirages de soft pity avant le plafond).
    softStart: 26,
    featuredRate: null,
    welcomeGuaranteeEligible: false,
    costCurrencyRole: 'pull_ticket_standard',
  },
} as const satisfies Record<BannerType, z.input<typeof BannerRules>>;
