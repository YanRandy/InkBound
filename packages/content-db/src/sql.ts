import type { PackRows } from './rows.js';

const lit = (v: unknown): string =>
  v === null || v === undefined
    ? 'null'
    : typeof v === 'number'
      ? String(v)
      : `'${(typeof v === 'string' ? v : JSON.stringify(v)).replace(/'/g, "''")}'`;

/**
 * SQL qui crée un pack et une version **publiée** à partir de ses lignes (seed local).
 * La version est insérée en brouillon, remplie, puis publiée avec son pack compilé,
 * car les triggers refusent toute écriture dans une version figée.
 */
export function rowsToSql(
  slug: string,
  rows: PackRows,
  compiled: unknown,
  versionId: string,
): string {
  const v = `'${versionId}'`;
  const out: string[] = [];
  out.push(
    `insert into content.packs (slug, book) values (${lit(slug)}, ${lit(rows.meta.book)}) on conflict (slug) do nothing;`,
  );
  out.push(
    `insert into content.pack_versions (id, pack_id, semver, meta) select ${v}, id, ${lit(rows.meta.version)}, ${lit(rows.meta)}::jsonb from content.packs where slug = ${lit(slug)};`,
  );
  const ins = (table: string, cols: string[], values: unknown[][]): void => {
    if (values.length === 0) return;
    out.push(
      `insert into content.${table} (pack_version_id, ${cols.join(', ')}) values\n` +
        values
          .map(
            (r) =>
              `  (${v}, ${r.map((x, i) => (cols[i] === 'data' ? `${lit(x)}::jsonb` : lit(x))).join(', ')})`,
          )
          .join(',\n') +
        ';',
    );
  };
  ins(
    'power_tiers',
    ['key', 'ord', 'star', 'data'],
    rows.power_tiers.map((r) => [r.key, r.ord, r.star, r.data]),
  );
  ins(
    'stat_defs',
    ['key', 'ord', 'data'],
    rows.stat_defs.map((r) => [r.key, r.ord, r.data]),
  );
  ins(
    'currency_defs',
    ['key', 'role', 'ord', 'data'],
    rows.currency_defs.map((r) => [r.key, r.role, r.ord, r.data]),
  );
  ins(
    'flag_defs',
    ['key', 'ord', 'data'],
    rows.flag_defs.map((r) => [r.key, r.ord, r.data]),
  );
  ins(
    'characters',
    ['key', 'category', 'ord', 'data'],
    rows.characters.map((r) => [r.key, r.category, r.ord, r.data]),
  );
  ins(
    'character_variants',
    ['character_key', 'key', 'base_star', 'max_star', 'ord', 'data'],
    rows.character_variants.map((r) => [
      r.character_key,
      r.key,
      r.base_star,
      r.max_star,
      r.ord,
      r.data,
    ]),
  );
  ins(
    'artifacts',
    ['key', 'star', 'ord', 'data'],
    rows.artifacts.map((r) => [r.key, r.star, r.ord, r.data]),
  );
  ins(
    'skills',
    ['key', 'kind', 'ord', 'data'],
    rows.skills.map((r) => [r.key, r.kind, r.ord, r.data]),
  );
  ins(
    'items',
    ['kind', 'key', 'ord', 'data'],
    rows.items.map((r) => [r.kind, r.key, r.ord, r.data]),
  );
  ins(
    'texts',
    ['locale', 'key', 'text'],
    rows.texts.map((r) => [r.locale, r.key, r.text]),
  );
  out.push(
    `update content.pack_versions set status = 'published', compiled = ${lit(compiled)}::jsonb, published_at = now(), notes = 'Import du pack YAML' where id = ${v};`,
  );
  return out.join('\n');
}
