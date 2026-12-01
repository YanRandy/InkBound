<template>
  <ion-page :class="['play', `play--${style}`]">
    <StyleBackdrop :style="style" />
    <ion-content class="styled-content" :fullscreen="true">
      <main v-if="life.view?.event" class="pl">
        <!-- En-tête : propre à chaque style -->
        <header class="pl__head">
          <button type="button" class="pl__back" :aria-label="t('play.back')" @click="goHome">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M15 5l-7 7 7 7"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>

          <template v-if="style === 'rouleau'">
            <span class="pl__seal" aria-hidden="true">墨</span>
            <h1 class="pl__hanzi">
              <span aria-hidden="true">第{{ hanziAge }}年</span>
              <small>{{ ageText }} · {{ t('play.freeLife') }}</small>
            </h1>
          </template>

          <template v-else-if="style === 'academie'">
            <div class="pl__turn">
              <span class="pl__turn-h">{{ t('play.freeLife') }}</span>
              <h1 class="pl__turn-v">
                {{ t('play.ageWord') }} <b>{{ age }}</b>
              </h1>
            </div>
            <div class="pl__goal">
              <span class="pl__goal-t">{{ packName }}</span>
              <span class="pl__qi" :aria-label="`${t('play.lifespan')} ${lifePct} %`">
                <i :style="{ width: lifePct + '%' }"></i>
              </span>
            </div>
          </template>

          <template v-else>
            <p class="pl__logo"><b>Ink</b>Bound</p>
            <h1 class="pl__age">
              <small>{{ t('play.ageWord') }}</small>{{ age }}
            </h1>
            <div class="pl__prog">
              <span class="pl__prog-meta">{{ packName }} · {{ t('play.freeLife') }}</span>
              <span class="pl__bar"><i :style="{ width: lifePct + '%' }"></i></span>
            </div>
          </template>
        </header>

        <!-- Héros : scène + fiche (Chronique), personnage (Académie), portrait-sceau (Rouleau) -->
        <section class="pl__hero">
          <template v-if="style === 'chronique'">
            <figure class="pl__scene">
              <img :src="sceneUrl" alt="" />
              <figcaption>{{ packName }}</figcaption>
            </figure>
            <div class="pl__id">
              <div class="pl__id-hd">
                <span>{{ t('play.record').toUpperCase() }}</span><span>N° {{ fileNo }}</span>
              </div>
              <div class="pl__id-bd">
                <img :src="avatarUrl" alt="" />
                <strong>{{ t('play.you') }}</strong>
                <span class="kv"
                  >{{ t('play.talent') }}<b>{{ talent }}</b></span
                >
                <span class="kv"
                  >{{ t('play.file') }}<b>{{ life.state?.seed }}</b></span
                >
              </div>
              <div class="pl__mrz" aria-hidden="true">{{ mrz }}</div>
            </div>
          </template>
          <template v-else-if="style === 'academie'">
            <img
              v-if="heroPortrait"
              :key="heroPortrait"
              class="pl__bust"
              :src="heroPortrait"
              :alt="speaker ? speaker.name : t('play.you')"
            />
            <ChibiPortrait v-else class="pl__chibi" :label="t('play.you')" />
          </template>
          <div v-else class="pl__who">
            <span class="pl__portrait" aria-hidden="true">
              <img v-if="youPortrait" :src="youPortrait" alt="" />
              <template v-else>命</template>
            </span>
            <p>
              <b>{{ t('play.you') }}</b>
              <span>{{ packName }}</span>
              <span class="pl__pill">{{ t('play.talent') }} {{ talent }}</span>
            </p>
          </div>
        </section>

        <!-- Stats : barres multicolores (Chronique) ou rangs (Académie, Rouleau) -->
        <section class="pl__stats" :aria-label="t('play.stats')">
          <template v-if="style === 'chronique'">
            <StatBar
              v-for="(s, i) in stats"
              :key="s.key"
              :style="{ '--stat-color': `var(--ink-stat-${(i % 6) + 1})` }"
              :label="pt(s.label)"
              :value="life.state?.stats[s.key] ?? 0"
              :max="statMax"
              :locale="locale"
            />
          </template>
          <template v-else>
            <p v-if="style === 'academie'" class="pl__stats-ttl">
              <span>{{ t('play.you') }} · {{ t('play.talent') }} {{ talent }}</span>
              <span
                >{{ t('play.grade') }} <b>{{ grade }}</b></span
              >
            </p>
            <StatTiles
              :stats="tiles"
              :variant="style === 'academie' ? 'tile' : 'seal'"
              :locale="locale"
              :label="t('play.stats')"
              :rank-word="t('play.rank')"
            />
          </template>
        </section>

        <div class="pl__event">
          <span v-if="style === 'academie'" class="pl__tag">{{
            speaker ? speaker.name : `${t('play.meet')} · ${ageText}`
          }}</span>
          <template v-else>
            <p v-if="speaker" class="pl__speaker">
              <img v-if="speaker.portrait" :src="speaker.portrait" alt="" />
              <span v-else class="pl__speaker-seal" aria-hidden="true">{{
                speaker.name.charAt(0)
              }}</span>
              <b>{{ speaker.name }}</b>
            </p>
            <p class="pl__kicker">
              {{ t('play.decision').toUpperCase() }} · {{ ageText.toUpperCase() }}<i></i>
            </p>
          </template>
          <EventCard
            :event-key="`${life.state?.turn}-${life.view.event.key}`"
            :text="pt(life.view.event.text)"
          >
            <ChoiceButton
              v-for="(c, i) in life.view.choices"
              :key="c.id"
              :index="i + 1"
              :label="pt(c.text)"
              :disabled="life.busy"
              @select="pick(c.id)"
            >
              <template v-if="showEffects">
                <span
                  v-for="(fx, k) in effectsOf(c.id)"
                  :key="k"
                  class="fx"
                  :class="`fx--${fx.kind}`"
                  :style="
                    fx.statIndex !== undefined
                      ? { '--c': `var(--ink-stat-${(fx.statIndex % 6) + 1})` }
                      : undefined
                  "
                  >{{ fxText(fx) }}</span
                >
              </template>
            </ChoiceButton>
            <button
              type="button"
              class="pl__fxbtn"
              :aria-pressed="showEffects"
              @click="toggleEffects"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M4 18V6M10 18V10M16 18v-5M22 18H2"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.2"
                  stroke-linecap="round"
                />
              </svg>
              {{ showEffects ? t('play.hideEffects') : t('play.effects') }}
            </button>
          </EventCard>
          <p v-if="life.busy" class="pl__busy" role="status">{{ t('play.thinking') }}</p>
        </div>

        <!-- Grand écran : le parcours de la vie -->
        <aside class="pl__journey" :aria-label="t('play.journey')">
          <h2>{{ t('play.journey') }}</h2>
          <LifeTimeline v-if="journey.length" :entries="journey" />
          <p v-else class="pl__empty">{{ t('play.journeyEmpty') }}</p>
        </aside>
      </main>
    </ion-content>
    <BugReportButton
      :context="
        () => ({
          mode: 'life',
          seed: life.view?.state.seed,
          turn: life.view?.state.turn,
          event: life.view?.event?.key,
        })
      "
    />
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonPage } from '@ionic/vue';
import { ChoiceButton, EventCard, LifeTimeline, StatBar, formatCompact } from '@inkbound/ui-kit';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import demo from 'virtual:inkbound/pack/demo-bamboo-village';
import ChibiPortrait from '../components/ChibiPortrait.vue';
import BugReportButton from '../components/BugReportButton.vue';
import StatTiles from '../components/StatTiles.vue';
import StyleBackdrop from '../components/StyleBackdrop.vue';
import avatarUrl from '../assets/art/avatar-pixel.png';
import sceneUrl from '../assets/art/scene-chronique.png';
import { usePackText } from '../i18n';
import { tapFeedback } from '../lib/platform';
import { describeEffects, type EffectChip } from '../lib/effects';
import { protagonistPortrait } from '../lib/portraits';
import { RANKS, statRank, toHanzi } from '../lib/rank';
import { useLifeStore } from '../stores/life';
import { currentTheme } from '../theme/presets';

