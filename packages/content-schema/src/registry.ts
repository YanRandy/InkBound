import { z } from 'zod';
import { ContentKey, I18nKey } from './common.js';

/** Une stat déclarée par le livre (RI : essence, âme, maîtrise d'une voie…). */
export const StatDef = z.object({
  key: ContentKey,
  label: I18nKey,
  category: z.enum(['core', 'path', 'hidden']).default('core'),
  display: z.enum(['compact', 'percent', 'grade']).default('compact'),
});
export type StatDef = z.infer<typeof StatDef>;

/** Rôles de monnaie connus du moteur. Le nom affiché vient du livre. */
export const CurrencyRole = z.enum([
  'soft',
  'premium',
  'pull_ticket_limited',
  'pull_ticket_standard',
  'exchange',
  'training',
  'legacy',
  'event',
]);
export type CurrencyRole = z.infer<typeof CurrencyRole>;

export const CurrencyDef = z.object({
  key: ContentKey,
  role: CurrencyRole,
  label: I18nKey,
  icon: z.string().optional(),
});
export type CurrencyDef = z.infer<typeof CurrencyDef>;

/**
 * Drapeau déclaré par le livre. Seuls les drapeaux déclarés `visible` apparaissent
 * au joueur (bilan, codex) ; les autres restent techniques.
 */
export const FlagDef = z.object({
  key: ContentKey,
  label: I18nKey,
  visible: z.boolean().default(true),
});
export type FlagDef = z.infer<typeof FlagDef>;
