<template>
  <ion-page :class="['career', `career--${style}`]">
    <StyleBackdrop :style="style" />
    <ion-content class="styled-content" :fullscreen="true">
      <!-- ───── Préparation ───── -->
      <main v-if="!c.state" class="cr cr--setup">
        <header class="cr__head">
          <button type="button" class="cr__back" :aria-label="t('career.back')" @click="goHome">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M15 5l-7 7 7 7"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
              />
            </svg>
          </button>
          <h1 class="cr__title">{{ t('career.setupTitle') }}</h1>
        </header>
        <p class="cr__scenario">{{ scenarioTitle }}</p>
        <h2 class="cr__h2">{{ t('career.pickTrainee') }}</h2>
        <div class="cr__trainees" role="radiogroup" :aria-label="t('career.pickTrainee')">
          <button
            v-for="ch in trainees"
            :key="ch.key"
            type="button"
            role="radio"
            class="cr__trainee"
            :aria-checked="picked === ch.key"
            @click="picked = ch.key"
          >
            <img :src="ch.portrait" alt="" />
            <span>{{ ch.name }}</span>
          </button>
        </div>
        <h2 class="cr__h2">{{ t('career.deck') }}</h2>
        <ul class="cr__deck">
          <li
            v-for="card in deckPreview"
            :key="card.key"
            class="cr__card"
            :data-rarity="card.rarity"
          >
            <img v-if="card.portrait" :src="card.portrait" alt="" />
            <span class="cr__card-r">{{ card.rarity }}</span>
            <span class="cr__card-n">{{ card.name }}</span>
            <span class="cr__card-s" :style="{ '--c': card.color }">{{ card.specialty }}</span>
          </li>
        </ul>
        <ion-button expand="block" class="cr__start" :disabled="!picked" @click="begin">
          {{ t('career.start') }}
        </ion-button>
      </main>

      <!-- ───── Fin de carrière ───── -->
      <main v-else-if="c.ended" class="cr cr--end">
        <section class="cr__result">
          <p class="cr__result-k">
            {{ c.ended.reason === 'complete' ? t('career.endComplete') : t('career.endFailed') }}
          </p>
          <img v-if="traineePortrait" class="cr__result-img" :src="traineePortrait" alt="" />
          <div class="cr__grade" :aria-label="`${t('career.grade')} ${c.grade}`">{{ c.grade }}</div>
          <p class="cr__score">
            {{ t('career.score') }}
            <TweenNumber :value="c.score" :locale="locale" :duration="1400" />
          </p>
          <p class="cr__vet">{{ t('career.veteran', { name: traineeName }) }}</p>
          <ul class="cr__stats cr__stats--end" :aria-label="t('play.stats')">
            <li
              v-for="(st, k) in statsView"
              :key="st.key"
              :style="{ '--c': `var(--ink-stat-${(k % 6) + 1})` }"
            >
              <span class="cr__stat-n">{{ st.label }}</span>
              <span class="cr__stat-r">{{ st.rank }}</span>
              <TweenNumber class="cr__stat-v" :value="st.value" :compact="false" />
            </li>
          </ul>
          <h2 class="cr__h2">{{ t('career.objectives') }}</h2>
          <ul class="cr__objs">
            <li
              v-for="o in scenario?.objectives ?? []"
              :key="o.key"
              :class="{ ok: c.state.objectivesPassed.includes(o.key) }"
            >
              <span aria-hidden="true">{{
                c.state.objectivesPassed.includes(o.key) ? '✓' : '✗'
              }}</span>
              {{ pt(o.label) }}
            </li>
          </ul>
          <div class="cr__end-actions">
            <ion-button expand="block" @click="again">{{ t('career.again') }}</ion-button>
            <ion-button expand="block" fill="outline" @click="goHome">{{
              t('career.home')
            }}</ion-button>
          </div>
        </section>
      </main>

      <!-- ───── Tour d'entraînement ───── -->
      <main v-else class="cr cr--play">
        <header class="cr__hud">
          <button type="button" class="cr__back" :aria-label="t('career.back')" @click="goHome">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M15 5l-7 7 7 7"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
              />
            </svg>
          </button>
          <div class="cr__date">
            <span class="cr__date-h">{{ dateLabel }}</span>
            <span class="cr__date-v">{{
              t('career.turn', { n: c.state.turn + 1, total: scenario?.turns ?? 0 })
            }}</span>
          </div>
          <div v-if="c.upcoming" class="cr__goal" :class="{ 'cr__goal--now': c.objective }">
            <span class="cr__goal-t">{{ t('career.goal') }}</span>
            <span class="cr__goal-n">{{ pt(c.upcoming.label) }}</span>
            <span class="cr__goal-w">{{ t('career.inTurns', turnsLeft) }}</span>
          </div>
        </header>

        <section class="cr__meters">
          <div
            class="cr__energy"
            role="meter"
            :aria-label="t('career.energy')"
            :aria-valuenow="c.state.energy"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <span class="cr__lbl">{{ t('career.energy') }}</span>
            <span class="cr__bar"><i :style="{ width: c.state.energy + '%' }"></i></span>
            <TweenNumber tag="b" class="cr__energy-v" :value="c.state.energy" :compact="false" />
          </div>
          <span class="cr__mot" :data-m="c.state.motivation">
            {{ t('career.motivation') }} · <b>{{ motivationLabel }}</b>
          </span>
          <span v-if="c.state.injured" class="cr__injury">{{ t('career.injured') }}</span>
        </section>

        <section class="cr__stage">
          <!-- Évolution : l'ancien portrait s'efface pendant que le nouveau apparaît dans un éclat. -->
          <Transition name="cr-evolve">
            <img
              v-if="traineePortrait"
              :key="traineePortrait"
              class="cr__bust"
              :src="traineePortrait"
              :alt="traineeName"
            />
          </Transition>
          <!-- Résultat du dernier tour -->
          <Transition name="cr-pop">
            <div
              v-if="c.last && showResult"
              :key="c.state.log.length"
              class="cr__toast"
              :data-o="c.last.outcome"
              role="status"
            >
              <b>{{ resultTitle }}</b>
              <span v-for="(v, k) in c.last.deltas" :key="k" :class="v >= 0 ? 'up' : 'down'">
                {{ v >= 0 ? '+' : '' }}{{ v }} {{ statName(String(k)) }}
              </span>
            </div>
          </Transition>
        </section>

        <section class="cr__panel">
          <ul class="cr__stats" :aria-label="t('play.stats')">
            <li
              v-for="(s, i) in statsView"
              :key="s.key"
              :style="{ '--c': `var(--ink-stat-${(i % 6) + 1})` }"
            >
              <span class="cr__stat-n">{{ s.label }}</span>
              <span class="cr__stat-r">{{ s.rank }}</span>
              <TweenNumber class="cr__stat-v" :value="s.value" :compact="false" />
              <Transition name="cr-gain">
                <span v-if="s.gain" :key="s.gain" class="cr__stat-g">+{{ s.gain }}</span>
              </Transition>
            </li>
          </ul>

          <!-- Épreuve (tour d'objectif) -->
          <Transition name="cr-swap" mode="out-in">
            <div v-if="c.objective" key="trial" class="cr__trialbox">
              <p class="cr__trial-n">{{ pt(c.objective.label) }}</p>
              <p class="cr__trial-c">{{ t('career.chance', { n: Math.round(c.chance * 100) }) }}</p>
              <div class="cr__trial-actions">
                <button
                  v-if="c.actions.includes('trial')"
                  type="button"
                  class="cr__act cr__act--trial"
                  @click="play({ type: 'trial' })"
                >
                  {{ t('career.trial') }}
                </button>
                <template v-else>
                  <button
                    type="button"
                    class="cr__act cr__act--trial"
                    @click="play({ type: 'retry' })"
                  >
                    {{ t('career.retry', { n: c.state.retriesLeft }) }}
                  </button>
                  <button
                    type="button"
                    class="cr__act cr__act--ghost"
                    @click="play({ type: 'giveup' })"
                  >
                    {{ t('career.giveup') }}
                  </button>
                </template>
              </div>
            </div>

            <!-- Choix de l'installation -->
            <div v-else-if="training" key="fac" class="cr__facilities">
              <p class="cr__hint">{{ t('career.pickFacility') }}</p>
              <div class="cr__fac-row">
                <button
                  v-for="(f, i) in facilities"
                  :key="f.key"
                  type="button"
                  class="cr__fac"
                  :class="{
                    'is-sel': selected === f.key,
                    'is-rainbow': f.pv.friendship.length > 0,
                  }"
                  :style="{ '--c': `var(--ink-stat-${(f.statIndex % 6) + 1})` }"
                  :aria-pressed="selected === f.key"
                  @click="selectFacility(f.key)"
                >
                  <span class="cr__fac-cards">
                    <span
                      v-for="card in f.cards"
                      :key="card.key"
                      class="cr__fac-card"
                      :class="{ max: card.bond >= 80 }"
                    >
                      <img v-if="card.portrait" :src="card.portrait" alt="" />
                      <i :style="{ width: card.bond + '%' }"></i>
                    </span>
                  </span>
                  <span class="cr__fac-name">{{ f.label }}</span>
                  <span class="cr__fac-lv">{{ t('career.level', { n: f.pv.level }) }}</span>
                  <span v-if="f.pv.failRate > 0" class="cr__fac-fail">{{
                    t('career.fail', { n: f.pv.failRate })
                  }}</span>
                  <span v-else class="cr__fac-sum">+{{ f.sum }}</span>
                  <span v-if="i < 9" class="cr__fac-key" aria-hidden="true">{{ i + 1 }}</span>
                </button>
              </div>
              <div class="cr__fac-actions">
                <button type="button" class="cr__act cr__act--ghost" @click="training = false">
                  {{ t('career.back') }}
                </button>
                <button
                  type="button"
                  class="cr__act cr__act--train"
                  :disabled="!selected"
                  @click="confirmTraining"
                >
                  {{ t('career.confirm') }}
                </button>
              </div>
            </div>

            <!-- Actions du tour -->
            <div v-else key="act" class="cr__actions">
              <button type="button" class="cr__act cr__act--rest" @click="play({ type: 'rest' })">
                {{ t('career.rest') }}
              </button>
              <button
                type="button"
                class="cr__act cr__act--train cr__act--big"
                @click="training = true"
              >
                {{ t('career.train') }}
              </button>
              <button
                type="button"
                class="cr__act cr__act--outing"
                @click="play({ type: 'outing' })"
              >
                {{ t('career.outing') }}
              </button>
              <button
                v-if="c.actions.includes('infirmary')"
                type="button"
                class="cr__act cr__act--infirmary"
                @click="play({ type: 'infirmary' })"
              >
                {{ t('career.infirmary') }}
              </button>
            </div>
          </Transition>
        </section>
      </main>
    </ion-content>
    <BugReportButton
      v-if="c.state"
      :context="
        () => ({
          mode: 'career',
          seed: c.state?.seed,
          turn: c.state?.turn,
          energy: c.state?.energy,
        })
      "
    />
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonPage } from '@ionic/vue';
import type { CareerAction } from '@inkbound/engine';
import { TweenNumber } from '@inkbound/ui-kit';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import demo from 'virtual:inkbound/pack/demo-bamboo-village';
import BugReportButton from '../components/BugReportButton.vue';
import StyleBackdrop from '../components/StyleBackdrop.vue';
import { usePackText } from '../i18n';
import { tapFeedback } from '../lib/platform';
import { characterPortrait } from '../lib/portraits';
import { statRank } from '../lib/rank';
import { randomSeed } from '../lib/seed';
import { provideCareerPack, useCareerStore } from '../stores/career';
import { currentTheme } from '../theme/presets';

