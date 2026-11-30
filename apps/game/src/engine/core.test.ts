import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadPackDir } from '@inkbound/pack-tools';
import { EngineCore } from './core';

// Vitest est lancé depuis apps/game
const DEMO = resolve(process.cwd(), '../../content/demo-bamboo-village');
const core = new EngineCore(loadPackDir(DEMO).pack);

describe('EngineCore (façade du moteur pour l’app)', () => {
  it('décrit le pack', () => {
    const info = core.info();
    expect(info.slug).toBe('demo_bamboo');
    expect(info.stats.map((s) => s.key)).toEqual(['body', 'mind', 'spirit', 'luck', 'craft']);
  });

  it('une nouvelle vie s’ouvre directement sur la naissance, avec ses choix', () => {
    const v = core.newGame('life', 'abc');
    expect(v.event?.key).toBe('demo.ev.birth');
    expect(v.event?.text).toBe('demo.ev.birth.text');
    expect(v.choices.map((c) => c.id)).toEqual(['cry', 'sleep']);
    expect(v.ended).toBeNull();
  });

  it('choisir avance jusqu’à l’événement suivant', () => {
    const v = core.choose(core.newGame('life', 'abc').state, 'cry');
    expect(v.state.turn).toBeGreaterThanOrEqual(1);
    expect(v.event).not.toBeNull();
    expect(v.state.log).toHaveLength(1);
  });

  it('jouer jusqu’au bout donne une fin, sans événement ni choix', () => {
    let v = core.newGame('life', 'end');
    for (let i = 0; i < 500 && !v.ended; i++) v = core.choose(v.state, v.choices[0]!.id);
    expect(v.ended?.reason).toBe('old_age');
    expect(v.event).toBeNull();
    expect(v.choices).toEqual([]);
  });

  it('sauvegarde puis recharge au même point', () => {
    const v = core.choose(core.newGame('life', 'save').state, 'sleep');
    const { view, migrated } = core.load(core.save(v.state));
    expect(view.state).toEqual(v.state);
    expect(view.event?.key).toBe(v.event?.key);
    expect(migrated).toEqual([]);
  });

  it('refuse la sauvegarde d’un autre pack', () => {
    const v = core.newGame('life', 'x');
    const json = core.save({ ...v.state, pack: { slug: 'autre', version: '1.0.0' } });
    expect(() => core.load(json)).toThrow(/autre/);
  });

  it('les vues sont clonables (structuredClone), donc transmissibles par le Web Worker', () => {
    const v = core.newGame('life', 'clone');
    expect(structuredClone(v)).toEqual(v);
  });
});
