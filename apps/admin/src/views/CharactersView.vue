<template>
  <div class="ch">
    <!-- ── Liste ── -->
    <aside class="card list">
      <div class="list__head">
        <input
          v-model="q"
          class="input"
          type="search"
          placeholder="Chercher un personnage…"
          aria-label="Chercher"
        />
        <button
          class="btn btn--sm btn--primary"
          type="button"
          :disabled="!d.editable"
          @click="addCharacter"
        >
          + Nouveau
        </button>
      </div>
      <div class="cats" role="group" aria-label="Filtrer par catégorie">
        <button type="button" class="cat" :class="{ on: cat === '' }" @click="cat = ''">
          Tous {{ chars.length }}
        </button>
        <button
          v-for="(label, k) in CATS"
          v-show="count(k) > 0"
          :key="k"
          type="button"
          class="cat"
          :class="{ on: cat === k }"
          @click="cat = cat === k ? '' : k"
        >
          {{ label.short }} {{ count(k) }}
        </button>
      </div>
      <TransitionGroup tag="ul" name="row" class="list__items">
        <li v-for="c in filtered" :key="c.key">
          <button
            type="button"
            class="item"
            :class="{ on: c.key === selectedKey }"
            @click="select(c.key)"
          >
            <img v-if="portrait(c.key)" class="item__img" :src="portrait(c.key)" alt="" />
            <span v-else class="item__img item__img--empty" aria-hidden="true">{{
              c.key.charAt(0).toUpperCase()
            }}</span>
            <span class="item__txt">
              <b>{{ nameOf(c.key) }}</b>
              <span class="muted"
                >{{ CATS[c.category as Category].short }} ·
                {{ variantsOf(c.key).length }} variante(s)</span
              >
            </span>
            <span class="stars item__stars">{{ starRange(c.key) }}</span>
          </button>
        </li>
      </TransitionGroup>
      <p v-if="filtered.length === 0" class="empty">Aucun personnage.</p>
    </aside>

    <!-- ── Fiche ── -->
    <Transition name="sheet" mode="out-in">
      <section v-if="current" :key="current.key" class="sheet">
        <div class="card sheet__head">
          <img
            v-if="portrait(current.key)"
            class="sheet__img"
            :src="portrait(current.key)"
            alt=""
          />
          <div class="sheet__id">
            <h1>{{ nameOf(current.key) }}</h1>
            <code class="muted">{{ current.key }}</code>
          </div>
          <label class="field">
            <span>Catégorie</span>
            <select
              class="select"
              :value="current.category"
              :disabled="!d.editable"
              @change="setCategory(($event.target as HTMLSelectElement).value as Category)"
            >
              <option
                v-for="(label, k) in CATS"
                :key="k"
                :value="k"
                :disabled="k === 'mc' && hasOtherMc"
              >
                {{ label.long }}
              </option>
            </select>
          </label>
          <label class="check">
            <input
              type="checkbox"
              :checked="current.data.isCollective"
              :disabled="!d.editable"
              @change="patchChar({ isCollective: ($event.target as HTMLInputElement).checked })"
            />
            Unité collective
          </label>
          <button
            class="btn btn--sm btn--danger"
            type="button"
            :disabled="!d.editable || current.category === 'mc'"
            :title="current.category === 'mc' ? 'Le MC ne se supprime pas' : ''"
            @click="removeCharacter"
          >
            Supprimer
          </button>
        </div>

        <TransitionGroup name="row" tag="div" class="variants">
          <article v-for="v in variantsOf(current.key)" :key="v.key" class="card variant">
            <div class="card__head">
              <div class="variant__title">
                <span class="stars"
                  >{{ '★'.repeat(v.base_star)
                  }}<span class="faded">{{ '★'.repeat(v.max_star - v.base_star) }}</span></span
                >
                <code>{{ v.key }}</code>
              </div>
              <div class="toolbar">
                <label class="check">
                  <input
                    type="checkbox"
                    :checked="v.data.isGacha"
                    :disabled="!d.editable"
                    @change="
                      patchVariant(v, { isGacha: ($event.target as HTMLInputElement).checked })
                    "
                  />
                  Au gacha
                </label>
                <button
                  class="btn btn--sm btn--ghost btn--danger"
                  type="button"
                  :disabled="!d.editable || variantsOf(current.key).length <= 1"
                  @click="d.remove('character_variants', { key: v.key })"
                >
                  Supprimer la variante
                </button>
              </div>
            </div>
            <div class="card__body variant__body">
              <div class="grid3">
                <label class="field"
                  ><span>Nom (FR)</span
                  ><I18nInput :text-key="v.data.name" locale="fr" label="Nom de la variante"
                /></label>
                <label class="field"
                  ><span>Nom (EN)</span
                  ><I18nInput :text-key="v.data.name" locale="en" label="Nom de la variante"
                /></label>
                <label class="field">
                  <span>Classe de tirage</span>
                  <select
                    class="select"
                    :value="v.data.pullClass"
                    :disabled="!d.editable"
                    @change="
                      patchVariant(v, {
                        pullClass: ($event.target as HTMLSelectElement)
                          .value as CharacterVariant['pullClass'],
                      })
                    "
                  >
                    <option value="high">Haute (rare)</option>
                    <option value="mid">Moyenne</option>
                    <option value="common">Commune</option>
                  </select>
                </label>
              </div>

              <div class="field">
                <span>Stats utilisées ({{ v.data.statsUsed.length }}/3–7) et croissance</span>
                <div class="statchips">
                  <div
                    v-for="s in stats"
                    :key="s.key"
                    class="statchip"
                    :class="{ on: v.data.statsUsed.includes(s.key) }"
                  >
                    <button
                      type="button"
                      class="statchip__toggle"
                      :disabled="!d.editable"
                      :aria-pressed="v.data.statsUsed.includes(s.key)"
                      @click="toggleStat(v, s.key)"
                    >
                      {{ d.text(s.data.label) || s.key }}
                    </button>
                    <label v-if="v.data.statsUsed.includes(s.key)" class="statchip__growth">
                      <input
                        class="input input--num"
                        type="number"
                        step="5"
                        min="-50"
                        max="100"
                        :value="Math.round((v.data.growth[s.key] ?? 0) * 100)"
                        :disabled="!d.editable"
                        :aria-label="`Croissance ${s.key} en %`"
                        @change="
                          setGrowth(v, s.key, Number(($event.target as HTMLInputElement).value))
                        "
                      />
                      %
                    </label>
                  </div>
                </div>
              </div>

              <div class="field">
                <span>Formes (1 copie = forme suivante)</span>
                <table class="table forms">
                  <thead>
                    <tr>
                      <th style="width: 50px">#</th>
                      <th style="width: 230px">★</th>
                      <th>Palier du livre</th>
                      <th>Nom de la forme (FR)</th>
                      <th style="width: 36px"></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(f, i) in v.data.forms" :key="f.index">
                      <td class="mono">{{ f.index }}</td>
                      <td>
                        <StarPicker
                          :model-value="f.star"
                          :disabled="!d.editable"
                          :label="`Étoiles de la forme ${f.index}`"
                          @update:model-value="(n) => patchForm(v, i, { star: n })"
                        />
                      </td>
                      <td>
                        <select
                          class="select"
                          :value="f.powerTier"
                          :disabled="!d.editable"
                          aria-label="Palier"
                          @change="
                            patchForm(v, i, {
                              powerTier: ($event.target as HTMLSelectElement).value,
                            })
                          "
                        >
                          <option v-for="t in tiers" :key="t.key" :value="t.key">
                            {{ d.text(t.data.label) || t.key }} → ★{{ t.star }}
                          </option>
                        </select>
                      </td>
                      <td>
                        <I18nInput
                          v-if="f.name"
                          :text-key="f.name"
                          locale="fr"
                          label="Nom de la forme"
                        />
                        <button
                          v-else
                          class="btn btn--sm btn--ghost"
                          type="button"
                          :disabled="!d.editable"
                          @click="nameForm(v, i)"
                        >
                          + Nommer
                        </button>
                      </td>
                      <td>
                        <button
                          class="icon-btn"
                          type="button"
                          :disabled="!d.editable || i !== v.data.forms.length - 1 || i === 0"
                          aria-label="Supprimer la dernière forme"
                          @click="removeForm(v)"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
                <button
                  class="btn btn--sm forms__add"
                  type="button"
                  :disabled="!d.editable"
                  @click="addForm(v)"
                >
                  + Forme
                </button>
              </div>
            </div>
          </article>
        </TransitionGroup>
        <button class="btn" type="button" :disabled="!d.editable" @click="addVariant">
          + Variante
        </button>

        <div v-if="charErrors.length" class="banner banner--error">
          <b>À corriger pour ce personnage :</b>
          <ul>
            <li v-for="e in charErrors" :key="e">{{ e }}</li>
          </ul>
        </div>
      </section>
      <section v-else class="card empty sheet">Choisis un personnage dans la liste.</section>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import type {
  Character,
  CharacterVariant,
  PowerTier,
  StatDef,
  VariantForm,
} from '@inkbound/content-schema';
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import demo from 'virtual:inkbound/pack/demo-bamboo-village';
import I18nInput from '../components/I18nInput.vue';
import StarPicker from '../components/StarPicker.vue';
import { freeKey, textPrefix } from '../lib/keys';
import { useDraft } from '../stores/draft';

