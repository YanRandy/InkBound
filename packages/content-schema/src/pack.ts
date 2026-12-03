import { z } from 'zod';
import { ContentKey, I18nKey } from './common.js';
import { PowerSystem } from './power.js';
import { CurrencyDef, FlagDef, StatDef } from './registry.js';
import { Character } from './characters.js';
import { Artifact } from './artifacts.js';
import { GameEvent, RollTable } from './events.js';
import { DEFAULT_THEME, PackTheme } from './theme.js';
import { CareerScenario, SupportCard } from './career.js';
import { Skill } from './skills.js';

export const PackMeta = z.object({
  slug: ContentKey,
  /** Titre affiché du pack (clé de traduction). */
  title: I18nKey,
  /** Version SemVer du contenu. */
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  /** Livre source (null pour un pack de démo). */
  book: z.string().nullable(),
  defaultLocale: z.string().default('fr'),
  /** Thème visuel choisi selon le genre du livre (préréglage + surcharges). */
  theme: PackTheme.default(DEFAULT_THEME),
});

/** Le content pack complet, tel que lu par le moteur. */
export const ContentPack = z
  .object({
    meta: PackMeta,
    power: PowerSystem,
    stats: z.array(StatDef).min(1),
    currencies: z.array(CurrencyDef).min(1),
    flags: z.array(FlagDef).default([]),
    characters: z.array(Character).min(1),
    artifacts: z.array(Artifact).default([]),
    skills: z.array(Skill).default([]),
    events: z.array(GameEvent).default([]),
    tables: z.array(RollTable).default([]),
    careerScenarios: z.array(CareerScenario).default([]),
    supportCards: z.array(SupportCard).default([]),
  })
  .superRefine((p, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: 'custom', message });
    const statKeys = new Set(p.stats.map((s) => s.key));
    const tierKeys = new Set(p.power.tiers.map((t) => t.key));
    const eventKeys = new Set(p.events.map((e) => e.key));
    const tableKeys = new Set(p.tables.map((t) => t.key));
    const currencyKeys = new Set(p.currencies.map((c) => c.key));
    const flagKeys = new Set(p.flags.map((f) => f.key));

    // Exactement un MC
    const mcs = p.characters.filter((c) => c.category === 'mc');
    if (mcs.length !== 1) issue(`il faut exactement 1 MC (trouvé : ${mcs.length})`);

    // Rôles de monnaie obligatoires
    for (const role of [
      'soft',
      'premium',
      'pull_ticket_limited',
      'pull_ticket_standard',
      'exchange',
    ] as const) {
      if (!p.currencies.some((c) => c.role === role))
        issue(`monnaie manquante pour le rôle « ${role} »`);
    }

    // Compétences
    const skillKeys = new Set<string>();
    for (const sk of p.skills) {
      if (skillKeys.has(sk.key)) issue(`compétence en double : ${sk.key}`);
      skillKeys.add(sk.key);
    }

    // Références des variantes
    const variantKeys = new Set<string>();
    for (const c of p.characters) {
      for (const v of c.variants) {
        if (variantKeys.has(v.key)) issue(`variante en double : ${v.key}`);
        variantKeys.add(v.key);
        for (const s of v.statsUsed)
          if (!statKeys.has(s)) issue(`${v.key} : stat inconnue « ${s} »`);
        for (const f of v.forms) {
          if (!tierKeys.has(f.powerTier)) issue(`${v.key} : palier inconnu « ${f.powerTier} »`);
          for (const sk of f.skills)
            if (!skillKeys.has(sk))
              issue(`${v.key} : forme ${f.index}, compétence inconnue « ${sk} »`);
        }
      }
    }

    // Références des artefacts
    for (const a of p.artifacts) {
      if (a.signatureVariant && !variantKeys.has(a.signatureVariant)) {
        issue(`${a.key} : variante signature inconnue « ${a.signatureVariant} »`);
      }
      for (const e of a.effects)
        if (e.stat && !statKeys.has(e.stat)) issue(`${a.key} : stat inconnue « ${e.stat} »`);
    }

    // Références des événements
    const characterKeys = new Set(p.characters.map((c) => c.key));

    // Carrière : stats, personnages, objectifs dans la durée du scénario
    for (const sc of p.careerScenarios) {
      for (const f of sc.facilities) {
        if (!statKeys.has(f.stat))
          issue(`${sc.key} : installation ${f.key}, stat inconnue « ${f.stat} »`);
        for (const k of Object.keys(f.gains))
          if (!statKeys.has(k))
            issue(`${sc.key} : installation ${f.key}, gain sur une stat inconnue « ${k} »`);
      }
      for (const o of sc.objectives) {
        if (o.turn >= sc.turns)
          issue(
            `${sc.key} : objectif ${o.key} au tour ${o.turn}, après la fin (${sc.turns} tours)`,
          );
        for (const k of o.stats)
          if (!statKeys.has(k)) issue(`${sc.key} : objectif ${o.key}, stat inconnue « ${k} »`);
      }
    }
    for (const card of p.supportCards) {
      if (!characterKeys.has(card.character))
        issue(`carte ${card.key} : personnage inconnu « ${card.character} »`);
      if (!statKeys.has(card.specialty))
        issue(`carte ${card.key} : spécialité inconnue « ${card.specialty} »`);
    }
    for (const ev of p.events) {
      if (ev.speaker && !characterKeys.has(ev.speaker))
        issue(`${ev.key} : personnage qui parle inconnu « ${ev.speaker} »`);
      for (const ch of ev.choices) {
        for (const ef of ch.effects) {
          if (ef.type === 'goto' && !eventKeys.has(ef.event))
            issue(`${ev.key} : goto vers « ${ef.event} » inconnu`);
          if (ef.type === 'stat_add' && !statKeys.has(ef.stat))
            issue(`${ev.key} : stat inconnue « ${ef.stat} »`);
          if (ef.type === 'set_flag' && flagKeys.size > 0 && !flagKeys.has(ef.flag)) {
            issue(`${ev.key} : drapeau non déclaré « ${ef.flag} »`);
          }
          if (ef.type === 'roll_table' && !tableKeys.has(ef.table))
            issue(`${ev.key} : table inconnue « ${ef.table} »`);
          if (ef.type === 'currency_add' && !currencyKeys.has(ef.currency)) {
            issue(`${ev.key} : monnaie inconnue « ${ef.currency} »`);
          }
        }
      }
    }
  })
  // Q5 (04/12/2026) : la variante de base du MC est offerte ; seules ses autres variantes vont au gacha.
  .transform((p) => ({
    ...p,
    characters: p.characters.map((c) =>
      c.category === 'mc'
        ? { ...c, variants: c.variants.map((v, i) => (i === 0 ? { ...v, isGacha: false } : v)) }
        : c,
    ),
  }));
export type ContentPack = z.infer<typeof ContentPack>;

/** Valide un objet brut (issu du YAML compilé) et renvoie le pack typé, ou lève une erreur lisible. */
export function parsePack(raw: unknown): ContentPack {
  const r = ContentPack.safeParse(raw);
  if (!r.success) {
    const lines = r.error.issues.map((i) => `- ${i.path.join('.') || '(pack)'} : ${i.message}`);
    throw new Error(`Content pack invalide :\n${lines.join('\n')}`);
  }
  return r.data;
}