provideCareerPack(demo.pack);
const { t, locale } = useI18n();
const pt = usePackText();
const router = useRouter();
const c = useCareerStore();
const style = computed(() => currentTheme.value.style);
const pack = demo.pack;
const statKeys = pack.stats.map((s) => s.key);

const scenario = computed(() => c.scenario ?? pack.careerScenarios[0] ?? null);
const scenarioTitle = computed(() => (scenario.value ? pt(scenario.value.title) : ''));
function charName(key: string): string {
  const ch = pack.characters.find((x) => x.key === key);
  // « Mei — Fille du village » → « Mei » : le titre reste dans la fiche du personnage.
  return ch ? pt(ch.variants[0]!.name).split(/\s*[—,]\s*/)[0]! : key;
}
function statName(key: string): string {
  const s = pack.stats.find((x) => x.key === key);
  return s ? pt(s.label) : key;
}

// ── Préparation ──
const trainees = computed(() =>
  pack.characters
    .filter(
      (ch) => demo.portraits[ch.key] && ch.category !== 'beast' && ch.category !== 'fodder_unit',
    )
    .map((ch) => ({ key: ch.key, name: charName(ch.key), portrait: demo.portraits[ch.key]! })),
);
const picked = ref<string | null>('mei');
const deckPreview = computed(() =>
  pack.supportCards
    .filter((card) => card.character !== picked.value)
    .slice(0, 6)
    .map((card) => ({
      key: card.key,
      rarity: card.rarity,
      name: charName(card.character),
      portrait: demo.portraits[card.character],
      specialty: statName(card.specialty),
      color: `var(--ink-stat-${(statKeys.indexOf(card.specialty) % 6) + 1})`,
    })),
);
async function begin(): Promise<void> {
  if (!picked.value) return;
  await c.start(picked.value, randomSeed());
}

