<template>
  <ion-page :class="['gacha', `gacha--${style}`]">
    <StyleBackdrop :style="style" />
    <ion-content class="styled-content" :fullscreen="true">
      <main class="ga">
        <header class="ga__head">
          <button
            type="button"
            class="ga__back"
            :aria-label="t('career.back')"
            @click="router.replace('/')"
          >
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
          <h1 class="ga__title">{{ t('gacha.title') }}</h1>
          <ul class="wallet" :aria-label="t('shop.title')">
            <li v-for="w in wallet" :key="w.key" :title="w.label">
              <span class="wallet__icon" aria-hidden="true">{{ w.icon }}</span>
              <TweenNumber :value="w.amount" :locale="locale" />
            </li>
          </ul>
        </header>

        <p v-if="g.mode === 'local'" class="ga__trial">{{ t('gacha.trial') }}</p>
        <p v-if="g.error" class="ga__err" role="alert">
          {{ t(g.error) }}
          <button
            v-if="g.error === 'gacha.err_insufficient_funds'"
            type="button"
            class="ga__link"
            @click="router.push('/shop')"
          >
            {{ t('gacha.buyTickets') }}
          </button>
        </p>

        <nav class="tabs" :aria-label="t('gacha.title')">
          <button
            v-for="b in g.banners"
            :key="b.id"
            type="button"
            class="tab"
            :class="{ on: g.selected?.id === b.id }"
            :aria-pressed="g.selected?.id === b.id"
            @click="g.selectedId = b.id"
          >
            <span class="tab__kind">{{ kindLabel(b.type) }}</span>
            <span class="tab__name">{{ title(b) }}</span>
          </button>
        </nav>

        <Transition name="hero" mode="out-in">
          <section v-if="g.selected" :key="g.selected.id" class="hero" :data-type="g.selected.type">
            <div class="hero__art">
              <img v-if="heroPortrait" :src="heroPortrait" alt="" class="hero__img" />
              <div class="hero__shine" aria-hidden="true"></div>
            </div>
            <div class="hero__info">
              <p class="hero__kind">
                {{ kindLabel(g.selected.type) }} · {{ endLabel(g.selected) }}
              </p>
              <h2 class="hero__title">{{ title(g.selected) }}</h2>
              <p v-if="g.selected.pool.featuredHigh" class="hero__featured">
                <span class="hero__tag">{{ t('gacha.featured') }}</span>
                <b>{{ name(g.selected.pool.featuredHigh) }}</b>
                <span class="stars">{{ '★'.repeat(stars(g.selected.pool.featuredHigh)) }}</span>
              </p>
              <div v-if="g.selected.pool.featuredMid.length" class="hero__mids">
                <span class="hero__tag hero__tag--soft">{{ t('gacha.also') }}</span>
                <span
                  v-for="k in g.selected.pool.featuredMid"
                  :key="k"
                  class="mid"
                  :title="name(k)"
                >
                  <img v-if="portrait(k)" :src="portrait(k)" alt="" />
                  <span>{{ name(k) }}</span>
                </span>
              </div>
            </div>
          </section>
        </Transition>

        <section v-if="g.pity && g.selected" class="pity">
          <div class="pity__row">
            <span>{{ t('gacha.pityHigh', g.pity.hardPity - g.pity.sinceHigh) }}</span>
            <span class="pity__count mono">{{ g.pity.sinceHigh }}/{{ g.pity.hardPity }}</span>
          </div>
          <div
            class="pity__bar"
            role="meter"
            :aria-valuenow="g.pity.sinceHigh"
            aria-valuemin="0"
            :aria-valuemax="g.pity.hardPity"
          >
            <i :style="{ width: (g.pity.sinceHigh / g.pity.hardPity) * 100 + '%' }"></i>
            <b
              class="pity__soft"
              :style="{
                left: ((g.selected.rules.softStart - 1) / g.selected.rules.hardPity) * 100 + '%',
              }"
            ></b>
          </div>
          <p class="pity__note">
            <template v-if="g.selected.rules.featuredRate !== null">
              <span v-if="welcomeOpen" class="note note--gold">✦ {{ t('gacha.welcome') }}</span>
              <span v-else-if="g.pity.guaranteed" class="note note--gold"
                >✦ {{ t('gacha.guaranteed') }}</span
              >
              <span v-else class="note">{{
                t('gacha.fiftyFifty', { n: Math.round(g.selected.rules.featuredRate * 100) })
              }}</span>
            </template>
            <span class="note">{{
              t('gacha.pityMid', { n: g.pity.midPity - g.pity.sinceMid })
            }}</span>
          </p>
        </section>

        <div class="links">
          <button type="button" class="link" @click="sheet = 'rates'">
            {{ t('gacha.rates') }}
          </button>
          <button type="button" class="link" @click="openHistory">{{ t('gacha.history') }}</button>
          <button type="button" class="link" @click="router.push('/shop')">
            {{ t('gacha.shop') }}
          </button>
        </div>

        <div v-if="g.selected" class="pulls">
          <button type="button" class="pull" :disabled="g.busy" @click="summon(1)">
            <b>{{ t('gacha.pull1') }}</b>
            <span>{{ ticketIcon }} 1</span>
          </button>
          <button type="button" class="pull pull--ten" :disabled="g.busy" @click="summon(10)">
            <b>{{ t('gacha.pull10') }}</b>
            <span>{{ ticketIcon }} 10</span>
          </button>
        </div>
      </main>
    </ion-content>

    <!-- Taux et règles -->
    <Transition name="sheet">
      <div
        v-if="sheet === 'rates' && g.selected && g.rates"
        class="sheet"
        role="dialog"
        aria-modal="true"
        :aria-label="t('gacha.ratesTitle')"
      >
        <div class="sheet__scrim" @click="sheet = null"></div>
        <div class="sheet__card">
          <h2>{{ t('gacha.ratesTitle') }}</h2>
          <ul class="rules">
            <li>
              {{
                t('gacha.rateHigh', {
                  base: pct(g.selected.rules.baseHigh),
                  cons: pct(g.rates.consolidated),
                  mean: Math.round(g.rates.mean),
                })
              }}
            </li>
            <li>
              {{
                t('gacha.rateSoft', {
                  soft: g.selected.rules.softStart,
                  step: pct(g.selected.rules.softStep),
                  hard: g.selected.rules.hardPity,
                })
              }}
            </li>
            <li>
              {{
                t('gacha.rateMid', {
                  base: pct(g.selected.rules.baseMid),
                  n: g.selected.rules.midPity,
                })
              }}
            </li>
            <li v-if="g.selected.rules.featuredRate !== null">
              {{ t('gacha.rateFeatured', { n: Math.round(g.selected.rules.featuredRate * 100) }) }}
            </li>
            <li v-if="g.selected.rules.welcomeGuaranteeEligible">{{ t('gacha.rateWelcome') }}</li>
            <li v-if="g.selected.rules.featuredRate === null">{{ t('gacha.rateNoFeatured') }}</li>
            <li>{{ t('gacha.rateCarry') }}</li>
          </ul>
          <h3>{{ t('gacha.pool') }}</h3>
          <div v-for="rank in ['high', 'mid', 'common'] as const" :key="rank" class="poolrow">
            <span class="poolrow__rank" :data-rank="rank">{{ t(`gacha.rank_${rank}`) }}</span>
            <span class="poolrow__items">{{ poolOf(rank).map(name).join(', ') }}</span>
          </div>
          <button type="button" class="sheet__close" @click="sheet = null">
            {{ t('gacha.close') }}
          </button>
        </div>
      </div>
    </Transition>

    <!-- Historique -->
    <Transition name="sheet">
      <div
        v-if="sheet === 'history'"
        class="sheet"
        role="dialog"
        aria-modal="true"
        :aria-label="t('gacha.history')"
      >
        <div class="sheet__scrim" @click="sheet = null"></div>
        <div class="sheet__card">
          <h2>{{ t('gacha.history') }}</h2>
          <p v-if="!g.history.length" class="muted">{{ t('gacha.noHistory') }}</p>
          <ol class="hist">
            <li v-for="(h, i) in g.history" :key="i" :data-rank="h.rank">
              <span class="hist__name">{{ name(h.item) }}</span>
              <span class="hist__meta">
                <span v-if="h.featured" class="hist__tag">{{ t('gacha.featured') }}</span>
                {{ t(`gacha.rank_${h.rank}`) }} · #{{ h.at }}
              </span>
            </li>
          </ol>
          <button type="button" class="sheet__close" @click="sheet = null">
            {{ t('gacha.close') }}
          </button>
        </div>
      </div>
    </Transition>

    <SummonReveal
      v-if="g.reveal"
      :results="g.reveal"
      :name-of="name"
      :portrait-of="portrait"
      :stars-of="stars"
      @done="g.reveal = null"
    />
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonPage } from '@ionic/vue';
import { TweenNumber } from '@inkbound/ui-kit';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { active as demo } from '../lib/active-pack';
import StyleBackdrop from '../components/StyleBackdrop.vue';
import SummonReveal from '../components/SummonReveal.vue';
import { usePackText } from '../i18n';
import type { Banner } from '../lib/gacha-service';
import { itemInfo, splitName } from '../lib/items';
import { tapFeedback } from '../lib/platform';
import { provideGachaPack, useGachaStore } from '../stores/gacha';
import { currentTheme } from '../theme/presets';

