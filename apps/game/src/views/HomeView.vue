<template>
  <ion-page :class="['home-page', `home-page--${style}`]">
    <StyleBackdrop :style="style" />
    <ion-content class="styled-content" :fullscreen="true">
      <main class="home">
        <button
          type="button"
          class="home__account"
          :aria-label="t('home.account')"
          @click="router.push('/account')"
        >
          <span class="home__account-dot" aria-hidden="true">{{ accountInitial }}</span>
          <span class="home__account-name">{{ accountName }}</span>
        </button>
        <div class="home__hero">
          <img v-if="style === 'chronique'" class="home__scene" :src="sceneUrl" alt="" />
          <ChibiPortrait
            v-else-if="style === 'academie'"
            class="home__chibi"
            :label="t('play.you')"
          />
          <span v-else class="home__seal" aria-hidden="true">墨</span>
        </div>

        <h1 class="home__title"><b>Ink</b>Bound</h1>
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
          <ion-button
            v-if="careerOn"
            expand="block"
            fill="clear"
            class="home__career"
            @click="router.push('/career')"
          >
            {{ t('home.career') }}
          </ion-button>
          <div class="home__row">
            <ion-button
              expand="block"
              fill="outline"
              class="home__gacha"
              @click="router.push('/gacha')"
            >
              {{ t('home.gacha') }}
            </ion-button>
            <ion-button expand="block" fill="outline" @click="router.push('/shop')">{{
              t('home.shop')
            }}</ion-button>
          </div>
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
import { active as demo } from '../lib/active-pack';
import ChibiPortrait from '../components/ChibiPortrait.vue';
import StyleBackdrop from '../components/StyleBackdrop.vue';
import sceneUrl from '../assets/art/scene-chronique.png';
import { setLocale, usePackText } from '../i18n';
import { LOCALES, type Locale } from '../i18n/ui';
import { useAccountStore, useFeature } from '../stores/account';
import { useLifeStore } from '../stores/life';
import { currentTheme } from '../theme/presets';

const { t, locale } = useI18n();
const pt = usePackText();
const router = useRouter();
const life = useLifeStore();
const account = useAccountStore();
const careerOn = useFeature('career');
const accountName = computed(() =>
  account.signedIn ? (account.profile?.display_name ?? account.email ?? '') : t('account.guest'),
);
const accountInitial = computed(() =>
  account.signedIn ? accountName.value.charAt(0).toUpperCase() : '?',
);

const style = computed(() => currentTheme.value.style);
const packName = computed(() => pt(demo.pack.meta.title));
const canContinue = computed(() => life.view !== null && !life.ended);

function onLang(e: CustomEvent<{ value?: string | number }>): void {
  const v = String(e.detail.value ?? 'fr') as Locale;
  setLocale(v);
}
</script>

<style scoped>
.home {
  position: relative;
  max-width: 26rem;
  margin: 0 auto;
  padding: calc(env(safe-area-inset-top) + 24px) 20px calc(env(safe-area-inset-bottom) + 24px);
  text-align: center;
  display: grid;
  gap: 6px;
}
.home__title {
  margin: 0;
  font-family: var(--ink-font-title);
  font-size: clamp(2.8rem, 13vw, 4rem);
  line-height: 1;
}
.home__tagline {
  margin: 4px 0 6px;
  color: var(--ink-muted);
  font-size: 15px;
}
.home__pack {
  justify-self: center;
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  padding: 4px 12px;
  border-radius: 999px;
  color: var(--ink-gold);
  border: 1px solid var(--ink-border);
  background: color-mix(in srgb, var(--ink-paper-2) 70%, transparent);
}
.home__actions {
  display: grid;
  gap: 12px;
  margin: 24px 0 18px;
}
.home__lang {
  max-width: 10rem;
  margin: 0 auto;
}

/* Chronique : scène pixel-art en grand, titre slab. */
.home-page--chronique .home__scene {
  width: 100%;
  height: 200px;
  object-fit: cover;
  image-rendering: pixelated;
  border-radius: var(--ink-radius);
  border: 1px solid var(--ink-border);
  margin-bottom: 18px;
}
.home-page--chronique .home__title b {
  color: var(--ink-seal);
}
.home-page--chronique .home__pack {
  font-family: var(--ink-font-mono);
  font-weight: 400;
}

/* Académie : personnage + titre « autocollant ». */
.home-page--academie .home__chibi {
  width: min(230px, 60vw);
  margin: 10px auto -6px;
}
.home-page--academie .home__title {
  color: #fff;
  font-weight: 800;
  -webkit-text-stroke: 8px var(--ink-gold);
  paint-order: stroke fill;
  text-shadow: 0 6px 0 color-mix(in srgb, var(--ink-gold) 60%, black);
}
.home-page--academie .home__title b {
  -webkit-text-stroke-color: var(--ink-seal);
}
.home-page--academie .home__tagline {
  font-weight: 800;
  color: #4a3d32;
}
.home-page--academie .home__pack {
  background: #fff;
  border: 0;
  box-shadow: 0 3px 0 #e6d6c0;
}

/* Rouleau : grand sceau calligraphié sur le lavis. */
.home-page--rouleau .home__hero {
  margin-top: 30vh;
}
.home-page--rouleau .home__seal {
  display: inline-grid;
  place-items: center;
  width: 96px;
  height: 96px;
  border-radius: 12px;
  background: var(--ink-seal);
  color: #fbe9d8;
  font-family: var(--ink-font-brush);
  font-size: 66px;
  transform: rotate(-4deg);
  box-shadow:
    inset 0 0 0 3px rgb(255 255 255 / 0.25),
    0 8px 20px rgb(120 20 10 / 0.35);
  margin-bottom: 14px;
}
.home-page--rouleau .home__title {
  font-weight: 700;
  letter-spacing: 0.12em;
  font-size: clamp(2.4rem, 11vw, 3.4rem);
}
.home-page--rouleau .home__title b {
  color: var(--ink-seal);
  font-weight: 700;
}
.home-page--rouleau .home__tagline {
  font-family: var(--ink-font-story);
  font-size: 19px;
  font-style: italic;
  color: #3a332c;
}

@media (min-width: 960px) {
  .home {
    max-width: 32rem;
    padding-top: 6vh;
  }
  .home__actions {
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  }
  .home-page--chronique .home__scene {
    height: 260px;
  }
  .home-page--rouleau .home__hero {
    margin-top: 34vh;
  }
}
.home__row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.home__account {
  position: absolute;
  top: calc(env(safe-area-inset-top) + 10px);
  right: 12px;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 50%;
  padding: 4px 12px 4px 4px;
  border: 1px solid var(--ink-border);
  border-radius: 999px;
  color: var(--ink-ink);
  background: color-mix(in srgb, var(--ink-paper) 85%, transparent);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.home__account:hover,
.home__account:focus-visible {
  transform: scale(1.04);
}
.home__account-dot {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 50%;
  color: var(--ink-paper);
  background: linear-gradient(135deg, var(--ink-gold), var(--ink-seal));
}
.home__account-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