type Category = Character['category'];
type CharRow = { key: string; category: string; ord: number; data: Omit<Character, 'variants'> };
type VarRow = {
  character_key: string;
  key: string;
  base_star: number;
  max_star: number;
  ord: number;
  data: CharacterVariant;
};

const CATS: Record<Category, { short: string; long: string }> = {
  mc: { short: 'MC', long: 'Personnage principal (MC)' },
  main: { short: 'Principal', long: 'Principal' },
  secondary: { short: 'Secondaire', long: 'Secondaire' },
  npc: { short: 'PNJ', long: 'PNJ' },
  antagonist: { short: 'Antagoniste', long: 'Antagoniste' },
  fodder_unit: { short: 'Fodder', long: 'Fodder collectif' },
  beast: { short: 'Bête', long: 'Bête' },
};

const d = useDraft();
const route = useRoute();
const router = useRouter();
const q = ref('');
const cat = ref<Category | ''>('');

const chars = computed(() => [...(d.rows!.characters as CharRow[])].sort((a, b) => a.ord - b.ord));
const variants = computed(() => d.rows!.character_variants as VarRow[]);
const stats = computed(() =>
  [...(d.rows!.stat_defs as { key: string; ord: number; data: StatDef }[])].sort(
    (a, b) => a.ord - b.ord,
  ),
);
const tiers = computed(() =>
  [...(d.rows!.power_tiers as { key: string; ord: number; star: number; data: PowerTier }[])].sort(
    (a, b) => a.ord - b.ord,
  ),
);
const prefix = () => textPrefix(d.rows!.meta.title);

