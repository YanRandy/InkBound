-- Sprint 4 · Modèle de contenu (docs/03-database.md §6, décision du 01/12/2026).
--
-- Chaque type de contenu a sa table, par version de pack : quelques colonnes typées pour filtrer
-- et trier, et `data` = l'objet complet tel que le décrit @inkbound/content-schema (le même schéma
-- zod que les fichiers YAML). Les formes restent dans `data` de leur variante.
-- Une version est un brouillon modifiable jusqu'à sa publication ; publiée, elle est figée et
-- porte le pack compilé (`compiled`) que le jeu télécharge.

create extension if not exists pg_trgm with schema extensions;

create schema if not exists content;
grant usage on schema content to anon, authenticated, service_role;

create table content.packs (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z][a-z0-9_]*$'),
  book       text,
  created_at timestamptz not null default now()
);

create table content.pack_versions (
  id           uuid primary key default gen_random_uuid(),
  pack_id      uuid not null references content.packs (id) on delete cascade,
  semver       text not null check (semver ~ '^\d+\.\d+\.\d+$'),
  status       text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  based_on     uuid references content.pack_versions (id) on delete set null,
  meta         jsonb not null,
  compiled     jsonb,
  notes        text not null default '',
  created_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  published_by uuid references auth.users (id) on delete set null,
  published_at timestamptz,
  unique (pack_id, semver),
  check ((status = 'draft') = (compiled is null))
);
comment on table content.pack_versions is 'Versions d’un pack : un seul brouillon à la fois ; publiée = figée.';
create unique index pack_versions_one_draft on content.pack_versions (pack_id) where status = 'draft';

/** Tri SemVer numérique (« 0.10.0 » > « 0.9.0 »). */
create or replace function content.semver_rank(v text)
returns int[]
language sql
immutable
set search_path = ''
as $$
  select array[split_part(v, '.', 1)::int, split_part(v, '.', 2)::int, split_part(v, '.', 3)::int];
$$;

-- ─────────────────────────────── Tables de contenu ───────────────────────────────

create table content.power_tiers (
  pack_version_id uuid not null references content.pack_versions (id) on delete cascade,
  key  text not null,
  ord  int not null,
  star smallint not null check (star between 1 and 10),
  data jsonb not null,
  primary key (pack_version_id, key)
  -- Pas de contrainte unique sur ord : réordonner échange deux lignes envoyées séparément ;
  -- les doublons sont refusés par la validation du pack avant publication.
);

create table content.stat_defs (
  pack_version_id uuid not null references content.pack_versions (id) on delete cascade,
  key  text not null,
  ord  int not null default 0,
  data jsonb not null,
  primary key (pack_version_id, key)
);

create table content.currency_defs (
  pack_version_id uuid not null references content.pack_versions (id) on delete cascade,
  key  text not null,
  role text not null,
  ord  int not null default 0,
  data jsonb not null,
  primary key (pack_version_id, key)
);

create table content.flag_defs (
  pack_version_id uuid not null references content.pack_versions (id) on delete cascade,
  key  text not null,
  ord  int not null default 0,
  data jsonb not null,
  primary key (pack_version_id, key)
);

create table content.characters (
  pack_version_id uuid not null references content.pack_versions (id) on delete cascade,
  key      text not null,
  category text not null check (category in ('mc', 'main', 'secondary', 'npc', 'antagonist', 'fodder_unit', 'beast')),
  ord      int not null default 0,
  data     jsonb not null,   -- Character sans `variants`
  primary key (pack_version_id, key)
);
create unique index characters_one_mc on content.characters (pack_version_id) where category = 'mc';

create table content.character_variants (
  pack_version_id uuid not null,
  character_key   text not null,
  key       text not null,
  base_star smallint not null check (base_star between 1 and 10),
  max_star  smallint not null check (max_star between 1 and 10),
  ord       int not null default 0,
  data      jsonb not null,  -- CharacterVariant complète, formes comprises
  primary key (pack_version_id, key),
  foreign key (pack_version_id, character_key)
    references content.characters (pack_version_id, key) on delete cascade on update cascade,
  check (max_star >= base_star)
);

create table content.artifacts (
  pack_version_id uuid not null references content.pack_versions (id) on delete cascade,
  key  text not null,
  star smallint not null check (star between 1 and 10),
  ord  int not null default 0,
  data jsonb not null,
  primary key (pack_version_id, key)
);

create table content.skills (
  pack_version_id uuid not null references content.pack_versions (id) on delete cascade,
  key  text not null,
  kind text not null check (kind in ('passive', 'active', 'unique', 'career')),
  ord  int not null default 0,
  data jsonb not null,
  primary key (pack_version_id, key)
);

/** Le reste du pack (événements, tables, carrière, cartes de soutien) : une ligne par élément. */
create table content.items (
  pack_version_id uuid not null references content.pack_versions (id) on delete cascade,
  kind text not null check (kind in ('event', 'table', 'career_scenario', 'support_card')),
  key  text not null,
  ord  int not null default 0,
  data jsonb not null,
  primary key (pack_version_id, kind, key)
);

