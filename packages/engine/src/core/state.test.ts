import { describe, expect, it } from 'vitest';
import {
  ENGINE_VERSION,
  SaveVersionError,
  canonicalJson,
  createGameState,
  deserializeState,
  loadSave,
  serializeState,
  stateHash,
} from './state.js';

const base = () =>
  createGameState({
    pack: { slug: 'demo_bamboo', version: '0.1.0' },
    mode: 'life',
    seed: 'abc',
    stats: { body: 10 },
    currencies: { coin: 5 },
  });

describe('GameState', () => {
  it('crée un état initial propre', () => {
    const s = base();
    expect(s.turn).toBe(0);
    expect(s.engineVersion).toBe(ENGINE_VERSION);
    expect(s.stats).toEqual({ body: 10 });
    expect(s.currentEvent).toBeNull();
    expect(s.ended).toBeNull();
    expect(s.rng).toHaveLength(4);
  });

  it('même paramètres → même hash ; graine différente → hash différent', () => {
    expect(stateHash(base())).toBe(stateHash(base()));
    const other = createGameState({
      pack: { slug: 'demo_bamboo', version: '0.1.0' },
      mode: 'life',
      seed: 'xyz',
    });
    expect(stateHash(other)).not.toBe(stateHash(base()));
  });

  it("canonicalJson ne dépend pas de l'ordre des clés", () => {
    expect(canonicalJson({ b: 1, a: { d: 2, c: 3 } })).toBe(
      canonicalJson({ a: { c: 3, d: 2 }, b: 1 }),
    );
  });

  it('aller-retour sérialisation → état identique', () => {
    const s = base();
    const back = deserializeState(serializeState(s));
    expect(stateHash(back)).toBe(stateHash(s));
  });

  it('les nouvelles sauvegardes sont au format actuel, sans migration', () => {
    const { state, migrated } = loadSave(serializeState(base()));
    expect(state.saveFormat).toBe(1);
    expect(migrated).toEqual([]);
  });

  it('une sauvegarde v0.0 (sans saveFormat) est migrée automatiquement', () => {
    const old: Record<string, unknown> = { ...base(), engineVersion: '0.0.0' };
    delete old.saveFormat;
    const { state, migrated } = loadSave(JSON.stringify(old));
    expect(state.saveFormat).toBe(1);
    expect(migrated).toHaveLength(1);
    expect(state.stats).toEqual({ body: 10 });
  });

  it('refuse une sauvegarde plus récente que le moteur', () => {
    const json = serializeState({ ...base(), saveFormat: 99 });
    expect(() => deserializeState(json)).toThrow(/plus récente/);
  });

  it('refuse une sauvegarde illisible ou incomplète', () => {
    expect(() => deserializeState('pas du json')).toThrow(SaveVersionError);
    expect(() => deserializeState('[]')).toThrow(SaveVersionError);
    expect(() => deserializeState('{"saveFormat":1}')).toThrow(/incomplète/);
  });
});
