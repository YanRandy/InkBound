<template>
  <div class="rg">
    <header>
      <h1>Stats et monnaies</h1>
      <p class="muted">
        Les stats que le livre fait progresser, et ses monnaies avec leur rôle dans l’économie du
        jeu.
      </p>
    </header>

    <section class="card">
      <div class="card__head">
        <h2>
          Stats <span class="muted">({{ stats.length }})</span>
        </h2>
        <button class="btn btn--sm" type="button" :disabled="!d.editable" @click="addStat">
          + Stat
        </button>
      </div>
      <table class="table">
        <thead>
          <tr>
            <th style="width: 160px">Clé</th>
            <th>Nom (FR)</th>
            <th>Nom (EN)</th>
            <th style="width: 150px">Catégorie</th>
            <th style="width: 150px">Affichage</th>
            <th style="width: 90px">Utilisée</th>
            <th style="width: 36px"></th>
          </tr>
        </thead>
        <TransitionGroup tag="tbody" name="row">
          <tr v-for="s in stats" :key="s.key">
            <td>
              <input
                class="input input--mono"
                :value="s.key"
                :disabled="!d.editable || uses(s.key) > 0"
                :title="uses(s.key) > 0 ? 'Clé utilisée ailleurs : non modifiable' : ''"
                aria-label="Clé de la stat"
                @change="rename('stat_defs', s, ($event.target as HTMLInputElement).value)"
              />
            </td>
            <td><I18nInput :text-key="s.data.label" locale="fr" label="Nom de la stat" /></td>
            <td><I18nInput :text-key="s.data.label" locale="en" label="Nom de la stat" /></td>
            <td>
              <select
                class="select"
                :value="s.data.category"
                :disabled="!d.editable"
                aria-label="Catégorie"
                @change="
                  patchStat(s, {
                    category: ($event.target as HTMLSelectElement).value as StatDef['category'],
                  })
                "
              >
                <option value="core">Principale</option>
                <option value="path">Voie</option>
                <option value="hidden">Cachée</option>
              </select>
            </td>
            <td>
              <select
                class="select"
                :value="s.data.display"
                :disabled="!d.editable"
                aria-label="Affichage"
                @change="
                  patchStat(s, {
                    display: ($event.target as HTMLSelectElement).value as StatDef['display'],
                  })
                "
              >
                <option value="compact">Nombre (12,3 k)</option>
                <option value="percent">Pourcentage</option>
                <option value="grade">Rang (G → S)</option>
              </select>
            </td>
            <td class="mono muted">{{ uses(s.key) }}×</td>
            <td>
              <button
                class="icon-btn"
                type="button"
                :disabled="!d.editable || uses(s.key) > 0"
                :title="
                  uses(s.key) > 0 ? 'Utilisée : supprime d’abord ses références' : 'Supprimer'
                "
                aria-label="Supprimer la stat"
                @click="d.remove('stat_defs', { key: s.key })"
              >
                ✕
              </button>
            </td>
          </tr>
        </TransitionGroup>
      </table>
    </section>

    <section class="card">
      <div class="card__head">
        <div>
          <h2>
            Monnaies <span class="muted">({{ currencies.length }})</span>
          </h2>
          <p class="roles">
            <span
              v-for="r in REQUIRED"
              :key="r"
              class="pill"
              :class="hasRole(r) ? 'pill--ok' : 'pill--error'"
            >
              {{ hasRole(r) ? '✓' : '✕' }} {{ ROLES[r] }}
            </span>
          </p>
        </div>
        <button class="btn btn--sm" type="button" :disabled="!d.editable" @click="addCurrency">
          + Monnaie
        </button>
      </div>
      <table class="table">
        <thead>
          <tr>
            <th style="width: 160px">Clé</th>
            <th style="width: 210px">Rôle</th>
            <th>Nom (FR)</th>
            <th>Nom (EN)</th>
            <th style="width: 120px">Icône</th>
            <th style="width: 36px"></th>
          </tr>
        </thead>
        <TransitionGroup tag="tbody" name="row">
          <tr v-for="c in currencies" :key="c.key">
            <td>
              <input
                class="input input--mono"
                :value="c.key"
                :disabled="!d.editable || uses(c.key) > 0"
                aria-label="Clé de la monnaie"
                @change="rename('currency_defs', c, ($event.target as HTMLInputElement).value)"
              />
            </td>
            <td>
              <select
                class="select"
                :value="c.role"
                :disabled="!d.editable"
                aria-label="Rôle"
                @change="
                  patchCurrency(c, {
                    role: ($event.target as HTMLSelectElement).value as CurrencyDef['role'],
                  })
                "
              >
                <option v-for="(label, r) in ROLES" :key="r" :value="r">{{ label }}</option>
              </select>
            </td>
            <td><I18nInput :text-key="c.data.label" locale="fr" label="Nom de la monnaie" /></td>
            <td><I18nInput :text-key="c.data.label" locale="en" label="Nom de la monnaie" /></td>
            <td>
              <input
                class="input"
                :value="c.data.icon ?? ''"
                :disabled="!d.editable"
                placeholder="ex. 💎"
                aria-label="Icône"
                @change="
                  patchCurrency(c, { icon: ($event.target as HTMLInputElement).value || undefined })
                "
              />
            </td>
            <td>
              <button
                class="icon-btn"
                type="button"
                :disabled="!d.editable || uses(c.key) > 0"
                aria-label="Supprimer la monnaie"
                @click="d.remove('currency_defs', { key: c.key })"
              >
                ✕
              </button>
            </td>
          </tr>
        </TransitionGroup>
      </table>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { CurrencyDef, StatDef } from '@inkbound/content-schema';
