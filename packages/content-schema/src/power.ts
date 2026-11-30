import { z } from 'zod';
import { ContentKey, I18nKey, UniversalStar } from './common.js';

/**
 * Un palier du système de puissance du livre (ex. RI : « Rang 3 · Pic »),
 * mappé sur l'échelle universelle 1–10★.
 */
export const PowerTier = z.object({
  key: ContentKey,
  label: I18nKey,
  /** Ordre croissant de puissance, unique dans le pack. */
  ord: z.number().int().nonnegative(),
  star: UniversalStar,
  /** Indice de puissance pour l'équilibrage inter-livres (strictement croissant avec `ord`). */
  powerIndex: z.number().positive(),
});
export type PowerTier = z.infer<typeof PowerTier>;

export const PowerSystem = z
  .object({
    tiers: z.array(PowerTier).min(1),
  })
  .superRefine((ps, ctx) => {
    const sorted = [...ps.tiers].sort((a, b) => a.ord - b.ord);
    const ords = new Set<number>();
    const keys = new Set<string>();
    sorted.forEach((t, i) => {
      if (ords.has(t.ord)) ctx.addIssue({ code: 'custom', message: `ord en double : ${t.ord}` });
      if (keys.has(t.key)) ctx.addIssue({ code: 'custom', message: `clé en double : ${t.key}` });
      ords.add(t.ord);
      keys.add(t.key);
      const prev = sorted[i - 1];
      if (prev && t.star < prev.star) {
        ctx.addIssue({
          code: 'custom',
          message: `les étoiles doivent être croissantes : ${prev.key} (★${prev.star}) > ${t.key} (★${t.star})`,
        });
      }
      if (prev && t.powerIndex <= prev.powerIndex) {
        ctx.addIssue({
          code: 'custom',
          message: `powerIndex doit être strictement croissant (${prev.key} → ${t.key})`,
        });
      }
    });
  });
export type PowerSystem = z.infer<typeof PowerSystem>;
