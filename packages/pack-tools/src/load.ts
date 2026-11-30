import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { parsePack, type ContentPack } from '@inkbound/content-schema';

/** Dictionnaires de traduction : { fr: { 'demo.stat.body': 'Corps', … }, en: { … } }. */
export type I18nDicts = Record<string, Record<string, string>>;

export interface LoadedPack {
  readonly pack: ContentPack;
  readonly i18n: I18nDicts;
  readonly dir: string;
}

export class PackLoadError extends Error {
  override name = 'PackLoadError';
}

const readYaml = (file: string): unknown => {
  try {
    return parseYaml(readFileSync(file, 'utf8'));
  } catch (e) {
    throw new PackLoadError(`${file} : YAML invalide — ${(e as Error).message}`);
  }
};

/**
 * Fusionne plusieurs fichiers YAML d'un pack : les listes sont concaténées
 * (personnages, événements…), les objets sont fusionnés (meta, power).
 */
function mergeInto(target: Record<string, unknown>, src: unknown, file: string): void {
  if (src === null || src === undefined) return;
  if (typeof src !== 'object' || Array.isArray(src)) {
    throw new PackLoadError(`${file} : la racine doit être un objet`);
  }
  for (const [k, v] of Object.entries(src)) {
    const cur = target[k];
    if (Array.isArray(cur) && Array.isArray(v)) target[k] = [...cur, ...v];
    else if (cur && typeof cur === 'object' && v && typeof v === 'object' && !Array.isArray(v)) {
      target[k] = { ...(cur as object), ...v };
    } else if (cur !== undefined) {
      throw new PackLoadError(`${file} : la clé « ${k} » est déjà définie dans un autre fichier`);
    } else target[k] = v;
  }
}

/**
 * Charge un dossier de pack :
 *   <dir>/*.yaml        → contenu (fusionné puis validé par zod)
 *   <dir>/i18n/<lang>.yaml → textes
 */
export function loadPackDir(dir: string): LoadedPack {
  if (!existsSync(dir)) throw new PackLoadError(`dossier introuvable : ${dir}`);
  const raw: Record<string, unknown> = {};
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.yaml') || f.endsWith('.yml'))
    .sort();
  if (files.length === 0) throw new PackLoadError(`aucun fichier YAML dans ${dir}`);
  for (const f of files) mergeInto(raw, readYaml(join(dir, f)), f);

  const i18n: I18nDicts = {};
  const i18nDir = join(dir, 'i18n');
  if (existsSync(i18nDir)) {
    for (const f of readdirSync(i18nDir).filter((x) => /\.ya?ml$/.test(x))) {
      const dict = readYaml(join(i18nDir, f));
      if (!dict || typeof dict !== 'object')
        throw new PackLoadError(`i18n/${f} : dictionnaire attendu`);
      i18n[basename(f).replace(/\.ya?ml$/, '')] = Object.fromEntries(
        Object.entries(dict as Record<string, unknown>).map(([k, v]) => [k, String(v)]),
      );
    }
  }

  let pack: ContentPack;
  try {
    pack = parsePack(raw);
  } catch (e) {
    throw new PackLoadError(`${dir}\n${(e as Error).message}`);
  }
  return { pack, i18n, dir };
}
