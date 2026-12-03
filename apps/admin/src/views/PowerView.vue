<template>
  <div class="pw">
    <header class="pw__head">
      <div>
        <h1>Système de puissance</h1>
        <p class="muted">
          Les paliers du livre, du plus faible au plus fort, et leur place sur l’échelle universelle
          ★1–10 (la même pour tous les livres).
        </p>
      </div>
      <button class="btn btn--primary" type="button" :disabled="!d.editable" @click="addTier">
        + Palier
      </button>
    </header>

    <div class="pw__grid">
      <section class="card">
        <table class="table">
          <thead>
            <tr>
              <th style="width: 64px">Ordre</th>
              <th style="width: 150px">Clé</th>
              <th>Nom (FR)</th>
              <th>Nom (EN)</th>
              <th style="width: 230px">★ universelle</th>
              <th style="width: 90px" title="Indice de puissance, strictement croissant">Indice</th>
              <th style="width: 36px"><span class="sr">Supprimer</span></th>
            </tr>
          </thead>
          <TransitionGroup tag="tbody" name="row">
            <tr v-for="(t, i) in tiers" :key="t.key" :class="{ 'is-warn': rowWarn(t.key) }">
              <td>
                <div class="order">
                  <button
                    class="icon-btn"
                    type="button"
                    :disabled="!d.editable || i === 0"
                    aria-label="Monter"
                    @click="move(i, -1)"
                  >
                    ↑
                  </button>
                  <button
                    class="icon-btn"
                    type="button"
                    :disabled="!d.editable || i === tiers.length - 1"
                    aria-label="Descendre"
                    @click="move(i, 1)"
                  >
                    ↓
                  </button>
                </div>
              </td>
              <td>
                <input
                  class="input input--mono"
                  :value="t.key"
                  :disabled="!d.editable"
                  aria-label="Clé du palier"
                  @change="renameKey(t, ($event.target as HTMLInputElement).value)"
                />
              </td>
              <td><I18nInput :text-key="t.data.label" locale="fr" label="Nom du palier" /></td>
              <td><I18nInput :text-key="t.data.label" locale="en" label="Nom du palier" /></td>
              <td>
                <StarPicker
                  :model-value="t.star"
                  :disabled="!d.editable"
                  :label="`Étoile de ${t.key}`"
                  @update:model-value="(n) => patch(t, { star: n })"
                />
              </td>
              <td>
                <input
                  class="input input--num"
                  type="number"
                  min="0.01"
                  step="any"
                  :value="t.data.powerIndex"
                  :disabled="!d.editable"
                  aria-label="Indice de puissance"
                  @change="
                    patch(t, { powerIndex: Number(($event.target as HTMLInputElement).value) })
                  "
                />
              </td>
              <td>
                <button
                  class="icon-btn"
                  type="button"
                  :disabled="!d.editable || tiers.length <= 1 || usedBy(t.key) > 0"
                  :title="usedBy(t.key) > 0 ? `Utilisé par ${usedBy(t.key)} forme(s)` : 'Supprimer'"
                  aria-label="Supprimer le palier"
                  @click="d.remove('power_tiers', { key: t.key })"
                >
                  ✕
                </button>
              </td>
            </tr>
          </TransitionGroup>
        </table>
      </section>

      <aside class="card ladder" aria-label="Aperçu de l’échelle universelle">
        <div class="card__head">
          <h2>Aperçu ★1–10</h2>
        </div>
        <ol class="ladder__list">
          <li
            v-for="row in ladder"
            :key="row.star"
            class="ladder__row"
            :class="{ empty: row.tiers.length === 0 }"
          >
            <span class="ladder__star">★{{ row.star }}</span>
            <span class="ladder__tiers">
              <span v-for="t in row.tiers" :key="t.key" class="ladder__tier"
                >{{ d.text(t.label) || t.key }} → ★{{ t.star }}</span
              >
              <span v-if="row.tiers.length === 0" class="muted">—</span>
            </span>
          </li>
        </ol>
        <div v-if="warnings.length" class="ladder__warn">
          <h3>À vérifier</h3>
          <ul>
            <li v-for="w in warnings" :key="w">{{ w }}</li>
          </ul>
        </div>
        <p v-else class="ladder__ok">✓ Paliers cohérents</p>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { starMapping, tierWarnings } from '@inkbound/content-db';
