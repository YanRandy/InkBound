/**
 * Génère les sauvegardes de démo de supabase/seed.sql avec le vrai moteur
 * (elles restent donc toujours chargeables). Usage : pnpm db:seed
 * Écrit aussi le pack de démo dans les tables content.* (version publiée).
 */
import { careerAct, newCareer, ENGINE_VERSION } from '../../packages/engine/src/index';
import { loadPackDir } from '../../packages/pack-tools/src/index';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { EngineCore } from '../../apps/game/src/engine/core';
import { rowsToSql, splitPack } from '../../packages/content-db/src/index';

const loaded = loadPackDir(resolve(import.meta.dirname, '../../content/demo-bamboo-village'));
const pack = loaded.pack;
const core = new EngineCore(pack);

// Vie libre : 6 choix (toujours le premier).
let v = core.newGame('life', 'seed-demo-life');
const lines: { turn: number; eventText: string; choiceText: string }[] = [];
for (let i = 0; i < 6 && !v.ended && v.choices[0]; i++) {
  lines.push({ turn: v.state.turn, eventText: v.event!.text, choiceText: v.choices[0].text });
  v = core.choose(v.state, v.choices[0].id);
}
const life = { v: 1, engine: core.save(v.state), lines, savedAt: '2026-12-01T09:00:00.000Z' };

// Carrière : 8 tours (entraînement au pic, repos quand l'énergie baisse).
const sc = pack.careerScenarios[0]!;
let c = newCareer(pack, {
  scenario: sc.key,
  trainee: 'mei',
  deck: pack.supportCards
    .filter((x) => x.character !== 'mei')
    .slice(0, 6)
    .map((x) => x.key),
  seed: 'seed-demo-career',
});
for (let i = 0; i < 8; i++) {
  c = careerAct(
    pack,
    c,
    c.energy < 50 ? { type: 'rest' } : { type: 'train', facility: sc.facilities[i % 3]!.key },
  ).state;
}

const q = (s: string): string => `'${s.replace(/'/g, "''")}'`;

/**
 * Comptes de test **locaux** (mot de passe commun, à ne jamais utiliser sur le projet distant).
 * Les UUID sont fixes pour que les tests et la doc puissent les citer.
 */
const USERS = [
  {
    id: '00000000-0000-4000-a000-000000000001',
    email: 'admin@inkbound.local',
    name: 'Admin',
    roles: ['admin'],
  },
  {
    id: '00000000-0000-4000-a000-000000000002',
    email: 'dev@inkbound.local',
    name: 'Dev',
    roles: ['dev'],
  },
  {
    id: '00000000-0000-4000-a000-000000000003',
    email: 'beta@inkbound.local',
    name: 'Bêta',
    roles: ['beta_tester'],
  },
  {
    id: '00000000-0000-4000-a000-000000000004',
    email: 'user@inkbound.local',
    name: 'Joueur',
    roles: [],
  },
];
export const SEED_PASSWORD = 'inkbound-local';

const out: string[] = [];
out.push(`-- Généré par tools/db/gen-seed.ts (moteur ${ENGINE_VERSION}). Ne pas modifier à la main.
-- Données de développement LOCALES : 4 comptes (mot de passe « ${SEED_PASSWORD} »), 2 sauvegardes de démo et le pack de démo publié.
-- Appliqué par « supabase db reset » ; jamais sur le projet distant.
`);
for (const u of USERS) {
  out.push(`insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
  email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '${u.id}', 'authenticated', 'authenticated', '${u.email}',
  extensions.crypt('${SEED_PASSWORD}', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{"display_name":"${u.name}"}', now(), now(), '', '', '', '');
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), '${u.id}', '${u.id}',
  '{"sub":"${u.id}","email":"${u.email}","email_verified":true}', 'email', now(), now(), now());`);
  for (const r of u.roles)
    out.push(`insert into core.user_roles (user_id, role) values ('${u.id}', '${r}');`);
}
out.push(`
insert into player.saves (user_id, mode, slot, pack_key, seed, state, engine_version, device_id) values
  ('${USERS[3]!.id}', 'life', 0, 'demo-bamboo-village', 'seed-demo-life', ${q(JSON.stringify(life))}, '${ENGINE_VERSION}', 'seed'),
  ('${USERS[2]!.id}', 'career', 0, 'demo-bamboo-village', 'seed-demo-career', ${q(JSON.stringify(c))}, '${ENGINE_VERSION}', 'seed');
`);
// Contenu : le pack de démo, publié (0.x), tel que l'admin le verra au premier lancement.
out.push(`
-- ── Contenu : pack de démo publié ──`);
out.push(
  rowsToSql(
    pack.meta.slug,
    splitPack(pack, loaded.i18n),
    { ...pack, i18n: loaded.i18n },
    '00000000-0000-4000-b000-000000000001',
  ),
);
writeFileSync(resolve(import.meta.dirname, '../../supabase/seed.sql'), out.join('\n') + '\n');
console.log('supabase/seed.sql écrit');
