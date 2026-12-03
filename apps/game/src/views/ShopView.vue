<template>
  <ion-page :class="['shop', `shop--${style}`]">
    <StyleBackdrop :style="style" />
    <ion-content class="styled-content" :fullscreen="true">
      <main class="sh">
        <header class="sh__head">
          <button
            type="button"
            class="sh__back"
            :aria-label="t('career.back')"
            @click="router.back()"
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
          <h1>{{ t('shop.title') }}</h1>
        </header>
        <p class="sh__hint">{{ t('shop.hint') }}</p>
        <ul class="wallet">
          <li
            v-for="c in pack.currencies.filter((x) =>
              ['premium', 'pull_ticket_limited', 'pull_ticket_standard', 'exchange'].includes(
                x.role,
              ),
            )"
            :key="c.key"
          >
            <span aria-hidden="true">{{ icon(c.key) }}</span>
            <span class="wallet__name">{{ pt(c.label) }}</span>
            <TweenNumber :value="g.state?.wallet[c.key] ?? 0" :locale="locale" />
          </li>
        </ul>
        <p v-if="g.error" class="sh__err" role="alert">{{ t(g.error) }}</p>

        <TransitionGroup tag="ul" name="item" class="items">
          <li
            v-for="it in g.shop"
            :key="it.id"
            class="item"
            :class="{ maxed: isMaxed(it), done: flash === it.id }"
          >
            <div class="item__art">
              <img
                v-if="it.kind === 'copy' && portrait(it.itemKey)"
                :src="portrait(it.itemKey)"
                alt=""
              />
              <span
                v-else-if="it.kind === 'copy'"
                class="item__icon item__icon--letter"
                aria-hidden="true"
                >{{ name(it.itemKey).charAt(0) }}</span
              >
              <span v-else class="item__icon" aria-hidden="true">{{ icon(it.itemKey) }}</span>
            </div>
            <div class="item__txt">
              <b>{{
                it.kind === 'copy'
                  ? `${t('shop.copy')} · ${name(it.itemKey)}`
                  : `${it.amount} × ${name(it.itemKey)}`
              }}</b>
              <span v-if="it.perUserLimit" class="item__limit">{{
                t('shop.bought', { n: it.bought, max: it.perUserLimit })
              }}</span>
            </div>
            <button
              type="button"
              class="item__buy"
              :disabled="
                g.busy ||
                isMaxed(it) ||
                soldOut(it) ||
                (g.state?.wallet[it.priceCurrency] ?? 0) < it.price
              "
              @click="buy(it.id)"
            >
              <template v-if="isMaxed(it)">{{ t('shop.maxed') }}</template>
              <template v-else-if="flash === it.id">{{ t('shop.done') }}</template>
              <template v-else>
                <span aria-hidden="true">{{ icon(it.priceCurrency) }}</span> {{ it.price }}
              </template>
            </button>
          </li>
        </TransitionGroup>
      </main>
    </ion-content>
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
import { usePackText } from '../i18n';
import type { ShopItem } from '../lib/gacha-service';
import { itemInfo, splitName } from '../lib/items';
import { tapFeedback } from '../lib/platform';
import { provideGachaPack, useGachaStore } from '../stores/gacha';
import { currentTheme } from '../theme/presets';

provideGachaPack(demo.pack);
const { t, locale } = useI18n();
const pt = usePackText();
const router = useRouter();
const g = useGachaStore();
const pack = demo.pack;
const style = computed(() => currentTheme.value.style);
const flash = ref<string | null>(null);

