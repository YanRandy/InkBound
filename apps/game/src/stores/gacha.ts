import type { ContentPack } from '@inkbound/content-schema';
import { expectedPullsPerHigh } from '@inkbound/engine';
import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import {
  GachaError,
  localGacha,
  serverGacha,
  type Banner,
  type GachaService,
  type GachaState,
  type HistoryEntry,
  type PullOutcome,
  type ShopItem,
} from '../lib/gacha-service';
import { idbRepo } from '../lib/save-repo';
import { supabase } from '../lib/supabase';
import { useAccountStore } from './account';

let packRef: ContentPack | null = null;
let forced: GachaService | null = null;
export function provideGachaPack(p: ContentPack): void {
  packRef = p;
}
/** Tests : un service imposé. */
export function provideGachaService(s: GachaService | null): void {
  forced = s;
}

/**
 * Invocations et boutique. Compte connecté (flag cloud_saves) : le serveur fait foi.
 * Sinon : mode essai sur l'appareil, mêmes règles.
 */
export const useGachaStore = defineStore('gacha', () => {
  const service = shallowRef<GachaService | null>(null);
  const banners = shallowRef<Banner[]>([]);
  const state = ref<GachaState | null>(null);
  const shop = ref<ShopItem[]>([]);
  const history = ref<HistoryEntry[]>([]);
  const selectedId = ref<string | null>(null);
  const busy = ref(false);
  const error = ref<string | null>(null);
  /** Derniers résultats, montrés par l'animation d'invocation. */
  const reveal = shallowRef<PullOutcome[] | null>(null);

  const selected = computed(
    () => banners.value.find((b) => b.id === selectedId.value) ?? banners.value[0] ?? null,
  );
  const mode = computed(() => service.value?.mode ?? 'local');
  const pity = computed(() => {
    const b = selected.value;
    if (!b || !state.value) return null;
    const grp = {
      char_limited: 'character',
      artifact_limited: 'artifact',
      standard: 'standard',
      beginner: 'beginner',
    }[b.type];
    const p = state.value.pity[grp] ?? { sinceHigh: 0, sinceMid: 0, guaranteed: false };
    return { ...p, hardPity: b.rules.hardPity, midPity: b.rules.midPity };
  });
  const rates = computed(() =>
    selected.value ? expectedPullsPerHigh(selected.value.rules) : null,
  );

  function pickService(): GachaService {
    if (forced) return forced;
    if (!packRef) throw new Error('pack non fourni : appelle provideGachaPack()');
    const account = useAccountStore();
    return supabase && account.signedIn && account.hasFeature('cloud_saves')
      ? serverGacha(supabase, packRef.meta.slug)
      : localGacha(packRef, idbRepo);
  }

  function fail(e: unknown): void {
    error.value = e instanceof GachaError ? `gacha.err_${e.code}` : 'gacha.err_network';
  }

  async function load(): Promise<void> {
    service.value = pickService();
    busy.value = true;
    error.value = null;
    try {
      const [b, s] = await Promise.all([service.value.banners(), service.value.state()]);
      banners.value = b;
      state.value = s;
      if (!b.some((x) => x.id === selectedId.value)) selectedId.value = b[0]?.id ?? null;
    } catch (e) {
      fail(e);
    } finally {
      busy.value = false;
    }
  }

  async function pull(count: 1 | 10): Promise<boolean> {
    if (!service.value || !selected.value || busy.value) return false;
    busy.value = true;
    error.value = null;
    try {
      const r = await service.value.pull(selected.value.id, count);
      state.value = r.state;
      reveal.value = r.results;
      return true;
    } catch (e) {
      fail(e);
      return false;
    } finally {
      busy.value = false;
    }
  }

  async function loadShop(): Promise<void> {
    if (!service.value) service.value = pickService();
    try {
      const [items, s] = await Promise.all([service.value.shop(), service.value.state()]);
      shop.value = items;
      state.value = s;
    } catch (e) {
      fail(e);
    }
  }

  async function buy(itemId: string, qty = 1): Promise<boolean> {
    if (!service.value || busy.value) return false;
    busy.value = true;
    error.value = null;
    try {
      state.value = await service.value.buy(itemId, qty);
      shop.value = await service.value.shop();
      return true;
    } catch (e) {
      fail(e);
      return false;
    } finally {
      busy.value = false;
    }
  }

  async function loadHistory(): Promise<void> {
    if (!service.value) service.value = pickService();
    try {
      history.value = await service.value.history(60);
    } catch (e) {
      fail(e);
    }
  }

  return {
    service,
    banners,
    state,
    shop,
    history,
    selectedId,
    selected,
    busy,
    error,
    reveal,
    mode,
    pity,
    rates,
    load,
    pull,
    loadShop,
    buy,
    loadHistory,
  };
});