const variantsOf = (key: string) =>
  variants.value.filter((v) => v.character_key === key).sort((a, b) => a.ord - b.ord);
const nameOf = (key: string) => d.text(variantsOf(key)[0]?.data.name).split(/\s*[—,]\s*/)[0] || key;
const portrait = (key: string) =>
  d.slug === demo.pack.meta.slug ? demo.portraits[key] : undefined;
const count = (k: Category) => chars.value.filter((c) => c.category === k).length;
function starRange(key: string): string {
  const vs = variantsOf(key);
  if (!vs.length) return '';
  const lo = Math.min(...vs.map((v) => v.base_star));
  const hi = Math.max(...vs.map((v) => v.max_star));
  return lo === hi ? `★${lo}` : `★${lo}–${hi}`;
}

const filtered = computed(() => {
  const s = q.value.trim().toLowerCase();
  return chars.value.filter(
    (c) =>
      (!cat.value || c.category === cat.value) &&
      (!s || c.key.includes(s) || nameOf(c.key).toLowerCase().includes(s)),
  );
});

const selectedKey = computed(() =>
  typeof route.query.c === 'string' ? route.query.c : chars.value[0]?.key,
);
const current = computed(() => chars.value.find((c) => c.key === selectedKey.value) ?? null);
const hasOtherMc = computed(() =>
  chars.value.some((c) => c.category === 'mc' && c.key !== current.value?.key),
);
const select = (key: string) => void router.replace({ query: { ...route.query, c: key } });

/** Erreurs de validation du pack qui concernent ce personnage. */
const charErrors = computed(() => {
  if (!current.value || !d.report) return [];
  const keys = [current.value.key, ...variantsOf(current.value.key).map((v) => v.key)];
  return d.report.errors
    .map((e) => e.message)
    .filter((m) => keys.some((k) => m.startsWith(`${k} `) || m.startsWith(`${k}:`)));
});