const ROLE_ICON: Record<string, string> = {
  premium: '💎',
  pull_ticket_limited: '🏮',
  pull_ticket_standard: '🎋',
  exchange: '✦',
  soft: '🪙',
};
function icon(key: string): string {
  const c = pack.currencies.find((x) => x.key === key);
  return c?.icon ?? (c ? (ROLE_ICON[c.role] ?? '•') : '•');
}
const name = (key: string) => splitName(pt(itemInfo(pack, key).name)).name;
const portrait = (key: string) => {
  const c = itemInfo(pack, key).characterKey;
  return c ? demo.portraits[c] : undefined;
};
const isMaxed = (it: ShopItem) =>
  it.kind === 'copy' &&
  it.catalog !== null &&
  (g.state?.collection[it.itemKey] ?? -1) >= it.catalog.maxSteps;
const soldOut = (it: ShopItem) => it.perUserLimit !== null && it.bought >= it.perUserLimit;

async function buy(id: string): Promise<void> {
  tapFeedback();
  if (await g.buy(id, 1)) {
    flash.value = id;
    setTimeout(() => flash.value === id && (flash.value = null), 1200);
  }
}
onMounted(() => void g.loadShop());
</script>

<style scoped>
.sh {
  position: relative;
  z-index: 1;
  max-width: 640px;
  margin: 0 auto;
  padding: calc(env(safe-area-inset-top) + 12px) 14px calc(env(safe-area-inset-bottom) + 24px);
  display: flex;
  flex-direction: column;
  gap: 12px;
  color: var(--ink-ink);
  font-family: var(--ink-font-body);
}
.sh__head {
  display: flex;
  align-items: center;
  gap: 10px;
}
.sh__head h1 {
  margin: 0;
  font-family: var(--ink-font-title);
  font-size: 1.4rem;
}
.sh__back {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  color: var(--ink-ink);
  background: color-mix(in srgb, var(--ink-ink) 8%, transparent);
  cursor: pointer;
}
.sh__hint {
  margin: 0;
  color: var(--ink-muted);
  font-size: 0.85rem;
}
.sh__err {
  margin: 0;
  padding: 8px 12px;
  border-radius: var(--ink-radius);
  background: color-mix(in srgb, var(--ink-seal) 14%, var(--ink-paper));
  color: var(--ink-seal);
  font-weight: 700;
}
.wallet {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px;
}
.wallet li {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: var(--ink-radius);
  background: color-mix(in srgb, var(--ink-paper-2) 94%, transparent);
  border: 1px solid var(--ink-border);
  font-size: 0.85rem;
}
.wallet__name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wallet li :last-child {
  font-family: var(--ink-font-mono);
  font-weight: 800;
}
.items {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.item {
  display: grid;
  grid-template-columns: 56px 1fr auto;
  align-items: center;
  gap: 12px;
  padding: 10px;
  border-radius: calc(var(--ink-radius) + 2px);
  background: color-mix(in srgb, var(--ink-paper) 95%, transparent);
  border: 1px solid var(--ink-border);
  transition:
    transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1),
    border-color 0.2s;
}
.item.done {
  border-color: var(--ink-jade);
  transform: scale(1.02);
}
.item.maxed {
  opacity: 0.55;
}
.item__art {
  width: 56px;
  height: 56px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 12px;
  background: var(--ink-surface-2);
}
.item__art img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
}
.item__icon {
  font-size: 1.8rem;
}
.item__icon--letter {
  font-family: var(--ink-font-title);
  font-weight: 800;
  color: var(--ink-muted);
}
.item__txt {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.item__limit {
  color: var(--ink-muted);
  font-size: 0.78rem;
}
.item__buy {
  min-width: 92px;
  min-height: 42px;
  padding: 0 14px;
  border: 0;
  border-radius: var(--ink-radius);
  background: linear-gradient(180deg, #7be07f, #2fa84f);
  color: #fff;
  font: inherit;
  font-weight: 800;
  cursor: pointer;
  box-shadow: inset 0 -3px 0 #0003;
}
.item__buy:disabled {
  background: var(--ink-surface-2);
  color: var(--ink-muted);
  box-shadow: none;
  cursor: default;
}
.item-enter-active {
  transition:
    opacity 0.3s ease,
    transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: calc(var(--i, 0) * 40ms);
}
.item-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
</style>
