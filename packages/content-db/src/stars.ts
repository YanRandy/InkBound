import type { PowerTier } from '@inkbound/content-schema';

/**
 * Aperçu de la correspondance « palier du livre → ★ universelle » (écran Puissance de l'admin) :
 * pour chaque étoile 1–10, les paliers qui y tombent ; les étoiles sautées sont signalées.
 */
export function starMapping(tiers: readonly PowerTier[]): {
  star: number;
  tiers: PowerTier[];
}[] {
  const sorted = [...tiers].sort((a, b) => a.ord - b.ord);
  return Array.from({ length: 10 }, (_, i) => ({
    star: i + 1,
    tiers: sorted.filter((t) => t.star === i + 1),
  }));
}

/** Problèmes de cohérence lisibles avant même la validation complète du pack. */
export function tierWarnings(tiers: readonly PowerTier[]): string[] {
  const sorted = [...tiers].sort((a, b) => a.ord - b.ord);
  const out: string[] = [];
  const used = new Set(sorted.map((t) => t.star));
  const max = Math.max(0, ...used);
  for (let s = 1; s < max; s++) if (!used.has(s)) out.push(`aucun palier à ★${s}`);
  sorted.forEach((t, i) => {
    const prev = sorted[i - 1];
    if (prev && t.star < prev.star)
      out.push(`${t.key} (★${t.star}) est sous ${prev.key} (★${prev.star})`);
    if (prev && t.powerIndex <= prev.powerIndex)
      out.push(`${t.key} : indice de puissance pas croissant`);
  });
  return out;
}

/** Libellé court « Rang 3 · Pic → ★3 ». */
export function tierLabel(t: Pick<PowerTier, 'star'>, label: string): string {
  return `${label} → ★${t.star}`;
}
