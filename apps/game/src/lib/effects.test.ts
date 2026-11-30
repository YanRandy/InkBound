import { describe, expect, it } from 'vitest';
import { loadPackDir } from '@inkbound/pack-tools';
import { resolve } from 'node:path';
import { describeEffects } from './effects';
import { ageBand, protagonistVariant, seedHash } from './portraits';

const pack = loadPackDir(resolve(process.cwd(), '../../content/demo-bamboo-village')).pack;

describe('describeEffects', () => {
  it('additionne les stats, garde la couleur de la stat et ignore les drapeaux cachés', () => {
    const chips = describeEffects(
      [
        { type: 'stat_add', stat: 'body', amount: 2 },
        { type: 'stat_add', stat: 'body', amount: 1 },
        { type: 'set_flag', flag: 'no_master', value: true },
        { type: 'set_flag', flag: 'disciple', value: true },
        { type: 'roll_table', table: 'talent', into: 'talent' },
      ],
      pack,
    );
    expect(chips).toEqual([
      { kind: 'stat', labelKey: 'demo.stat.body', raw: 'body', amount: 3, statIndex: 0 },
      { kind: 'flag', labelKey: 'demo.flag.disciple' },
      { kind: 'roll', labelKey: null, raw: 'talent' },
    ]);
  });

  it('décrit chaque choix du pack de démo sans erreur', () => {
    for (const ev of pack.events)
      for (const c of ev.choices) expect(() => describeEffects(c.effects, pack)).not.toThrow();
  });
});

describe('portraits du protagoniste', () => {
  it('la même graine donne la même variante', () => {
    expect(protagonistVariant('demo42')).toBe(protagonistVariant('demo42'));
    expect(seedHash('a')).not.toBe(seedHash('b'));
  });
  it('choisit la tranche d’âge', () => {
    expect([0, 10, 11, 21, 22, 49, 50, 90].map(ageBand)).toEqual([7, 7, 15, 15, 30, 30, 66, 66]);
  });
});