// ── Tour ──
/** Le portrait évolue à chaque épreuve réussie (`<clé>@lv1.webp`, `@lv2`… dans le pack). */
const traineePortrait = computed(() =>
  c.state
    ? characterPortrait(c.state.trainee, demo.portraits, demo.portraitStages, {
        level: c.state.objectivesPassed.length,
      })
    : undefined,
);
const traineeName = computed(() => (c.state ? charName(c.state.trainee) : ''));
const dateLabel = computed(() => {
  if (!c.state || !scenario.value) return '';
  const per = scenario.value.turnsPerYear;
  const inYear = c.state.turn % per;
  const perMonth = per / 12;
  const month = Math.floor(inYear / perMonth) % 12;
  const late = perMonth >= 2 && inYear % perMonth >= perMonth / 2;
  const monthName = new Intl.DateTimeFormat(locale.value, { month: 'long' }).format(
    new Date(2026, month, 1),
  );
  return `${t('career.year', { n: Math.floor(c.state.turn / per) + 1 })} · ${late ? t('career.late') : t('career.early')} ${monthName}`;
});
const turnsLeft = computed(() => (c.state && c.upcoming ? c.upcoming.turn - c.state.turn : 0));
const motivationLabel = computed(() => t(`career.mot${(c.state?.motivation ?? 0) + 2}`));

