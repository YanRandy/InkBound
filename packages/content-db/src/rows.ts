import {
  ContentPack,
  PackMeta,
  type Character,
  type CharacterVariant,
  type ContentPack as Pack,
} from '@inkbound/content-schema';

/**
 * Lignes des tables content.* d'une version de pack (sans `pack_version_id`).
 * `data` contient l'objet complet du schéma ; les autres colonnes en sont des copies pour filtrer.
 */
export interface PackRows {
  meta: Pack['meta'];
  power_tiers: { key: string; ord: number; star: number; data: Pack['power']['tiers'][number] }[];
  stat_defs: { key: string; ord: number; data: Pack['stats'][number] }[];
  currency_defs: { key: string; role: string; ord: number; data: Pack['currencies'][number] }[];
  flag_defs: { key: string; ord: number; data: Pack['flags'][number] }[];
  /** `data` = le personnage sans ses variantes (elles ont leur propre table). */
  characters: { key: string; category: string; ord: number; data: Omit<Character, 'variants'> }[];
  character_variants: {
    character_key: string;
    key: string;
    base_star: number;
    max_star: number;
    ord: number;
    data: CharacterVariant;
  }[];
  artifacts: { key: string; star: number; ord: number; data: Pack['artifacts'][number] }[];
  skills: { key: string; kind: string; ord: number; data: Pack['skills'][number] }[];
  items: { kind: ItemKind; key: string; ord: number; data: unknown }[];
  texts: { locale: string; key: string; text: string }[];
}

export type ItemKind = 'event' | 'table' | 'career_scenario' | 'support_card';
const ITEM_FIELDS: Record<ItemKind, 'events' | 'tables' | 'careerScenarios' | 'supportCards'> = {
  event: 'events',
  table: 'tables',
  career_scenario: 'careerScenarios',
  support_card: 'supportCards',
};

export type I18n = Record<string, Record<string, string>>;

/** Découpe un pack (et ses traductions) en lignes de tables. */
export function splitPack(pack: Pack, i18n: I18n = {}): PackRows {
  const items: PackRows['items'] = [];
  for (const [kind, field] of Object.entries(ITEM_FIELDS) as [
    ItemKind,
    (typeof ITEM_FIELDS)[ItemKind],
  ][]) {
    (pack[field] as { key: string }[]).forEach((data, ord) =>
      items.push({ kind, key: data.key, ord, data }),
    );
  }
  return {
    meta: pack.meta,
    power_tiers: pack.power.tiers.map((t) => ({ key: t.key, ord: t.ord, star: t.star, data: t })),
    stat_defs: pack.stats.map((s, ord) => ({ key: s.key, ord, data: s })),
    currency_defs: pack.currencies.map((c, ord) => ({ key: c.key, role: c.role, ord, data: c })),
    flag_defs: pack.flags.map((f, ord) => ({ key: f.key, ord, data: f })),
    characters: pack.characters.map((c, ord) => {
      const { variants: _, ...data } = c;
      void _;
      return { key: data.key, category: data.category, ord, data };
    }),
    character_variants: pack.characters.flatMap((c) =>
      c.variants.map((v, ord) => ({
        character_key: c.key,
        key: v.key,
        base_star: v.baseStar,
        max_star: v.maxStar,
        ord,
        data: v,
      })),
    ),
    artifacts: pack.artifacts.map((a, ord) => ({ key: a.key, star: a.star, ord, data: a })),
    skills: pack.skills.map((s, ord) => ({ key: s.key, kind: s.kind, ord, data: s })),
    items,
    texts: Object.entries(i18n).flatMap(([locale, map]) =>
      Object.entries(map).map(([key, text]) => ({ locale, key, text })),
    ),
  };
}

const byOrd = <T extends { ord: number }>(a: T, b: T): number => a.ord - b.ord;

