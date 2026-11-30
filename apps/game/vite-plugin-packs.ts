import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { loadPackDir } from '@inkbound/pack-tools';

const PREFIX = 'virtual:inkbound/pack/';
const RESOLVED = '\0' + PREFIX;

/**
 * Rend les content packs importables dans le navigateur :
 *   import demo from 'virtual:inkbound/pack/demo-bamboo-village';
 * Le YAML est lu et VALIDÉ au build (une erreur de pack casse le build, pas le jeu),
 * puis servi en JSON. Les fichiers YAML sont surveillés : les modifier recharge la page.
 */
export function inkboundPacks(contentDir: string): Plugin {
  const root = resolve(contentDir);
  return {
    name: 'inkbound-packs',
    resolveId(id) {
      return id.startsWith(PREFIX) ? '\0' + id : null;
    },
    load(id) {
      if (!id.startsWith(RESOLVED)) return null;
      const dir = join(root, id.slice(RESOLVED.length));
      const loaded = loadPackDir(dir);
      const watch = (d: string): void => {
        for (const e of readdirSync(d, { withFileTypes: true })) {
          const p = join(d, e.name);
          if (e.isDirectory()) watch(p);
          else if (/\.ya?ml$/.test(e.name)) this.addWatchFile(p);
        }
      };
      watch(dir);
      // Portraits : art/characters/<clé>.webp (image de base) et <clé>@<étape>.webp|png
      // (étapes d'évolution : `@lv2` = après la 2e amélioration, `@20` = à partir de 20 ans).
      const imports: string[] = [];
      const portraits: string[] = [];
      const stages: Record<string, string[]> = {};
      const artDir = join(dir, 'art', 'characters');
      const files = existsSync(artDir) ? readdirSync(artDir) : [];
      let n = 0;
      const add = (file: string): string => {
        const full = join(artDir, file);
        this.addWatchFile(full);
        imports.push(`import p${n} from ${JSON.stringify(full)};`);
        return `p${n++}`;
      };
      loaded.pack.characters.forEach((c) => {
        const base = files.find((f) => f === `${c.key}.webp` || f === `${c.key}.png`);
        if (base) portraits.push(`${JSON.stringify(c.key)}: ${add(base)}`);
        const re = new RegExp(
          `^${c.key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}@(lv\\d+|\\d+)\\.(webp|png)$`,
        );
        for (const f of files) {
          const m = re.exec(f);
          if (m) (stages[c.key] ??= []).push(`{ stage: ${JSON.stringify(m[1])}, url: ${add(f)} }`);
        }
      });
      const stageCode = Object.entries(stages)
        .map(([k, v]) => `${JSON.stringify(k)}: [${v.join(', ')}]`)
        .join(', ');
      return `${imports.join('\n')}
export default { ...${JSON.stringify({ pack: loaded.pack, i18n: loaded.i18n })}, portraits: { ${portraits.join(', ')} }, portraitStages: { ${stageCode} } };`;
    },
  };
}