const training = ref(false);
const selected = ref<string | null>(null);
const facilities = computed(() =>
  (scenario.value?.facilities ?? []).map((f) => {
    const pv = c.preview(f.key)!;
    return {
      key: f.key,
      label: pt(f.label),
      statIndex: statKeys.indexOf(f.stat),
      pv,
      sum: Object.values(pv.gains).reduce((a, b) => a + b, 0),
      cards: pv.cards.map((key) => {
        const card = pack.supportCards.find((x) => x.key === key)!;
        return { key, portrait: demo.portraits[card.character], bond: c.state?.bonds[key] ?? 0 };
      }),
    };
  }),
);
const selectedPreview = computed(() =>
  selected.value ? facilities.value.find((f) => f.key === selected.value)?.pv : null,
);
const statsView = computed(() =>
  pack.stats.map((s) => {
    const value = c.state?.stats[s.key] ?? 0;
    return {
      key: s.key,
      label: pt(s.label),
      value,
      rank: statRank(value, scenario.value?.statCap ?? 1200),
      gain: training.value ? (selectedPreview.value?.gains[s.key] ?? 0) : 0,
    };
  }),
);

const showResult = ref(false);
let hideTimer: ReturnType<typeof setTimeout> | undefined;
const resultTitle = computed(() => {
  const l = c.last;
  if (!l) return '';
  if (l.action === 'rest') return t('career.resRest');
  if (l.action === 'outing') return t('career.resOuting');
  if (l.action === 'infirmary') return t('career.resInfirmary');
  return t(
    {
      ok: 'career.resOk',
      fail: 'career.resFail',
      friendship: 'career.resFriendship',
      passed: 'career.resPassed',
      failed: 'career.resFailed',
      retried: 'career.resFailed',
    }[l.outcome],
  );
});

/** Comme dans Uma : un premier toucher choisit l'installation (aperçu), un second confirme. */
function selectFacility(key: string): void {
  if (selected.value === key) {
    void confirmTraining();
    return;
  }
  selected.value = key;
}
async function confirmTraining(): Promise<void> {
  if (!selected.value) return;
  await play({ type: 'train', facility: selected.value });
}
async function play(action: CareerAction): Promise<void> {
  tapFeedback();
  await c.act(action);
  training.value = false;
  selected.value = null;
  showResult.value = true;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => (showResult.value = false), 2200);
}

async function again(): Promise<void> {
  await c.reset();
}
function goHome(): void {
  void router.replace('/');
}

/** Clavier : 1-5 installations, R repos, S sortie, E entraînement, Entrée confirme. */
function onKey(e: KeyboardEvent): void {
  if (!c.state || c.ended) return;
  const n = Number(e.key);
  if (training.value && Number.isInteger(n) && n >= 1 && n <= facilities.value.length)
    selectFacility(facilities.value[n - 1]!.key);
  else if (e.key === 'Enter' && training.value && selected.value) void confirmTraining();
  else if (e.key === 'Escape') training.value = false;
  else if (!c.objective && e.key.toLowerCase() === 'e') training.value = true;
  else if (!c.objective && e.key.toLowerCase() === 'r') void play({ type: 'rest' });
  else if (!c.objective && e.key.toLowerCase() === 's') void play({ type: 'outing' });
}
watch(training, (v) => !v && (selected.value = null));
onMounted(async () => {
  if (!c.state) await c.hydrate();
  window.addEventListener('keydown', onKey);
});
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey);
  clearTimeout(hideTimer);
});
</script>

<style scoped src="./career.css"></style>
