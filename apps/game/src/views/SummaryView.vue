<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ t('summary.title') }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <main v-if="life.state && life.ended" class="summary">
        <p class="summary__end ink-title ink-title--shine">{{ endLabel }}</p>

        <section class="summary__stats">
          <StatBar
            v-for="s in stats"
            :key="s.key"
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
import { LifeTimeline, StatBar } from '@inkbound/ui-kit';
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
  max-width: 34rem;
  margin: 0 auto;
  display: grid;
  gap: 1.25rem;
}
.summary__end {
  font-size: 1.4rem;
  text-align: center;
}
.summary__stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr));
  gap: 0.75rem 1rem;
}
h2 {
  font-size: 1rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--ink-muted);
}
.summary__actions {
  display: grid;
  gap: 0.5rem;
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
    font-size: 2rem;
  }
  .summary__timeline {
    grid-column: 2;
    grid-row: 2 / span 4;
  }
}
</style>
