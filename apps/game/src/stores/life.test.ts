import { resolve } from 'node:path';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { loadPackDir } from '@inkbound/pack-tools';
import { EngineCore } from '../engine/core';
import { memoryRepo } from '../lib/save-repo';
import { LIFE_SAVE_KEY, provideLifeEngine, provideSaveRepo, useLifeStore } from './life';

const core = new EngineCore(
  loadPackDir(resolve(process.cwd(), '../../content/demo-bamboo-village')).pack,
);

describe('store de la Vie libre', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    provideLifeEngine(() => core);
    provideSaveRepo(memoryRepo());
  });

  it('démarre une vie sur la naissance', async () => {
    const life = useLifeStore();
    await life.start('graine');
    expect(life.view?.event?.key).toBe('demo.ev.birth');
    expect(life.busy).toBe(false);
    expect(life.lines).toEqual([]);
  });

  it('chaque choix est journalisé avec ses textes', async () => {
    const life = useLifeStore();
    await life.start('graine');
    await life.choose('cry');
    expect(life.lines).toEqual([
      { turn: 0, eventText: 'demo.ev.birth.text', choiceText: 'demo.ev.birth.cry' },
    ]);
    expect(life.state?.turn).toBeGreaterThan(0);
  });

  it('ignore un choix inconnu ou pendant un calcul', async () => {
    const life = useLifeStore();
    await life.start('graine');
    await life.choose('nimporte_quoi');
    expect(life.lines).toEqual([]);
    const a = life.choose('cry');
    const b = life.choose('sleep'); // pendant que « cry » est en cours
    await Promise.all([a, b]);
    expect(life.lines).toHaveLength(1);
  });

  it('une vie complète se termine', async () => {
    const life = useLifeStore();
    await life.start('fin');
    for (let i = 0; i < 500 && !life.ended; i++) await life.choose(life.view!.choices[0]!.id);
    expect(life.ended?.reason).toBe('old_age');
    expect(life.lines.length).toBe(life.state?.log.length);
  });

  it('reset vide tout', async () => {
    const life = useLifeStore();
    await life.start('x');
    await life.reset();
    expect(life.view).toBeNull();
  });
});

describe('sauvegarde automatique (IndexedDB en vrai, mémoire ici)', () => {
  let repo: ReturnType<typeof memoryRepo>;
  beforeEach(() => {
    setActivePinia(createPinia());
    provideLifeEngine(() => core);
    repo = memoryRepo();
    provideSaveRepo(repo);
  });

  it('sauvegarde à la naissance puis après chaque choix', async () => {
    const life = useLifeStore();
    await life.start('auto');
    const first = repo.data.get(LIFE_SAVE_KEY);
    expect(first).toBeDefined();
    await life.choose('cry');
    expect(repo.data.get(LIFE_SAVE_KEY)).not.toBe(first);
    expect(life.savedAt).not.toBeNull();
  });

  it('relancer l’app reprend la vie exactement où elle était (journal compris)', async () => {
    const a = useLifeStore();
    await a.start('reprise');
    await a.choose('sleep');
    await a.choose(a.view!.choices[0]!.id);
    const before = { state: a.state, lines: a.lines };

    setActivePinia(createPinia()); // « nouvel onglet »
    const b = useLifeStore();
    expect(await b.hydrate()).toBe(true);
    expect(b.state).toEqual(before.state);
    expect(b.lines).toEqual(before.lines);
    expect(b.migrated).toEqual([]);
  });

  it('sans sauvegarde, hydrate ne fait rien', async () => {
    expect(await useLifeStore().hydrate()).toBe(false);
  });

  it('une sauvegarde corrompue est ignorée et supprimée (le jeu ne reste pas bloqué)', async () => {
    repo.data.set(LIFE_SAVE_KEY, '{pas du json');
    const life = useLifeStore();
    expect(await life.hydrate()).toBe(false);
    expect(life.error).toMatch(/sauvegarde ignorée/);
    expect(repo.data.has(LIFE_SAVE_KEY)).toBe(false);
  });

  it('quitter la vie (reset) efface la sauvegarde', async () => {
    const life = useLifeStore();
    await life.start('bye');
    await life.reset();
    expect(repo.data.has(LIFE_SAVE_KEY)).toBe(false);
  });
});
