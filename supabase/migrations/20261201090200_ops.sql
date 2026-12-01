-- Sprint 3 · Feature flags, journal d'audit, rapports de bug (docs/03-database.md §10).

create schema if not exists ops;
grant usage on schema ops to anon, authenticated, service_role;

create table ops.feature_flags (
  key             text primary key check (key ~ '^[a-z][a-z0-9_.]*$'),
  description     text not null default '',
  enabled         boolean not null default false,
  roles           core.app_role[] not null default '{admin,dev}',
  rollout_percent smallint not null default 0 check (rollout_percent between 0 and 100),
  updated_at      timestamptz not null default now()
);
comment on table ops.feature_flags is
  'Fonctions activables : visibles pour les rôles listés, plus un pourcentage stable des autres joueurs.';

create table ops.audit_log (
  id         bigint generated always as identity primary key,
  actor_id   uuid references auth.users (id) on delete set null,
  action     text not null,
  target     text,
  before     jsonb,
  after      jsonb,
  created_at timestamptz not null default now()
);
comment on table ops.audit_log is 'AJOUT SEUL : actions des admins et des devs.';
create index audit_log_created_idx on ops.audit_log (created_at desc);

create table ops.bug_reports (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  description     text not null check (char_length(description) between 5 and 4000),
  context         jsonb not null default '{}' check (pg_column_size(context) <= 65536),
  screenshot_path text,
  engine_version  text,
  seed            text,
  status          text not null default 'open' check (status in ('open', 'triaged', 'fixed', 'wontfix', 'duplicate')),
  created_at      timestamptz not null default now()
);
create index bug_reports_status_idx on ops.bug_reports (status, created_at desc);

-- ─────────────────────────────── Fonctions ───────────────────────────────

/** Hachage stable 0–99 d'un compte pour un flag (même joueur → même réponse). */
create or replace function ops.rollout_bucket(flag text, uid uuid)
returns smallint
language sql
immutable
set search_path = ''
as $$
  select (('x' || substr(md5(flag || ':' || uid::text), 1, 8))::bit(32)::bigint % 100)::smallint;
$$;

/** Flags actifs pour le joueur connecté (lu au démarrage par le composable useFeature). */
create or replace function ops.my_features()
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(f.key order by f.key), '{}')
  from ops.feature_flags f
  where f.enabled
    and (
      f.roles && core.jwt_roles()
      or (auth.uid() is not null and ops.rollout_bucket(f.key, auth.uid()) < f.rollout_percent)
    );
$$;
grant execute on function ops.my_features() to anon, authenticated;

/** Toute modification d'un flag est tracée dans le journal d'audit. */
create or replace function ops.audit_flag_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into ops.audit_log (actor_id, action, target, before, after)
  values (
    auth.uid(),
    'flag.' || lower(tg_op),
    coalesce(new.key, old.key),
    case when tg_op <> 'INSERT' then to_jsonb(old) end,
    case when tg_op <> 'DELETE' then to_jsonb(new) end
  );
  if tg_op = 'DELETE' then
    return old;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger feature_flags_audit
  before insert or update or delete on ops.feature_flags
  for each row execute function ops.audit_flag_change();

/** Rôles donnés ou retirés : tracés aussi. */
create or replace function ops.audit_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into ops.audit_log (actor_id, action, target, before, after)
  values (
    auth.uid(),
    'role.' || lower(tg_op),
    coalesce(new.user_id, old.user_id)::text,
    case when tg_op = 'DELETE' then to_jsonb(old) end,
    case when tg_op = 'INSERT' then to_jsonb(new) end
  );
  return coalesce(new, old);
end;
$$;

create trigger user_roles_audit
  after insert or delete on core.user_roles
  for each row execute function ops.audit_role_change();

-- ─────────────────────────────── RLS ───────────────────────────────

alter table ops.feature_flags enable row level security;
alter table ops.audit_log enable row level security;
alter table ops.bug_reports enable row level security;

grant select, insert, update, delete on ops.feature_flags to authenticated;
grant select on ops.audit_log to authenticated;
grant select, insert on ops.bug_reports to authenticated;
grant update (status) on ops.bug_reports to authenticated;

create policy "flags : lire avec flags.read_all"
  on ops.feature_flags for select to authenticated
  using ((select core.authorize('flags.read_all')));
create policy "flags : créer avec flags.manage"
  on ops.feature_flags for insert to authenticated
  with check ((select core.authorize('flags.manage')));
create policy "flags : modifier avec flags.manage"
  on ops.feature_flags for update to authenticated
  using ((select core.authorize('flags.manage')))
  with check ((select core.authorize('flags.manage')));
create policy "flags : supprimer avec flags.manage"
  on ops.feature_flags for delete to authenticated
  using ((select core.authorize('flags.manage')));

-- Ajout seul : aucune politique d'insert/update/delete pour les clients (seuls les triggers écrivent).
create policy "audit : lire avec audit.read"
  on ops.audit_log for select to authenticated
  using ((select core.authorize('audit.read')));

create policy "bugs : envoyer avec bugs.report"
  on ops.bug_reports for insert to authenticated
  with check (user_id = (select auth.uid()) and (select core.authorize('bugs.report')));
create policy "bugs : les siens ou tous avec bugs.manage"
  on ops.bug_reports for select to authenticated
  using (user_id = (select auth.uid()) or (select core.authorize('bugs.manage')));
create policy "bugs : changer le statut avec bugs.manage"
  on ops.bug_reports for update to authenticated
  using ((select core.authorize('bugs.manage')))
  with check ((select core.authorize('bugs.manage')));

insert into ops.feature_flags (key, description, enabled, roles, rollout_percent) values
  ('career', 'Mode Carrière (Uma-like)', true, '{admin,dev,beta_tester}', 100),
  ('cloud_saves', 'Synchronisation des sauvegardes dans le cloud', true, '{admin,dev,beta_tester,user}', 100),
  ('bug_report_button', 'Bouton « Signaler un bug » en jeu', true, '{admin,dev,beta_tester}', 0);
