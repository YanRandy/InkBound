import { computed } from 'vue';
import { createI18n, useI18n } from 'vue-i18n';
import demo from 'virtual:inkbound/pack/demo-bamboo-village';
import { LOCALES, uiMessages, type Locale } from './ui';

const saved = (globalThis.localStorage?.getItem('inkbound.locale') ?? '') as Locale;
const browser = (globalThis.navigator?.language ?? 'fr').slice(0, 2) as Locale;
const initial: Locale = LOCALES.includes(saved)
  ? saved
  : LOCALES.includes(browser)
    ? browser
    : 'fr';

export const i18n = createI18n({
  legacy: false,
  locale: initial,
  fallbackLocale: 'fr',
  messages: uiMessages,
});

export function setLocale(l: Locale): void {
  i18n.global.locale.value = l;
  globalThis.localStorage?.setItem('inkbound.locale', l);
  document.documentElement.lang = l;
}

/**
 * Textes du LIVRE (clés plates comme `demo.ev.birth.text`), gardés hors de vue-i18n
 * car leurs points ne sont pas des sous-objets. Langue manquante → langue par défaut du pack.
 */
export function usePackText() {
  const { locale } = useI18n();
  const dict = computed(
    () => demo.i18n[locale.value] ?? demo.i18n[demo.pack.meta.defaultLocale] ?? {},
  );
  return (key: string): string => dict.value[key] ?? `⟦${key}⟧`;
}
