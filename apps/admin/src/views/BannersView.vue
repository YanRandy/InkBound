<template>
  <main class="bn">
    <header class="bn__head">
      <div>
        <RouterLink to="/" class="muted back">← Packs</RouterLink>
        <h1>Bannières · {{ slug }}</h1>
        <p class="muted">
          Calendrier des invocations. Les taux viennent des règles du brief ; le pool est calculé
          depuis la dernière version publiée du pack.
        </p>
      </div>
      <div class="toolbar">
        <button class="btn" type="button" :disabled="!pack" @click="plan">Proposer 4 cycles</button>
        <button class="btn btn--primary" type="button" :disabled="!pack" @click="edit(newDraft())">
          + Bannière
        </button>
      </div>
    </header>
    <p v-if="error" class="banner banner--error" role="alert">{{ error }}</p>

    <!-- ── Calendrier ── -->
    <section v-if="pack" class="card cal" aria-label="Calendrier">
      <div class="cal__scale">
        <span v-for="w in weeks" :key="w.iso" class="cal__week" :class="{ now: w.now }">{{
          w.label
        }}</span>
      </div>
      <TransitionGroup tag="div" name="bar" class="cal__rows">
        <button
          v-for="b in shown"
          :key="b.id ?? b.key"
          type="button"
          class="cal__bar"
          :class="[`cal__bar--${b.type}`, { proposed: !b.id, on: editing?.key === b.key }]"
          :style="barStyle(b)"
          :title="`${b.title.fr || b.key} — ${fmt(b.startsAt)} → ${b.endsAt ? fmt(b.endsAt) : '∞'}`"
          @click="edit(b)"
        >
          <img v-if="portrait(b.featuredHigh)" :src="portrait(b.featuredHigh)" alt="" />
          <span>{{ b.title.fr || nameOf(b.featuredHigh) || b.key }}</span>
          <em v-if="!b.id">proposée</em>
        </button>
      </TransitionGroup>
      <span class="cal__today" :style="{ left: todayPct + '%' }" aria-hidden="true"></span>
    </section>

    <div class="bn__grid">
      <!-- ── Roster ── -->
      <section class="card">
        <div class="card__head"><h2>Roster des hauts rangs</h2></div>
        <ul class="roster">
          <li v-for="r in rosterRows" :key="r.key">
            <img v-if="portrait(r.key)" :src="portrait(r.key)" alt="" />
            <span v-else class="roster__ph" aria-hidden="true">{{
              nameOf(r.key).slice(0, 1)
            }}</span>
            <span class="roster__name">{{ nameOf(r.key) }}</span>
            <span
              class="pill"
              :class="
                r.status === 'never' ? 'pill--draft' : r.status === 'rerun_ready' ? 'pill--ok' : ''
              "
            >
              {{
                r.status === 'never'
                  ? 'jamais sorti'
                  : r.status === 'rerun_ready'
                    ? 'rerun possible'
                    : `sorti ×${r.runs}`
              }}
            </span>
          </li>
        </ul>
      </section>

      <!-- ── Édition ── -->
      <section v-if="editing" class="card editor">
        <div class="card__head">
          <h2>{{ editing.id ? 'Modifier' : 'Nouvelle bannière' }}</h2>
          <button class="btn btn--sm btn--ghost" type="button" @click="editing = null">
            Fermer
          </button>
        </div>
        <div class="card__body form">
          <div class="grid2">
            <label class="field">
              <span>Type</span>
              <select v-model="editing.type" class="select">
                <option value="char_limited">Personnages — limitée (50/50)</option>
                <option value="artifact_limited">Artefacts — limitée (75/25)</option>
                <option value="standard">Permanente</option>
                <option value="beginner">Débutant (pity 40)</option>
              </select>
            </label>
            <label class="field">
              <span>Clé</span>
              <input v-model.trim="editing.key" class="input input--mono" />
            </label>
            <label class="field"
              ><span>Titre (FR)</span><input v-model="editing.title.fr" class="input"
            /></label>
            <label class="field"
              ><span>Titre (EN)</span><input v-model="editing.title.en" class="input"
            /></label>
            <label class="field"
              ><span>Début</span><input v-model="startLocal" class="input" type="datetime-local"
            /></label>
            <label class="field">
              <span>Fin {{ limited ? '' : '(vide = toujours)' }}</span>
              <input v-model="endLocal" class="input" type="datetime-local" />
            </label>
          </div>
          <template v-if="limited">
            <label class="field">
              <span>Haut rang mis en avant</span>
              <select v-model="editing.featuredHigh" class="select">
                <option :value="undefined">—</option>
                <option v-for="k in highChoices" :key="k" :value="k">
                  {{ nameOf(k) }} · {{ k }}
                </option>
              </select>
            </label>
            <fieldset class="mids">
              <legend>Rangs moyens mis en avant (3 au plus)</legend>
              <label
                v-for="k in midChoices"
                :key="k"
                class="chip"
                :class="{ on: editing.featuredMid.includes(k) }"
              >
                <input
                  type="checkbox"
                  :value="k"
                  :checked="editing.featuredMid.includes(k)"
                  @change="toggleMid(k)"
                />
                {{ nameOf(k) }}
              </label>
            </fieldset>
          </template>

          <div v-if="built.problems.length" class="banner banner--error">
            <ul>
              <li v-for="p in built.problems" :key="p">{{ p }}</li>
            </ul>
          </div>
          <div v-else-if="built.row" class="poolsum">
            <span
              ><b>{{ built.row.pool.high.length }}</b> hauts rangs « perdus »</span
            >
            <span
              ><b>{{ built.row.pool.mid.length + built.row.pool.featuredMid.length }}</b> rangs
              moyens</span
            >
            <span
              ><b>{{ built.row.pool.common.length }}</b> communs</span
            >
          </div>

          <!-- Simulateur -->
          <div v-if="built.row" class="sim">
            <div class="sim__head">
              <h3>Simulateur</h3>
              <button class="btn btn--sm" type="button" :disabled="simBusy" @click="runSim">
                {{ simBusy ? 'Calcul…' : 'Simuler 20 000 joueurs' }}
              </button>
            </div>
            <template v-if="sim">
              <p class="sim__line">
                Tirages pour
                {{ built.row.pool.featuredHigh ? 'le mis en avant' : 'un haut rang' }} :
                <b>{{ sim.mean.toFixed(1) }}</b> en moyenne · médiane <b>{{ sim.median }}</b> · 90 %
                en <b>≤ {{ sim.p90 }}</b> · pire <b>{{ sim.max }}</b>
              </p>
              <div
                class="hist"
                role="img"
                :aria-label="`Distribution, pire cas ${sim.max} tirages`"
              >
                <span
                  v-for="(v, i) in sim.histogram"
                  :key="i"
                  :style="{ height: (v / histMax) * 100 + '%' }"
                  :title="`${i * 10 + 1}–${i * 10 + 10} tirages : ${((v / 20000) * 100).toFixed(1)} %`"
                ></span>
              </div>
              <div class="hist__axis">
                <span>1</span><span>{{ sim.histogram.length * 10 }}</span>
              </div>
            </template>
          </div>

          <div class="toolbar">
            <button
              v-if="editing.id"
              class="btn btn--danger"
              type="button"
              :disabled="busy"
              @click="remove"
            >
              Supprimer
            </button>
            <span class="spacer"></span>
            <button
              class="btn btn--primary"
              type="button"
              :disabled="busy || !built.row"
              @click="save"
            >
              {{ editing.id ? 'Enregistrer' : 'Créer la bannière' }}
            </button>
          </div>
        </div>
      </section>
      <section v-else class="card empty">
        Choisis une bannière dans le calendrier, ou crée-en une.
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import type { ContentPack } from '@inkbound/content-schema';
import { computed, onMounted, ref, shallowRef, watch } from 'vue';
import { RouterLink } from 'vue-router';
import demo from 'virtual:inkbound/pack/demo-bamboo-village';
import {
  buildBanner,
  proposeSchedule,
  roster,
  simulate,
  type BannerDraft,
  type BannerRow,
} from '../lib/banners';
import { useSession } from '../stores/session';

