-- Tests pgTAP du Sprint 4 : versions de pack, brouillons, publication, droits, recherche.
begin;
select plan(22);

create or replace function pg_temp.login(email text) returns void language plpgsql as $$
declare u uuid; ev jsonb;
begin
  reset role;
  u := (select id from auth.users where auth.users.email = login.email);
  ev := core.custom_access_token_hook(jsonb_build_object('user_id', u, 'claims', jsonb_build_object('sub', u)));
  perform set_config('request.jwt.claims', (ev -> 'claims')::text, true);
  execute 'set local role authenticated';
end $$;
create or replace function pg_temp.anon() returns void language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claims', '', true);
  execute 'set local role anon';
end $$;

-- ── Seed ──
select is((select status || ' ' || semver from content.pack_versions), 'published 0.1.0', 'le seed publie le pack de démo');
select ok((select compiled ->> 'meta' is not null from content.pack_versions), 'la version publiée porte le pack compilé');
select is((select count(*)::int from content.characters where category = 'mc'), 1, 'un seul MC');

-- ── Lecture ──
select pg_temp.anon();
select ok((select count(*) from content.characters) > 0, 'anonyme : lit le contenu publié');
select pg_temp.login('user@inkbound.local');
select throws_ok($$ select content.create_draft('demo_bamboo') $$, '42501', null, 'joueur : pas de brouillon');
select throws_ok($$ insert into content.stat_defs (pack_version_id, key, data)
                    select id, 'triche', '{}' from content.pack_versions $$, '42501', null, 'joueur : n’écrit pas le contenu');

-- ── Brouillon ──
select pg_temp.login('dev@inkbound.local');
select lives_ok($$ select content.create_draft('demo_bamboo') $$, 'dev : crée un brouillon');
select is((select semver from content.pack_versions where status = 'draft'), '0.1.1', 'brouillon = dernière publiée + 0.0.1');
select is((select count(*)::int from content.characters c join content.pack_versions v on v.id = c.pack_version_id where v.status = 'draft'),
          (select count(*)::int from content.characters c join content.pack_versions v on v.id = c.pack_version_id where v.status = 'published'),
          'le brouillon copie tout le contenu');
select throws_ok($$ select content.create_draft('demo_bamboo') $$, '23505', null, 'un seul brouillon à la fois');

update content.power_tiers set star = star where pack_version_id = (select id from content.pack_versions where status = 'draft');
select ok(true, 'dev : modifie un palier du brouillon');
select throws_ok($$ update content.power_tiers set star = 2
                    where pack_version_id = (select id from content.pack_versions where status = 'published') $$,
                 '42501', null, 'version publiée figée');

select pg_temp.login('user@inkbound.local');
select is((select count(*)::int from content.pack_versions), 1, 'joueur : ne voit pas le brouillon');
select pg_temp.login('beta@inkbound.local');
select is((select count(*)::int from content.pack_versions), 2, 'bêta : voit le brouillon (content.read_draft)');

-- ── Publication ──
select pg_temp.login('dev@inkbound.local');
select throws_ok($$ select content.publish_version((select id from content.pack_versions where status = 'draft'), '0.1.1',
                     (select compiled from content.pack_versions where status = 'published')) $$,
                 '42501', null, 'dev : ne publie pas (pack.publish)');
select pg_temp.login('admin@inkbound.local');
select throws_ok($$ select content.publish_version((select id from content.pack_versions where status = 'draft'), '0.0.9',
                     jsonb_set((select compiled from content.pack_versions where status = 'published'), '{meta,version}', '"0.0.9"')) $$,
                 '22023', null, 'SemVer inférieure refusée');
select throws_ok($$ select content.publish_version((select id from content.pack_versions where status = 'draft'), '0.2.0',
                     '{"meta":{"slug":"autre","version":"0.2.0"},"characters":[]}') $$,
                 '22023', null, 'pack compilé incohérent refusé');
select lives_ok($$ select content.publish_version((select id from content.pack_versions where status = 'draft'), '0.2.0',
                     jsonb_set((select compiled from content.pack_versions where status = 'published'), '{meta,version}', '"0.2.0"'),
                     'Paliers revus') $$, 'admin : publie la 0.2.0');
select results_eq($$ select semver || ' ' || status from content.pack_versions order by content.semver_rank(semver) $$,
                  array['0.1.0 archived', '0.2.0 published'], 'l’ancienne version est archivée');
select is((select action || ' ' || target from ops.audit_log where action = 'pack.publish'),
          'pack.publish demo_bamboo@0.2.0', 'la publication est tracée');
select is((select meta ->> 'version' from content.pack_versions where status = 'published'), '0.2.0', 'meta.version suit la SemVer');

-- ── Recherche ──
select ok((select count(*) from content.search((select id from content.pack_versions where status = 'published'), 'Mei')) > 0,
          'recherche approximative dans les textes');

select * from finish();
rollback;
