import { describe, expect, it, vi } from 'vitest';

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => 'web', isNativePlatform: () => false },
}));

const { exitApp, hideSplash, isNative, platform, syncSystemBars, tapFeedback } =
  await import('./platform');

describe('platform (version web)', () => {
  it('détecte le web', () => {
    expect(platform).toBe('web');
    expect(isNative).toBe(false);
  });

  it('met à jour la couleur du navigateur avec le fond du thème', async () => {
    document.head.innerHTML = '<meta name="theme-color" content="#000000" />';
    await syncSystemBars('#0e0c09', true);
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(
      '#0e0c09',
    );
  });

  it('les fonctions natives ne font rien sur le web', async () => {
    await expect(hideSplash()).resolves.toBeUndefined();
    await expect(exitApp()).resolves.toBeUndefined();
    expect(() => tapFeedback()).not.toThrow();
  });
});