import { computed } from 'vue';
import I18nInput from '../components/I18nInput.vue';
import { freeKey, isContentKey, textPrefix } from '../lib/keys';
import { useDraft } from '../stores/draft';

const ROLES: Record<CurrencyDef['role'], string> = {
  soft: 'Courante (soft)',
  premium: 'Premium',
  pull_ticket_limited: 'Ticket bannière limitée',
  pull_ticket_standard: 'Ticket bannière standard',
  exchange: 'Échange (boutique)',
  training: 'Entraînement',
  legacy: 'Héritage',
  event: 'Événement',
};
const REQUIRED: CurrencyDef['role'][] = [
  'soft',
  'premium',
  'pull_ticket_limited',
  'pull_ticket_standard',
  'exchange',
];

type StatRow = { key: string; ord: number; data: StatDef };
type CurRow = { key: string; role: string; ord: number; data: CurrencyDef };
const d = useDraft();
const stats = computed(() => [...(d.rows!.stat_defs as StatRow[])].sort((a, b) => a.ord - b.ord));
const currencies = computed(() =>
  [...(d.rows!.currency_defs as CurRow[])].sort((a, b) => a.ord - b.ord),
);
const hasRole = (r: string) => currencies.value.some((c) => c.role === r);

/** Nombre de références à une clé dans le reste du pack (variantes, événements, carrière…). */
const blob = computed(() =>
  JSON.stringify([d.rows!.character_variants, d.rows!.items, d.rows!.artifacts, d.rows!.skills]),
);
function uses(key: string): number {
  return blob.value.split(`"${key}"`).length - 1;
}

function patchStat(s: StatRow, p: Partial<StatDef>): void {
  const data = { ...s.data, ...p };
  d.put('stat_defs', { key: data.key, ord: s.ord, data });
}
function patchCurrency(c: CurRow, p: Partial<CurrencyDef>): void {
  const data = { ...c.data, ...p } as CurrencyDef;
  if (data.icon === undefined) delete data.icon;
  d.put('currency_defs', { key: data.key, role: data.role, ord: c.ord, data });
}
function rename(table: 'stat_defs' | 'currency_defs', row: StatRow | CurRow, k: string): void {
  const taken = [...stats.value, ...currencies.value].map((x) => x.key);
  if (!isContentKey(k) || taken.includes(k)) return;
  const data = { ...row.data, key: k };
  d.put(table, { ...row, key: k, data }, { key: row.key });
}

const prefix = () => textPrefix(d.rows!.meta.title);
function addStat(): void {
  const key = freeKey(
    'stat',
    stats.value.map((s) => s.key),
  );
  const ord = (stats.value[stats.value.length - 1]?.ord ?? -1) + 1;
  d.put('stat_defs', {
    key,
    ord,
    data: { key, label: `${prefix()}.stat.${key}`, category: 'core', display: 'compact' },
  });
}
function addCurrency(): void {
  const key = freeKey(
    'currency',
    currencies.value.map((c) => c.key),
  );
  const ord = (currencies.value[currencies.value.length - 1]?.ord ?? -1) + 1;
  const role = REQUIRED.find((r) => !hasRole(r)) ?? 'event';
  d.put('currency_defs', {
    key,
    role,
    ord,
    data: { key, role, label: `${prefix()}.currency.${key}` },
  });
}
</script>

<style scoped>
.rg {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
header p {
  margin: 4px 0 0;
}
.roles {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 6px 0 0;
}
.row-enter-active {
  transition:
    opacity 0.25s ease,
    transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}
.row-enter-from {
  opacity: 0;
  transform: translateY(-6px);
}
.row-leave-active {
  display: none;
}
</style>