/** Textes traduits du pack (clé i18n → texte), cherchables (pg_trgm). */
create table content.texts (
  pack_version_id uuid not null references content.pack_versions (id) on delete cascade,
  locale text not null check (locale ~ '^[a-z]{2}$'),
  key    text not null,
  text   text not null,
  primary key (pack_version_id, locale, key)
);
create index texts_trgm on content.texts using gin (text extensions.gin_trgm_ops);
create index characters_key_trgm on content.characters using gin (key extensions.gin_trgm_ops);

-- ─────────────────────────────── Une version publiée est figée ───────────────────────────────

create or replace function content.guard_draft()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  vid uuid := coalesce(new.pack_version_id, old.pack_version_id);
  st text;
begin
  select status into st from content.pack_versions where id = vid;
  if st is distinct from 'draft' then
    raise exception 'version % figée (%): crée un brouillon pour la modifier', vid, st using errcode = '42501';
  end if;
  update content.pack_versions set updated_at = now() where id = vid;
  return coalesce(new, old);
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['power_tiers', 'stat_defs', 'currency_defs', 'flag_defs', 'characters',
                           'character_variants', 'artifacts', 'skills', 'items', 'texts'] loop
    execute format('create trigger %I before insert or update or delete on content.%I
                    for each row execute function content.guard_draft()', t || '_draft_only', t);
  end loop;
end $$;

create or replace function content.guard_version()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status <> 'draft' and (new.meta is distinct from old.meta or new.compiled is distinct from old.compiled
                                or new.semver is distinct from old.semver) then
    raise exception 'version publiée figée' using errcode = '42501';
  end if;
  if old.status = 'archived' and new.status <> 'archived' then
    raise exception 'une version archivée ne revient pas' using errcode = '42501';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger pack_versions_guard before update on content.pack_versions
  for each row execute function content.guard_version();

-- ─────────────────────────────── RPC ───────────────────────────────

/**
 * Nouveau brouillon d'un pack : copie toute la dernière version publiée, SemVer +0.0.1.
 * Sans version publiée : brouillon vide en 0.1.0 (avec `meta`).
 */
create or replace function content.create_draft(p_pack_slug text, p_meta jsonb default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  pk uuid;
  src content.pack_versions;
  nid uuid;
  nv int[];
begin
  if not core.authorize('content.write') then
    raise exception 'permission content.write requise' using errcode = '42501';
  end if;
  insert into content.packs (slug) values (p_pack_slug) on conflict (slug) do nothing;
  select id into pk from content.packs where slug = p_pack_slug;
  if exists (select 1 from content.pack_versions where pack_id = pk and status = 'draft') then
    raise exception 'un brouillon existe déjà pour %', p_pack_slug using errcode = '23505';
  end if;
  select * into src from content.pack_versions
   where pack_id = pk and status = 'published'
   order by content.semver_rank(semver) desc limit 1;

  if src.id is null then
    if p_meta is null then
      raise exception 'premier brouillon : meta requis' using errcode = '22023';
    end if;
    insert into content.pack_versions (pack_id, semver, meta, created_by)
    values (pk, '0.1.0', p_meta, auth.uid()) returning id into nid;
    return nid;
  end if;

  nv := content.semver_rank(src.semver);
  insert into content.pack_versions (pack_id, semver, based_on, meta, created_by)
  values (pk, format('%s.%s.%s', nv[1], nv[2], nv[3] + 1), src.id,
          jsonb_set(src.meta, '{version}', to_jsonb(format('%s.%s.%s', nv[1], nv[2], nv[3] + 1))), auth.uid())
  returning id into nid;

  insert into content.power_tiers select nid, key, ord, star, data from content.power_tiers where pack_version_id = src.id;
  insert into content.stat_defs select nid, key, ord, data from content.stat_defs where pack_version_id = src.id;
  insert into content.currency_defs select nid, key, role, ord, data from content.currency_defs where pack_version_id = src.id;
  insert into content.flag_defs select nid, key, ord, data from content.flag_defs where pack_version_id = src.id;
  insert into content.characters select nid, key, category, ord, data from content.characters where pack_version_id = src.id;
  insert into content.character_variants
    select nid, character_key, key, base_star, max_star, ord, data from content.character_variants where pack_version_id = src.id;
  insert into content.artifacts select nid, key, star, ord, data from content.artifacts where pack_version_id = src.id;
  insert into content.skills select nid, key, kind, ord, data from content.skills where pack_version_id = src.id;
  insert into content.items select nid, kind, key, ord, data from content.items where pack_version_id = src.id;
  insert into content.texts select nid, locale, key, text from content.texts where pack_version_id = src.id;
  return nid;
end;
$$;

/**
 * Publie un brouillon. `p_compiled` est le pack assemblé et validé par l'admin avec
 * @inkbound/content-schema (le même code que le build du jeu). La base vérifie le reste :
 * permission, statut, SemVer supérieure à la dernière publiée, cohérence avec les tables.
 * L'ancienne version publiée passe en « archived ».
 */
create or replace function content.publish_version(p_version_id uuid, p_semver text, p_compiled jsonb, p_notes text default '')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v content.pack_versions;
  last text;
  n_chars int;
begin
  if not core.authorize('pack.publish') then
    raise exception 'permission pack.publish requise' using errcode = '42501';
  end if;
  select * into v from content.pack_versions where id = p_version_id for update;
  if v.id is null or v.status <> 'draft' then
    raise exception 'seul un brouillon se publie' using errcode = '22023';
  end if;
  if p_semver !~ '^\d+\.\d+\.\d+$' then
    raise exception 'SemVer invalide : %', p_semver using errcode = '22023';
  end if;
  select semver into last from content.pack_versions
   where pack_id = v.pack_id and status in ('published', 'archived')
   order by content.semver_rank(semver) desc limit 1;
  if last is not null and content.semver_rank(p_semver) <= content.semver_rank(last) then
    raise exception 'la version % doit dépasser %', p_semver, last using errcode = '22023';
  end if;
  select count(*) into n_chars from content.characters where pack_version_id = v.id;
  if jsonb_array_length(coalesce(p_compiled -> 'characters', '[]')) <> n_chars
     or p_compiled -> 'meta' ->> 'slug' is distinct from (select slug from content.packs where id = v.pack_id)
     or p_compiled -> 'meta' ->> 'version' is distinct from p_semver then
    raise exception 'le pack compilé ne correspond pas au brouillon' using errcode = '22023';
  end if;

  update content.pack_versions set status = 'archived'
   where pack_id = v.pack_id and status = 'published';
  update content.pack_versions
     set semver = p_semver, meta = jsonb_set(meta, '{version}', to_jsonb(p_semver)),
         compiled = p_compiled, status = 'published', notes = coalesce(p_notes, ''),
         published_by = auth.uid(), published_at = now()
   where id = v.id;

  insert into ops.audit_log (actor_id, action, target, after)
  values (auth.uid(), 'pack.publish', (select slug from content.packs where id = v.pack_id) || '@' || p_semver,
          jsonb_build_object('version_id', v.id, 'notes', p_notes));
  return jsonb_build_object('id', v.id, 'semver', p_semver);
end;
$$;

/** Recherche dans un brouillon ou une version : personnages et textes (pg_trgm). */
create or replace function content.search(p_version_id uuid, p_query text, p_limit int default 20)
returns table (kind text, key text, label text, score real)
language sql
stable
security invoker
set search_path = ''
as $$
  (
    select 'text', t.key, t.text, extensions.similarity(t.text, p_query)
    from content.texts t
    where t.pack_version_id = p_version_id and t.text operator(extensions.%) p_query
    union all
    select 'character', c.key, c.key, extensions.similarity(c.key, p_query)
    from content.characters c
    where c.pack_version_id = p_version_id and c.key operator(extensions.%) p_query
  )
  order by 4 desc
  limit least(greatest(p_limit, 1), 100);
$$;

revoke execute on function content.create_draft(text, jsonb) from public, anon;
revoke execute on function content.publish_version(uuid, text, jsonb, text) from public, anon;
grant execute on function content.create_draft(text, jsonb), content.publish_version(uuid, text, jsonb, text),
  content.search(uuid, text, int) to authenticated;
grant execute on function content.semver_rank(text) to anon, authenticated;

-- ─────────────────────────────── RLS ───────────────────────────────

alter table content.packs enable row level security;
alter table content.pack_versions enable row level security;
grant select on content.packs, content.pack_versions to anon, authenticated;
grant update (notes, meta) on content.pack_versions to authenticated;

create policy "packs : lisibles par tous" on content.packs for select to anon, authenticated using (true);
create policy "versions : publiées pour tous, brouillons avec content.read_draft"
  on content.pack_versions for select to anon, authenticated
  using (status = 'published' or (select core.authorize('content.read_draft')));
create policy "versions : brouillon modifiable avec content.write"
  on content.pack_versions for update to authenticated
  using (status = 'draft' and (select core.authorize('content.write')))
  with check (status = 'draft');

do $$
declare t text;
begin
  foreach t in array array['power_tiers', 'stat_defs', 'currency_defs', 'flag_defs', 'characters',
                           'character_variants', 'artifacts', 'skills', 'items', 'texts'] loop
    execute format('alter table content.%I enable row level security', t);
    execute format('grant select on content.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on content.%I to authenticated', t);
    -- Lecture : contenu publié pour tous (débogage, codex), brouillons pour les rôles qui ont content.read_draft.
    execute format($p$create policy "lecture" on content.%I for select to anon, authenticated
      using (exists (select 1 from content.pack_versions v where v.id = pack_version_id
                     and (v.status = 'published' or (select core.authorize('content.read_draft')))))$p$, t);
    -- Écriture : seulement dans un brouillon, avec content.write (le trigger refuse aussi les versions figées).
    execute format($p$create policy "écriture" on content.%I for all to authenticated
      using ((select core.authorize('content.write')))
      with check ((select core.authorize('content.write')))$p$, t);
  end loop;
end $$;
