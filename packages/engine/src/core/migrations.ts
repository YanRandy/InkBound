/**
 * Migrations de sauvegarde.
 *
 * Chaque sauvegarde porte un `saveFormat` (entier). Quand la forme de GameState change
 * de façon incompatible, on incrémente SAVE_FORMAT et on ajoute UNE migration
 * `n → n+1` à la liste. Une vieille sauvegarde passe par toutes les migrations
 * nécessaires, dans l'ordre, puis est validée.
 *
 * Règle : une migration ne supprime jamais une donnée du joueur sans la convertir.
 */

export type RawSave = Record<string, unknown>;

export interface Migration {
  /** Format de départ ; la migration produit `from + 1`. */
  readonly from: number;
  readonly description: string;
  readonly up: (save: RawSave) => RawSave;
}

/** Format actuel des sauvegardes. */
export const SAVE_FORMAT = 1;

export const MIGRATIONS: readonly Migration[] = [
  {
    from: 0,
    description: 'v0.0 → v0.1 : ajout du champ saveFormat (les sauvegardes v0.0 n’en avaient pas)',
    up: (s) => ({ ...s, saveFormat: 1 }),
  },
];

export class SaveMigrationError extends Error {
  override name = 'SaveMigrationError';
}

/** Format d'une sauvegarde brute (0 si absent : sauvegardes d'avant les migrations). */
export function saveFormatOf(save: RawSave): number {
  const f = save.saveFormat;
  if (f === undefined) return 0;
  if (typeof f !== 'number' || !Number.isInteger(f) || f < 0) {
    throw new SaveMigrationError(`saveFormat invalide : ${JSON.stringify(f)}`);
  }
  return f;
}

/**
 * Amène une sauvegarde brute au format actuel.
 * Renvoie aussi la liste des migrations appliquées (journal, affichage « sauvegarde mise à jour »).
 */
export function migrateSave(
  save: RawSave,
  migrations: readonly Migration[] = MIGRATIONS,
  target: number = SAVE_FORMAT,
): { save: RawSave; applied: string[] } {
  let current = saveFormatOf(save);
  if (current > target) {
    throw new SaveMigrationError(
      `sauvegarde au format ${current}, plus récente que ce moteur (format ${target}) : mets le jeu à jour`,
    );
  }
  let s = save;
  const applied: string[] = [];
  while (current < target) {
    const m = migrations.find((x) => x.from === current);
    if (!m) throw new SaveMigrationError(`aucune migration depuis le format ${current}`);
    s = m.up(s);
    const next = saveFormatOf(s);
    if (next !== current + 1) {
      throw new SaveMigrationError(
        `la migration ${current} → ${current + 1} a produit le format ${next}`,
      );
    }
    applied.push(m.description);
    current = next;
  }
  return { save: s, applied };
}
