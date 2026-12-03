import { loadPackDir } from '@inkbound/pack-tools';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { compareSemver, parseCompiled, resolvePack } from './pack-source';
import { memoryRepo } from './save-repo';

const { pack, i18n } = loadPackDir(resolve(process.cwd(), '../../content/demo-bamboo-village'));
const bundled = { pack, i18n };
const bump = (v: string) => ({ ...pack, meta: { ...pack.meta, version: v }, i18n });

describe('choix du pack au démarrage', () => {
  it('compare les versions', () => {
    expect(compareSemver('1.2.10', '1.2.9')).toBeGreaterThan(0);
    expect(compareSemver('0.1.0', '0.1.0')).toBe(0);
    expect(compareSemver('0.9.9', '1.0.0')).toBeLessThan(0);
  });

  it('prend la version publiée plus récente et la met en cache', async () => {
    const cache = memoryRepo();
    const r = await resolvePack({ bundled, cache, fetchRemote: async () => bump('9.0.0') });
    expect(r.source).toBe('remote');
    expect(r.pack.meta.version).toBe('9.0.0');
    expect(r.i18n).toEqual(i18n);
    expect(cache.data.size).toBe(1);
  });

  it('hors ligne : utilise le cache, sinon le pack de l’app', async () => {
    const cache = memoryRepo();
    await resolvePack({ bundled, cache, fetchRemote: async () => bump('9.0.0') });
    const off = await resolvePack({
      bundled,
      cache,
      fetchRemote: () => Promise.reject(new Error('offline')),
    });
    expect(off.source).toBe('cache');
    const fresh = await resolvePack({ bundled, cache: memoryRepo() });
    expect(fresh.source).toBe('bundled');
  });

  it('serveur trop lent : on n’attend pas', async () => {
    const r = await resolvePack({
      bundled,
      cache: memoryRepo(),
      timeoutMs: 20,
      fetchRemote: () => new Promise((res) => setTimeout(() => res(bump('9.0.0')), 500)),
    });
    expect(r.source).toBe('bundled');
  });

  it('ne descend jamais sous la version de l’app et ignore un pack invalide ou d’un autre livre', async () => {
    expect(
      (await resolvePack({ bundled, cache: memoryRepo(), fetchRemote: async () => bump('0.0.1') }))
        .source,
    ).toBe('bundled');
    expect(parseCompiled({ meta: { slug: pack.meta.slug } }, pack.meta.slug)).toBeNull();
    expect(parseCompiled(bump('9.0.0'), 'autre_livre')).toBeNull();
    expect(
      (await resolvePack({ bundled, cache: memoryRepo(), fetchRemote: async () => null })).source,
    ).toBe('bundled');
  });
});
