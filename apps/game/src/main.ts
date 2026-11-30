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

/* Polices embarquées (fonctionnent hors ligne). */
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource-variable/inter';
import '@fontsource/orbitron/600.css';

import './theme/variables.css';
import demo from 'virtual:inkbound/pack/demo-bamboo-village';
import { ThemePreset } from '@inkbound/content-schema';
import { applyTheme, resolveTheme, THEME_PRESETS } from './theme/presets';
import { hideSplash, registerServiceWorker, syncSystemBars } from './lib/platform';

import App from './App.vue';
import { useEngine } from './engine/client';
import { i18n } from './i18n';
import { router } from './router';
import { provideLifeEngine, useLifeStore } from './stores/life';

// Thème du pack (choisi selon le genre du livre). `?theme=scifi` force un préréglage pour l'aperçu.
const forced = ThemePreset.safeParse(new URLSearchParams(location.search).get('theme'));
const theme = forced.success ? { preset: forced.data } : demo.pack.meta.theme;
applyTheme(theme);
void syncSystemBars(resolveTheme(theme).colors.bg, THEME_PRESETS[theme.preset].dark);

provideLifeEngine(useEngine);

const pinia = createPinia();
const app = createApp(App).use(IonicVue, { mode: 'md' }).use(pinia).use(i18n).use(router);

// Reprend la vie sauvegardée (IndexedDB) avant d'afficher quoi que ce soit.
Promise.all([useLifeStore(pinia).hydrate(), router.isReady()]).finally(() => {
  app.mount('#app');
  void hideSplash();
  void registerServiceWorker();
});
