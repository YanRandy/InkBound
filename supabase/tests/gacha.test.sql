-- Tests pgTAP du Sprint 5 : portefeuille, tirages serveur, pity, garanties, copies, boutique, droits.
begin;
select plan(30);

create or replace function pg_temp.login(email text) returns void language plpgsql as $$
declare u uuid; ev jsonb;
begin
  reset role;
  u := (select id from auth.users where auth.users.email = login.email);
  ev := core.custom_access_token_hook(jsonb_build_object('user_id', u, 'claims', jsonb_build_object('sub', u)));
  perform set_config('request.jwt.claims', (ev -> 'claims')::text, true);
  execute 'set local role authenticated';
end $$;

-- ── Portefeuille ──
select pg_temp.login('user@inkbound.local');
select is((gacha.my_state('demo_bamboo') -> 'wallet' ->> 'lantern')::int, 10, 'bundle de bienvenue versé');
select is((gacha.my_state('demo_bamboo') -> 'wallet' ->> 'lantern')::int, 10, 'versé une seule fois');
select is((gacha.my_state('demo_bamboo') -> 'collection' ->> 'mei.village')::int, 0, 'le MC (forme de base) est offert');

-- ── Un tirage ──
select is(jsonb_array_length(gacha.pull('00000000-0000-4000-c000-000000000001', 1, 'test-pull-0001') -> 'results'), 1, 'x1 : un résultat');
select is((select amount from economy.balances where currency_key = 'lantern')::int, 9, 'x1 coûte un ticket limité');
select ok((gacha.pull('00000000-0000-4000-c000-000000000001', 1, 'test-pull-0001') ->> 'replayed')::boolean, 'même clé : réponse rejouée');
select is((select amount from economy.balances where currency_key = 'lantern')::int, 9, 'rejouer ne repaie pas');
select throws_ok($$ select gacha.pull('00000000-0000-4000-c000-000000000001', 5, 'test-pull-0002') $$, '22023', null, 'x1 ou x10 seulement');
select throws_like($$ select gacha.pull('00000000-0000-4000-c000-000000000001', 10, 'test-pull-0003') $$, '%solde insuffisant%', 'pas assez de tickets : refusé');
select is((select amount from economy.balances where currency_key = 'lantern')::int, 9, 'refusé : rien n’est débité');
select throws_ok($$ insert into gacha.pulls (user_id, banner_id, item_key, rank, featured, at) values
                    (auth.uid(), '00000000-0000-4000-c000-000000000001', 'x', 'high', true, 1) $$, '42501', null,
                 'pas d’écriture directe des tirages');
select throws_ok($$ update economy.balances set amount = 99999 $$, '42501', null, 'pas d’écriture directe des soldes');
select throws_ok($$ select economy.admin_grant(auth.uid(), 'demo_bamboo', 'lantern', 100, 'triche') $$, '42501', null,
                 'un joueur ne se crédite pas');

-- ── 3 000 tirages réels sur la limitée ──
select pg_temp.login('admin@inkbound.local');
select economy.admin_grant('00000000-0000-4000-a000-000000000004', 'demo_bamboo', 'lantern', 3000, 'tests');
select economy.admin_grant('00000000-0000-4000-a000-000000000004', 'demo_bamboo', 'bamboo_slip', 600, 'tests');
select pg_temp.login('user@inkbound.local');
do $$ begin
  for i in 1 .. 300 loop perform gacha.pull('00000000-0000-4000-c000-000000000001', 10, 'lim-' || lpad(i::text, 6, '0')); end loop;
  for i in 1 .. 60 loop perform gacha.pull('00000000-0000-4000-c000-000000000002', 10, 'std-' || lpad(i::text, 6, '0')); end loop;
end $$;

create temp table lim as
  select row_number() over (order by p.id) as k, p.* from gacha.pulls p
  where banner_id = '00000000-0000-4000-c000-000000000001';
create temp table std as
  select row_number() over (order by p.id) as k, p.* from gacha.pulls p
  where banner_id = '00000000-0000-4000-c000-000000000002';

select is((select count(*)::int from lim), 3001, '3 001 tirages enregistrés');
select ok((select max(at) from lim) <= 60 and (select max(at) from std) <= 60, 'jamais plus de 60 tirages sans haut rang (hard pity)');
select ok((select count(*) from lim where rank = 'high')::float / 3001 between 0.019 and 0.034,
          'taux de haut rang proche des 2,56 % calculés');
select ok(not exists (
  select 1 from (select k, rank, count(*) filter (where rank <> 'common') over (order by k rows between 9 preceding and current row) as good
                 from lim) w where k >= 10 and good = 0),
  'jamais 10 tirages de suite sans rang moyen ou mieux');
select ok((select featured and welcome from lim where rank = 'high' order by k limit 1),
          'bonus de bienvenue : le 1er haut rang limité est le mis en avant');
select is((select count(*)::int from gacha.pulls where welcome), 1, 'bonus de bienvenue utilisé une seule fois');
select ok(not exists (
  select 1 from (select featured, lag(lost) over (order by k) as prev_lost from lim where rank = 'high') h
  where prev_lost and not featured),
  'après une perte au 50/50, le haut rang suivant est le mis en avant');
select ok(not exists (select 1 from std where featured or welcome), 'la standard ne met rien en avant');
select is((select amount from economy.balances where currency_key = 'bamboo_slip')::int, 10 + 600 - 600, 'la standard paie en tickets standard');

-- ── Copies, éclats, cohérence comptable ──
select ok(not exists (
  select 1 from player.collection c join gacha.banners b on b.id = '00000000-0000-4000-c000-000000000001'
  where c.step > coalesce((b.catalog -> c.item_key ->> 'maxSteps')::int, 0)), 'jamais au-delà de la forme maximale');
select is((select amount from economy.balances where currency_key = 'shard'),
          (select sum(shards) from gacha.pulls)::bigint, 'éclats versés = éclats des doublons');
select ok(not exists (
  select 1 from economy.balances b
  where b.amount <> (select coalesce(sum(delta), 0) from economy.ledger l
                     where l.user_id = b.user_id and l.pack_slug = b.pack_slug and l.currency_key = b.currency_key)),
  'chaque solde = somme de son journal');

-- ── Boutique ──
select lives_ok($$ select economy.buy((select id from economy.shop_items where item_key = 'lantern' and price_currency = 'jade'), 2, 'buy-0001') $$,
                'acheter 2 tickets avec la monnaie premium');
select is((select amount from economy.balances where currency_key = 'jade')::int, 1600 - 320, '160 premium par ticket');
select throws_like($$ select economy.buy((select id from economy.shop_items where item_key = 'master_hu.hermit'), 2, 'buy-0002') $$,
                   '%limite%', 'limite d’achat par joueur');

-- ── Droits de lecture ──
select pg_temp.login('beta@inkbound.local');
select is((select count(*)::int from gacha.pulls), 0, 'un joueur ne voit pas les tirages des autres');
select pg_temp.login('dev@inkbound.local');
select ok((select count(*) from gacha.pulls) > 3000, 'dev : voit tous les tirages (statistiques)');

select * from finish();
rollback;
