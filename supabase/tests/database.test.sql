-- Tests pgTAP du Sprint 3 : inscription, jeton, permissions, RLS, sauvegardes, flags, bugs, audit.
-- Avec Docker : supabase test db. Sans Docker : tools/db/test-local.sh.
-- S'appuie sur supabase/seed.sql (admin, dev, beta, user @inkbound.local).
begin;
select plan(34);

-- Se connecter comme un compte : jeton construit par le vrai hook, puis rôle « authenticated ».
create or replace function pg_temp.login(email text) returns void language plpgsql as $$
declare
  u uuid;
  ev jsonb;
begin
  reset role;
  u := (select id from auth.users where auth.users.email = login.email);
  ev := core.custom_access_token_hook(jsonb_build_object('user_id', u, 'claims',
          jsonb_build_object('sub', u, 'role', 'authenticated')));
  perform set_config('request.jwt.claims', (ev -> 'claims')::text, true);
  execute 'set local role authenticated';
end $$;

create or replace function pg_temp.logout() returns void language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claims', '', true);
  execute 'set local role anon';
end $$;

-- ── Inscription ──
insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-a000-0000000000aa', 'nouveau@inkbound.local', '{"display_name":"Nouvelle Pousse","locale":"en"}');
select is((select display_name from core.profiles where user_id = '00000000-0000-4000-a000-0000000000aa'),
          'Nouvelle Pousse', 'l’inscription crée le profil avec le pseudo choisi');
select is((select locale from core.profiles where user_id = '00000000-0000-4000-a000-0000000000aa'),
          'en', 'la langue choisie est gardée');
select results_eq($$ select role::text from core.user_roles where user_id = '00000000-0000-4000-a000-0000000000aa' $$,
                  array['user'], 'l’inscription donne le rôle user');
insert into auth.users (id, email) values ('00000000-0000-4000-a000-0000000000ab', 'sans.pseudo@inkbound.local');
select is((select display_name from core.profiles where user_id = '00000000-0000-4000-a000-0000000000ab'),
          'sans.pseudo', 'sans pseudo : début de l’e-mail');

-- ── Jeton (Custom Access Token Hook) ──
select is(core.custom_access_token_hook(jsonb_build_object('user_id', '00000000-0000-4000-a000-000000000001',
            'claims', '{"sub":"x"}'::jsonb)) -> 'claims' -> 'user_roles',
          '["admin", "user"]'::jsonb, 'le hook copie les rôles dans le jeton');
select is(core.custom_access_token_hook('{"user_id":"00000000-0000-4000-a000-000000000004","claims":{"aud":"authenticated"}}')
            -> 'claims' ->> 'aud', 'authenticated', 'le hook garde les autres claims');

-- ── Permissions ──
select pg_temp.login('admin@inkbound.local');
select ok(core.authorize('pack.publish'), 'admin : peut publier un pack');
select pg_temp.login('dev@inkbound.local');
select ok(not core.authorize('pack.publish'), 'dev : ne publie pas');
select ok(core.authorize('ingest.run'), 'dev : lance une ingestion');
select pg_temp.login('beta@inkbound.local');
select ok(core.authorize('bugs.report'), 'bêta : signale des bugs');
select pg_temp.login('user@inkbound.local');
select ok(not core.authorize('bugs.report'), 'joueur : pas de bouton de bug');
select ok(core.has_role('user') and not core.has_role('admin'), 'joueur : rôle user seulement');

-- ── Profils ──
select is((select count(*)::int from core.profiles), 1, 'joueur : ne voit que son profil');
update core.profiles set display_name = 'Pirate' where user_id = '00000000-0000-4000-a000-000000000001';
select pg_temp.login('admin@inkbound.local');
select is((select display_name from core.profiles where user_id = '00000000-0000-4000-a000-000000000001'),
          'Admin', 'joueur : ne modifie pas le profil d’un autre');