const props = defineProps<{ slug: string }>();
const s = useSession();
const pack = shallowRef<ContentPack | null>(null);
const banners = ref<BannerRow[]>([]);
const proposed = ref<BannerDraft[]>([]);
const editing = ref<BannerDraft | null>(null);
const error = ref<string | null>(null);
const busy = ref(false);
const sim = ref<ReturnType<typeof simulate> | null>(null);
const simBusy = ref(false);
const DAY = 86_400_000;

const texts = computed(() =>
  pack.value?.meta.slug === demo.pack.meta.slug ? (demo.i18n.fr ?? {}) : {},
);
function nameOf(key?: string): string {
  if (!key || !pack.value) return '';
  for (const c of pack.value.characters) {
    const v = c.variants.find((x) => x.key === key);
    if (v) return (texts.value[v.name] ?? key).split(/\s*[—,]\s*/)[0]!;
  }
  return key;
}
function portrait(key?: string): string | undefined {
  if (!key || !pack.value || pack.value.meta.slug !== demo.pack.meta.slug) return undefined;
  const c = pack.value.characters.find((x) => x.variants.some((v) => v.key === key));
  return c ? demo.portraits[c.key] : undefined;
}
const fmt = (iso: string) =>
  new Intl.DateTimeFormat('fr', { day: 'numeric', month: 'short' }).format(new Date(iso));

