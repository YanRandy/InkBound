import { describe, expect, it } from 'vitest';
import {
  MIGRATIONS,
  SAVE_FORMAT,
  SaveMigrationError,
  migrateSave,
  saveFormatOf,
  type Migration,
} from './migrations.js';

const chain: Migration[] = [
  { from: 0, description: '0→1', up: (s) => ({ ...s, saveFormat: 1 }) },
  {
    from: 1,
    description: '1→2 : renomme gold en coin',
    up: ({ gold, ...rest }) => ({ ...rest, coin: gold, saveFormat: 2 }),
  },
  { from: 2, description: '2→3', up: (s) => ({ ...s, saveFormat: 3, divergence: 0 }) },
];

describe('migrations de sauvegarde', () => {
  it('la liste officielle couvre tous les formats jusqu’au format actuel', () => {
    for (let f = 0; f < SAVE_FORMAT; f++) expect(MIGRATIONS.some((m) => m.from === f)).toBe(true);
  });

  it('applique toute la chaîne dans l’ordre, sans perdre de données', () => {
    const { save, applied } = migrateSave({ gold: 12 }, chain, 3);
    expect(save).toEqual({ coin: 12, saveFormat: 3, divergence: 0 });
    expect(applied).toEqual(['0→1', '1→2 : renomme gold en coin', '2→3']);
  });

  it('reprend au milieu de la chaîne', () => {
    const { applied } = migrateSave({ saveFormat: 2 }, chain, 3);
    expect(applied).toEqual(['2→3']);
  });

  it('erreurs : format futur, migration manquante, migration qui ment sur son format', () => {
    expect(() => migrateSave({ saveFormat: 4 }, chain, 3)).toThrow(SaveMigrationError);
    expect(() => migrateSave({ saveFormat: 1 }, [chain[0]!], 3)).toThrow(/aucune migration/);
    const liar: Migration[] = [{ from: 0, description: 'x', up: (s) => ({ ...s, saveFormat: 5 }) }];
    expect(() => migrateSave({}, liar, 1)).toThrow(/a produit le format 5/);
  });

  it('saveFormat invalide → erreur', () => {
    expect(() => saveFormatOf({ saveFormat: 'un' })).toThrow(SaveMigrationError);
    expect(() => saveFormatOf({ saveFormat: -1 })).toThrow(SaveMigrationError);
    expect(saveFormatOf({})).toBe(0);
  });
});
