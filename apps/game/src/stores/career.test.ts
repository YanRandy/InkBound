import { loadPackDir } from '@inkbound/pack-tools';
import { createPinia, setActivePinia } from 'pinia';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { memoryRepo } from '../lib/save-repo';
import { CAREER_SAVE_KEY, provideCareerPack, provideCareerRepo, useCareerStore } from './career';

const pack = loadPackDir(resolve(process.cwd(), '../../content/demo-bamboo-village')).pack;

describe('store de carrière', () => {
  let repo: ReturnType<typeof memoryRepo>;
  beforeEach(() => {
    setActivePinia(createPinia());
    repo = memoryRepo();
    provideCareerPack(pack);
    provideCareerRepo(repo);
  });

  it('démarre une carrière sans mettre la carte de la stagiaire dans le deck', async () => {
    const c = useCareerStore();
    await c.start('master_hu', 'abc');
    expect(c.state?.trainee).toBe('master_hu');
    expect(c.state?.deck).not.toContain('demo.card.master_hu');
    expect(c.state?.deck.length).toBeLessThanOrEqual(6);
    expect(c.actions).toEqual(['train', 'rest', 'outing']);
    expect(c.upcoming?.key).toBe('demo.obj.first_trial');
    expect(repo.data.has(CAREER_SAVE_KEY)).toBe(true);
  });

  it('joue un tour, sauvegarde et reprend', async () => {
    const c = useCareerStore();
    await c.start('mei', 'abc');
    const fac = pack.careerScenarios[0]!.facilities[0]!.key;
    const pv = c.preview(fac)!;
    await c.act({ type: 'train', facility: fac });
    expect(c.state?.turn).toBe(1);
    expect(c.last?.action).toBe('train');
    if (c.last?.outcome !== 'fail') expect(c.state!.stats.body).toBe(80 + (pv.gains.body ?? 0));

    setActivePinia(createPinia());
    const again = useCareerStore();
    expect(await again.hydrate()).toBe(true);
    expect(again.state?.turn).toBe(1);
  });

  it('ignore une sauvegarde illisible', async () => {
    await repo.set(CAREER_SAVE_KEY, '{ pas du json');
    expect(await useCareerStore().hydrate()).toBe(false);
    expect(repo.data.has(CAREER_SAVE_KEY)).toBe(false);
  });
});