provideGachaPack(demo.pack);
const { t, locale } = useI18n();
const pt = usePackText();
const router = useRouter();
const g = useGachaStore();
const style = computed(() => currentTheme.value.style);
const sheet = ref<'rates' | 'history' | null>(null);
const pack = demo.pack;

const name = (key: string) => splitName(pt(itemInfo(pack, key).name)).name;
const stars = (key: string) => itemInfo(pack, key).baseStar;
const portrait = (key: string) => {
  const c = itemInfo(pack, key).characterKey;
  return c ? demo.portraits[c] : undefined;
};
const title = (b: Banner) => b.title[locale.value] ?? b.title.fr ?? b.key;
const kindLabel = (type: Banner['type']) =>
  t(
    type === 'standard'
      ? 'gacha.standard'
      : type === 'beginner'
        ? 'gacha.beginner'
        : 'gacha.limited',
  );
function endLabel(b: Banner): string {
  if (!b.endsAt) return t('gacha.permanent');
  const days = Math.ceil((new Date(b.endsAt).getTime() - Date.now()) / 86_400_000);
  return days <= 1 ? t('gacha.endsSoon') : t('gacha.endsIn', { n: days });
}
const pct = (x: number) => (Math.round(x * 1000) / 10).toLocaleString(locale.value);

