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
            @select="life.choose(c.id)"
          />
        </EventCard>
        <p v-if="life.busy" class="play__busy" role="status">{{ t('play.thinking') }}</p>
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
import { ChoiceButton, EventCard, StatBar } from '@inkbound/ui-kit';
import { computed, onBeforeUnmount, onMounted, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import demo from 'virtual:inkbound/pack/demo-bamboo-village';
import { usePackText } from '../i18n';
import { useLifeStore } from '../stores/life';

const { t, locale } = useI18n();
const pt = usePackText();
const router = useRouter();
const life = useLifeStore();
const stats = demo.pack.stats;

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

/** Raccourcis clavier : 1, 2, 3… */
function onKey(e: KeyboardEvent): void {
  const n = Number(e.key);
  const c = life.view?.choices[n - 1];
  if (Number.isInteger(n) && c) life.choose(c.id);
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
</style>
