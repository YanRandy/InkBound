import { readdirSync } from 'node:fs';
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
      return `export default ${JSON.stringify({ pack: loaded.pack, i18n: loaded.i18n })};`;
    },
  };
}
