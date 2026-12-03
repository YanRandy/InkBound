import demo from 'virtual:inkbound/pack/demo-bamboo-village';
import type { LoadedPack } from './pack-source';

/**
 * Pack en cours de jeu. Même forme que le module virtuel du pack livré : les vues lisent
 * `active.pack`, `active.i18n`, `active.portraits`. `main.ts` le remplace par la version publiée
 * (ou celle du cache) AVANT de monter l'app ; ensuite il ne change plus pendant la session.
 * Les illustrations restent celles de l'app tant que le serveur n'héberge pas d'images.
 */
export const active: {
  pack: typeof demo.pack;
  i18n: typeof demo.i18n;
  portraits: typeof demo.portraits;
  portraitStages: typeof demo.portraitStages;
  source: LoadedPack['source'];
} = { ...demo, source: 'bundled' };

export const bundled = { pack: demo.pack, i18n: demo.i18n };

export function setActivePack(p: LoadedPack): void {
  active.pack = p.pack;
  active.i18n = p.i18n;
  active.source = p.source;
}
