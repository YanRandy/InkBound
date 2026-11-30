import { resolve } from 'node:path';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { loadPackDir } from '@inkbound/pack-tools';
import { EngineCore } from '../engine/core';
import { provideLifeEngine, useLifeStore } from './life';

const core = new EngineCore(
  loadPackDir(resolve(process.cwd(), '../../content/demo-bamboo-village')).pack,
);

describe('store de la Vie libre', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    provideLifeEngine(() => core);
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
    life.reset();
    expect(life.view).toBeNull();
  });
});
