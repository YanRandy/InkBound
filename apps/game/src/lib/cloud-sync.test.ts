import { describe, expect, it, vi } from 'vitest';
import { createSyncedRepo, type CloudSaves, type SyncedSlot } from './cloud-sync';
import { memoryRepo } from './save-repo';

/** Serveur imité : même règle que player.put_save (dernier qui écrit gagne, conflit signalé). */
function fakeCloud() {
  const rows = new Map<
    string,
    { state: unknown; revision: number; device: string; updatedAt: string }
  >();
  let device = 'pc';
  const cloud: CloudSaves & { rows: typeof rows; as(d: string): void } = {
    rows,
    as: (d) => void (device = d),
    async put(r) {
      const k = `${r.mode}:${r.slot}`;
      const cur = rows.get(k);
      const conflict = !!cur && r.baseRevision !== cur.revision && cur.device !== device;
      const revision = (cur?.revision ?? 0) + 1;
      rows.set(k, { state: r.state, revision, device, updatedAt: new Date().toISOString() });
      return { revision, conflict, overwrittenRevision: conflict ? cur!.revision : null };
    },
    async list() {
      return [...rows].map(([k, v]) => ({
        mode: k.split(':')[0]!,
        slot: Number(k.split(':')[1]),
        state: v.state,
        revision: v.revision,
        updatedAt: v.updatedAt,
      }));
    },
    async remove(mode, slot) {
      rows.delete(`${mode}:${slot}`);
    },
  };
  return cloud;
}

const SLOT: SyncedSlot = {
  key: 'inkbound.career.autosave',
  mode: 'career',
  slot: 0,
  packKey: 'demo',
  describe: (s) => ({ seed: (s as { seed?: string }).seed ?? null, engineVersion: '0.1.0' }),
};

describe('synchronisation des sauvegardes', () => {
  it('écrit en local tout de suite et envoie au serveur en un seul envoi groupé', async () => {
    const cloud = fakeCloud();
    const put = vi.spyOn(cloud, 'put');
    const repo = createSyncedRepo(memoryRepo(), [SLOT], { cloud: () => cloud, delay: 10 });
    await repo.set(SLOT.key, '{"turn":1,"seed":"a"}');
    await repo.set(SLOT.key, '{"turn":2,"seed":"a"}');
    expect(await repo.get(SLOT.key)).toBe('{"turn":2,"seed":"a"}');
    expect(repo.pending()).toBe(1);
    await repo.flush();
    expect(put).toHaveBeenCalledTimes(1);
    expect(cloud.rows.get('career:0')?.state).toEqual({ turn: 2, seed: 'a' });
  });

  it('hors ligne (pas de compte) : rien ne part, la partie part à la connexion', async () => {
    const cloud = fakeCloud();
    let online: CloudSaves | null = null;
    const local = memoryRepo();
    const repo = createSyncedRepo(local, [SLOT], { cloud: () => online, delay: 10 });
    await repo.set(SLOT.key, '{"turn":5}');
    expect(repo.pending()).toBe(0);
    online = cloud;
    expect(await repo.pull()).toEqual([]);
    await repo.flush();
    expect(cloud.rows.get('career:0')?.state).toEqual({ turn: 5 });
  });

  it('récupère la version plus récente d’un autre appareil', async () => {
    const cloud = fakeCloud();
    const phone = createSyncedRepo(memoryRepo(), [SLOT], { cloud: () => cloud, delay: 10 });
    await phone.set(SLOT.key, '{"turn":7}');
    await phone.flush();

    const pc = createSyncedRepo(memoryRepo(), [SLOT], { cloud: () => cloud, delay: 10 });
    expect(await pc.pull()).toEqual([SLOT.key]);
    expect(await pc.get(SLOT.key)).toBe('{"turn":7}');
  });

  it('deux appareils : le dernier qui écrit gagne et le conflit est signalé', async () => {
    const cloud = fakeCloud();
    const conflicts: (number | null)[] = [];
    const a = createSyncedRepo(memoryRepo(), [SLOT], { cloud: () => cloud, delay: 10 });
    const b = createSyncedRepo(memoryRepo(), [SLOT], {
      cloud: () => cloud,
      delay: 10,
      events: { onConflict: (_s, rev) => conflicts.push(rev) },
    });
    cloud.as('pc');
    await a.set(SLOT.key, '{"turn":3}');
    await a.flush();
    cloud.as('phone');
    await b.set(SLOT.key, '{"turn":30}'); // b n'avait jamais lu la version de a
    await b.flush();
    expect(cloud.rows.get('career:0')?.state).toEqual({ turn: 30 });
    expect(conflicts).toEqual([1]);
  });

  it('ne remplace pas une partie locale pas encore envoyée', async () => {
    const cloud = fakeCloud();
    await cloud.put({
      mode: 'career',
      slot: 0,
      packKey: 'demo',
      seed: null,
      state: { turn: 1 },
      engineVersion: '0',
      baseRevision: null,
    });
    let online: CloudSaves | null = null;
    const repo = createSyncedRepo(memoryRepo(), [SLOT], { cloud: () => online, delay: 10 });
    await repo.set(SLOT.key, '{"turn":99}');
    online = cloud;
    expect(await repo.pull()).toEqual([]);
    expect(await repo.get(SLOT.key)).toBe('{"turn":99}');
  });

  it('une erreur réseau ne casse pas le jeu', async () => {
    const errors: string[] = [];
    const broken: CloudSaves = {
      put: () => Promise.reject(new Error('hors ligne')),
      list: () => Promise.reject(new Error('hors ligne')),
      remove: () => Promise.reject(new Error('hors ligne')),
    };
    const repo = createSyncedRepo(memoryRepo(), [SLOT], {
      cloud: () => broken,
      delay: 10,
      events: { onError: (e) => errors.push(e.message) },
    });
    await repo.set(SLOT.key, '{"turn":1}');
    await repo.flush();
    expect(await repo.pull()).toEqual([]);
    expect(errors).toEqual(['hors ligne', 'hors ligne']);
    expect(await repo.get(SLOT.key)).toBe('{"turn":1}');
  });
});