// ── Calendrier : de 3 semaines avant à 12 semaines après aujourd'hui ──
const from = computed(() => Date.now() - 21 * DAY);
const to = computed(() => Date.now() + 15 * 7 * DAY);
const span = computed(() => to.value - from.value);
const weeks = computed(() =>
  Array.from({ length: 18 }, (_, i) => {
    const d = new Date(from.value + i * 7 * DAY);
    return {
      iso: d.toISOString(),
      label: fmt(d.toISOString()),
      now: Math.abs(d.getTime() - Date.now()) < 3.5 * DAY,
    };
  }),
);
const todayPct = computed(() => ((Date.now() - from.value) / span.value) * 100);
const shown = computed<BannerDraft[]>(() => [...banners.value, ...proposed.value]);
function barStyle(b: BannerDraft): Record<string, string> {
  const a = Math.max(from.value, new Date(b.startsAt).getTime());
  const z = Math.min(to.value, b.endsAt ? new Date(b.endsAt).getTime() : to.value);
  const row =
    b.type === 'standard' || b.type === 'beginner' ? 1 : b.type === 'artifact_limited' ? 2 : 0;
  return {
    left: `${((a - from.value) / span.value) * 100}%`,
    width: `${Math.max(2, ((z - a) / span.value) * 100)}%`,
    top: `${row * 44}px`,
  };
}

const rosterRows = computed(() => (pack.value ? roster(pack.value, banners.value) : []));

