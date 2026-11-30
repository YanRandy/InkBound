<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button default-href="/" /></ion-buttons>
        <ion-title>{{ ageLabel }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <main v-if="life.view?.event" class="play">
        <section class="play__stats" :aria-label="t('play.stats')">
          <StatBar
            v-for="s in stats"
            :key="s.key"
            :label="pt(s.label)"
            :value="life.state?.stats[s.key] ?? 0"
            :max="statMax"
            :locale="locale"
          />
        </section>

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
          />
        </EventCard>
        <p v-if="life.busy" class="play__busy" role="status">{{ t('play.thinking') }}</p>

        <!-- Version ordinateur : le parcours de la vie s'affiche à droite. -->
        <aside class="play__journey" :aria-label="t('play.journey')">
          <h2>{{ t('play.journey') }}</h2>
          <LifeTimeline v-if="journey.length" :entries="journey" />
          <p v-else class="play__empty">{{ t('play.journeyEmpty') }}</p>
        </aside>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { ChoiceButton, EventCard, LifeTimeline, StatBar } from '@inkbound/ui-kit';
import { computed, onBeforeUnmount, onMounted, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import demo from 'virtual:inkbound/pack/demo-bamboo-village';
import { usePackText } from '../i18n';
import { tapFeedback } from '../lib/platform';
import { useLifeStore } from '../stores/life';

const { t, locale } = useI18n();
const pt = usePackText();
const router = useRouter();
const life = useLifeStore();
const stats = demo.pack.stats;

/** Les derniers choix, du plus récent au plus ancien. */
const journey = computed(() =>
  life.lines
    .slice(-12)
    .reverse()
    .map((l) => ({ turnLabel: t('play.age', l.turn), text: pt(l.choiceText) })),
);
const ageLabel = computed(() => t('play.age', life.state?.turn ?? 0));
/** La barre s'adapte : la plus haute stat occupe ~80 % de la largeur (min 20). */
const statMax = computed(() =>
  Math.max(20, ...Object.values(life.state?.stats ?? {}).map((v) => v * 1.25)),
);

watch(
  () => life.ended,
  (e) => e && router.replace('/life/summary'),
  { immediate: true },
);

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

<style scoped>
.play {
  max-width: 34rem;
  margin: 0 auto;
  display: grid;
  gap: 1.25rem;
}
.play__stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr));
  gap: 0.75rem 1rem;
}
.play__busy {
  text-align: center;
  color: var(--ink-muted);
  font-style: italic;
}
/* Mobile : le parcours est dans le bilan, on garde l'écran pour la carte. */
.play__journey {
  display: none;
}
.play__journey h2 {
  margin: 0 0 0.75rem;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.16em;
  color: var(--ink-gold);
}
.play__empty {
  color: var(--ink-muted);
  font-style: italic;
  margin: 0;
}

/* Tablette paysage et ordinateur : stats | carte | parcours. */
@media (min-width: 960px) {
  .play {
    max-width: 72rem;
    margin-top: 2vh;
    grid-template-columns: 15rem minmax(0, 38rem) 15rem;
    grid-template-areas: 'stats card journey' 'stats busy journey';
    justify-content: center;
    align-items: start;
    gap: 1.5rem 2rem;
  }
  .play__stats {
    grid-area: stats;
    grid-template-columns: 1fr;
    position: sticky;
    top: 1rem;
    padding: 1rem;
    border: 1px solid var(--ink-border);
    border-radius: var(--ink-radius);
    background: color-mix(in srgb, var(--ink-paper-2) 60%, transparent);
  }
  .play :deep(.ink-card) {
    grid-area: card;
  }
  .play :deep(.ink-card__text) {
    font-size: 1.45rem;
  }
  .play__busy {
    grid-area: busy;
  }
  .play__journey {
    grid-area: journey;
    display: block;
    position: sticky;
    top: 1rem;
    max-height: calc(100vh - 8rem);
    overflow: auto;
  }
}
</style>
