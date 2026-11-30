import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Version mobile (Android / iOS). L'app native embarque le build web (`dist/`).
 * Workflow : `pnpm mobile:sync` puis `pnpm android` (Android Studio) ou `pnpm ios` (Xcode, macOS).
 */
const config: CapacitorConfig = {
  appId: 'io.github.yanrandy.inkbound',
  appName: 'InkBound',
  webDir: 'dist',
  // Fond affiché avant le premier rendu (couleur du thème xianxia, le thème par défaut du jeu).
  backgroundColor: '#0e0c09',
  plugins: {
    SplashScreen: {
      // Caché par le code une fois l'app montée (évite l'écran blanc).
      launchAutoHide: false,
      backgroundColor: '#0e0c09',
      showSpinner: false,
    },
  },
};

export default config;
