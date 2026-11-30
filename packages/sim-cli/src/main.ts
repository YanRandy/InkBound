#!/usr/bin/env -S npx tsx
import { createInterface } from 'node:readline/promises';
import { resolve } from 'node:path';
import { runCli } from './cli.js';

const rl = createInterface({ input: process.stdin, output: process.stdout });
const ROOT = resolve(import.meta.dirname, '../../..');

const code = await runCli(
  process.argv.slice(2),
  { print: (l) => console.log(l), ask: (p) => rl.question(p) },
  ROOT,
).catch((e: unknown) => {
  console.error(`Erreur : ${(e as Error).message}`);
  return 1;
});
rl.close();
process.exitCode = code;
