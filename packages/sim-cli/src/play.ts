import {
  availableChoices,
  compilePack,
  createGameState,
  step,
  type GameModeId,
  type GameState,
} from '@inkbound/engine';
import { t, type LoadedPack } from '@inkbound/pack-tools';

/** Entrées/sorties injectées : le vrai terminal en prod, un script en test. */
export interface PlayIO {
  print(line: string): void;
  ask(prompt: string): Promise<string>;
}

export interface PlayOptions {
  readonly mode: GameModeId;
  readonly seed: string | number;
  readonly locale?: string;
}

function statsLine(
  s: GameState,
  label: (k: string) => string,
  statKeys: readonly string[],
): string {
  return statKeys.map((k) => `${label(k)} ${s.stats[k] ?? 0}`).join(' · ');
}

/** Partie interactive dans le terminal. Renvoie l'état final. */
export async function play(loaded: LoadedPack, io: PlayIO, o: PlayOptions): Promise<GameState> {
  const cp = compilePack(loaded.pack);
  const dict = loaded.i18n[o.locale ?? loaded.pack.meta.defaultLocale] ?? {};
  const tr = (k: string) => t(dict, k);
  const statLabel = new Map(loaded.pack.stats.map((s) => [s.key, tr(s.label)]));
  const statKeys = loaded.pack.stats.map((s) => s.key);
  const meta = loaded.pack.meta;

  let s = createGameState({
    pack: { slug: meta.slug, version: meta.version },
    mode: o.mode,
    seed: o.seed,
  });
  io.print(`=== ${meta.slug} v${meta.version} · mode ${o.mode} · graine « ${s.seed} » ===`);
  io.print('(tape le numéro du choix, ou « q » pour quitter)');

  while (!s.ended) {
    if (!s.currentEvent) {
      const d = step(s, { type: 'draw' }, cp);
      s = d.currentEvent ? d : step(d, { type: 'advance' }, cp);
      continue;
    }
    const ev = cp.events.get(s.currentEvent)!;
    const choices = availableChoices(s, cp);
    io.print('');
    io.print(`— Tour ${s.turn} — ${statsLine(s, (k) => statLabel.get(k) ?? k, statKeys)}`);
    io.print(tr(ev.def.text));
    choices.forEach((c, i) => io.print(`  ${i + 1}. ${tr(c.def.text)}`));

    let picked: number | null = null;
    while (picked === null) {
      const answer = (await io.ask('> ')).trim().toLowerCase();
      if (answer === 'q') {
        io.print('Partie interrompue.');
        return s;
      }
      const n = Number(answer);
      if (Number.isInteger(n) && n >= 1 && n <= choices.length) picked = n - 1;
      else io.print(`Choix invalide : entre 1 et ${choices.length}.`);
    }
    s = step(s, { type: 'choose', choice: choices[picked]!.def.id }, cp);
  }

  io.print('');
  io.print(`=== Fin : ${s.ended.reason} au tour ${s.ended.turn} ===`);
  io.print(statsLine(s, (k) => statLabel.get(k) ?? k, statKeys));
  const flags = Object.keys(s.flags).filter((f) => s.flags[f]);
  if (flags.length) io.print(`Drapeaux : ${flags.join(', ')}`);
  io.print(`Événements vécus : ${s.log.length}`);
  return s;
}
