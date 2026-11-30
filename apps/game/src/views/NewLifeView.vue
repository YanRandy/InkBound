<template>
  <ion-page :class="`new-page--${style}`">
    <StyleBackdrop :style="style" />
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button default-href="/" /></ion-buttons>
        <ion-title>{{ t('newLife.title') }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="styled-content ion-padding">
      <form class="new-life" @submit.prevent="start">
        <ion-input
          v-model="seed"
          :label="t('newLife.seed')"
          label-placement="stacked"
          fill="outline"
          :helper-text="t('newLife.seedHint')"
          :maxlength="40"
        />
        <ion-button type="submit" expand="block" :disabled="life.busy">{{
          t('newLife.start')
        }}</ion-button>
      </form>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import StyleBackdrop from '../components/StyleBackdrop.vue';
import { randomSeed } from '../lib/seed';
import { currentTheme } from '../theme/presets';
import { useLifeStore } from '../stores/life';

const { t } = useI18n();
const router = useRouter();
const life = useLifeStore();
const seed = ref('');
const style = computed(() => currentTheme.value.style);

async function start(): Promise<void> {
  await life.start(seed.value.trim() || randomSeed());
  await router.replace('/life/play');
}
</script>

<style scoped>
.new-life {
  position: relative;
  max-width: 28rem;
  margin: 2rem auto;
  display: grid;
  gap: 1.5rem;
  padding: 20px;
  border-radius: calc(var(--ink-radius) + 6px);
  background: color-mix(in srgb, var(--ink-paper-2) 92%, transparent);
  border: 1px solid var(--ink-border);
  box-shadow: 0 14px 30px rgb(0 0 0 / 0.18);
}
.new-page--academie .new-life {
  border: 3px solid #fff;
  box-shadow:
    0 0 0 2px var(--ink-gold-bright),
    0 12px 26px rgb(40 70 40 / 0.22);
  margin-top: 40vh;
}
.new-page--rouleau .new-life {
  margin-top: 34vh;
  border-radius: 4px;
  background: linear-gradient(180deg, #fffaf0, #f6ead2);
}
ion-toolbar {
  --background: transparent;
  backdrop-filter: none;
}
ion-title {
  font-family: var(--ink-font-title);
  font-weight: 700;
}
</style>
