import { z } from 'zod';
import { ContentKey, DslExpr, I18nKey, SourceRef } from './common.js';

export const GameMode = z.enum(['story_basic', 'story_interactive', 'life', 'career']);
export type GameMode = z.infer<typeof GameMode>;

/** Effets appliqués par un choix. Liste fermée : le moteur sait tous les exécuter. */
export const Effect = z.discriminatedUnion('type', [
  z.object({ type: z.literal('set_flag'), flag: ContentKey, value: z.boolean().default(true) }),
  z.object({ type: z.literal('stat_add'), stat: ContentKey, amount: z.number() }),
  z.object({ type: z.literal('give'), item: ContentKey, amount: z.number().int().default(1) }),
  z.object({ type: z.literal('currency_add'), currency: ContentKey, amount: z.number().int() }),
  z.object({ type: z.literal('relation_add'), target: ContentKey, amount: z.number() }),
  z.object({ type: z.literal('divergence'), amount: z.number().min(-100).max(100) }),
  z.object({ type: z.literal('roll_table'), table: ContentKey, into: z.string().min(1) }),
  z.object({ type: z.literal('goto'), event: ContentKey }),
  z.object({ type: z.literal('end'), reason: ContentKey }),
]);
export type Effect = z.infer<typeof Effect>;

export const Choice = z.object({
  id: ContentKey,
  text: I18nKey,
  when: DslExpr.optional(),
  effects: z.array(Effect).default([]),
});
export type Choice = z.infer<typeof Choice>;

export const GameEvent = z.object({
  key: ContentKey,
  modes: z.array(GameMode).min(1),
  when: DslExpr.optional(),
  weight: z.number().int().positive().default(100),
  cooldown: z.number().int().nonnegative().default(0),
  /** Événement unique dans une partie. */
  once: z.boolean().default(false),
  text: I18nKey,
  /** Personnage qui parle (son portrait s'affiche à côté du texte). */
  speaker: ContentKey.optional(),
  choices: z.array(Choice).min(1),
  source: SourceRef.optional(),
});
export type GameEvent = z.infer<typeof GameEvent>;

/** Table de tirage pondérée (aptitude, région de naissance…). */
export const RollTable = z.object({
  key: ContentKey,
  entries: z
    .array(z.object({ value: z.union([z.string(), z.number()]), weight: z.number().positive() }))
    .min(1),
});
export type RollTable = z.infer<typeof RollTable>;
