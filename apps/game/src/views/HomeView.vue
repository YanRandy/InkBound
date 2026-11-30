<template>
  <ion-page>
    <ion-content class="ion-padding">
      <main class="home">
        <h1 class="ink-title ink-title--shine home__title">{{ t('app.title') }}</h1>
        <p class="home__tagline">{{ t('app.tagline') }}</p>
        <p class="home__pack">{{ t('home.pack', { name: packName }) }}</p>

        <div class="home__actions">
          <ion-button v-if="canContinue" expand="block" @click="router.push('/life/play')">
            {{ t('home.continue') }}
          </ion-button>
          <ion-button
            expand="block"
            :fill="canContinue ? 'outline' : 'solid'"
            @click="router.push('/life/new')"
          >
            {{ t('home.newLife') }}
          </ion-button>
        </div>

        <ion-segment
          :value="locale"
          class="home__lang"
          :aria-label="t('lang')"
          @ion-change="onLang"
        >
          <ion-segment-button v-for="l in LOCALES" :key="l" :value="l">{{
            l.toUpperCase()
          }}</ion-segment-button>
        </ion-segment>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonPage, IonSegment, IonSegmentButton } from '@ionic/vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import demo from 'virtual:inkbound/pack/demo-bamboo-village';
import { setLocale, usePackText } from '../i18n';
import { LOCALES, type Locale } from '../i18n/ui';
import { useLifeStore } from '../stores/life';

const { t, locale } = useI18n();
const pt = usePackText();
const router = useRouter();
const life = useLifeStore();

const packName = computed(() => pt(demo.pack.meta.title));
const canContinue = computed(() => life.view !== null && !life.ended);

function onLang(e: CustomEvent<{ value?: string | number }>): void {
  const v = String(e.detail.value ?? 'fr') as Locale;
  setLocale(v);
}
</script>

<style scoped>
.home {
  max-width: 28rem;
  margin: 12vh auto 0;
  text-align: center;
}
.home__title {
  font-size: clamp(2.6rem, 11vw, 3.6rem);
  font-weight: 600;
  margin: 0;
}
/* Sceau sous le titre. */
.home__title::after {
  content: '';
  display: block;
  width: 3.5rem;
  height: 1px;
  margin: 0.9rem auto 0;
  background: linear-gradient(90deg, transparent, var(--ink-gold), transparent);
}
.home__tagline {
  color: var(--ink-muted);
  margin: 0.25rem 0 0.5rem;
}
.home__pack {
  display: inline-block;
  font-size: 0.8rem;
  letter-spacing: 0.08em;
  color: var(--ink-gold);
  border: 1px solid var(--ink-border);
  border-radius: 999px;
  padding: 0.25rem 0.8rem;
}
.home__actions {
  display: grid;
  gap: 0.5rem;
  margin: 2rem 0;
}
.home__lang {
  max-width: 10rem;
  margin: 0 auto;
}
@media (min-width: 960px) {
  .home {
    max-width: 34rem;
    margin-top: 18vh;
  }
  .home__title {
    font-size: 5rem;
  }
  .home__tagline {
    font-size: 1.15rem;
  }
  .home__actions {
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  }
}
</style>
