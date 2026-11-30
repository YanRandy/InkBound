import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';
import { inkboundPacks } from './vite-plugin-packs';

const CONTENT = fileURLToPath(new URL('../../content', import.meta.url));

export default defineConfig({
  plugins: [vue(), inkboundPacks(CONTENT)],
  worker: { format: 'es', plugins: () => [inkboundPacks(CONTENT)] },
  build: { target: 'es2022', sourcemap: true },
  test: {
    environment: 'happy-dom',
  },
});
