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
import '@ionic/vue/css/palettes/dark.system.css';

import './theme/variables.css';

import App from './App.vue';
import { useEngine } from './engine/client';
import { i18n } from './i18n';
import { router } from './router';
import { provideLifeEngine } from './stores/life';

provideLifeEngine(useEngine);

const app = createApp(App).use(IonicVue, { mode: 'md' }).use(createPinia()).use(i18n).use(router);

router.isReady().then(() => app.mount('#app'));
