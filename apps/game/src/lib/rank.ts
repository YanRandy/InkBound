/** Rangs façon Uma Musume, du plus faible au plus fort. */
export const RANKS = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S'] as const;
export type Rank = (typeof RANKS)[number];

/**
 * Rang d'une stat selon sa part du plafond (0 → G, plafond → S).
 * `max` vient du pack (plus tard : plafond lié aux ★) ; ici l'échelle de la vie en cours.
 */
export function statRank(value: number, max: number): Rank {
  if (!(max > 0) || value <= 0) return 'G';
  const r = Math.min(1, value / max);
  return RANKS[Math.min(RANKS.length - 1, Math.floor(r * RANKS.length))]!;
}

const DIGITS = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/** Nombre (0–199) en sinogrammes : 14 → 十四, 25 → 二十五, 100 → 一百. */
export function toHanzi(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 199) return String(n);
  if (n < 10) return DIGITS[n]!;
  if (n >= 100) {
    const rest = n - 100;
    if (rest === 0) return '一百';
    return (
      '一百' + (rest < 10 ? '零' + DIGITS[rest] : rest < 20 ? '一' + toHanzi(rest) : toHanzi(rest))
    );
  }
  const tens = Math.floor(n / 10);
  const units = n % 10;
  return (tens > 1 ? DIGITS[tens] : '') + '十' + (units ? DIGITS[units] : '');
}