const { t, locale } = useI18n();
const pt = usePackText();
const router = useRouter();
const life = useLifeStore();
const stats = demo.pack.stats;

const style = computed(() => currentTheme.value.style);
const packName = computed(() => pt(demo.pack.meta.title));
const age = computed(() => life.state?.turn ?? 0);
const ageText = computed(() => `${age.value} ${t('play.years')}`);
const hanziAge = computed(() => toHanzi(age.value));
/** Définition de l'événement en cours (orateur, effets des choix) : lue dans le pack. */
const eventsByKey = new Map(demo.pack.events.map((e) => [e.key, e]));
const evDef = computed(() => (life.view?.event ? eventsByKey.get(life.view.event.key) : undefined));
const speaker = computed(() => {
  const key = evDef.value?.speaker;
  const ch = key ? demo.pack.characters.find((c) => c.key === key) : undefined;
  if (!ch) return null;
  return { key: ch.key, name: pt(ch.variants[0]!.name), portrait: demo.portraits[ch.key] };
});
/** Portrait 3D du protagoniste : même variante pour une graine, il vieillit avec l'âge. */
const youPortrait = computed(() => protagonistPortrait(life.state?.seed ?? '', age.value));
const heroPortrait = computed(() => speaker.value?.portrait ?? youPortrait.value);

