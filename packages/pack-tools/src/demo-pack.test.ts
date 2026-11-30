import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  availableChoices,
  compilePack,
  createGameState,
  stateHash,
  step,
  type GameState,
} from '@inkbound/engine';
import { PackLoadError, checkI18n, loadPackDir, t } from './index.js';

const DEMO_DIR = resolve(import.meta.dirname, '../../../content/demo-bamboo-village');
const demo = loadPackDir(DEMO_DIR);
const cp = compilePack(demo.pack);

/** Bot : prend un choix disponible au hasard (selon une graine à part), joue jusqu'à la fin. */
function playLife(seed: number): GameState {
  let s = createGameState({
    pack: { slug: demo.pack.meta.slug, version: demo.pack.meta.version },
    mode: 'life',
    seed,
  });
  let pickSeed = seed * 7919 + 1;
  for (let guard = 0; guard < 1000 && !s.ended; guard++) {
    if (!s.currentEvent) {
      const d = step(s, { type: 'draw' }, cp);
      s = d.currentEvent ? d : step(d, { type: 'advance' }, cp);
      continue;
    }
    const choices = availableChoices(s, cp);
    pickSeed = (pickSeed * 48271) % 2147483647;
    const c = choices[pickSeed % choices.length];
    if (!c) throw new Error(`aucun choix disponible pour ${s.currentEvent} (tour ${s.turn})`);
    s = step(s, { type: 'choose', choice: c.def.id }, cp);
  }
  return s;
}

describe('Pack de démo « Le Village de Bambou »', () => {
  it('se charge et passe toutes les validations', () => {
    expect(demo.pack.meta.slug).toBe('demo_bamboo');
    expect(demo.pack.characters).toHaveLength(12);
    expect(demo.pack.events).toHaveLength(20);
    expect(demo.pack.characters.filter((c) => c.category === 'mc')).toHaveLength(1);
  });

  it('couvre toutes les catégories de personnages', () => {
    const cats = new Set(demo.pack.characters.map((c) => c.category));
    expect([...cats].sort()).toEqual([
      'antagonist',
      'beast',
      'fodder_unit',
      'main',
      'mc',
      'npc',
      'secondary',
    ]);
  });

  it.each(['fr', 'en'])('a toutes ses traductions %s, sans clé orpheline', (locale) => {
    const report = checkI18n(demo.pack, demo.i18n[locale] ?? {});
    expect(report.missing).toEqual([]);
    expect(report.unused).toEqual([]);
  });

  it('les libellés FR sont bien ceux attendus', () => {
    const fr = demo.i18n.fr;
    expect(fr).toBeDefined();
    expect(t(fr!, 'demo.stat.body')).toBe('Corps');
    expect(t(demo.i18n.en!, 'demo.stat.body')).toBe('Body');
    expect(t(fr!, 'demo.nope')).toBe('⟦demo.nope⟧');
  });

  it('300 vies jouées au hasard : aucune erreur, toutes se terminent par la vieillesse', () => {
    for (let i = 0; i < 300; i++) {
      const end = playLife(i);
      expect(end.ended?.reason).toBe('old_age');
      expect(end.turn).toBeGreaterThanOrEqual(60);
      expect(end.log[0]?.event).toBe('demo.ev.birth');
    }
  });

  it('les vies sont variées (familles, talents, éveils, disciples)', () => {
    const lives = Array.from({ length: 300 }, (_, i) => playLife(i));
    expect(new Set(lives.map((l) => l.vars.family)).size).toBe(5);
    expect(new Set(lives.map((l) => l.vars.talent)).size).toBe(4);
    expect(lives.some((l) => l.flags.awakened)).toBe(true);
    expect(lives.some((l) => l.flags.disciple)).toBe(true);
    expect(lives.some((l) => l.flags.hero)).toBe(true);
    expect(new Set(lives.map(stateHash)).size).toBe(300);
  });

  it('même graine → même vie', () => {
    expect(stateHash(playLife(1234))).toBe(stateHash(playLife(1234)));
  });
});

describe('loadPackDir — erreurs lisibles', () => {
  it('dossier absent', () => {
    expect(() => loadPackDir('/nulle/part')).toThrow(PackLoadError);
  });

  it('YAML invalide', () => {
    const dir = mkdtempSync(join(tmpdir(), 'pack-'));
    writeFileSync(join(dir, 'pack.yaml'), 'meta: [non fermé');
    expect(() => loadPackDir(dir)).toThrow(/YAML invalide/);
  });

  it('clé définie dans deux fichiers', () => {
    const dir = mkdtempSync(join(tmpdir(), 'pack-'));
    writeFileSync(join(dir, 'a.yaml'), 'power: 1');
    writeFileSync(join(dir, 'b.yaml'), 'power: 2');
    expect(() => loadPackDir(dir)).toThrow(/déjà définie/);
  });
});
