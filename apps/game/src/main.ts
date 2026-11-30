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
import demo from 'virtual:inkbound/pack/demo-bamboo-village';
import { ThemePreset, ThemeStyle, type PackTheme } from '@inkbound/content-schema';
import { applyTheme, resolveTheme } from './theme/presets';
import { hideSplash, registerServiceWorker, syncSystemBars } from './lib/platform';

import App from './App.vue';
import { useEngine } from './engine/client';
import { i18n } from './i18n';
import { router } from './router';
import { provideLifeEngine, useLifeStore } from './stores/life';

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

const pinia = createPinia();
const app = createApp(App).use(IonicVue, { mode: 'md' }).use(pinia).use(i18n).use(router);

// Reprend la vie sauvegardée (IndexedDB) avant d'afficher quoi que ce soit.
Promise.all([useLifeStore(pinia).hydrate(), router.isReady()]).finally(() => {
  app.mount('#app');
  void hideSplash();
  void registerServiceWorker();
});