import type { PowerTier } from '@inkbound/content-schema';
import { computed } from 'vue';
import I18nInput from '../components/I18nInput.vue';
import StarPicker from '../components/StarPicker.vue';
import { freeKey, isContentKey, textPrefix } from '../lib/keys';
import { useDraft } from '../stores/draft';

type Row = { key: string; ord: number; star: number; data: PowerTier };
const d = useDraft();

const tiers = computed(() => [...(d.rows!.power_tiers as Row[])].sort((a, b) => a.ord - b.ord));
const ladder = computed(() => [...starMapping(tiers.value.map((t) => t.data))].reverse());
const warnings = computed(() => tierWarnings(tiers.value.map((t) => t.data)));
const rowWarn = (key: string) => warnings.value.some((w) => w.startsWith(`${key} `));

/** Formes qui utilisent ce palier (on ne supprime pas un palier utilisé). */
function usedBy(key: string): number {
  return d.rows!.character_variants.reduce(
    (n, v) => n + v.data.forms.filter((f) => f.powerTier === key).length,
    0,
  );
}

function write(t: Row, data: PowerTier, previousKey?: string): void {
  d.put(
    'power_tiers',
    { key: data.key, ord: data.ord, star: data.star, data },
    previousKey ? { key: previousKey } : undefined,
  );
}
function patch(t: Row, p: Partial<PowerTier>): void {
  write(t, { ...t.data, ...p });
}

function renameKey(t: Row, k: string): void {
  if (!isContentKey(k) || tiers.value.some((x) => x.key === k)) return;
  write(t, { ...t.data, key: k }, t.key);
  // Les formes qui pointaient vers l'ancienne clé suivent.
  for (const v of d.rows!.character_variants) {
    if (v.data.forms.some((f) => f.powerTier === t.key)) {
      const data = {
        ...v.data,
        forms: v.data.forms.map((f) => (f.powerTier === t.key ? { ...f, powerTier: k } : f)),
      };
      d.put('character_variants', { ...v, data });
    }
  }
}

function move(i: number, dir: -1 | 1): void {
  const a = tiers.value[i]!;
  const b = tiers.value[i + dir]!;
  write(a, { ...a.data, ord: b.ord });
  write(b, { ...b.data, ord: a.ord });
}

function addTier(): void {
  const last = tiers.value[tiers.value.length - 1];
  const key = freeKey(
    'tier',
    tiers.value.map((t) => t.key),
  );
  const prefix = textPrefix(d.rows!.meta.title);
  write({} as Row, {
    key,
    label: `${prefix}.tier.${key}`,
    ord: (last?.ord ?? -1) + 1,
    star: Math.min(10, (last?.star ?? 0) + 1),
    powerIndex: Math.round(((last?.data.powerIndex ?? 0.4) * 2.5 + Number.EPSILON) * 100) / 100,
  });
}
</script>

<style scoped>
.pw {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.pw__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}
.pw__head p {
  margin: 4px 0 0;
  max-width: 640px;
}
.pw__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 16px;
  align-items: start;
}
.order {
  display: flex;
  gap: 2px;
}
.order .icon-btn:hover:not(:disabled) {
  background: var(--gold-soft);
  color: var(--ink);
}
tr.is-warn td {
  background: #fff8ec;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
.ladder {
  position: sticky;
  top: 78px;
}
.ladder__list {
  list-style: none;
  margin: 0;
  padding: 8px 0;
}
.ladder__row {
  display: grid;
  grid-template-columns: 44px 1fr;
  align-items: center;
  gap: 8px;
  padding: 5px 16px;
}
.ladder__row.empty {
  opacity: 0.45;
}
.ladder__star {
  font-weight: 800;
  color: var(--star);
  font-variant-numeric: tabular-nums;
}
.ladder__tiers {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.ladder__tier {
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--gold-soft);
  font-size: 0.8rem;
  font-weight: 600;
  animation: pop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.ladder__warn {
  margin: 0 16px 16px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--seal-soft);
  color: var(--seal);
  font-size: 0.85rem;
}
.ladder__warn ul {
  margin: 4px 0 0;
  padding-left: 18px;
}
.ladder__ok {
  margin: 0 16px 16px;
  color: var(--jade);
  font-weight: 700;
}
.row-move {
  transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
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
@keyframes pop {
  from {
    transform: scale(0.8);
    opacity: 0;
  }
}
@media (max-width: 1200px) {
  .pw__grid {
    grid-template-columns: 1fr;
  }
  .ladder {
    position: static;
  }
}
</style>