// ── Écritures ──
function patchChar(p: Partial<CharRow['data']>): void {
  const c = current.value!;
  const data = { ...c.data, ...p };
  d.put('characters', { key: c.key, category: data.category, ord: c.ord, data });
}
function setCategory(k: Category): void {
  patchChar({ category: k });
}

/** Écrit une variante en gardant ★ de base / max alignées sur ses formes. */
function writeVariant(v: VarRow, data: CharacterVariant): void {
  const forms = data.forms.map((f, i) => ({ ...f, index: i + 1 }));
  const fixed = {
    ...data,
    forms,
    baseStar: forms[0]!.star,
    maxStar: forms[forms.length - 1]!.star,
  };
  d.put('character_variants', {
    ...v,
    base_star: fixed.baseStar,
    max_star: fixed.maxStar,
    data: fixed,
  });
}
const patchVariant = (v: VarRow, p: Partial<CharacterVariant>) =>
  writeVariant(v, { ...v.data, ...p });

function toggleStat(v: VarRow, key: string): void {
  const on = v.data.statsUsed.includes(key);
  if (on && v.data.statsUsed.length <= 3) return;
  if (!on && v.data.statsUsed.length >= 7) return;
  const statsUsed = on ? v.data.statsUsed.filter((s) => s !== key) : [...v.data.statsUsed, key];
  const growth = { ...v.data.growth };
  if (on) delete growth[key];
  patchVariant(v, { statsUsed, growth });
}
function setGrowth(v: VarRow, key: string, pct: number): void {
  const growth = { ...v.data.growth };
  const val = Math.max(-50, Math.min(100, Math.round(pct))) / 100;
  if (val === 0) delete growth[key];
  else growth[key] = val;
  patchVariant(v, { growth });
}

function patchForm(v: VarRow, i: number, p: Partial<VariantForm>): void {
  const forms = v.data.forms.map((f, j) => (j === i ? { ...f, ...p } : f));
  // Choisir une étoile propose le premier palier du livre à cette étoile.
  if (p.star !== undefined && !p.powerTier) {
    const t = tiers.value.find((x) => x.star === p.star);
    if (t) forms[i] = { ...forms[i]!, powerTier: t.key };
  }
  if (p.powerTier && p.star === undefined) {
    const t = tiers.value.find((x) => x.key === p.powerTier);
    if (t) forms[i] = { ...forms[i]!, star: t.star };
  }
  writeVariant(v, { ...v.data, forms });
}
function nameForm(v: VarRow, i: number): void {
  patchForm(v, i, { name: `${v.data.name}.form${i + 1}` });
}
function addForm(v: VarRow): void {
  const last = v.data.forms[v.data.forms.length - 1]!;
  const star = Math.min(10, last.star + 1);
  const tier = tiers.value.find((t) => t.star === star) ?? tiers.value[tiers.value.length - 1]!;
  writeVariant(v, {
    ...v.data,
    forms: [
      ...v.data.forms,
      { index: last.index + 1, star: tier.star, powerTier: tier.key, skills: [] },
    ],
  });
}
function removeForm(v: VarRow): void {
  writeVariant(v, { ...v.data, forms: v.data.forms.slice(0, -1) });
}

