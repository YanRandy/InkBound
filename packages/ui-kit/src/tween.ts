import { getCurrentScope, onScopeDispose, ref, watch, type Ref } from 'vue';

/** Décélération douce (« ease-out expo » adouci) : rapide au début, se pose sans à-coup. */
export function easeOutQuart(t: number): number {
  return 1 - (1 - t) ** 4;
}

function reducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Nombre animé : suit `source` en comptant de l'ancienne valeur vers la nouvelle
 * (comme les compteurs d'Uma Musume) au lieu de sauter d'un coup.
 * Respecte `prefers-reduced-motion` et retombe sur la valeur exacte sans `requestAnimationFrame`.
 */
export function useTweenedNumber(source: () => number, duration = 520): Readonly<Ref<number>> {
  const shown = ref(source());
  let frame = 0;

  function stop(): void {
    if (frame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    frame = 0;
  }

  watch(source, (to) => {
    stop();
    const from = shown.value;
    if (from === to || reducedMotion() || typeof requestAnimationFrame !== 'function') {
      shown.value = to;
      return;
    }
    // Les petits écarts vont plus vite : un +3 ne doit pas traîner une demi-seconde.
    const d = Math.min(duration, 180 + Math.abs(to - from) * 12);
    const start = performance.now();
    const step = (now: number): void => {
      const t = Math.min(1, (now - start) / d);
      shown.value = Math.round(from + (to - from) * easeOutQuart(t));
      if (t < 1) frame = requestAnimationFrame(step);
      else frame = 0;
    };
    frame = requestAnimationFrame(step);
  });

  if (getCurrentScope()) onScopeDispose(stop);
  return shown;
}