/** Bouton « Effets » : montre ce que chaque choix change (mémorisé sur l'appareil). */
const FX_KEY = 'inkbound.showEffects';
function readFxPref(): boolean {
  try {
    return localStorage.getItem(FX_KEY) === '1';
  } catch {
    return false;
  }
}
const showEffects = ref(readFxPref());
function toggleEffects(): void {
  showEffects.value = !showEffects.value;
  try {
    localStorage.setItem(FX_KEY, showEffects.value ? '1' : '0');
  } catch {
    /* stockage indisponible : la préférence reste pour la session */
  }
}
function effectsOf(choiceId: string): EffectChip[] {
  const c = evDef.value?.choices.find((x) => x.id === choiceId);
  const chips = c ? describeEffects(c.effects, demo.pack) : [];
  return chips.length ? chips : [{ kind: 'end', labelKey: null, raw: 'none' }];
}
function signed(n = 0): string {
  return n > 0 ? `+${n}` : `${n}`;
}
function fxText(fx: EffectChip): string {
  if (fx.raw === 'none') return t('fx.none');
  const label = fx.labelKey ? pt(fx.labelKey) : '';
  switch (fx.kind) {
    case 'stat':
    case 'currency':
      return `${signed(fx.amount)} ${label || fx.raw}`;
    case 'flag':
      return `★ ${label}`;
    case 'relation':
      return `${t('fx.relation')} ${signed(fx.amount)} · ${label || fx.raw}`;
    case 'divergence':
      return `${t('fx.divergence')} ${signed(fx.amount)}`;
    case 'item':
      return `${t('fx.item')} ×${fx.amount ?? 1}`;
    case 'roll':
      return t('fx.roll');
    default:
      return t('fx.end');
  }
}

/** Avancement de la vie (espérance de vie indicative de 80 ans). */
const lifePct = computed(() => Math.min(100, Math.round((age.value / 80) * 100)));
const talent = computed(() => String(life.state?.vars.talent ?? '?'));
const fileNo = computed(
  () => `${(life.state?.seed ?? '').toUpperCase()}-${String(age.value).padStart(3, '0')}`,
);
const mrz = computed(() =>
  `I<${(life.state?.seed ?? '').toUpperCase()}<<${t('play.you').toUpperCase()}<<<<<<<<<<${String(age.value).padStart(3, '0')}<${talent.value}<<<<`.slice(
    0,
    44,
  ),
);

/** La barre s'adapte : la plus haute stat occupe ~80 % de la largeur (min 20). */
const statMax = computed(() =>
  Math.max(20, ...Object.values(life.state?.stats ?? {}).map((v) => v * 1.25)),
);
/** Échelle des rangs : 40 points = S (pack de démo). */
const RANK_CAP = 40;
const tiles = computed(() =>
  stats.map((s) => {
    const v = life.state?.stats[s.key] ?? 0;
    return {
      key: s.key,
      label: pt(s.label),
      rank: statRank(v, RANK_CAP),
      formatted: formatCompact(v, locale.value),
      value: v,
    };
  }),
);
/** Note globale : moyenne des rangs. */
const grade = computed(() => {
  const ranks = tiles.value.map((x) => RANKS.indexOf(x.rank as (typeof RANKS)[number]));
  const avg = ranks.reduce((a, b) => a + b, 0) / Math.max(1, ranks.length);
  return RANKS[Math.round(avg)];
});

/** Les derniers choix, du plus récent au plus ancien. */
const journey = computed(() =>
  life.lines
    .slice(-12)
    .reverse()
    .map((l) => ({ turnLabel: t('play.age', l.turn), text: pt(l.choiceText) })),
);

watch(
  () => life.ended,
  (e) => e && router.replace('/life/summary'),
  { immediate: true },
);

function goHome(): void {
  void router.replace('/');
}

/** Choix (clic, toucher ou clavier) : petite vibration sur mobile. */
function pick(id: string): void {
  tapFeedback();
  void life.choose(id);
}

/** Raccourcis clavier : 1, 2, 3… */
function onKey(e: KeyboardEvent): void {
  const n = Number(e.key);
  const c = life.view?.choices[n - 1];
  if (Number.isInteger(n) && c) pick(c.id);
}
onMounted(() => {
  if (!life.view) router.replace('/');
  window.addEventListener('keydown', onKey);
});
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<style scoped src="./play.css"></style>