function newVariant(charKey: string, suffix: string, ord: number): VarRow {
  const t = tiers.value[0]!;
  const key = freeKey(
    `${charKey}.${suffix}`,
    variants.value.map((x) => x.key),
  );
  const data: CharacterVariant = {
    key,
    name: `${prefix()}.char.${key}`,
    pullClass: 'common',
    baseStar: t.star,
    maxStar: t.star,
    statsUsed: stats.value.slice(0, 3).map((s) => s.key),
    growth: {},
    forms: [{ index: 1, star: t.star, powerTier: t.key, skills: [] }],
    careerScenarios: [],
    isGacha: true,
  };
  return { character_key: charKey, key, base_star: t.star, max_star: t.star, ord, data };
}
function addVariant(): void {
  const c = current.value!;
  const vs = variantsOf(c.key);
  const v = newVariant(c.key, 'alt', (vs[vs.length - 1]?.ord ?? -1) + 1);
  d.put('character_variants', { ...v });
}
function addCharacter(): void {
  const key = freeKey(
    'character',
    chars.value.map((c) => c.key),
  );
  const ord = (chars.value[chars.value.length - 1]?.ord ?? -1) + 1;
  d.put('characters', {
    key,
    category: 'npc',
    ord,
    data: { key, category: 'npc', isCollective: false },
  });
  const v = newVariant(key, 'base', 0);
  d.put('character_variants', { ...v });
  d.setText(v.data.name, 'fr', 'Nouveau personnage');
  select(key);
}
function removeCharacter(): void {
  const c = current.value!;
  if (!confirmDelete(c.key)) return;
  for (const v of variantsOf(c.key)) d.remove('character_variants', { key: v.key });
  d.remove('characters', { key: c.key });
  select(chars.value.find((x) => x.key !== c.key)?.key ?? '');
}
function confirmDelete(key: string): boolean {
  return (
    typeof window === 'undefined' ||
    window.confirm(`Supprimer « ${key} » et toutes ses variantes du brouillon ?`)
  );
}
</script>

<style scoped>
.ch {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}
.list {
  position: sticky;
  top: 78px;
  max-height: calc(100vh - 100px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.list__head {
  display: flex;
  gap: 8px;
  padding: 12px;
  border-bottom: 1px solid var(--line);
}
.cats {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--line);
}
.cat {
  padding: 2px 9px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--panel);
  font: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
}
.cat.on {
  background: var(--ink);
  border-color: var(--ink);
  color: #fff;
}
.list__items {
  list-style: none;
  margin: 0;
  padding: 6px;
  overflow: auto;
}
.item {
  width: 100%;
  display: grid;
  grid-template-columns: 40px 1fr auto;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s;
}
.item:hover {
  background: var(--panel-2);
}
.item.on {
  background: var(--gold-soft);
}
.item__img {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
  object-position: top;
  background: var(--panel-2);
  border: 1px solid var(--line);
}
.item__img--empty {
  display: grid;
  place-items: center;
  font-weight: 800;
  color: var(--muted);
}
.item__txt {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.item__txt b,
.item__txt span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.item__txt span {
  font-size: 0.78rem;
}
.item__stars {
  font-size: 0.78rem;
  font-weight: 700;
}
.sheet {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.sheet__head {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 14px 16px;
}
.sheet__img {
  width: 64px;
  height: 64px;
  border-radius: 12px;
  object-fit: cover;
  object-position: top;
  border: 1px solid var(--line);
}
.sheet__id {
  flex: 1;
  min-width: 0;
}
.sheet__head .field {
  width: 220px;
}
.check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  font-weight: 600;
  white-space: nowrap;
}
.variants {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.variant__title {
  display: flex;
  align-items: center;
  gap: 10px;
}
.faded {
  color: var(--line-strong);
}
.variant__body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.grid3 {
  display: grid;
  grid-template-columns: 1fr 1fr 200px;
  gap: 12px;
}
.statchips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.statchip {
  display: flex;
  align-items: center;
  border: 1px solid var(--line);
  border-radius: 8px;
  overflow: hidden;
  transition:
    border-color 0.15s,
    background 0.15s;
}
.statchip.on {
  border-color: var(--jade);
  background: var(--jade-soft);
}
.statchip__toggle {
  padding: 5px 10px;
  border: 0;
  background: none;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
.statchip__growth {
  display: flex;
  align-items: center;
  gap: 2px;
  padding-right: 8px;
  font-size: 0.8rem;
  color: var(--jade);
}
.statchip__growth .input {
  width: 58px;
  min-height: 26px;
  padding: 0 4px;
}
.forms {
  border: 1px solid var(--line);
  border-radius: 8px;
}
.forms__add {
  align-self: flex-start;
  margin-top: 6px;
}
.banner ul {
  margin: 4px 0 0;
  padding-left: 18px;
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
.sheet-enter-active {
  transition:
    opacity 0.18s ease,
    transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}
.sheet-leave-active {
  transition: opacity 0.1s ease;
}
.sheet-enter-from {
  opacity: 0;
  transform: translateX(8px);
}
.sheet-leave-to {
  opacity: 0;
}
</style>
