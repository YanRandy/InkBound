import { Capacitor } from '@capacitor/core';

/**
 * Pont entre la version web et la version mobile.
 * Toutes les fonctions sont sans effet sur le web : l'app reste la même partout.
 */
export const platform = Capacitor.getPlatform() as 'web' | 'android' | 'ios';
export const isNative = Capacitor.isNativePlatform();

/** Barre d'état (natif) et `<meta name="theme-color">` (web) aux couleurs du thème. */
export async function syncSystemBars(bg: string, dark: boolean): Promise<void> {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
  if (!isNative) return;
  const { StatusBar, Style } = await import('@capacitor/status-bar');
  await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light });
  if (platform === 'android') await StatusBar.setBackgroundColor({ color: bg });
}

/** Cache l'écran de démarrage natif une fois l'app affichée. */
export async function hideSplash(): Promise<void> {
  if (!isNative) return;
  const { SplashScreen } = await import('@capacitor/splash-screen');
  await SplashScreen.hide({ fadeOutDuration: 250 });
}

/** Petite vibration au choix (natif seulement). */
export function tapFeedback(): void {
  if (!isNative) return;
  void import('@capacitor/haptics').then(({ Haptics, ImpactStyle }) =>
    Haptics.impact({ style: ImpactStyle.Light }),
  );
}

/** Android : le bouton retour quitte l'app quand on est déjà sur l'accueil. */
export async function exitApp(): Promise<void> {
  if (!isNative) return;
  const { App } = await import('@capacitor/app');
  await App.exitApp();
}

/** Web : enregistre le service worker (hors ligne). Jamais dans l'app native. */
export async function registerServiceWorker(): Promise<void> {
  if (isNative || import.meta.env.DEV || !('serviceWorker' in navigator)) return;
  const { registerSW } = await import('virtual:pwa-register');
  registerSW({ immediate: true });
}