// ── Édition ──
const limited = computed(
  () => editing.value?.type === 'char_limited' || editing.value?.type === 'artifact_limited',
);
const built = computed(() =>
  editing.value && pack.value
    ? buildBanner(pack.value, editing.value)
    : { problems: [] as string[], row: undefined },
);
const highChoices = computed(() => {
  if (!pack.value || !editing.value) return [];
  if (editing.value.type === 'artifact_limited')
    return pack.value.artifacts.filter((a) => a.pullClass === 'high').map((a) => a.key);
  return pack.value.characters.flatMap((c) =>
    c.variants.filter((v) => v.isGacha && v.pullClass === 'high').map((v) => v.key),
  );
});
const midChoices = computed(() => {
  if (!pack.value || !editing.value) return [];
  if (editing.value.type === 'artifact_limited')
    return pack.value.artifacts.filter((a) => a.pullClass === 'mid').map((a) => a.key);
  return pack.value.characters.flatMap((c) =>
    c.variants.filter((v) => v.isGacha && v.pullClass === 'mid').map((v) => v.key),
  );
});
function toggleMid(k: string): void {
  const e = editing.value!;
  e.featuredMid = e.featuredMid.includes(k)
    ? e.featuredMid.filter((x) => x !== k)
    : [...e.featuredMid, k].slice(0, 3);
}
const toLocal = (iso: string | null) =>
  iso
    ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60_000)
        .toISOString()
        .slice(0, 16)
    : '';
const startLocal = computed({
  get: () => toLocal(editing.value?.startsAt ?? null),
  set: (v: string) => editing.value && v && (editing.value.startsAt = new Date(v).toISOString()),
});
const endLocal = computed({
  get: () => toLocal(editing.value?.endsAt ?? null),
  set: (v: string) =>
    editing.value && (editing.value.endsAt = v ? new Date(v).toISOString() : null),
});

function newDraft(): BannerDraft {
  const start = new Date(Math.ceil(Date.now() / DAY) * DAY);
  return {
    key: `banner_${start.toISOString().slice(0, 10).replace(/-/g, '')}`,
    type: 'char_limited',
    title: { fr: '', en: '' },
    featuredMid: [],
    startsAt: start.toISOString(),
    endsAt: new Date(start.getTime() + 21 * DAY).toISOString(),
  };
}
function edit(b: BannerDraft): void {
  editing.value = structuredClone({ ...b, title: { ...b.title }, featuredMid: [...b.featuredMid] });
  sim.value = null;
}
watch(
  () => [editing.value?.type, editing.value?.featuredHigh, editing.value?.featuredMid.join()],
  () => (sim.value = null),
);

function plan(): void {
  if (!pack.value) return;
  proposed.value = proposeSchedule(pack.value, banners.value, 4).map((d) => ({
    ...d,
    title: {
      fr: `Festival de ${nameOf(d.featuredHigh)}`,
      en: `${nameOf(d.featuredHigh)} Festival`,
    },
  }));
  if (proposed.value[0]) edit(proposed.value[0]);
}

async function runSim(): Promise<void> {
  const r = built.value.row;
  if (!r) return;
  simBusy.value = true;
  await new Promise((res) => setTimeout(res, 20));
  sim.value = simulate(r.rules, r.pool, 20_000, r.key, true);
  simBusy.value = false;
}
const histMax = computed(() => Math.max(1, ...(sim.value?.histogram ?? [1])));

