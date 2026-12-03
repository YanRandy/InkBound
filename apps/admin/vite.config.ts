import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';
import { inkboundPacks } from '../game/vite-plugin-packs';

const CONTENT = fileURLToPath(new URL('../../content', import.meta.url));

export default defineConfig({
  // Le pack de démo (YAML) sert au mode « hors serveur » de l'admin.
  plugins: [vue(), inkboundPacks(CONTENT)],
  build: { target: 'es2022', sourcemap: true },
  test: { environment: 'happy-dom' },
});
