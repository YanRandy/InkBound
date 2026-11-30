import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import type { GameModeId } from '@inkbound/engine';
import { loadPackDir } from '@inkbound/pack-tools';
import { play, type PlayIO } from './play.js';
import { runAuto, type AutoReport } from './runner.js';

const ALIASES: Record<string, string> = { demo: 'demo-bamboo-village' };
const MODES: readonly GameModeId[] = ['life', 'story_basic', 'story_interactive', 'career'];

export const HELP = `inkbound-sim — jouer et simuler des parties dans le terminal

Usage :
  pnpm sim play [--pack demo] [--mode life] [--seed 42] [--locale fr]
  pnpm sim auto [--pack demo] [--mode life] [--runs 1000] [--seed 1] [--bot random|first] [--json]

Options :
  --pack     alias (demo), nom de dossier dans content/, ou chemin    (défaut : demo)
  --mode     life | story_basic | story_interactive | career           (défaut : life)
  --seed     graine de la partie (play) ou de la première partie (auto)
  --runs     nombre de parties simulées (auto, défaut 1000)
  --bot      stratégie du bot en auto : random (défaut) ou first
  --json     rapport auto au format JSON
`;

/** Trouve le dossier du pack à partir d'un alias, d'un nom ou d'un chemin. */
export function resolvePackDir(arg: string, root: string): string {
  const name = ALIASES[arg] ?? arg;
  const candidates = [resolve(root, 'content', name), resolve(root, name), resolve(name)];
  const found = candidates.find((c) => existsSync(c));
  if (!found)
    throw new Error(
      `pack introuvable : « ${arg} » (cherché dans content/ et à partir du dossier courant)`,
    );
  return found;
}

export function formatReport(r: AutoReport): string {
  const lines: string[] = [];
  const pad = (s: string, n: number) => s.padEnd(n);
  lines.push(`Parties : ${r.runs} en ${r.ms} ms (${r.errors.length} erreur(s))`);
  lines.push(`Durée (tours) : min ${r.turns.min} · moy ${r.turns.avg} · max ${r.turns.max}`);
  lines.push('', 'Fins :');
  for (const [k, v] of Object.entries(r.endReasons)) lines.push(`  ${pad(k, 28)} ${v}`);
  lines.push('', 'Stats finales (moyenne) :');
  for (const [k, v] of Object.entries(r.stats)) lines.push(`  ${pad(k, 28)} ${v}`);
  lines.push('', 'Drapeaux (% des parties) :');
  for (const [k, v] of Object.entries(r.flags)) lines.push(`  ${pad(k, 28)} ${v} %`);
  lines.push('', 'Événements (apparitions moyennes par partie) :');
  for (const [k, v] of Object.entries(r.events)) lines.push(`  ${pad(k, 34)} ${v}`);
  if (r.neverSeen.length) lines.push('', `⚠ Jamais vus : ${r.neverSeen.join(', ')}`);
  for (const e of r.errors.slice(0, 10)) lines.push(`✖ graine ${e.seed} : ${e.message}`);
  return lines.join('\n');
}

/** Point d'entrée testable : renvoie le code de sortie. */
export async function runCli(argv: readonly string[], io: PlayIO, root: string): Promise<number> {
  const { values, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: {
      pack: { type: 'string', default: 'demo' },
      mode: { type: 'string', default: 'life' },
      seed: { type: 'string' },
      runs: { type: 'string', default: '1000' },
      bot: { type: 'string', default: 'random' },
      locale: { type: 'string' },
      json: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
  const cmd = positionals[0];
  if (values.help || !cmd) {
    io.print(HELP);
    return cmd || values.help ? 0 : 1;
  }
  const mode = values.mode as GameModeId;
  if (!MODES.includes(mode)) {
    io.print(`mode inconnu « ${values.mode} » (${MODES.join(', ')})`);
    return 1;
  }
  const loaded = loadPackDir(resolvePackDir(values.pack, root));

  if (cmd === 'play') {
    await play(loaded, io, {
      mode,
      seed: values.seed ?? String(Date.now()),
      ...(values.locale ? { locale: values.locale } : {}),
    });
    return 0;
  }
  if (cmd === 'auto') {
    const runs = Number(values.runs);
    if (!Number.isInteger(runs) || runs < 1) {
      io.print('--runs doit être un entier ≥ 1');
      return 1;
    }
    const report = runAuto(loaded, {
      runs,
      mode,
      seed: values.seed ? Number(values.seed) : 1,
      bot: values.bot === 'first' ? 'first' : 'random',
    });
    io.print(values.json ? JSON.stringify(report, null, 2) : formatReport(report));
    return report.errors.length ? 2 : 0;
  }
  io.print(`commande inconnue « ${cmd} »\n\n${HELP}`);
  return 1;
}
