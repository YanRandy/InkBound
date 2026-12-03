import { loadPackDir } from '@inkbound/pack-tools';
import type { SupabaseClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GachaError, localBanners, localGacha, serverGacha } from './gacha-service';
import { memoryRepo } from './save-repo';

const pack = loadPackDir(resolve(process.cwd(), '../../content/demo-bamboo-village')).pack;
const sql = readFileSync(
  resolve(process.cwd(), '../../supabase/migrations/20261204090000_economy_gacha.sql'),
  'utf8',
);

describe('gacha en mode essai (hors ligne)', () => {
  it('les mêmes bannières que le seed du serveur', () => {
    const [lim, std] = localBanners(pack);
    expect(lim!.pool.featuredHigh).toBe('mei.lantern_festival');
    expect(std!.pool.high).not.toContain('mei.lantern_festival');
    expect(std!.catalog['mei.village']).toBeUndefined();
  });

  it('bundle de bienvenue, MC offert, tirage payé en tickets, collection et éclats', async () => {
    const repo = memoryRepo();
    const g = localGacha(pack, repo);
    const s0 = await g.state();
    expect(s0.wallet).toMatchObject({ jade: 1600, lantern: 10, bamboo_slip: 10 });
    expect(s0.collection['mei.village']).toBe(0);
    const [lim] = await g.banners();
    const r = await g.pull(lim!.id, 10);
    expect(r.results).toHaveLength(10);
    expect(r.state.wallet.lantern).toBe(0);
    expect(r.results.some((x) => x.rank !== 'common')).toBe(true);
    for (const x of r.results) expect(r.state.collection[x.item]).toBeGreaterThanOrEqual(0);
    expect(r.state.wallet.shard ?? 0).toBe(r.results.reduce((n, x) => n + x.shards, 0));
    // L'état est gardé sur l'appareil.
    expect((await localGacha(pack, repo).state()).wallet.lantern).toBe(0);
  });

  it('pas assez de tickets : refusé ; acheter avec la monnaie premium', async () => {
    const g = localGacha(pack, memoryRepo());
    const [lim] = await g.banners();
    await g.pull(lim!.id, 10);
    await expect(g.pull(lim!.id, 1)).rejects.toMatchObject({ code: 'insufficient_funds' });
    const s = await g.buy('l-ticket', 2);
    expect(s.wallet).toMatchObject({ jade: 1280, lantern: 2 });
    await expect(g.buy('l-ticket-shards', 6)).rejects.toBeInstanceOf(GachaError);
  });

  it('300 tirages : jamais plus de 60 sans haut rang', async () => {
    const repo = memoryRepo();
    const g = localGacha(pack, repo);
    await g.state();
    const save = JSON.parse((await repo.get('inkbound.gacha.local'))!);
    save.wallet.lantern = 300;
    await repo.set('inkbound.gacha.local', JSON.stringify(save));
    const [lim] = await g.banners();
    let gap = 0;
    let max = 0;
    for (let i = 0; i < 30; i++) {
      const r = await g.pull(lim!.id, 10);
      for (const x of r.results) {
        gap = x.rank === 'high' ? 0 : gap + 1;
        max = Math.max(max, gap);
      }
    }
    expect(max).toBeLessThan(60);
    expect((await g.state()).welcomeUsed).toBe(true);
  });
});

describe('gacha serveur', () => {
  it('RPC : noms et paramètres identiques aux fonctions SQL', async () => {
    const calls: { schema: string; fn: string; args: unknown }[] = [];
    const client = {
      schema: (schema: string) => ({
        rpc: (fn: string, args: unknown) => {
          calls.push({ schema, fn, args });
          const data =
            fn === 'pull'
              ? { results: [], wallet: {}, pity: {}, welcomeUsed: true }
              : { wallet: { lantern: 9 }, welcomeUsed: true, pity: {}, collection: {} };
          return Promise.resolve({ data, error: null });
        },
        from: () => ({}),
      }),
    } as unknown as SupabaseClient;
    const g = serverGacha(client, 'demo_bamboo');
    await g.pull('b1', 10);
    await g.buy('i1', 1).catch(() => undefined);
    const params = (fn: string) =>
      [...new RegExp(`function ${fn}\\(([^)]*)\\)`).exec(sql)![1]!.matchAll(/(p_[a-z_]+)/g)]
        .map((m) => m[1])
        .sort();
    const pull = calls.find((c) => c.fn === 'pull')!;
    expect(pull.schema).toBe('gacha');
    expect(Object.keys(pull.args as object).sort()).toEqual(params('gacha\\.pull'));
    expect(calls.find((c) => c.fn === 'my_state')).toMatchObject({
      schema: 'gacha',
      args: { p_pack: 'demo_bamboo' },
    });
    const buy = calls.find((c) => c.fn === 'buy')!;
    expect(buy.schema).toBe('economy');
    expect(Object.keys(buy.args as object).sort()).toEqual(params('economy\\.buy'));
  });
});
