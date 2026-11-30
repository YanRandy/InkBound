/** Portraits 3D du protagoniste (tools/portraits) : 4 variantes × 4 âges. */
const FILES = import.meta.glob<string>('../assets/art/protagonist/*.webp', {
  eager: true,
  import: 'default',
});

export const PROTAGONIST_VARIANTS = ['f1', 'f2', 'm1', 'm2'] as const;
export const PROTAGONIST_AGES = [7, 15, 30, 66] as const;

/** Hachage FNV-1a : la même graine donne toujours la même variante. */
export function seedHash(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Tranche d'âge du portrait : enfant, adolescent, adulte, aîné. */
export function ageBand(age: number): (typeof PROTAGONIST_AGES)[number] {
  if (age < 11) return 7;
  if (age < 22) return 15;
  if (age < 50) return 30;
  return 66;
}

export function protagonistVariant(seed: string): (typeof PROTAGONIST_VARIANTS)[number] {
  return PROTAGONIST_VARIANTS[seedHash(seed) % PROTAGONIST_VARIANTS.length]!;
}

/** URL du portrait du protagoniste pour une graine et un âge (undefined si l'image manque). */
export function protagonistPortrait(seed: string, age: number): string | undefined {
  const key = `../assets/art/protagonist/${protagonistVariant(seed)}-${ageBand(age)}.webp`;
  return FILES[key];
}

export interface PortraitStage {
  stage: string;
  url: string;
}

/**
 * Portrait d'un personnage du pack à une étape de sa progression.
 * - `level` : nombre d'améliorations (épreuves réussies, ★ d'un Vétéran…) → fichier `<clé>@lv<n>`.
 * - `age` : âge actuel → fichier `<clé>@<âge>` (à partir de cet âge).
 * Prend l'étape la plus avancée déjà atteinte ; sinon l'image de base.
 */
export function characterPortrait(
  key: string,
  base: Record<string, string>,
  stages: Record<string, readonly PortraitStage[]>,
  at: { level?: number; age?: number } = {},
): string | undefined {
  let best: { n: number; url: string } | undefined;
  for (const s of stages[key] ?? []) {
    const lv = /^lv(\d+)$/.exec(s.stage);
    const n = lv ? Number(lv[1]) : Number(s.stage);
    const reached = lv
      ? at.level !== undefined && n <= at.level
      : at.age !== undefined && n <= at.age;
    if (reached && (!best || n > best.n)) best = { n, url: s.url };
  }
  return best?.url ?? base[key];
}
