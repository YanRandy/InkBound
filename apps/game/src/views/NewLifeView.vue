<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button default-href="/" /></ion-buttons>
        <ion-title>{{ t('newLife.title') }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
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
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { randomSeed } from '../lib/seed';
import { useLifeStore } from '../stores/life';

const { t } = useI18n();
const router = useRouter();
const life = useLifeStore();
const seed = ref('');

async function start(): Promise<void> {
  await life.start(seed.value.trim() || randomSeed());
  await router.replace('/life/play');
}
</script>

<style scoped>
.new-life {
  max-width: 28rem;
  margin: 2rem auto;
  display: grid;
  gap: 1.5rem;
}
</style>
