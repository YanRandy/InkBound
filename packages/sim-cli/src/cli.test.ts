import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadPackDir } from '@inkbound/pack-tools';
import { formatReport, resolvePackDir, runCli } from './cli.js';
import { play } from './play.js';
import { runAuto } from './runner.js';

const ROOT = resolve(import.meta.dirname, '../../..');
const demo = loadPackDir(resolvePackDir('demo', ROOT));

/** IO de test : enregistre les sorties, rejoue des réponses (puis « 1 » à l'infini). */
function scriptedIO(answers: string[] = []) {
  const out: string[] = [];
  return {
    out,
    io: { print: (l: string) => void out.push(l), ask: async () => answers.shift() ?? '1' },
  };
}

describe('runAuto', () => {
  const report = runAuto(demo, { runs: 500, mode: 'life', seed: 1, now: () => 0 });

  it('500 vies sans erreur, toutes terminées par la vieillesse', () => {
    expect(report.errors).toEqual([]);
    expect(report.endReasons).toEqual({ old_age: 500 });
    expect(report.turns.min).toBeGreaterThanOrEqual(60);
  });

  it('tous les événements tirables du pack apparaissent au moins une fois', () => {
    expect(report.neverSeen).toEqual([]);
  });

  it('la naissance arrive exactement une fois par vie', () => {
    expect(report.events['demo.ev.birth']).toBe(1);
  });

  it('rapport reproductible (même graine de départ)', () => {
    const again = runAuto(demo, { runs: 500, mode: 'life', seed: 1, now: () => 0 });
    expect(again).toEqual(report);
  });

  it('le rapport texte contient les sections principales', () => {
    const txt = formatReport(report);
    for (const s of ['Parties : 500', 'Fins :', 'Drapeaux', 'Événements']) expect(txt).toContain(s);
  });
});

describe('play (terminal)', () => {
  it('rejoue une partie scriptée jusqu’à la fin et affiche les textes FR', async () => {
    const { out, io } = scriptedIO(['abc', '9', '2']);
    const end = await play(demo, io, { mode: 'life', seed: 7 });
    expect(end.ended?.reason).toBe('old_age');
    expect(out.join('\n')).toContain('Tu viens au monde au Village de Bambou');
    expect(out).toContain('Choix invalide : entre 1 et 2.');
    expect(end.log[0]).toEqual({ turn: 0, event: 'demo.ev.birth', choice: 'sleep' });
  });

  it('--locale en affiche les textes anglais', async () => {
    const { out, io } = scriptedIO();
    await play(demo, io, { mode: 'life', seed: 7, locale: 'en' });
    expect(out.join('\n')).toContain('You are born in Bamboo Village');
  });

  it('« q » interrompt la partie', async () => {
    const { out, io } = scriptedIO(['q']);
    const s = await play(demo, io, { mode: 'life', seed: 7 });
    expect(s.ended).toBeNull();
    expect(out).toContain('Partie interrompue.');
  });
});

describe('runCli', () => {
  it('sans commande : aide + code 1 ; --help : code 0', async () => {
    expect(await runCli([], scriptedIO().io, ROOT)).toBe(1);
    expect(await runCli(['--help'], scriptedIO().io, ROOT)).toBe(0);
  });

  it('auto --json renvoie un JSON valide', async () => {
    const { out, io } = scriptedIO();
    const code = await runCli(['auto', '--runs', '20', '--json'], io, ROOT);
    expect(code).toBe(0);
    expect(JSON.parse(out.join('\n')).runs).toBe(20);
  });

  it('erreurs d’arguments explicites', async () => {
    const a = scriptedIO();
    expect(await runCli(['auto', '--mode', 'boss'], a.io, ROOT)).toBe(1);
    expect(a.out[0]).toContain('mode inconnu');
    const b = scriptedIO();
    expect(await runCli(['auto', '--runs', '0'], b.io, ROOT)).toBe(1);
    await expect(runCli(['auto', '--pack', 'introuvable'], scriptedIO().io, ROOT)).rejects.toThrow(
      /pack introuvable/,
    );
  });
});
