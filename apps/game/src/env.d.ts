/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />
declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<object, object, unknown>;
  export default component;
}

interface ImportMetaEnv {
  /** URL du projet Supabase (local : http://127.0.0.1:54321). Absente → jeu hors ligne. */
  readonly VITE_SUPABASE_URL?: string;
  /** Clé publique (publishable ou anon). Jamais la clé service_role. */
  readonly VITE_SUPABASE_KEY?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
