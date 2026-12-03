import '@fontsource-variable/inter';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import './styles.css';
import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';
import { useSession } from './stores/session';

const pinia = createPinia();
const app = createApp(App).use(pinia);
void useSession(pinia)
  .init()
  .finally(() => app.use(router).mount('#app'));
