import type { Effect, RollTable } from '@inkbound/content-schema';
import { describe, expect, it } from 'vitest';
import { compileExpr } from '../dsl/index.js';
import { STATE_FUNCTION_NAMES, stateContext } from './context.js';
import { EffectError, applyEffects } from './effects.js';
import { createGameState, stateHash } from './state.js';

const tables = new Map<string, RollTable>([
  [
    'aptitude',
    {
      key: 'aptitude',
      entries: [
        { value: 'A', weight: 1 },
        { value: 'B', weight: 2 },
        { value: 'C', weight: 4 },
        { value: 'D', weight: 3 },
      ],
    },
  ],
]);
const env = { tables };

const fresh = (seed = 's') =>
  createGameState({
    pack: { slug: 'demo', version: '0.1.0' },
    mode: 'story_interactive',
    seed,
    stats: { soul: 10 },
    currencies: { coin: 5 },
  });

describe('applyEffects', () => {
  it('drapeaux, stats, objets, monnaies, relations', () => {
    const effects: Effect[] = [
      { type: 'set_flag', flag: 'awakened', value: true },
      { type: 'stat_add', stat: 'soul', amount: 15 },
      { type: 'stat_add', stat: 'body', amount: 3 },
      { type: 'give', item: 'liquor_worm', amount: 1 },
      { type: 'currency_add', currency: 'coin', amount: -5 },
      { type: 'relation_add', target: 'rival', amount: -10 },
    ];
    const { state } = applyEffects(fresh(), effects, env);
    expect(state.flags.awakened).toBe(true);
    expect(state.stats).toEqual({ soul: 25, body: 3 });
    expect(state.items.liquor_worm).toBe(1);
    expect(state.currencies.coin).toBe(0);
    expect(state.relations.rival).toBe(-10);
  });

  it("ne modifie jamais l'état d'origine (pureté)", () => {
    const s = fresh();
    const before = stateHash(s);
    applyEffects(s, [{ type: 'stat_add', stat: 'soul', amount: 99 }], env);
    expect(stateHash(s)).toBe(before);
  });

  it('une stat ne descend pas sous 0', () => {
    const { state } = applyEffects(fresh(), [{ type: 'stat_add', stat: 'soul', amount: -50 }], env);
    expect(state.stats.soul).toBe(0);
  });

  it('solde ou objet insuffisant → erreur explicite', () => {
    expect(() =>
      applyEffects(fresh(), [{ type: 'currency_add', currency: 'coin', amount: -6 }], env),
    ).toThrow(EffectError);
    expect(() => applyEffects(fresh(), [{ type: 'give', item: 'gu', amount: -1 }], env)).toThrow(
      EffectError,
    );
  });

  it('la divergence reste entre 0 et 100', () => {
    let { state } = applyEffects(
      fresh(),
      [
        { type: 'divergence', amount: 80 },
        { type: 'divergence', amount: 50 },
      ],
      env,
    );
    expect(state.divergence).toBe(100);
    ({ state } = applyEffects(
      state,
      [
        { type: 'divergence', amount: -100 },
        { type: 'divergence', amount: -1 },
      ],
      env,
    ));
    expect(state.divergence).toBe(0);
  });

  it('roll_table est déterministe et fait avancer le RNG', () => {
    const fx: Effect[] = [{ type: 'roll_table', table: 'aptitude', into: 'aptitude' }];
    const a = applyEffects(fresh('x'), fx, env).state;
    const b = applyEffects(fresh('x'), fx, env).state;
    expect(a.vars.aptitude).toBe(b.vars.aptitude);
    expect(['A', 'B', 'C', 'D']).toContain(a.vars.aptitude);
    expect(a.rng).not.toEqual(fresh('x').rng);
  });

  it('roll_table respecte les poids (≈ 40 % de C)', () => {
    let c = 0;
    const n = 4000;
    for (let i = 0; i < n; i++) {
      const s = applyEffects(
        fresh(`seed-${i}`),
        [{ type: 'roll_table', table: 'aptitude', into: 'apt' }],
        env,
      ).state;
      if (s.vars.apt === 'C') c++;
    }
    expect(Math.abs(c / n - 0.4)).toBeLessThan(0.03);
  });

  it('table inconnue → erreur', () => {
    expect(() =>
      applyEffects(fresh(), [{ type: 'roll_table', table: 'nope', into: 'x' }], env),
    ).toThrow(EffectError);
  });

  it('goto renvoie le prochain événement ; end termine la partie et ignore la suite', () => {
    const g = applyEffects(fresh(), [{ type: 'goto', event: 'demo.next' }], env);
    expect(g.goto).toBe('demo.next');

    const e = applyEffects(
      fresh(),
      [
        { type: 'end', reason: 'death' },
        { type: 'stat_add', stat: 'soul', amount: 100 },
      ],
      env,
    );
    expect(e.state.ended).toEqual({ reason: 'death', turn: 0 });
    expect(e.state.stats.soul).toBe(10);
    expect(e.goto).toBeNull();
  });
});

describe('stateContext (lien DSL ↔ état)', () => {
  const s = applyEffects(
    fresh(),
    [
      { type: 'set_flag', flag: 'awakened', value: true },
      { type: 'give', item: 'liquor_worm', amount: 2 },
      { type: 'roll_table', table: 'aptitude', into: 'aptitude' },
    ],
    env,
  ).state;
  const test = (src: string) =>
    compileExpr(src, { contextFns: STATE_FUNCTION_NAMES }).test(stateContext(s));

  it.each([
    ['stat.soul == 10', true],
    ['stat.body == 0', true],
    ['flag.awakened && !flag.exiled', true],
    ['cur.coin == 5', true],
    ['item.liquor_worm == 2', true],
    ["has('liquor_worm') && !has('spring_autumn_cicada')", true],
    ["mode == 'story_interactive' && turn == 0 && divergence == 0", true],
    ["aptitude in ['A', 'B', 'C', 'D']", true],
    ['var.aptitude == aptitude', true],
    ["seen('demo.never')", false],
  ] as const)('%s → %s', (src, expected) => {
    expect(test(src)).toBe(expected);
  });
});
