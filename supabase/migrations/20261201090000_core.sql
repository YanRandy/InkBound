-- Sprint 3 · Identité, rôles et permissions (docs/03-database.md §3).
-- Les rôles d'un joueur sont copiés dans son jeton (claim `user_roles`) par le Custom Access Token Hook ;
-- les politiques RLS appellent ensuite core.authorize('permission') sans relire la base à chaque ligne.

create extension if not exists pgcrypto with schema extensions;

create schema if not exists core;
grant usage on schema core to anon, authenticated, service_role;

create type core.app_role as enum ('admin', 'dev', 'beta_tester', 'user');

create table core.profiles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar_url   text,
  locale       text not null default 'fr' check (locale in ('fr', 'en')),
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz
);
comment on table core.profiles is 'Profil public d’un joueur (un par compte).';

create table core.user_roles (
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       core.app_role not null,
  granted_by uuid references auth.users (id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);
comment on table core.user_roles is 'Rôles d’un compte ; un compte peut en cumuler plusieurs.';

create table core.permissions (
  key         text primary key check (key ~ '^[a-z_]+(\.[a-z_]+)+$'),
  description text not null
);

create table core.role_permissions (
  role           core.app_role not null,
  permission_key text not null references core.permissions (key) on delete cascade,
  primary key (role, permission_key)
);

insert into core.permissions (key, description) values
  ('profiles.read_all',  'Voir tous les profils'),
  ('roles.manage',       'Donner ou retirer des rôles'),
  ('saves.read_all',     'Lire les sauvegardes de tous les joueurs (débogage)'),
  ('saves.write_all',    'Modifier les sauvegardes de tous les joueurs'),
  ('flags.read_all',     'Voir tous les feature flags'),
  ('flags.manage',       'Créer et modifier les feature flags'),
  ('audit.read',         'Lire le journal d’audit'),
  ('bugs.report',        'Envoyer un rapport de bug depuis le jeu'),
  ('bugs.manage',        'Lire et traiter les rapports de bug'),
  ('content.read_draft', 'Lire le contenu en brouillon'),
  ('content.write',      'Modifier le contenu en brouillon'),
  ('pack.publish',       'Publier une version de content pack'),
  ('ingest.run',         'Lancer une ingestion de livre (IA)'),
  ('banner.write',       'Créer et modifier les bannières');

insert into core.role_permissions (role, permission_key)
select 'admin'::core.app_role, key from core.permissions
union all
select 'dev'::core.app_role, key from core.permissions
  where key in ('profiles.read_all', 'saves.read_all', 'flags.read_all', 'flags.manage', 'audit.read',
                'bugs.report', 'bugs.manage', 'content.read_draft', 'content.write', 'ingest.run')
union all
select 'beta_tester'::core.app_role, key from core.permissions where key in ('bugs.report', 'content.read_draft');

-- ─────────────────────────────── Fonctions d'autorisation ───────────────────────────────

/** Rôles du jeton courant (claim `user_roles` posé par le hook). */
create or replace function core.jwt_roles()
returns core.app_role[]
language sql
stable
set search_path = ''
as $$
  select coalesce(
    array(
      select r::core.app_role
      from jsonb_array_elements_text(coalesce(auth.jwt() -> 'user_roles', '[]'::jsonb)) as r
      where r in ('admin', 'dev', 'beta_tester', 'user')
    ),
    '{}'
  );
$$;

create or replace function core.has_role(wanted core.app_role)
returns boolean
language sql
stable
set search_path = ''
as $$
  select wanted = any (core.jwt_roles());
$$;

/** Vrai si un des rôles du jeton donne la permission. Utilisée dans les politiques RLS. */
create or replace function core.authorize(requested text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from core.role_permissions rp
    where rp.permission_key = requested
      and rp.role = any (core.jwt_roles())
  );
$$;

grant execute on function core.jwt_roles(), core.has_role(core.app_role), core.authorize(text)
  to anon, authenticated, service_role;

-- ─────────────────────────────── Custom Access Token Hook ───────────────────────────────
-- Activé dans supabase/config.toml ([auth.hook.custom_access_token]) et, sur le projet distant,
-- dans Authentication → Hooks.

create or replace function core.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  claims jsonb := coalesce(event -> 'claims', '{}'::jsonb);
  roles  jsonb;
begin
  select coalesce(jsonb_agg(ur.role order by ur.role), '[]'::jsonb)
    into roles
  from core.user_roles ur
  where ur.user_id = (event ->> 'user_id')::uuid;

  claims := jsonb_set(claims, '{user_roles}', roles);
  return jsonb_set(event, '{claims}', claims);
end;
$$;

grant usage on schema core to supabase_auth_admin;
grant execute on function core.custom_access_token_hook(jsonb) to supabase_auth_admin;
revoke execute on function core.custom_access_token_hook(jsonb) from authenticated, anon, public;
grant select on core.user_roles to supabase_auth_admin;

-- ─────────────────────────────── Inscription ───────────────────────────────

/** Nouveau compte → profil (pseudo tiré des métadonnées ou de l'e-mail) + rôle `user`. */
create or replace function core.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  wanted text := nullif(trim(new.raw_user_meta_data ->> 'display_name'), '');
begin
  insert into core.profiles (user_id, display_name, locale)
  values (
    new.id,
    left(coalesce(wanted, split_part(coalesce(new.email, 'joueur'), '@', 1), 'joueur'), 40),
    case when new.raw_user_meta_data ->> 'locale' = 'en' then 'en' else 'fr' end
  );
  insert into core.user_roles (user_id, role) values (new.id, 'user');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function core.handle_new_user();

-- ─────────────────────────────── RLS ───────────────────────────────

alter table core.profiles enable row level security;
alter table core.user_roles enable row level security;
alter table core.permissions enable row level security;
alter table core.role_permissions enable row level security;

grant select, update on core.profiles to authenticated;
grant select on core.user_roles, core.permissions, core.role_permissions to authenticated;
grant insert, delete on core.user_roles to authenticated;

create policy "profil : le sien ou tous avec profiles.read_all"
  on core.profiles for select to authenticated
  using (user_id = (select auth.uid()) or (select core.authorize('profiles.read_all')));

-- Le joueur change son pseudo, son avatar et sa langue ; pas l'identifiant ni les dates.
create policy "profil : modifier le sien"
  on core.profiles for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
revoke update on core.profiles from authenticated;
grant update (display_name, avatar_url, locale, last_seen_at) on core.profiles to authenticated;

create policy "rôles : les siens ou tous avec roles.manage"
  on core.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select core.authorize('roles.manage')));

create policy "rôles : lus par le hook d'authentification"
  on core.user_roles for select to supabase_auth_admin
  using (true);

create policy "rôles : donner avec roles.manage"
  on core.user_roles for insert to authenticated
  with check ((select core.authorize('roles.manage')) and granted_by = (select auth.uid()));

create policy "rôles : retirer avec roles.manage (sauf son propre rôle admin)"
  on core.user_roles for delete to authenticated
  using ((select core.authorize('roles.manage')) and not (user_id = (select auth.uid()) and role = 'admin'));

create policy "permissions : lisibles par tout compte connecté"
  on core.permissions for select to authenticated using (true);

create policy "rôles→permissions : lisibles par tout compte connecté"
  on core.role_permissions for select to authenticated using (true);