select ok((select count(*) from core.profiles) >= 4, 'admin : voit tous les profils');
select pg_temp.login('user@inkbound.local');
update core.profiles set display_name = 'Gu Yue Fang' where user_id = auth.uid();
select is((select display_name from core.profiles), 'Gu Yue Fang', 'joueur : change son pseudo');
select throws_ok($$ update core.profiles set created_at = now() $$, '42501', null,
                 'joueur : ne change pas sa date de création');
select throws_ok($$ update core.profiles set display_name = '' $$, '23514', null, 'pseudo vide refusé');

-- ── Rôles ──
select throws_ok($$ insert into core.user_roles (user_id, role, granted_by) values (auth.uid(), 'admin', auth.uid()) $$,
                 '42501', null, 'joueur : ne se donne pas le rôle admin');
select pg_temp.login('admin@inkbound.local');
insert into core.user_roles (user_id, role, granted_by)
values ('00000000-0000-4000-a000-000000000004', 'beta_tester', auth.uid());
select ok(exists (select 1 from core.user_roles where user_id = '00000000-0000-4000-a000-000000000004' and role = 'beta_tester'),
          'admin : donne le rôle bêta');
delete from core.user_roles where user_id = '00000000-0000-4000-a000-000000000004' and role = 'beta_tester';
delete from core.user_roles where user_id = auth.uid() and role = 'admin';
select ok(core.has_role('admin') and exists (select 1 from core.user_roles where user_id = auth.uid() and role = 'admin'),
          'admin : ne peut pas se retirer son propre rôle admin');

-- ── Sauvegardes ──
select pg_temp.login('user@inkbound.local');
select results_eq($$ select mode from player.saves $$, array['life'], 'joueur : voit seulement sa sauvegarde');
select is((player.put_save('career', 0::smallint, 'demo', 's1', '{"turn":1}', '0.1.0', null, 'pc')) ->> 'revision',
          '1', 'nouvelle sauvegarde : révision 1');
select is((player.put_save('career', 0::smallint, 'demo', 's1', '{"turn":2}', '0.1.0', 1, 'pc')) -> 'conflict',
          'false'::jsonb, 'même appareil, à jour : pas de conflit');
select is((player.put_save('career', 0::smallint, 'demo', 's1', '{"turn":9}', '0.1.0', 1, 'phone')) - 'id' - 'updated_at',
          '{"revision": 3, "conflict": true, "overwritten_revision": 2}'::jsonb,
          'autre appareil parti d’une vieille révision : écrit, mais conflit signalé');
select is((select state from player.save_conflicts), '{"turn": 2}'::jsonb, 'la version écrasée est récupérable');
select is((select state from player.saves where mode = 'career'), '{"turn": 9}'::jsonb, 'le dernier qui écrit gagne');
select throws_ok($$ insert into player.saves (user_id, mode, pack_key, state, engine_version)
                    values (auth.uid(), 'life', 'x', '{}', '0') $$, '42501', null,
                 'pas d’écriture directe : il faut passer par put_save');
select pg_temp.login('dev@inkbound.local');
select ok((select count(*) from player.saves) >= 3, 'dev : lit toutes les sauvegardes (débogage)');
select pg_temp.logout();
select throws_ok($$ select player.put_save('life', 0::smallint, 'demo', null, '{}', '0', null, null) $$, '42501', null,
                 'sans connexion : refusé');

-- ── Feature flags, bugs, audit ──
select pg_temp.login('user@inkbound.local');
select is(ops.my_features(), array['career', 'cloud_saves'], 'joueur : flags ouverts à tous');
select pg_temp.login('dev@inkbound.local');
update ops.feature_flags set rollout_percent = 50 where key = 'bug_report_button';
select is((select action || ' ' || target from ops.audit_log order by id desc limit 1),
          'flag.update bug_report_button', 'modifier un flag laisse une trace');
select pg_temp.login('beta@inkbound.local');
insert into ops.bug_reports (description, context) values ('Le bouton Repos ne répond plus', '{"screen":"career"}');
select is((select count(*)::int from ops.bug_reports), 1, 'bêta : envoie un rapport de bug');
select pg_temp.login('user@inkbound.local');
select is((select count(*)::int from ops.audit_log), 0, 'joueur : ne lit pas le journal d’audit');

select * from finish();
rollback;
