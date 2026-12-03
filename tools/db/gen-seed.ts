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
import { bannerPool, rowsToSql, splitPack } from '../../packages/content-db/src/index';
import { BANNER_PRESETS, BannerRules } from '../../packages/content-schema/src/index';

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
// Économie et gacha de démo : bundle de bienvenue, une limitée, la standard, la boutique du mois.
const slug = pack.meta.slug;
const cur = (role: string) => pack.currencies.find((c) => c.role === role)!.key;
out.push(`
-- ── Économie et gacha de démo ──
insert into economy.starter_grants (pack_slug, currency_key, amount) values
  ('${slug}', '${cur('premium')}', 1600), ('${slug}', '${cur('pull_ticket_limited')}', 10),
  ('${slug}', '${cur('pull_ticket_standard')}', 10), ('${slug}', '${cur('soft')}', 5000);`);
const banners = [
  {
    id: '00000000-0000-4000-c000-000000000001',
    key: 'lanterns_2026',
    title: { fr: 'Nuit des lanternes', en: 'Night of Lanterns' },
    spec: {
      type: 'char_limited' as const,
      featuredHigh: 'mei.lantern_festival',
      featuredMid: ['zhu.merchant', 'xiao_long.rival', 'mist_fox.spirit'],
    },
  },
  {
    id: '00000000-0000-4000-c000-000000000002',
    key: 'standard',
    title: { fr: 'Appel du village', en: 'Call of the Village' },
    spec: { type: 'standard' as const, limitedOnly: ['mei.lantern_festival'] },
  },
];
for (const b of banners) {
  const { pool, catalog, problems } = bannerPool(pack, b.spec);
  if (problems.length) throw new Error(`${b.key} : ${problems.join(', ')}`);
  const rules = BannerRules.parse(BANNER_PRESETS[b.spec.type]);
  out.push(`insert into gacha.banners (id, pack_slug, key, type, title, rules, pool, catalog, starts_at, ends_at) values
  ('${b.id}', '${slug}', '${b.key}', '${b.spec.type}', ${q(JSON.stringify(b.title))}, ${q(JSON.stringify(rules))}, ${q(JSON.stringify(pool))}, ${q(JSON.stringify(catalog))},
   now() - interval '1 day', ${b.spec.type === 'standard' ? 'null' : "now() + interval '21 days'"});`);
}
const std = bannerPool(pack, banners[1]!.spec).catalog;
const shop: [string, string, number, string, number, number | null, unknown][] = [
  ['currency', cur('pull_ticket_limited'), 1, cur('premium'), 160, null, null],
  ['currency', cur('pull_ticket_standard'), 1, cur('premium'), 160, null, null],
  ['currency', cur('pull_ticket_limited'), 1, cur('exchange'), 80, 5, null],
  ['copy', 'master_hu.hermit', 1, cur('exchange'), 160, 1, std['master_hu.hermit']],
  ['copy', 'zhu.merchant', 1, cur('exchange'), 40, 5, std['zhu.merchant']],
  ['copy', 'giant_panda.grove', 1, cur('exchange'), 40, 5, std['giant_panda.grove']],
];
out.push(`insert into economy.shop_items (pack_slug, month, kind, item_key, amount, price_currency, price, per_user_limit, ord, catalog) values
${shop
  .map(
    ([kind, key, amount, pc, price, lim, catalog], i) =>
      `  ('${slug}', date_trunc('month', now())::date, '${kind}', '${key}', ${amount}, '${pc}', ${price}, ${lim ?? 'null'}, ${i}, ${catalog ? `${q(JSON.stringify(catalog))}::jsonb` : 'null'})`,
  )
  .join(',\n')};`);
writeFileSync(resolve(import.meta.dirname, '../../supabase/seed.sql'), out.join('\n') + '\n');
console.log('supabase/seed.sql écrit');
