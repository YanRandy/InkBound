/** Préfixe des clés de texte du pack (« demo » pour « demo.pack.title »). */
export function textPrefix(metaTitle: string): string {
  return metaTitle.split('.')[0] || 'pack';
}

/** Clé libre dérivée de `base` (`tier`, `tier_2`, `tier_3`…). */
export function freeKey(base: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  if (!used.has(base)) return base;
  for (let i = 2; ; i++) if (!used.has(`${base}_${i}`)) return `${base}_${i}`;
}

/** Une clé de contenu valide : minuscules, chiffres, « _ » et « . ». */
export function isContentKey(k: string): boolean {
  return /^[a-z][a-z0-9_]*(\.[a-z0-9_]+)*$/.test(k);
}

export function stars(n: number): string {
  return '★'.repeat(Math.max(0, Math.min(10, n)));
}