const heroPortrait = computed(() => {
  const b = g.selected;
  if (!b) return undefined;
  return portrait(b.pool.featuredHigh ?? b.pool.high[0] ?? '');
});
const welcomeOpen = computed(() =>
  Boolean(g.selected?.rules.welcomeGuaranteeEligible && g.state && !g.state.welcomeUsed),
);
const poolOf = (rank: 'high' | 'mid' | 'common') => {
  const p = g.selected!.pool;
  if (rank === 'high') return [...(p.featuredHigh ? [p.featuredHigh] : []), ...p.high];
  if (rank === 'mid') return [...p.featuredMid, ...p.mid];
  return p.common;
};

/** Portefeuille : monnaie premium, tickets et éclats, avec l'icône déclarée par le pack. */
const ICONS: Record<string, string> = {
  premium: '💎',
  pull_ticket_limited: '🏮',
  pull_ticket_standard: '🎋',
  exchange: '✦',
};
const wallet = computed(() =>
  ['premium', 'pull_ticket_limited', 'pull_ticket_standard', 'exchange']
    .map((role) => pack.currencies.find((c) => c.role === role))
    .filter((c) => c !== undefined)
    .map((c) => ({
      key: c.key,
      label: pt(c.label),
      icon: c.icon ?? ICONS[c.role] ?? '•',
      amount: g.state?.wallet[c.key] ?? 0,
    })),
);
const ticketIcon = computed(() => {
  const role = g.selected?.rules.costCurrencyRole ?? 'pull_ticket_limited';
  const c = pack.currencies.find((x) => x.role === role);
  return c?.icon ?? ICONS[role];
});

async function summon(count: 1 | 10): Promise<void> {
  tapFeedback();
  await g.pull(count);
}
async function openHistory(): Promise<void> {
  sheet.value = 'history';
  await g.loadHistory();
}

onMounted(() => void g.load());
</script>

<style scoped src="./gacha.css"></style>
