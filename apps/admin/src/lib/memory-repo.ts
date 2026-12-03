import { bumpSemver, compareSemver, type PackRows } from '@inkbound/content-db';
import { rowKey, type ContentRepo, type PackInfo, type RowTable, type VersionInfo } from './repo';

interface Stored {
  slug: string;
  book: string | null;
  info: VersionInfo;
  rows: PackRows;
  compiled: unknown;
}

const clone = <T>(v: T): T => structuredClone(v);
const sameKey = (a: Record<string, unknown>, b: Record<string, unknown>) =>
  Object.entries(b).every(([k, v]) => a[k] === v);

/**
 * Contenu en mémoire, mêmes règles que la base (un brouillon par pack, version publiée figée,
 * SemVer croissante). Sert au mode démo et aux tests ; rien n'est enregistré.
 */
export function memoryRepo(
  seed: { slug: string; book: string | null; rows: PackRows }[],
): ContentRepo {
  let n = 0;
  const versions: Stored[] = seed.map((s) => ({
    slug: s.slug,
    book: s.book,
    rows: clone(s.rows),
    compiled: null,
    info: {
      id: `v${++n}`,
      semver: s.rows.meta.version,
      status: 'published',
      notes: 'Import du pack YAML',
      publishedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  }));

  const get = (id: string): Stored => {
    const v = versions.find((x) => x.info.id === id);
    if (!v) throw new Error(`version inconnue : ${id}`);
    return v;
  };
  const draft = (id: string): Stored => {
    const v = get(id);
    if (v.info.status !== 'draft')
      throw new Error('version figée : crée un brouillon pour la modifier');
    v.info.updatedAt = new Date().toISOString();
    return v;
  };

  return {
    mode: 'demo',
    async listPacks() {
      const packs = new Map<string, PackInfo>();
      for (const v of versions) {
        const p = packs.get(v.slug) ?? { slug: v.slug, book: v.book, versions: [] };
        p.versions.push(clone(v.info));
        packs.set(v.slug, p);
      }
      for (const p of packs.values()) p.versions.sort((a, b) => compareSemver(b.semver, a.semver));
      return [...packs.values()];
    },
    async loadRows(id) {
      return clone(get(id).rows);
    },
    async createDraft(slug) {
      if (versions.some((v) => v.slug === slug && v.info.status === 'draft'))
        throw new Error('un brouillon existe déjà');
      const last = versions
        .filter((v) => v.slug === slug && v.info.status === 'published')
        .sort((a, b) => compareSemver(b.info.semver, a.info.semver))[0];
      if (!last) throw new Error('aucune version publiée à copier');
      const semver = bumpSemver(last.info.semver, 'patch');
      const rows = clone(last.rows);
      rows.meta = { ...rows.meta, version: semver };
      const info: VersionInfo = {
        id: `v${++n}`,
        semver,
        status: 'draft',
        notes: '',
        publishedAt: null,
        updatedAt: new Date().toISOString(),
      };
      versions.push({ slug, book: last.book, rows, compiled: null, info });
      return info.id;
    },
    async upsert(id, table, row) {
      const v = draft(id);
      const list = v.rows[table] as unknown as Record<string, unknown>[];
      const i = list.findIndex((r) => sameKey(r, rowKey(table, row)));
      if (i >= 0) list[i] = clone(row);
      else list.push(clone(row));
    },
    async remove(id, table, key) {
      const v = draft(id);
      (v.rows as unknown as Record<RowTable, Record<string, unknown>[]>)[table] = (
        v.rows[table] as unknown as Record<string, unknown>[]
      ).filter((r) => !sameKey(r, key));
      if (table === 'characters')
        v.rows.character_variants = v.rows.character_variants.filter(
          (x) => x.character_key !== key.key,
        );
    },
    async updateMeta(id, meta) {
      draft(id).rows.meta = clone(meta);
    },
    async publish(id, semver, compiled, notes) {
      const v = draft(id);
      const prev = versions.filter((x) => x.slug === v.slug && x.info.status !== 'draft');
      if (prev.some((p) => compareSemver(semver, p.info.semver) <= 0))
        throw new Error(`la version ${semver} doit dépasser la dernière publiée`);
      for (const p of prev) if (p.info.status === 'published') p.info.status = 'archived';
      v.info = {
        ...v.info,
        semver,
        status: 'published',
        notes,
        publishedAt: new Date().toISOString(),
      };
      v.rows.meta = { ...v.rows.meta, version: semver };
      v.compiled = clone(compiled);
    },
  };
}
