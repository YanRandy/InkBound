/**
 * Nombres compacts pour les stats « super longues » : 950 → « 950 », 12 345 → « 12,3 k »,
 * 4 200 000 → « 4,2 M ». Suit la langue (virgule en français, point en anglais).
 */
export function formatCompact(value: number, locale = 'fr'): string {
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value) < 1000) return new Intl.NumberFormat(locale).format(Math.round(value));
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(
    value,
  );
}

/** Pourcentage borné entre 0 et 100, pour la largeur des barres. */
export function percentOf(value: number, max: number): number {
  if (!(max > 0)) return 0;
  return Math.min(100, Math.max(0, (value / max) * 100));
}
