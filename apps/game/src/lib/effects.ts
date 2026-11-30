import type { ContentPack, Effect } from '@inkbound/content-schema';

/** Un effet prêt à afficher sous un choix. */
export interface EffectChip {
  kind: 'stat' | 'currency' | 'flag' | 'relation' | 'roll' | 'divergence' | 'item' | 'end';
  /** Clé i18n du pack (stat, monnaie, drapeau) ou null. */
  labelKey: string | null;
  /** Texte brut si pas de clé (ex. clé d'objet). */
  raw?: string;
  amount?: number;
  /** Position de la stat dans le pack (couleur --ink-stat-N). */
  statIndex?: number;
}

/** Traduit les effets d'un choix en pastilles lisibles. Les effets cachés (drapeaux invisibles) sont omis. */
export function describeEffects(effects: readonly Effect[], pack: ContentPack): EffectChip[] {
  const chips: EffectChip[] = [];
  for (const e of effects) {
    switch (e.type) {
      case 'stat_add': {
        const i = pack.stats.findIndex((s) => s.key === e.stat);
        const prev = chips.find((c) => c.kind === 'stat' && c.statIndex === i);
        if (prev) prev.amount = (prev.amount ?? 0) + e.amount;
        else
          chips.push({
            kind: 'stat',
            labelKey: pack.stats[i]?.label ?? null,
            raw: e.stat,
            amount: e.amount,
            statIndex: i,
          });
        break;
      }
      case 'currency_add': {
        const c = pack.currencies.find((x) => x.key === e.currency);
        chips.push({
          kind: 'currency',
          labelKey: c?.label ?? null,
          raw: e.currency,
          amount: e.amount,
        });
        break;
      }
      case 'set_flag': {
        const f = pack.flags.find((x) => x.key === e.flag);
        if (f?.visible && e.value) chips.push({ kind: 'flag', labelKey: f.label });
        break;
      }
      case 'relation_add': {
        const ch = pack.characters.find((x) => x.key === e.target);
        chips.push({
          kind: 'relation',
          labelKey: ch?.variants[0]?.name ?? null,
          raw: e.target,
          amount: e.amount,
        });
        break;
      }
      case 'roll_table':
        chips.push({ kind: 'roll', labelKey: null, raw: e.table });
        break;
      case 'divergence':
        chips.push({ kind: 'divergence', labelKey: null, amount: e.amount });
        break;
      case 'give':
        chips.push({ kind: 'item', labelKey: null, raw: e.item, amount: e.amount });
        break;
      case 'end':
        chips.push({ kind: 'end', labelKey: null });
        break;
      default:
        break;
    }
  }
  return chips;
}
