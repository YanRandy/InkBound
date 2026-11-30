import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';
import { VitePWA } from 'vite-plugin-pwa';
import { inkboundPacks } from './vite-plugin-packs';

const CONTENT = fileURLToPath(new URL('../../content', import.meta.url));

export default defineConfig({
  plugins: [
    vue(),
    inkboundPacks(CONTENT),
    // Version web : installable + jouable hors ligne (tout est précaché, y compris le moteur).
    // L'enregistrement du service worker est fait dans main.ts, seulement hors Capacitor :
    // l'app native embarque déjà ses fichiers.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'InkBound',
        short_name: 'InkBound',
        description: 'Chaque livre devient une vie à jouer.',
        lang: 'fr',
        start_url: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#0e0c09',
        theme_color: '#0e0c09',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: '/index.html',
      },
    }),
  ],
  worker: { format: 'es', plugins: () => [inkboundPacks(CONTENT)] },
  build: { target: 'es2022', sourcemap: true },
  test: {
    environment: 'happy-dom',
  },
});
