-- Sprint 5 · Économie et gacha (docs/02-game-design.md §3-4, docs/03-database.md §7-8).
--
-- Le serveur fait foi : soldes, tirages, pity et collection ne s'écrivent que par des RPC
-- `security definer`, dans une transaction, avec un journal en ajout seul (ledger, pulls).
-- Les règles de tirage sont celles de packages/engine/src/modes/gacha.ts (mêmes tests de propriété,
-- rejoués ici en pgTAP sur des milliers de tirages).

insert into core.permissions (key, description) values
  ('economy.read_all', 'Lire les soldes, le journal et les tirages de tous les joueurs'),
  ('economy.grant', 'Créditer ou débiter un joueur (support, tests)'),
  ('shop.manage', 'Gérer la boutique d’échange')
on conflict (key) do nothing;
insert into core.role_permissions (role, permission_key) values
  ('admin', 'economy.read_all'), ('admin', 'economy.grant'), ('admin', 'shop.manage'),
  ('dev', 'economy.read_all'), ('dev', 'banner.write'), ('dev', 'shop.manage')
on conflict do nothing;

create schema if not exists economy;
create schema if not exists gacha;
grant usage on schema economy, gacha to anon, authenticated, service_role;

/** Pack compilé de la dernière version publiée d'un pack. */
create or replace function content.published_pack(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select v.compiled from content.pack_versions v join content.packs p on p.id = v.pack_id
  where p.slug = p_slug and v.status = 'published'
  order by content.semver_rank(v.semver) desc limit 1;
$$;
grant execute on function content.published_pack(text) to anon, authenticated;

/** Clé de la monnaie qui tient un rôle dans le pack publié (« premium » → « jade »). */
create or replace function economy.currency_of(p_pack text, p_role text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select c ->> 'key' from jsonb_array_elements(content.published_pack(p_pack) -> 'currencies') c
  where c ->> 'role' = p_role limit 1;
$$;

-- ─────────────────────────────── Économie ───────────────────────────────

create table economy.balances (
  user_id      uuid not null references auth.users (id) on delete cascade,
  pack_slug    text not null,
  currency_key text not null,
  amount       bigint not null default 0 check (amount >= 0),
  updated_at   timestamptz not null default now(),
  primary key (user_id, pack_slug, currency_key)
);

create table economy.ledger (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references auth.users (id) on delete cascade,
  pack_slug    text not null,
  currency_key text not null,
  delta        bigint not null check (delta <> 0),
  balance      bigint not null,
  reason       text not null check (reason in ('welcome', 'pull', 'shards', 'shop', 'grant', 'reward')),
  ref          text,
  created_at   timestamptz not null default now()
);
comment on table economy.ledger is 'AJOUT SEUL : chaque mouvement de monnaie, avec le solde après coup.';
create index ledger_user_idx on economy.ledger (user_id, created_at desc);

/** Bundle de bienvenue par pack (versé une fois, au premier passage du joueur). */
create table economy.starter_grants (
  pack_slug    text not null,
  currency_key text not null,
  amount       bigint not null check (amount > 0),
  primary key (pack_slug, currency_key)
);

/**
 * Mouvement de monnaie : verrouille le solde, refuse un solde négatif, écrit le journal.
 * Interne (pas d'accès direct pour les clients).
 */
create or replace function economy.move(
  p_user uuid, p_pack text, p_currency text, p_delta bigint, p_reason text, p_ref text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  bal bigint;
begin
  if p_delta = 0 then
    return (select amount from economy.balances where user_id = p_user and pack_slug = p_pack and currency_key = p_currency);
  end if;
  insert into economy.balances (user_id, pack_slug, currency_key) values (p_user, p_pack, p_currency)
  on conflict do nothing;
  select amount into bal from economy.balances
   where user_id = p_user and pack_slug = p_pack and currency_key = p_currency for update;
  if bal + p_delta < 0 then
    raise exception 'solde insuffisant : % % (il en faut %)', bal, p_currency, -p_delta using errcode = 'P0001',
      hint = 'insufficient_funds';
  end if;
  update economy.balances set amount = bal + p_delta, updated_at = now()
   where user_id = p_user and pack_slug = p_pack and currency_key = p_currency;
  insert into economy.ledger (user_id, pack_slug, currency_key, delta, balance, reason, ref)
  values (p_user, p_pack, p_currency, p_delta, bal + p_delta, p_reason, p_ref);
  return bal + p_delta;
end;
$$;
revoke execute on function economy.move(uuid, text, text, bigint, text, text) from public, anon, authenticated;

/** Portefeuille du joueur pour un pack ; verse le bundle de bienvenue la première fois. */
create or replace function economy.my_wallet(p_pack text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  g record;
begin
  if uid is null then raise exception 'connexion requise' using errcode = '42501'; end if;
  if not exists (select 1 from economy.ledger where user_id = uid and pack_slug = p_pack and reason = 'welcome') then
    for g in select * from economy.starter_grants where pack_slug = p_pack loop
      perform economy.move(uid, p_pack, g.currency_key, g.amount, 'welcome');
    end loop;
  end if;
  return coalesce((select jsonb_object_agg(currency_key, amount) from economy.balances
                   where user_id = uid and pack_slug = p_pack), '{}');
end;
$$;
grant execute on function economy.my_wallet(text) to authenticated;

/** Support et tests : créditer ou débiter un joueur (permission economy.grant), tracé. */
create or replace function economy.admin_grant(p_user uuid, p_pack text, p_currency text, p_amount bigint, p_note text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  b bigint;
begin
  if not core.authorize('economy.grant') then
    raise exception 'permission economy.grant requise' using errcode = '42501';
  end if;
  b := economy.move(p_user, p_pack, p_currency, p_amount, 'grant', p_note);
  insert into ops.audit_log (actor_id, action, target, after)
  values (auth.uid(), 'economy.grant', p_user::text, jsonb_build_object('pack', p_pack, 'currency', p_currency, 'amount', p_amount, 'note', p_note));
  return b;
end;
$$;
grant execute on function economy.admin_grant(uuid, text, text, bigint, text) to authenticated;

-- ─────────────────────────────── Collection ───────────────────────────────

create table player.collection (
  user_id     uuid not null references auth.users (id) on delete cascade,
  pack_slug   text not null,
  item_key    text not null,
  kind        text not null check (kind in ('variant', 'artifact')),
  step        smallint not null default 0 check (step >= 0),
  copies      int not null default 1 check (copies >= 1),
  obtained_at timestamptz not null default now(),
  primary key (user_id, pack_slug, item_key)
);
comment on column player.collection.step is 'Forme − 1 pour une variante, limit break (0–4) pour un artefact.';

/**
 * Le MC est offert (Q5) : sa variante de base entre dans la collection à la première visite.
 * Appelé par gacha.my_state.
 */
create or replace function player.ensure_mc(p_user uuid, p_pack text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into player.collection (user_id, pack_slug, item_key, kind)
  select p_user, p_pack, c -> 'variants' -> 0 ->> 'key', 'variant'
  from jsonb_array_elements(content.published_pack(p_pack) -> 'characters') c
  where c ->> 'category' = 'mc'
  on conflict do nothing;
$$;

-- ─────────────────────────────── Gacha ───────────────────────────────

create table gacha.banners (
  id           uuid primary key default gen_random_uuid(),
  pack_slug    text not null,
  key          text not null check (key ~ '^[a-z][a-z0-9_.]*$'),
  type         text not null check (type in ('char_limited', 'artifact_limited', 'standard', 'beginner')),
  title        jsonb not null default '{}',         -- { "fr": "…", "en": "…" }
  rules        jsonb not null,                      -- BannerRules (content-schema), validé par l'admin
  pool         jsonb not null,                      -- { featuredHigh?, featuredMid[], high[], mid[], common[] }
  catalog      jsonb not null,                      -- { clé: { kind, rank, maxSteps, star } }
  starts_at    timestamptz not null,
  ends_at      timestamptz,
  rerun_of     uuid references gacha.banners (id) on delete set null,
  created_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  unique (pack_slug, key),
  check (ends_at is null or ends_at > starts_at),
  check ((type in ('char_limited', 'artifact_limited')) = (pool ? 'featuredHigh'))
);
create index banners_live_idx on gacha.banners (pack_slug, starts_at, ends_at);

create table gacha.accounts (
  user_id      uuid not null references auth.users (id) on delete cascade,
  pack_slug    text not null,
  welcome_used boolean not null default false,
  primary key (user_id, pack_slug)
);

create table gacha.pity (
  user_id    uuid not null references auth.users (id) on delete cascade,
  pack_slug  text not null,
  grp        text not null check (grp in ('character', 'artifact', 'standard', 'beginner')),
  since_high int not null default 0,
  since_mid  int not null default 0,
  guaranteed boolean not null default false,
  primary key (user_id, pack_slug, grp)
);

create table gacha.requests (
  user_id         uuid not null references auth.users (id) on delete cascade,
  idempotency_key text not null check (char_length(idempotency_key) between 8 and 80),
  banner_id       uuid not null references gacha.banners (id),
  count           smallint not null,
  response        jsonb not null,
  created_at      timestamptz not null default now(),
  primary key (user_id, idempotency_key)
);

create table gacha.pulls (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  banner_id   uuid not null references gacha.banners (id),
  item_key    text not null,
  rank        text not null check (rank in ('high', 'mid', 'common')),
  featured    boolean not null,
  at          int not null,
  welcome     boolean not null default false,
  lost        boolean not null default false,
  step        smallint,
  shards      int not null default 0,
  created_at  timestamptz not null default now()
);
comment on table gacha.pulls is 'AJOUT SEUL : chaque tirage, pour l’historique du joueur et les statistiques.';
create index pulls_user_idx on gacha.pulls (user_id, created_at desc);
create index pulls_banner_idx on gacha.pulls (banner_id);

/** Groupe de pity d'un type de bannière (PITY_OF du moteur). */
create or replace function gacha.group_of(p_type text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_type when 'char_limited' then 'character' when 'artifact_limited' then 'artifact' else p_type end;
$$;

/** Chance de haut rang au n-ième tirage (highChance du moteur). */
create or replace function gacha.high_chance(r jsonb, n int)
returns double precision
language sql
immutable
set search_path = ''
as $$
  select case
    when n >= coalesce((r ->> 'hardPity')::int, 60) then 1.0
    else least(1.0, coalesce((r ->> 'baseHigh')::float8, 0.01)
      + case when n >= coalesce((r ->> 'softStart')::int, 46)
             then (n - coalesce((r ->> 'softStart')::int, 46) + 1) * coalesce((r ->> 'softStep')::float8, 0.07)
             else 0 end)
  end;
$$;

create or replace function gacha.pick(arr jsonb)
returns text
language sql
volatile
set search_path = ''
as $$
  select arr ->> floor(random() * jsonb_array_length(arr))::int;
$$;

/** Bannières visibles : en cours (et à venir pour l'équipe). */
create or replace function gacha.is_live(b gacha.banners)
returns boolean
language sql
stable
set search_path = ''
as $$
  select b.starts_at <= now() and (b.ends_at is null or b.ends_at > now());
$$;

/** État du joueur pour un pack : portefeuille, pity, bonus de bienvenue, collection. */
create or replace function gacha.my_state(p_pack text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  wallet jsonb;
begin
  if uid is null then raise exception 'connexion requise' using errcode = '42501'; end if;
  wallet := economy.my_wallet(p_pack);
  perform player.ensure_mc(uid, p_pack);
  insert into gacha.accounts (user_id, pack_slug) values (uid, p_pack) on conflict do nothing;
  return jsonb_build_object(
    'wallet', wallet,
    'welcomeUsed', (select welcome_used from gacha.accounts where user_id = uid and pack_slug = p_pack),
    'pity', coalesce((select jsonb_object_agg(grp, jsonb_build_object('sinceHigh', since_high, 'sinceMid', since_mid, 'guaranteed', guaranteed))
                      from gacha.pity where user_id = uid and pack_slug = p_pack), '{}'),
    'collection', coalesce((select jsonb_object_agg(item_key, step) from player.collection
                            where user_id = uid and pack_slug = p_pack), '{}')
  );
end;
$$;
grant execute on function gacha.my_state(text) to authenticated;

/**
 * Tirer `p_count` fois (1 ou 10) sur une bannière en cours.
 * Paie en tickets (rôle `rules.costCurrencyRole`), applique pity, bonus de bienvenue, 50/50 et garantie,
 * met la collection à jour (forme +1) et verse les éclats des doublons. Idempotent par `p_key`.
 */
create or replace function gacha.pull(p_banner uuid, p_count int, p_key text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  b gacha.banners;
  prev jsonb;
  v_grp text;
  ticket text;
  shard_cur text;
  v_welcome_used boolean;
  p gacha.pity;
  i int;
  n int;
  limited boolean;
  is_high boolean;
  featured boolean;
  welcome boolean;
  lost boolean;
  item text;
  rnk text;
  cat jsonb;
  cur_step smallint;
  new_step smallint;
  shards int;
  total_shards int := 0;
  results jsonb := '[]';
  resp jsonb;
begin
  if uid is null then raise exception 'connexion requise' using errcode = '42501'; end if;
  if p_count not in (1, 10) then raise exception 'tirage x1 ou x10' using errcode = '22023'; end if;

  -- Rejouer la même requête (réseau coupé, double clic) rend la même réponse, sans repayer.
  select response into prev from gacha.requests where user_id = uid and idempotency_key = p_key;
  if prev is not null then return prev || '{"replayed": true}'; end if;

  select * into b from gacha.banners where id = p_banner;
  if b.id is null or not gacha.is_live(b) then
    raise exception 'bannière fermée' using errcode = 'P0001', hint = 'banner_closed';
  end if;
  v_grp := gacha.group_of(b.type);
  limited := b.type in ('char_limited', 'artifact_limited');
  ticket := economy.currency_of(b.pack_slug, b.rules ->> 'costCurrencyRole');
  shard_cur := economy.currency_of(b.pack_slug, 'exchange');
  if ticket is null then raise exception 'monnaie de tirage introuvable dans le pack' using errcode = 'P0001'; end if;

  perform economy.my_wallet(b.pack_slug);
  perform player.ensure_mc(uid, b.pack_slug);
  perform economy.move(uid, b.pack_slug, ticket, -p_count, 'pull', b.key);

  insert into gacha.accounts (user_id, pack_slug) values (uid, b.pack_slug) on conflict do nothing;
  select a.welcome_used into v_welcome_used from gacha.accounts a where a.user_id = uid and a.pack_slug = b.pack_slug for update;
  insert into gacha.pity (user_id, pack_slug, grp) values (uid, b.pack_slug, v_grp) on conflict do nothing;
  select * into p from gacha.pity where user_id = uid and pack_slug = b.pack_slug and pity.grp = v_grp for update;

  for i in 1 .. p_count loop
    n := p.since_high + 1;
    welcome := false;
    lost := false;
    is_high := random() < gacha.high_chance(b.rules, n);
    if is_high then
      rnk := 'high';
      if not limited then
        featured := false;
      elsif coalesce((b.rules ->> 'welcomeGuaranteeEligible')::boolean, false) and not v_welcome_used then
        featured := true; welcome := true; v_welcome_used := true;
      elsif p.guaranteed then
        featured := true;
      else
        featured := random() < (b.rules ->> 'featuredRate')::float8;
        lost := not featured;
      end if;
      if featured then
        item := b.pool ->> 'featuredHigh';
      elsif jsonb_array_length(b.pool -> 'high') > 0 then
        item := gacha.pick(b.pool -> 'high');
      else
        item := b.pool ->> 'featuredHigh';
      end if;
      p.since_high := 0; p.since_mid := 0; p.guaranteed := lost;
    elsif p.since_mid + 1 >= coalesce((b.rules ->> 'midPity')::int, 10)
          or random() < coalesce((b.rules ->> 'baseMid')::float8, 0.09) then
      rnk := 'mid';
      featured := jsonb_array_length(b.pool -> 'featuredMid') > 0
                  and (jsonb_array_length(b.pool -> 'mid') = 0 or random() < 0.5);
      item := gacha.pick(case when featured then b.pool -> 'featuredMid' else b.pool -> 'mid' end);
      p.since_high := n; p.since_mid := 0;
    else
      rnk := 'common';
      featured := false;
      item := gacha.pick(b.pool -> 'common');
      p.since_high := n; p.since_mid := p.since_mid + 1;
    end if;

    -- Copie : 1re = obtenu, puis forme +1 ; au-delà du max, des éclats.
    cat := b.catalog -> item;
    select step into cur_step from player.collection
     where user_id = uid and pack_slug = b.pack_slug and item_key = item for update;
    if not found then
      insert into player.collection (user_id, pack_slug, item_key, kind) values (uid, b.pack_slug, item, cat ->> 'kind');
      new_step := 0; shards := 0;
    elsif cur_step < (cat ->> 'maxSteps')::int then
      new_step := cur_step + 1;
      shards := case rnk when 'high' then 10 when 'mid' then 2 else 0 end;
      update player.collection set step = new_step, copies = copies + 1
       where user_id = uid and pack_slug = b.pack_slug and item_key = item;
    else
      new_step := null;
      shards := case rnk when 'high' then 40 when 'mid' then 8 else 0 end;
      update player.collection set copies = copies + 1
       where user_id = uid and pack_slug = b.pack_slug and item_key = item;
    end if;
    total_shards := total_shards + shards;

    insert into gacha.pulls (user_id, banner_id, item_key, rank, featured, at, welcome, lost, step, shards)
    values (uid, b.id, item, rnk, featured, n, welcome, lost, new_step, shards);
    results := results || jsonb_build_object('item', item, 'rank', rnk, 'featured', featured, 'at', n,
      'welcome', welcome, 'lost', lost, 'step', new_step, 'isNew', cur_step is null, 'shards', shards);
    cur_step := null;
  end loop;

  update gacha.pity set since_high = p.since_high, since_mid = p.since_mid, guaranteed = p.guaranteed
   where user_id = uid and pack_slug = b.pack_slug and pity.grp = v_grp;
  update gacha.accounts set welcome_used = v_welcome_used where user_id = uid and pack_slug = b.pack_slug;
  if total_shards > 0 and shard_cur is not null then
    perform economy.move(uid, b.pack_slug, shard_cur, total_shards, 'shards', b.key);
  end if;

  resp := jsonb_build_object(
    'results', results,
    'pity', jsonb_build_object('sinceHigh', p.since_high, 'sinceMid', p.since_mid, 'guaranteed', p.guaranteed),
    'welcomeUsed', v_welcome_used,
    'wallet', (select jsonb_object_agg(currency_key, amount) from economy.balances where user_id = uid and pack_slug = b.pack_slug)
  );
  insert into gacha.requests (user_id, idempotency_key, banner_id, count, response) values (uid, p_key, b.id, p_count, resp);
  return resp;
end;
$$;
revoke execute on function gacha.pull(uuid, int, text) from public, anon;
grant execute on function gacha.pull(uuid, int, text) to authenticated;

-- ─────────────────────────────── Boutique d'échange ───────────────────────────────

create table economy.shop_items (
  id             uuid primary key default gen_random_uuid(),
  pack_slug      text not null,
  month          date not null,                         -- 1er du mois de la rotation
  kind           text not null check (kind in ('currency', 'copy')),
  item_key       text not null,                         -- monnaie (kind currency) ou objet du gacha (kind copy)
  amount         int not null default 1 check (amount > 0),
  price_currency text not null,
  price          int not null check (price > 0),
  per_user_limit int check (per_user_limit is null or per_user_limit > 0),
  ord            int not null default 0,
  catalog        jsonb,                                 -- pour kind copy : { kind, rank, maxSteps }
  check (month = date_trunc('month', month)::date),
  check (kind <> 'copy' or catalog is not null)
);
create index shop_items_month_idx on economy.shop_items (pack_slug, month);

create table economy.purchases (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  shop_item   uuid not null references economy.shop_items (id) on delete cascade,
  qty         int not null check (qty > 0),
  idempotency_key text not null,
  created_at  timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

/**
 * Acheter en boutique. Un personnage déjà à sa forme maximale n'est plus vendu (comme HSR).
 * Sert aussi à convertir la monnaie premium en tickets (articles « currency »).
 */
create or replace function economy.buy(p_item uuid, p_qty int, p_key text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  it economy.shop_items;
  bought int;
  cur smallint;
begin
  if uid is null then raise exception 'connexion requise' using errcode = '42501'; end if;
  if exists (select 1 from economy.purchases where user_id = uid and idempotency_key = p_key) then
    return jsonb_build_object('replayed', true, 'wallet', economy.my_wallet((select pack_slug from economy.shop_items where id = p_item)));
  end if;
  select * into it from economy.shop_items where id = p_item;
  if it.id is null or it.month <> date_trunc('month', now())::date then
    raise exception 'article indisponible' using errcode = 'P0001', hint = 'unavailable';
  end if;
  if p_qty < 1 or p_qty > 100 then raise exception 'quantité invalide' using errcode = '22023'; end if;
  select coalesce(sum(qty), 0) into bought from economy.purchases where user_id = uid and shop_item = it.id;
  if it.per_user_limit is not null and bought + p_qty > it.per_user_limit then
    raise exception 'limite d’achat atteinte' using errcode = 'P0001', hint = 'limit';
  end if;

  perform economy.my_wallet(it.pack_slug);
  perform economy.move(uid, it.pack_slug, it.price_currency, -(it.price::bigint * p_qty), 'shop', it.id::text);

  if it.kind = 'currency' then
    perform economy.move(uid, it.pack_slug, it.item_key, it.amount::bigint * p_qty, 'shop', it.id::text);
  else
    for i in 1 .. p_qty loop
      select step into cur from player.collection
       where user_id = uid and pack_slug = it.pack_slug and item_key = it.item_key for update;
      if not found then
        insert into player.collection (user_id, pack_slug, item_key, kind)
        values (uid, it.pack_slug, it.item_key, it.catalog ->> 'kind');
      elsif cur >= (it.catalog ->> 'maxSteps')::int then
        raise exception 'déjà à la forme maximale' using errcode = 'P0001', hint = 'maxed';
      else
        update player.collection set step = cur + 1, copies = copies + 1
         where user_id = uid and pack_slug = it.pack_slug and item_key = it.item_key;
      end if;
    end loop;
  end if;
  insert into economy.purchases (user_id, shop_item, qty, idempotency_key) values (uid, it.id, p_qty, p_key);
  return jsonb_build_object('wallet', economy.my_wallet(it.pack_slug));
end;
$$;
grant execute on function economy.buy(uuid, int, text) to authenticated;

-- ─────────────────────────────── RLS ───────────────────────────────

alter table economy.balances enable row level security;
alter table economy.ledger enable row level security;
alter table economy.starter_grants enable row level security;
alter table economy.shop_items enable row level security;
alter table economy.purchases enable row level security;
alter table player.collection enable row level security;
alter table gacha.banners enable row level security;
alter table gacha.accounts enable row level security;
alter table gacha.pity enable row level security;
alter table gacha.requests enable row level security;
alter table gacha.pulls enable row level security;

grant select on economy.balances, economy.ledger, economy.purchases, player.collection,
  gacha.accounts, gacha.pity, gacha.pulls to authenticated;
grant select on economy.shop_items, gacha.banners, economy.starter_grants to anon, authenticated;
grant insert, update, delete on gacha.banners, economy.shop_items, economy.starter_grants to authenticated;

-- Lecture de ses propres lignes, ou de tout avec economy.read_all. Aucune écriture directe : seulement les RPC.
do $$
declare t text;
begin
  foreach t in array array['economy.balances', 'economy.ledger', 'economy.purchases', 'player.collection',
                           'gacha.accounts', 'gacha.pity', 'gacha.pulls'] loop
    execute format($p$create policy "lire ses lignes" on %s for select to authenticated
      using (user_id = (select auth.uid()) or (select core.authorize('economy.read_all')))$p$, t);
  end loop;
end $$;

create policy "bannières : en cours pour tous, toutes pour l'équipe"
  on gacha.banners for select to anon, authenticated
  using ((starts_at <= now() and (ends_at is null or ends_at > now())) or (select core.authorize('banner.write')));
create policy "bannières : gérées avec banner.write"
  on gacha.banners for all to authenticated
  using ((select core.authorize('banner.write'))) with check ((select core.authorize('banner.write')));

create policy "boutique : mois en cours pour tous, tout pour l'équipe"
  on economy.shop_items for select to anon, authenticated
  using (month = date_trunc('month', now())::date or (select core.authorize('shop.manage')));
create policy "boutique : gérée avec shop.manage"
  on economy.shop_items for all to authenticated
  using ((select core.authorize('shop.manage'))) with check ((select core.authorize('shop.manage')));

create policy "bienvenue : lisible" on economy.starter_grants for select to anon, authenticated using (true);
create policy "bienvenue : gérée avec economy.grant" on economy.starter_grants for all to authenticated
  using ((select core.authorize('economy.grant'))) with check ((select core.authorize('economy.grant')));

-- Les bannières créées ou modifiées sont tracées.
create or replace function gacha.audit_banner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into ops.audit_log (actor_id, action, target, before, after)
  values (auth.uid(), 'banner.' || lower(tg_op), coalesce(new.key, old.key),
          case when tg_op <> 'INSERT' then to_jsonb(old) - 'pool' - 'catalog' end,
          case when tg_op <> 'DELETE' then to_jsonb(new) - 'pool' - 'catalog' end);
  return coalesce(new, old);
end;
$$;
create trigger banners_audit after insert or update or delete on gacha.banners
  for each row execute function gacha.audit_banner();
