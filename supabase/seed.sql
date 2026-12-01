-- Généré par tools/db/gen-seed-saves.ts (moteur 0.1.0). Ne pas modifier à la main.
-- Données de développement LOCALES : 4 comptes (mot de passe « inkbound-local ») et 2 sauvegardes de démo.
-- Appliqué par « supabase db reset » ; jamais sur le projet distant.

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
  email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-a000-000000000001', 'authenticated', 'authenticated', 'admin@inkbound.local',
  extensions.crypt('inkbound-local', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{"display_name":"Admin"}', now(), now(), '', '', '', '');
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), '00000000-0000-4000-a000-000000000001', '00000000-0000-4000-a000-000000000001',
  '{"sub":"00000000-0000-4000-a000-000000000001","email":"admin@inkbound.local","email_verified":true}', 'email', now(), now(), now());
insert into core.user_roles (user_id, role) values ('00000000-0000-4000-a000-000000000001', 'admin');
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
  email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-a000-000000000002', 'authenticated', 'authenticated', 'dev@inkbound.local',
  extensions.crypt('inkbound-local', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{"display_name":"Dev"}', now(), now(), '', '', '', '');
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), '00000000-0000-4000-a000-000000000002', '00000000-0000-4000-a000-000000000002',
  '{"sub":"00000000-0000-4000-a000-000000000002","email":"dev@inkbound.local","email_verified":true}', 'email', now(), now(), now());
insert into core.user_roles (user_id, role) values ('00000000-0000-4000-a000-000000000002', 'dev');
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
  email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-a000-000000000003', 'authenticated', 'authenticated', 'beta@inkbound.local',
  extensions.crypt('inkbound-local', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{"display_name":"Bêta"}', now(), now(), '', '', '', '');
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), '00000000-0000-4000-a000-000000000003', '00000000-0000-4000-a000-000000000003',
  '{"sub":"00000000-0000-4000-a000-000000000003","email":"beta@inkbound.local","email_verified":true}', 'email', now(), now(), now());
insert into core.user_roles (user_id, role) values ('00000000-0000-4000-a000-000000000003', 'beta_tester');
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
  email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-a000-000000000004', 'authenticated', 'authenticated', 'user@inkbound.local',
  extensions.crypt('inkbound-local', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{"display_name":"Joueur"}', now(), now(), '', '', '', '');
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), '00000000-0000-4000-a000-000000000004', '00000000-0000-4000-a000-000000000004',
  '{"sub":"00000000-0000-4000-a000-000000000004","email":"user@inkbound.local","email_verified":true}', 'email', now(), now(), now());

insert into player.saves (user_id, mode, slot, pack_key, seed, state, engine_version, device_id) values
  ('00000000-0000-4000-a000-000000000004', 'life', 0, 'demo-bamboo-village', 'seed-demo-life', '{"v":1,"engine":"{\"currencies\":{},\"currentEvent\":\"demo.ev.meet_rival\",\"divergence\":0,\"ended\":null,\"engineVersion\":\"0.1.0\",\"flags\":{},\"items\":{},\"lastSeen\":{\"demo.ev.birth\":0,\"demo.ev.granny_tea\":4,\"demo.ev.quiet_year\":2,\"demo.ev.river\":5},\"log\":[{\"choice\":\"cry\",\"event\":\"demo.ev.birth\",\"turn\":0},{\"choice\":\"rest\",\"event\":\"demo.ev.quiet_year\",\"turn\":1},{\"choice\":\"rest\",\"event\":\"demo.ev.quiet_year\",\"turn\":2},{\"choice\":\"swim\",\"event\":\"demo.ev.river\",\"turn\":3},{\"choice\":\"listen\",\"event\":\"demo.ev.granny_tea\",\"turn\":4},{\"choice\":\"swim\",\"event\":\"demo.ev.river\",\"turn\":5}],\"mode\":\"life\",\"pack\":{\"slug\":\"demo_bamboo\",\"version\":\"0.1.0\"},\"relations\":{\"granny_su\":5},\"rng\":[2082918063,3614604235,2146442544,389265064],\"saveFormat\":1,\"seed\":\"seed-demo-life\",\"stats\":{\"body\":6,\"mind\":2,\"spirit\":1},\"turn\":6,\"vars\":{\"family\":\"smith\",\"talent\":\"B\"}}","lines":[{"turn":0,"eventText":"demo.ev.birth.text","choiceText":"demo.ev.birth.cry"},{"turn":1,"eventText":"demo.ev.quiet_year.text","choiceText":"demo.ev.quiet_year.rest"},{"turn":2,"eventText":"demo.ev.quiet_year.text","choiceText":"demo.ev.quiet_year.rest"},{"turn":3,"eventText":"demo.ev.river.text","choiceText":"demo.ev.river.swim"},{"turn":4,"eventText":"demo.ev.granny_tea.text","choiceText":"demo.ev.granny_tea.listen"},{"turn":5,"eventText":"demo.ev.river.text","choiceText":"demo.ev.river.swim"}],"savedAt":"2026-12-01T09:00:00.000Z"}', '0.1.0', 'seed'),
  ('00000000-0000-4000-a000-000000000003', 'career', 0, 'demo-bamboo-village', 'seed-demo-career', '{"v":1,"scenario":"demo.career.qing_academy","trainee":"mei","deck":["demo.card.master_hu","demo.card.bao","demo.card.granny_su","demo.card.lin","demo.card.zhu","demo.card.xiao_long"],"seed":"seed-demo-career","rng":[2574409771,3590512487,680179835,3792756483],"turn":8,"stats":{"body":123,"mind":126,"spirit":138,"luck":80,"craft":93},"energy":88,"motivation":0,"injured":false,"bonds":{"demo.card.master_hu":27,"demo.card.bao":36,"demo.card.granny_su":37,"demo.card.lin":17,"demo.card.zhu":10,"demo.card.xiao_long":21},"facilityCounts":{"demo.fac.peak":2,"demo.fac.library":2,"demo.fac.waterfall":2,"demo.fac.market":0,"demo.fac.forge":0},"placement":{"demo.fac.peak":["demo.card.xiao_long"],"demo.fac.library":["demo.card.granny_su"],"demo.fac.waterfall":["demo.card.master_hu"],"demo.fac.market":["demo.card.zhu"],"demo.fac.forge":["demo.card.lin"]},"objectivesPassed":[],"retriesLeft":1,"log":[{"turn":0,"action":"train","facility":"demo.fac.peak","deltas":{"body":15,"spirit":7},"energy":79,"outcome":"ok"},{"turn":1,"action":"train","facility":"demo.fac.library","deltas":{"mind":14,"craft":6},"energy":73,"outcome":"ok"},{"turn":2,"action":"train","facility":"demo.fac.waterfall","deltas":{"spirit":29,"body":11,"mind":11},"energy":54,"outcome":"ok"},{"turn":3,"action":"train","facility":"demo.fac.peak","deltas":{"body":13,"spirit":5},"energy":33,"outcome":"ok"},{"turn":4,"action":"rest","deltas":{},"energy":63,"outcome":"ok"},{"turn":5,"action":"train","facility":"demo.fac.waterfall","deltas":{"spirit":17,"body":4,"mind":4},"energy":44,"outcome":"ok"},{"turn":6,"action":"rest","deltas":{},"energy":94,"outcome":"ok"},{"turn":7,"action":"train","facility":"demo.fac.library","deltas":{"mind":17,"craft":7},"energy":88,"outcome":"ok"}],"ended":null}', '0.1.0', 'seed');
