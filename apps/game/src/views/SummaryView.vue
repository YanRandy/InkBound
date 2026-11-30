<template>
  <ion-page :class="`sum-page--${style}`">
    <StyleBackdrop :style="style" />
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ t('summary.title') }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="styled-content ion-padding">
      <main v-if="life.state && life.ended" class="summary">
        <p class="summary__end ink-title">
          <span v-if="style === 'rouleau'" class="summary__seal" aria-hidden="true">終</span
          >{{ endLabel }}
        </p>

        <StatTiles
          v-if="style !== 'chronique'"
          class="summary__tiles"
          :stats="tiles"
          :variant="style === 'academie' ? 'tile' : 'seal'"
          :label="t('play.stats')"
          :rank-word="t('play.rank')"
        />
        <section v-else class="summary__stats">
          <StatBar
            v-for="(s, i) in stats"
            :key="s.key"
            :style="{ '--stat-color': `var(--ink-stat-${(i % 6) + 1})` }"
            :label="pt(s.label)"
            :value="life.state.stats[s.key] ?? 0"
            :max="statMax"
            :locale="locale"
          />
        </section>

        <section v-if="flags.length">
          <h2>{{ t('summary.flags') }}</h2>
          <p class="summary__flags">
            <ion-chip v-for="f in flags" :key="f">{{ f }}</ion-chip>
          </p>
        </section>

        <section class="summary__timeline">
          <h2>{{ t('summary.timeline') }}</h2>
          <LifeTimeline :entries="timeline" />
        </section>

        <div class="summary__actions">
          <ion-button expand="block" @click="again">{{ t('summary.again') }}</ion-button>
          <ion-button expand="block" fill="outline" @click="goHome">{{
            t('summary.home')
          }}</ion-button>
        </div>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonButton,
  IonChip,
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { LifeTimeline, StatBar, formatCompact } from '@inkbound/ui-kit';
import StatTiles from '../components/StatTiles.vue';
import StyleBackdrop from '../components/StyleBackdrop.vue';
import { statRank } from '../lib/rank';
import { currentTheme } from '../theme/presets';
import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import demo from 'virtual:inkbound/pack/demo-bamboo-village';
import { usePackText } from '../i18n';
import { useLifeStore } from '../stores/life';

const { t, te, locale } = useI18n();
const pt = usePackText();
const router = useRouter();
const life = useLifeStore();
const stats = demo.pack.stats;
const style = computed(() => currentTheme.value.style);
const tiles = computed(() =>
  stats.map((s) => {
    const v = life.state?.stats[s.key] ?? 0;
    return {
      key: s.key,
      label: pt(s.label),
      rank: statRank(v, 40),
      formatted: formatCompact(v, locale.value),
    };
  }),
);

const endLabel = computed(() => {
  const e = life.ended;
  if (!e) return '';
  const reason = te(`reasons.${e.reason}`) ? t(`reasons.${e.reason}`) : e.reason;
  return t('summary.ended', { reason, n: e.turn });
});
/** Drapeaux levés ET déclarés visibles par le livre, avec leur nom traduit. */
const flags = computed(() =>
  demo.pack.flags.filter((f) => f.visible && life.state?.flags[f.key]).map((f) => pt(f.label)),
);
const statMax = computed(() =>
  Math.max(20, ...Object.values(life.state?.stats ?? {}).map((v) => v * 1.25)),
);
const timeline = computed(() =>
  life.lines.map((l) => ({ turnLabel: t('summary.age', l.turn), text: pt(l.choiceText) })),
);

async function again(): Promise<void> {
  await life.reset();
  await router.replace('/life/new');
}
async function goHome(): Promise<void> {
  await life.reset();
  await router.replace('/');
}
onMounted(() => {
  if (!life.ended) router.replace('/');
});
</script>

<style scoped>
.summary {
  position: relative;
  max-width: 34rem;
  margin: 0 auto;
  display: grid;
  gap: 1.25rem;
  padding: 18px;
  border-radius: calc(var(--ink-radius) + 6px);
  background: color-mix(in srgb, var(--ink-paper-2) 92%, transparent);
  border: 1px solid var(--ink-border);
  box-shadow: 0 14px 30px rgb(0 0 0 / 0.16);
}
.summary__end {
  margin: 0;
  font-size: 1.6rem;
  font-weight: 700;
  text-align: center;
  line-height: 1.2;
}
.summary__seal {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  margin: 0 auto 10px;
  border-radius: 8px;
  background: var(--ink-seal);
  color: #fbe9d8;
  font-family: var(--ink-font-brush);
  font-size: 42px;
  font-weight: 400;
  transform: rotate(-4deg);
}
.summary__stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr));
  gap: 0.75rem 1rem;
}
.summary__stats :deep(.ink-stat__fill) {
  background: var(--stat-color);
  box-shadow: none;
}
h2 {
  font-family: var(--ink-font-mono);
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--ink-gold);
}
.summary__actions {
  display: grid;
  gap: 0.75rem;
}
ion-toolbar {
  --background: transparent;
  backdrop-filter: none;
}
ion-title {
  font-family: var(--ink-font-title);
  font-weight: 700;
}
.sum-page--academie .summary {
  margin-top: 26vh;
  border: 3px solid #fff;
  box-shadow:
    0 0 0 2px var(--ink-gold-bright),
    0 12px 26px rgb(40 70 40 / 0.22);
}
.sum-page--academie .summary__end {
  font-weight: 800;
  color: var(--ink-gold);
}
.sum-page--rouleau .summary {
  margin-top: 22vh;
  border-radius: 4px;
  background: linear-gradient(180deg, #fffaf0, #f6ead2);
}

/* Ordinateur : bilan à gauche, frise de la vie à droite. */
@media (min-width: 960px) {
  .summary {
    max-width: 64rem;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 1.5rem 3rem;
    align-items: start;
  }
  .summary__end {
    grid-column: 1 / -1;
    font-size: 2.1rem;
  }
  .summary__timeline {
    grid-column: 2;
    grid-row: 2 / span 4;
  }
  .sum-page--academie .summary,
  .sum-page--rouleau .summary {
    margin-top: 18vh;
  }
}
</style>
