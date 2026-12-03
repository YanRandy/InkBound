import type { PackRows } from '@inkbound/content-db';

/** Tables éditables d'une version (les noms des tables content.*). */
export type RowTable = Exclude<keyof PackRows, 'meta'>;

export interface VersionInfo {
  id: string;
  semver: string;
  status: 'draft' | 'published' | 'archived';
  notes: string;
  publishedAt: string | null;
  updatedAt: string;
}
export interface PackInfo {
  slug: string;
  book: string | null;
  versions: VersionInfo[];
}

/** Clé d'une ligne dans sa table (items et texts ont des clés composées). */
export function rowKey(table: RowTable, row: Record<string, unknown>): Record<string, unknown> {
  if (table === 'items') return { kind: row.kind, key: row.key };
  if (table === 'texts') return { locale: row.locale, key: row.key };
  return { key: row.key };
}

/**
 * Accès au contenu. Deux implémentations : Supabase (supabase-repo.ts) et la démo en mémoire
 * (memory-repo.ts) quand l'admin tourne sans serveur.
 */
export interface ContentRepo {
  readonly mode: 'supabase' | 'demo';
  listPacks(): Promise<PackInfo[]>;
  loadRows(versionId: string): Promise<PackRows>;
  createDraft(slug: string): Promise<string>;
  /** Crée ou remplace une ligne (la clé est lue dans la ligne). */
  upsert(versionId: string, table: RowTable, row: Record<string, unknown>): Promise<void>;
  /** Supprime une ligne ; `oldKey` sert quand la clé elle-même a changé. */
  remove(versionId: string, table: RowTable, key: Record<string, unknown>): Promise<void>;
  updateMeta(versionId: string, meta: PackRows['meta']): Promise<void>;
  publish(versionId: string, semver: string, compiled: unknown, notes: string): Promise<void>;
}
