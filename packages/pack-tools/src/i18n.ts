import type { ContentPack } from '@inkbound/content-schema';

/** Toutes les clés de texte utilisées par un pack (libellés, noms, textes d'événements et de choix). */
export function collectI18nKeys(pack: ContentPack): Set<string> {
  const keys = new Set<string>([pack.meta.title]);
  pack.power.tiers.forEach((t) => keys.add(t.label));
  pack.stats.forEach((s) => keys.add(s.label));
  pack.currencies.forEach((c) => keys.add(c.label));
  pack.flags.forEach((f) => keys.add(f.label));
  for (const c of pack.characters) {
    for (const v of c.variants) {
      keys.add(v.name);
      v.forms.forEach((f) => f.name && keys.add(f.name));
    }
  }
  pack.artifacts.forEach((a) => keys.add(a.name));
  for (const e of pack.events) {
    keys.add(e.text);
    e.choices.forEach((c) => keys.add(c.text));
  }
  for (const sc of pack.careerScenarios) {
    keys.add(sc.title);
    sc.facilities.forEach((f) => keys.add(f.label));
    sc.objectives.forEach((o) => keys.add(o.label));
  }
  pack.supportCards.forEach((c) => c.title && keys.add(c.title));
  return keys;
}

export interface I18nReport {
  /** Clés utilisées par le pack mais absentes du dictionnaire. */
  readonly missing: string[];
  /** Clés du dictionnaire que plus rien n'utilise. */
  readonly unused: string[];
}

export function checkI18n(pack: ContentPack, dict: Readonly<Record<string, string>>): I18nReport {
  const used = collectI18nKeys(pack);
  return {
    missing: [...used].filter((k) => !(k in dict)).sort(),
    unused: Object.keys(dict)
      .filter((k) => !used.has(k))
      .sort(),
  };
}

/** Traduit une clé ; renvoie la clé entre crochets si elle manque (visible en jeu, jamais de plantage). */
export function t(dict: Readonly<Record<string, string>>, key: string): string {
  return dict[key] ?? `⟦${key}⟧`;
}
