-- Sprint 3 · Sauvegardes dans le cloud (docs/03-database.md §9).
-- Règle de synchronisation : le dernier qui écrit gagne, mais l'écrasement est signalé.
-- Chaque écriture envoie la révision sur laquelle l'appareil s'est basé ; si la révision du serveur
-- a bougé entre-temps (autre appareil), l'ancienne version part dans player.save_conflicts
-- (récupérable) et la réponse porte `conflict: true`.

create schema if not exists player;
grant usage on schema player to authenticated, service_role;

create table player.saves (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  mode           text not null check (mode in ('life', 'career', 'story_basic', 'story_interactive')),
  slot           smallint not null default 0 check (slot between 0 and 9),
  pack_key       text not null check (char_length(pack_key) between 1 and 80),
  seed           text,
  state          jsonb not null,
  engine_version text not null,
  revision       integer not null default 1 check (revision > 0),
  device_id      text check (char_length(device_id) <= 64),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (user_id, mode, slot)
);
comment on table player.saves is 'Partie en cours par mode et emplacement (Vie libre, Carrière, Histoire).';
create index saves_user_updated_idx on player.saves (user_id, updated_at desc);

create table player.save_conflicts (
  id               bigint generated always as identity primary key,
  save_id          uuid not null references player.saves (id) on delete cascade,
  user_id          uuid not null references auth.users (id) on delete cascade,
  state            jsonb not null,
  revision         integer not null,
  device_id        text,
  saved_at         timestamptz not null,
  overwritten_at   timestamptz not null default now(),
  overwritten_by   text
);
comment on table player.save_conflicts is 'Versions écrasées par un autre appareil (les 10 dernières par sauvegarde).';
create index save_conflicts_save_idx on player.save_conflicts (save_id, overwritten_at desc);

alter table player.saves enable row level security;
alter table player.save_conflicts enable row level security;

grant select, delete on player.saves to authenticated;
grant select on player.save_conflicts to authenticated;

create policy "sauvegardes : les siennes ou toutes avec saves.read_all"
  on player.saves for select to authenticated
  using (user_id = (select auth.uid()) or (select core.authorize('saves.read_all')));

create policy "sauvegardes : supprimer les siennes"
  on player.saves for delete to authenticated
  using (user_id = (select auth.uid()) or (select core.authorize('saves.write_all')));

create policy "conflits : les siens ou tous avec saves.read_all"
  on player.save_conflicts for select to authenticated
  using (user_id = (select auth.uid()) or (select core.authorize('saves.read_all')));

/**
 * Écrit une sauvegarde (création ou mise à jour). Passe par cette fonction plutôt que par
 * un INSERT/UPDATE direct, pour garder la révision et l'historique des conflits cohérents.
 *
 * p_base_revision : la révision que l'appareil avait lue (null = l'appareil n'en connaît aucune).
 * Retour : { id, revision, updated_at, conflict, overwritten_revision }.
 */
create or replace function player.put_save(
  p_mode text,
  p_slot smallint,
  p_pack_key text,
  p_seed text,
  p_state jsonb,
  p_engine_version text,
  p_base_revision integer default null,
  p_device_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  cur player.saves;
  conflict boolean := false;
  res player.saves;
begin
  if uid is null then
    raise exception 'connexion requise' using errcode = '42501';
  end if;
  if pg_column_size(p_state) > 1048576 then
    raise exception 'sauvegarde trop lourde (1 Mo au plus)' using errcode = '54000';
  end if;

  select * into cur from player.saves
  where user_id = uid and mode = p_mode and slot = p_slot
  for update;

  if not found then
    insert into player.saves (user_id, mode, slot, pack_key, seed, state, engine_version, device_id)
    values (uid, p_mode, p_slot, p_pack_key, p_seed, p_state, p_engine_version, p_device_id)
    returning * into res;
    -- Une sauvegarde existait ailleurs pour cet appareil mais a été supprimée : pas un conflit.
    return jsonb_build_object('id', res.id, 'revision', res.revision, 'updated_at', res.updated_at,
                              'conflict', false, 'overwritten_revision', null);
  end if;

  conflict := p_base_revision is distinct from cur.revision
              and coalesce(cur.device_id, '') is distinct from coalesce(p_device_id, '');
  if conflict then
    insert into player.save_conflicts (save_id, user_id, state, revision, device_id, saved_at, overwritten_by)
    values (cur.id, uid, cur.state, cur.revision, cur.device_id, cur.updated_at, p_device_id);
    delete from player.save_conflicts
    where id in (
      select id from player.save_conflicts where save_id = cur.id
      order by overwritten_at desc, id desc offset 10
    );
  end if;

  update player.saves
     set pack_key = p_pack_key, seed = p_seed, state = p_state, engine_version = p_engine_version,
         revision = cur.revision + 1, device_id = p_device_id, updated_at = now()
   where id = cur.id
  returning * into res;

  return jsonb_build_object('id', res.id, 'revision', res.revision, 'updated_at', res.updated_at,
                            'conflict', conflict,
                            'overwritten_revision', case when conflict then cur.revision end);
end;
$$;

revoke execute on function player.put_save(text, smallint, text, text, jsonb, text, integer, text) from public, anon;
grant execute on function player.put_save(text, smallint, text, text, jsonb, text, integer, text) to authenticated;
