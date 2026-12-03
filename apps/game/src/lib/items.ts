import type { ContentPack } from '@inkbound/content-schema';

export interface ItemInfo {
  key: string;
  kind: 'variant' | 'artifact' | 'currency';
  /** Clé i18n du nom (à passer à usePackText). */
  name: string;
  characterKey?: string;
  baseStar: number;
  maxStar: number;
  forms: number;
}

/** Ce qu'il faut pour afficher un objet du gacha ou de la boutique (nom, étoiles, personnage). */
export function itemInfo(pack: ContentPack, key: string): ItemInfo {
  for (const c of pack.characters) {
    const v = c.variants.find((x) => x.key === key);
    if (v)
      return {
        key,
        kind: 'variant',
        name: v.name,
        characterKey: c.key,
        baseStar: v.baseStar,
        maxStar: v.maxStar,
        forms: v.forms.length,
      };
  }
  const a = pack.artifacts.find((x) => x.key === key);
  if (a)
    return { key, kind: 'artifact', name: a.name, baseStar: a.star, maxStar: a.star, forms: 5 };
  const c = pack.currencies.find((x) => x.key === key);
  if (c) return { key, kind: 'currency', name: c.label, baseStar: 0, maxStar: 0, forms: 0 };
  return { key, kind: 'variant', name: key, baseStar: 1, maxStar: 1, forms: 1 };
}

/** « Mei — Fille du village » → « Mei » ; le titre de la variante reste à part. */
export function splitName(full: string): { name: string; title: string } {
  const [name = full, ...rest] = full.split(/\s*[—,]\s*/);
  return { name, title: rest.join(', ') };
}
