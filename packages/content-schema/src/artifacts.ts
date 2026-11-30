import { z } from 'zod';
import { ContentKey, I18nKey, PullClass, UniversalStar } from './common.js';

/** Niveau de limit break : 0 à 4 (4 = MLB), comme les cartes de soutien d'Uma. */
export const LimitBreak = z.number().int().min(0).max(4);

/** Effet d'entraînement d'une carte, débloqué à partir d'un limit break. */
export const ArtifactEffect = z.object({
  fromLimitBreak: LimitBreak,
  kind: z.enum([
    'training_bonus',
    'friendship_bonus',
    'stat_bonus',
    'hint_rate',
    'event_rate',
    'special',
  ]),
  /** Stat ciblée (pour training_bonus / stat_bonus). */
  stat: ContentKey.optional(),
  value: z.number(),
});
export type ArtifactEffect = z.infer<typeof ArtifactEffect>;

/** Artefact générique : Gu (RI), arme, carte de soutien… */
export const Artifact = z.object({
  key: ContentKey,
  name: I18nKey,
  pullClass: PullClass,
  star: UniversalStar,
  supportStat: ContentKey.optional(),
  effects: z.array(ArtifactEffect).min(1),
  events: z.array(ContentKey).default([]),
  /** Variante « signature » de l'artefact (bannières jumelées). */
  signatureVariant: ContentKey.optional(),
});
export type Artifact = z.infer<typeof Artifact>;