async function load(): Promise<void> {
  error.value = null;
  try {
    pack.value = await s.banners!.pack(props.slug);
    banners.value = await s.banners!.list(props.slug);
  } catch (e) {
    error.value = (e as Error).message;
  }
}
async function save(): Promise<void> {
  const r = built.value.row;
  if (!r || !editing.value) return;
  busy.value = true;
  try {
    const id = await s.banners!.save(props.slug, {
      ...r,
      ...(editing.value.id ? { id: editing.value.id } : {}),
    });
    proposed.value = proposed.value.filter((p) => p.key !== editing.value!.key);
    await load();
    editing.value = { ...editing.value, id };
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
async function remove(): Promise<void> {
  if (!editing.value?.id || !window.confirm(`Supprimer la bannière « ${editing.value.key} » ?`))
    return;
  busy.value = true;
  try {
    await s.banners!.remove(editing.value.id);
    editing.value = null;
    await load();
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
onMounted(load);
</script>

<style scoped>
.bn {
  width: min(1240px, 100%);
  margin: 0 auto;
  padding: 24px 20px 48px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.bn__head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
}
.bn__head p {
  margin: 4px 0 0;
  max-width: 680px;
}
.back {
  font-size: 0.85rem;
  text-decoration: none;
}
.cal {
  position: relative;
  padding: 10px 12px 14px;
  overflow: hidden;
}
.cal__scale {
  display: grid;
  grid-template-columns: repeat(18, 1fr);
  margin-bottom: 8px;
  font-size: 0.72rem;
  color: var(--muted);
}
.cal__week {
  padding-left: 4px;
  border-left: 1px solid var(--line);
}
.cal__week.now {
  color: var(--seal);
  font-weight: 700;
}
.cal__rows {
  position: relative;
  height: 130px;
}
.cal__bar {
  position: absolute;
  height: 38px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 8px 0 3px;
  border: 0;
  border-radius: 8px;
  background: linear-gradient(90deg, #b23a2e, #d9694a);
  color: #fff;
  font: inherit;
  font-size: 0.8rem;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  cursor: pointer;
  transition:
    transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1),
    box-shadow 0.2s,
    left 0.3s,
    width 0.3s;
}
.cal__bar:hover,
.cal__bar.on {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px #0003;
}
.cal__bar--standard,
.cal__bar--beginner {
  background: linear-gradient(90deg, #2f5f8f, #4f86bd);
}
.cal__bar--artifact_limited {
  background: linear-gradient(90deg, #7a560f, #b07d1e);
}
.cal__bar.proposed {
  background: repeating-linear-gradient(135deg, #f4e6c7, #f4e6c7 8px, #fff8e6 8px, #fff8e6 16px);
  color: #7a560f;
  outline: 2px dashed var(--gold);
  outline-offset: -2px;
}
.cal__bar img {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  object-fit: cover;
  object-position: top;
}
.cal__bar em {
  font-style: normal;
  font-size: 0.7rem;
  opacity: 0.8;
}
.cal__today {
  position: absolute;
  top: 30px;
  bottom: 10px;
  width: 2px;
  margin-left: 12px;
  background: var(--seal);
}
.bn__grid {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}
.roster {
  list-style: none;
  margin: 0;
  padding: 6px;
}
.roster li {
  display: grid;
  grid-template-columns: 32px 1fr auto;
  align-items: center;
  gap: 8px;
  padding: 5px 8px;
  border-radius: 8px;
}
.roster li:hover {
  background: var(--panel-2);
}
.roster img {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
  object-position: top;
}
.roster__name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}
.roster__ph {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--panel-2);
  color: var(--muted);
  font-weight: 700;
}
.form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.grid2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.mids {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  border: 0;
}
.mids legend {
  margin-bottom: 6px;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border: 1px solid var(--line);
  border-radius: 999px;
  font-size: 0.85rem;
  cursor: pointer;
}
.chip.on {
  border-color: #b58cff;
  background: #f1eaff;
}
.chip input {
  display: none;
}
.banner ul {
  margin: 0;
  padding-left: 18px;
}
.poolsum {
  display: flex;
  gap: 16px;
  font-size: 0.85rem;
  color: var(--muted);
}
.sim {
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--panel-2);
  border: 1px solid var(--line);
}
.sim__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.sim__line {
  margin: 8px 0;
  font-size: 0.9rem;
}
.hist {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 90px;
}
.hist span {
  flex: 1;
  min-height: 1px;
  border-radius: 3px 3px 0 0;
  background: linear-gradient(180deg, var(--gold), #e8c46d);
  transform-origin: bottom;
  animation: grow 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.hist__axis {
  display: flex;
  justify-content: space-between;
  font-size: 0.72rem;
  color: var(--muted);
}
.bar-enter-active {
  transition:
    opacity 0.3s,
    transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.bar-enter-from {
  opacity: 0;
  transform: translateX(-10px);
}
@keyframes grow {
  from {
    transform: scaleY(0);
  }
}
@media (max-width: 1100px) {
  .bn__grid {
    grid-template-columns: 1fr;
  }
}
</style>
