import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { IonicVue } from '@ionic/vue';

/* CSS de base d'Ionic */
import '@ionic/vue/css/core.css';
import '@ionic/vue/css/normalize.css';
import '@ionic/vue/css/structure.css';
import '@ionic/vue/css/typography.css';
import '@ionic/vue/css/padding.css';
import '@ionic/vue/css/flex-utils.css';
import '@ionic/vue/css/display.css';
import '@ionic/vue/css/palettes/dark.class.css';

/* Polices embarquées (licence OFL-1.1, fonctionnent hors ligne). */
import '@fontsource-variable/inter';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/zilla-slab/700.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import '@fontsource/m-plus-rounded-1c/700.css';
import '@fontsource/m-plus-rounded-1c/800.css';
import '@fontsource/ma-shan-zheng/400.css';
import '@fontsource/cinzel/600.css';
import '@fontsource/cinzel/700.css';

import './theme/variables.css';
import { active as demo, bundled, setActivePack } from './lib/active-pack';
import { resolvePack, supabasePackFetcher } from './lib/pack-source';
import { supabase } from './lib/supabase';
import { ThemePreset, ThemeStyle, type PackTheme } from '@inkbound/content-schema';
import { applyTheme, resolveTheme } from './theme/presets';
import { hideSplash, registerServiceWorker, syncSystemBars } from './lib/platform';

import App from './App.vue';
import { useEngine } from './engine/client';
import { i18n } from './i18n';
import { router } from './router';
import { provideLifeEngine, provideSaveRepo, useLifeStore, LIFE_SAVE_KEY } from './stores/life';
import {
  CAREER_SAVE_KEY,
  provideCareerPack,
  provideCareerRepo,
  useCareerStore,
} from './stores/career';
import { useAccountStore } from './stores/account';
import { createSyncedRepo } from './lib/cloud-sync';
import { idbRepo } from './lib/save-repo';
import { ENGINE_VERSION } from '@inkbound/engine';

// Pack : la dernière version publiée si le serveur répond vite (2,5 s), sinon le cache, sinon celui de l'app.
const loaded = await resolvePack({
  bundled,
  ...(supabase ? { fetchRemote: supabasePackFetcher(supabase) } : {}),
  cache: idbRepo,
});
setActivePack(loaded);
if (loaded.source !== 'bundled') void useEngine().usePack(loaded.pack);

// Thème du pack (style + palette, choisis selon le genre du livre).
// Aperçu : `?style=academie&theme=romance` force un style et/ou une palette.
const q = new URLSearchParams(location.search);
const forcedPreset = ThemePreset.safeParse(q.get('theme'));
const forcedStyle = ThemeStyle.safeParse(q.get('style'));
const theme: PackTheme = {
  ...demo.pack.meta.theme,
  ...(forcedPreset.success ? { preset: forcedPreset.data } : {}),
  ...(forcedStyle.success ? { style: forcedStyle.data } : {}),
};
applyTheme(theme);
const resolved = resolveTheme(theme);
void syncSystemBars(resolved.colors.bg, resolved.dark);

provideLifeEngine(useEngine);
provideCareerPack(demo.pack);

const pinia = createPinia();
const app = createApp(App).use(IonicVue, { mode: 'md' }).use(pinia).use(i18n).use(router);
const account = useAccountStore(pinia);

// Sauvegardes : IndexedDB d'abord (hors ligne), copie dans le cloud quand un compte est connecté.
const packKey = demo.pack.meta.slug;
const saves = createSyncedRepo(
  idbRepo,
  [
    {
      key: LIFE_SAVE_KEY,
      mode: 'life',
      slot: 0,
      packKey,
      describe: (v) => {
        try {
          const e = JSON.parse((v as { engine: string }).engine) as {
            seed?: string;
            engineVersion?: string;
          };
          return { seed: e.seed ?? null, engineVersion: e.engineVersion ?? ENGINE_VERSION };
        } catch {
          return { seed: null, engineVersion: ENGINE_VERSION };
        }
      },
    },
    {
      key: CAREER_SAVE_KEY,
      mode: 'career',
      slot: 0,
      packKey,
      describe: (v) => ({
        seed: (v as { seed?: string }).seed ?? null,
        engineVersion: ENGINE_VERSION,
      }),
    },
  ],
  {
    cloud: () => account.cloudSaves(),
    events: {
      onSynced: (at) => (account.syncedAt = at),
      onConflict: () => (account.conflict = true),
    },
  },
);
provideSaveRepo(saves);
provideCareerRepo(saves);

/** À la connexion : récupère les parties plus récentes d'un autre appareil. */
async function pullSaves(): Promise<void> {
  const changed = await saves.pull();
  if (changed.includes(LIFE_SAVE_KEY)) await useLifeStore(pinia).hydrate();
  if (changed.includes(CAREER_SAVE_KEY)) await useCareerStore(pinia).hydrate();
}
// Avant de fermer l'onglet ou de passer l'app en arrière-plan : envoie ce qui attend.
addEventListener(
  'visibilitychange',
  () => document.visibilityState === 'hidden' && void saves.flush(),
);

// Reprend la vie sauvegardée (IndexedDB) avant d'afficher quoi que ce soit ; le compte se charge à côté.
void account.init(pullSaves);
Promise.all([useLifeStore(pinia).hydrate(), router.isReady()]).finally(() => {
  app.mount('#app');
  void hideSplash();
  void registerServiceWorker();
});