/** Assemble les lignes en un objet de pack (pas encore validé) et ses traductions. */
export function assembleRows(rows: PackRows): { raw: unknown; i18n: I18n } {
  const variants = new Map<string, CharacterVariant[]>();
  for (const v of [...rows.character_variants].sort(byOrd)) {
    const list = variants.get(v.character_key) ?? [];
    list.push(v.data);
    variants.set(v.character_key, list);
  }
  const items = (kind: ItemKind) =>
    rows.items
      .filter((i) => i.kind === kind)
      .sort(byOrd)
      .map((i) => i.data);
  const i18n: I18n = {};
  for (const t of rows.texts) (i18n[t.locale] ??= {})[t.key] = t.text;
  return {
    raw: {
      meta: rows.meta,
      power: { tiers: [...rows.power_tiers].sort(byOrd).map((t) => t.data) },
      stats: [...rows.stat_defs].sort(byOrd).map((s) => s.data),
      currencies: [...rows.currency_defs].sort(byOrd).map((c) => c.data),
      flags: [...rows.flag_defs].sort(byOrd).map((f) => f.data),
      characters: [...rows.characters]
        .sort(byOrd)
        .map((c) => ({ ...c.data, variants: variants.get(c.key) ?? [] })),
      artifacts: [...rows.artifacts].sort(byOrd).map((a) => a.data),
      skills: [...rows.skills].sort(byOrd).map((s) => s.data),
      events: items('event'),
      tables: items('table'),
      careerScenarios: items('career_scenario'),
      supportCards: items('support_card'),
    },
    i18n,
  };
}

export interface Issue {
  path: string;
  message: string;
}

/** Problèmes de traduction : clés utilisées par le pack sans texte dans une langue. */
export function missingTexts(raw: unknown, i18n: I18n, locales: readonly string[]): Issue[] {
  const keys = new Set<string>();
  const walk = (v: unknown, field: string): void => {
    if (typeof v === 'string' && /^(label|name|title|text)$/.test(field)) keys.add(v);
    else if (Array.isArray(v)) v.forEach((x) => walk(x, field));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  walk(raw, '');
  const out: Issue[] = [];
  for (const l of locales)
    for (const k of keys)
      if (!i18n[l]?.[k]) out.push({ path: `i18n.${l}`, message: `texte manquant : ${k}` });
  return out;
}

/**
 * Compile une version : assemble, valide avec le schéma du jeu, vérifie les textes.
 * `ok` seulement sans aucune erreur ; les textes manquants sont des avertissements bloquants
 * pour la langue par défaut uniquement.
 */
export function compileRows(rows: PackRows): {
  ok: boolean;
  pack?: Pack;
  i18n: I18n;
  errors: Issue[];
  warnings: Issue[];
} {
  const { raw, i18n } = assembleRows(rows);
  const r = ContentPack.safeParse(raw);
  const errors: Issue[] = r.success
    ? []
    : r.error.issues.map((i) => ({ path: i.path.join('.') || '(pack)', message: i.message }));
  const meta = PackMeta.safeParse(rows.meta);
  const def = meta.success ? meta.data.defaultLocale : 'fr';
  const missing = missingTexts(raw, i18n, Object.keys(i18n).length ? Object.keys(i18n) : [def]);
  const blocking = missing.filter((m) => m.path === `i18n.${def}`);
  const warnings = missing.filter((m) => m.path !== `i18n.${def}`);
  errors.push(...blocking);
  return errors.length === 0 && r.success
    ? { ok: true, pack: r.data, i18n, errors, warnings }
    : { ok: false, i18n, errors, warnings };
}

/** Prochaines versions possibles (SemVer). */
export function bumpSemver(v: string, part: 'major' | 'minor' | 'patch'): string {
  const [a = 0, b = 0, c = 0] = v.split('.').map(Number);
  if (part === 'major') return `${a + 1}.0.0`;
  if (part === 'minor') return `${a}.${b + 1}.0`;
  return `${a}.${b}.${c + 1}`;
}

export function compareSemver(x: string, y: string): number {
  const a = x.split('.').map(Number);
  const b = y.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0);
  return 0;
}
