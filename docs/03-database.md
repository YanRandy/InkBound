# 03 — Base de données (PostgreSQL / Supabase)

> Version v0.2 — 30/11/2026. Schéma **brouillon** : il sera transformé en migrations SQL au Sprint 3.
> Inspiré de : la pity des gacha HoYoverse, les cartes de soutien et l'héritage d'Uma Musume, l'inventaire et les stats de Heroic Labs Hiro (pity en stat privée, tickets en objets), et les bonnes pratiques de system design gacha (historique en ajout seul, ledger, idempotence).

## Sommaire
1. [Principes](#1-principes)
2. [Vue d'ensemble (schémas)](#2-vue-densemble-schémas)
3. [Identité, rôles, permissions](#3-identité-rôles-permissions)
4. [Livres, éditions, sources](#4-livres-éditions-sources)
5. [Monde extrait (entités génériques)](#5-monde-extrait-entités-génériques)
6. [Content pack : puissance, stats, personnages, formes, variantes, artefacts](#6-content-pack)
7. [Gacha](#7-gacha)
8. [Économie : monnaies, ledger, boutiques](#8-économie)
9. [Joueur : collection, équipe, Vétérans, carrière, histoire, vie, idle](#9-joueur)
10. [Ops : feature flags, audit, rapports](#10-ops)
11. [RLS et sécurité](#11-rls-et-sécurité)
12. [Index et performances](#12-index-et-performances)
13. [Diagramme ER simplifié](#13-diagramme-er-simplifié)

---

## 1. Principes
1. **Multi-livres partout** : toute donnée de contenu porte un `book_id` (ou un `pack_version_id`).
2. **Contenu versionné** : le jeu lit une **version publiée** de content pack (immuable). L'admin travaille sur un brouillon.
3. **Serveur autoritaire** pour tout ce qui a de la valeur : tirages, monnaies, récompenses. Le client ne fait que demander.
4. **Ajout seul** pour l'historique (tirages, ledger, audit). On ne fait jamais `UPDATE` ni `DELETE` dessus.
5. **Idempotence** : chaque opération payante porte une `idempotency_key` unique.
6. **JSONB** pour les parties flexibles (effets, conditions, kits), **colonnes typées** pour ce qu'on filtre ou joint.
7. **Pas de texte intégral** des livres : des faits, des résumés courts (≤ 300 caractères), des références de chapitre.

## 2. Vue d'ensemble (schémas)
| Schéma | Contenu |
|---|---|
| `auth` | Géré par Supabase (users) |
| `core` | profils, rôles, permissions |
| `source` | livres, éditions, fichiers, chapitres, jobs d'ingestion |
| `world` | entités extraites, relations, faits, conflits |
| `content` | content packs : puissance, stats, personnages, formes, variantes, artefacts, événements, scénarios, histoire |
| `gacha` | bannières, pools, taux, pity, tirages |
| `economy` | monnaies, soldes, ledger, boutiques |
| `player` | collection, équipes, Vétérans, carrières, sauvegardes, idle, succès |
| `ops` | feature flags, audit, rapports de bug |

---

## 3. Identité, rôles, permissions
```sql
create type core.app_role as enum ('admin', 'dev', 'beta_tester', 'user');

create table core.profiles (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  display_name   text not null,
  avatar_url     text,
  locale         text not null default 'fr',
  created_at     timestamptz not null default now(),
  last_seen_at   timestamptz
);

create table core.user_roles (               -- un utilisateur peut cumuler plusieurs rôles
  user_id  uuid references auth.users(id) on delete cascade,
  role     core.app_role not null,
  granted_by uuid references auth.users(id),
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table core.permissions (
  key         text primary key,               -- ex. 'banner.write', 'ingest.run', 'pack.publish'
  description text
);

create table core.role_permissions (
  role core.app_role,
  permission_key text references core.permissions(key),
  primary key (role, permission_key)
);
```
- Un **Custom Access Token Hook** injecte `user_roles` dans le JWT. Les politiques RLS appellent `core.authorize('banner.write')`.
- Un trigger `on auth.users insert` crée le `profile` et le rôle `user`.

---

## 4. Livres, éditions, sources
```sql
create table source.books (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,           -- 'reverend-insanity'
  title       text not null,
  author      text,
  original_language text,
  created_at  timestamptz default now()
);

create table source.editions (                -- traduction ou version
  id        uuid primary key default gen_random_uuid(),
  book_id   uuid not null references source.books(id),
  label     text not null,                    -- 'EN – fan translation', 'FR – v2'
  language  text not null,
  is_canon_reference boolean default false
);

create table source.files (
  id          uuid primary key default gen_random_uuid(),
  edition_id  uuid not null references source.editions(id),
  filename    text not null,                  -- 'reverend-insanity-c1-c500.epub'
  format      text check (format in ('epub','pdf')),
  sha256      text unique not null,           -- détecte un re-import du même fichier
  chapter_from int, chapter_to int,           -- détectés au parsing
  storage_path text,                          -- bucket PRIVÉ, jamais public
  uploaded_by uuid references auth.users(id),
  uploaded_at timestamptz default now()
);

create table source.chapters (
  id          uuid primary key default gen_random_uuid(),
  edition_id  uuid not null references source.editions(id),
  number      int not null,
  title       text,
  file_id     uuid references source.files(id),
  word_count  int,
  summary     text check (char_length(summary) <= 300),
  text_hash   text,                           -- dédoublonnage des chevauchements entre fichiers
  unique (edition_id, number)
);

create table source.ingestion_jobs (
  id          uuid primary key default gen_random_uuid(),
  book_id     uuid references source.books(id),
  stage       text check (stage in ('parse','extract','merge','review','compile')),
  status      text check (status in ('queued','running','done','failed','cancelled')),
  params      jsonb,                          -- plage de chapitres, modèle, budget
  cost_estimate_usd numeric, cost_actual_usd numeric,
  budget_cap_usd numeric not null,            -- plafond dur du job (voir 05-ingestion §Budget)
  model       text,                           -- 'claude-haiku-5-5', 'claude-sonnet-5-5'
  requested_by uuid references auth.users(id),
  log         jsonb,
  started_at  timestamptz, finished_at timestamptz
);

-- Quota : 2 jobs d'extraction IA par jour (tous admins confondus), vérifié par la RPC ingest.start_job()
create table source.ai_usage_daily (
  day        date primary key,
  jobs_count int not null default 0 check (jobs_count <= 2),
  spent_usd  numeric not null default 0
);
```

---

## 5. Monde extrait (entités génériques)
Le moteur ne connaît que des **entités** typées. Le type est un texte libre déclaré par le livre.
```sql
create table world.entities (
  id        uuid primary key default gen_random_uuid(),
  book_id   uuid not null references source.books(id),
  kind      text not null,                    -- 'character','location','faction','item','ability','creature','race','event'
  canonical_name text not null,
  aliases   text[] default '{}',
  category  text,                             -- 'mc','main','secondary','npc','antagonist','fodder','beast'
  data      jsonb default '{}',               -- attributs libres (sexe, race, voie, rang max estimé…)
  status    text default 'draft' check (status in ('draft','reviewed','canon','rejected')),
  first_chapter int, last_chapter int
);

create table world.relations (
  id        uuid primary key default gen_random_uuid(),
  book_id   uuid not null,
  from_id   uuid references world.entities(id),
  to_id     uuid references world.entities(id),
  type      text not null,                    -- 'member_of','master_of','enemy','sibling','owns','located_in'
  from_chapter int, to_chapter int,           -- relations dans le TEMPS narratif
  data      jsonb default '{}'
);

create table world.facts (                    -- toute affirmation sourcée
  id          uuid primary key default gen_random_uuid(),
  entity_id   uuid references world.entities(id),
  attribute   text not null,                  -- 'rank','aptitude','vital_gu'…
  value       jsonb not null,
  chapter_id  uuid references source.chapters(id),
  edition_id  uuid references source.editions(id),
  confidence  numeric check (confidence between 0 and 1),
  extracted_by text                           -- 'llm:model@version' | 'rule:xyz' | 'human:uid'
);

create table world.canon_conflicts (
  id          uuid primary key default gen_random_uuid(),
  entity_id   uuid references world.entities(id),
  attribute   text,
  fact_ids    uuid[] not null,
  resolved_fact_id uuid references world.facts(id),
  resolved_by uuid references auth.users(id),
  resolved_at timestamptz
);
```

---

## 6. Content pack
```sql
create table content.packs (
  id       uuid primary key default gen_random_uuid(),
  book_id  uuid references source.books(id),   -- null = pack de démo
  slug     text unique not null
);

create table content.pack_versions (
  id         uuid primary key default gen_random_uuid(),
  pack_id    uuid references content.packs(id),
  semver     text not null,                   -- '0.3.0'
  status     text check (status in ('draft','published','archived')),
  compiled   jsonb,                           -- export complet lu par le moteur (ou URL Storage)
  published_by uuid, published_at timestamptz,
  unique (pack_id, semver)
);

-- Système de puissance → échelle universelle
create table content.power_tiers (
  id         uuid primary key default gen_random_uuid(),
  pack_version_id uuid references content.pack_versions(id),
  ord        int not null,                    -- ordre croissant
  key        text not null,                   -- 'rank3_peak'
  label_key  text not null,                   -- clé i18n : 'Rang 3 · Pic'
  universal_star smallint not null check (universal_star between 1 and 10),
  power_index numeric not null                -- pour l'équilibrage inter-livres
);

-- Registre de stats du livre
create table content.stat_defs (
  pack_version_id uuid references content.pack_versions(id),
  key        text,                            -- 'essence','soul','path_strength'
  label_key  text not null,
  category   text,                            -- 'core','path','hidden'
  display    text default 'compact',          -- 'compact','percent','grade'
  primary key (pack_version_id, key)
);

-- Monnaies déclarées par le livre
create table content.currency_defs (
  pack_version_id uuid references content.pack_versions(id),
  key        text,                            -- 'primeval_stone'
  role       text check (role in ('soft','premium','pull_ticket_char','pull_ticket_artifact','exchange','training','legacy','event')),
  label_key  text not null,
  icon       text,
  primary key (pack_version_id, key)
);

-- Personnages jouables (dérivés des entités)
create table content.characters (
  id         uuid primary key default gen_random_uuid(),
  pack_version_id uuid references content.pack_versions(id),
  entity_id  uuid references world.entities(id),
  category   text not null,                   -- mc | main | secondary | npc | antagonist | fodder_unit | beast
  is_mc      boolean default false,
  is_collective boolean default false         -- unités fodder
);

create table content.character_variants (    -- les « alts » d'Uma
  id          uuid primary key default gen_random_uuid(),
  character_id uuid references content.characters(id),
  key         text not null,                  -- 'fang_yuan.qing_mao'
  name_key    text not null,
  pull_class  text check (pull_class in ('high','mid','common')),
  base_star   smallint not null,
  max_star    smallint not null,
  stats_used  text[] not null,                -- sous-ensemble du registre
  growth      jsonb not null,                 -- { "soul": 0.2, "wisdom": 0.1 }
  career_scenario_ids uuid[],
  is_gacha    boolean default true,
  source_ref  jsonb                           -- {edition, chapters:[…]}
);

create table content.variant_forms (          -- 1 forme = 1 étoile = 1 palier canon
  variant_id  uuid references content.character_variants(id),
  form_index  smallint,                       -- 1..n
  star        smallint not null,
  power_tier_id uuid references content.power_tiers(id),
  name_key    text,
  art_key     text,
  stat_caps   jsonb,                          -- surcharge éventuelle de la formule
  skills      jsonb,                          -- compétences débloquées à cette forme
  primary key (variant_id, form_index)
);

create table content.artifacts (              -- Gu, armes, cartes de soutien…
  id          uuid primary key default gen_random_uuid(),
  pack_version_id uuid references content.pack_versions(id),
  entity_id   uuid references world.entities(id),
  key         text not null,
  pull_class  text check (pull_class in ('high','mid','common')),
  universal_star smallint,
  support_type text,                          -- stat ciblée principale
  effects_by_level jsonb not null,            -- effets débloqués par niveau (LB0…MLB)
  events      jsonb,                          -- événements propres à la carte en carrière
  signature_variant_id uuid references content.character_variants(id)
);

create table content.skills (
  id uuid primary key default gen_random_uuid(),
  pack_version_id uuid references content.pack_versions(id),
  key text not null, name_key text, kind text,  -- 'passive','active','unique','career'
  cost int, effect jsonb, conditions text       -- DSL
);

create table content.events (                 -- cf. 02-game-design §10
  id          uuid primary key default gen_random_uuid(),
  pack_version_id uuid references content.pack_versions(id),
  key         text not null,
  modes       text[] not null,
  when_expr   text,                           -- DSL
  weight      int default 100,
  cooldown    int default 0,
  body        jsonb not null,                 -- textes (clés i18n), choix, effets
  source_ref  jsonb
);

create table content.career_scenarios (
  id uuid primary key default gen_random_uuid(),
  pack_version_id uuid references content.pack_versions(id),
  key text not null, name_key text,
  turns int not null,
  facilities jsonb not null,                  -- installations → stats et valeurs de base
  objectives jsonb not null,                  -- [{turn, when_expr, label_key}]
  special_actions jsonb,
  grading jsonb                               -- coefficients de la note
);

create table content.story_arcs (
  id uuid primary key default gen_random_uuid(),
  pack_version_id uuid references content.pack_versions(id),
  ord int, key text, name_key text,
  chapter_from int, chapter_to int
);

create table content.story_nodes (
  id uuid primary key default gen_random_uuid(),
  arc_id uuid references content.story_arcs(id),
  key text not null,
  kind text check (kind in ('text','choice','battle','reward','anchor','branch_end')),
  body jsonb not null,
  canon boolean default true,
  next jsonb                                  -- transitions conditionnelles
);

create table content.life_demographics (      -- naissances de la Vie libre
  pack_version_id uuid references content.pack_versions(id),
  dimension text,                             -- 'region','clan','aptitude','physique'
  value text, weight numeric,
  conditions text,
  primary key (pack_version_id, dimension, value)
);
```

---

## 7. Gacha
```sql
create type gacha.banner_type as enum ('char_limited','artifact_limited','standard','beginner');

create table gacha.banners (
  id           uuid primary key default gen_random_uuid(),
  pack_version_id uuid references content.pack_versions(id),
  type         gacha.banner_type not null,
  pity_group   text not null,                 -- compteur partagé : 'char','artifact','standard'
  name_key     text not null,
  starts_at    timestamptz not null,
  ends_at      timestamptz,
  is_rerun_of  uuid references gacha.banners(id),
  cost_currency text not null, cost_amount int not null,
  rules        jsonb not null,                -- {hard_pity:60, soft_start:46, soft_step:0.07, base_high:0.01,
                                              --  base_mid:0.09, mid_pity:10,
                                              --  featured_rate: 0.5 (persos) | 0.75 (artefacts) | null (standard),
                                              --  welcome_guarantee_eligible: true (limitées) | false (standard)}
  -- cost_currency : 'pull_ticket_limited' (limitées) | 'pull_ticket_standard' (standard/débutant)
  status       text check (status in ('draft','scheduled','live','ended'))
);

create table gacha.banner_pool (
  banner_id   uuid references gacha.banners(id),
  item_kind   text check (item_kind in ('variant','artifact')),
  item_id     uuid not null,
  pull_class  text not null,
  featured    boolean default false,
  weight      numeric default 1,
  primary key (banner_id, item_kind, item_id)
);

create table gacha.pity_state (               -- un compteur par joueur et par groupe de pity
  user_id      uuid references auth.users(id),
  pity_group   text,
  pulls_since_high int not null default 0,
  pulls_since_mid  int not null default 0,
  guaranteed_featured boolean not null default false,
  primary key (user_id, pity_group)
);

create table gacha.account_flags (            -- bonus de bienvenue : 1 fois par compte, toutes bannières limitées
  user_id uuid primary key references auth.users(id),
  welcome_guarantee_used boolean not null default false,
  welcome_used_on_banner uuid references gacha.banners(id),
  welcome_used_at timestamptz
);

create table gacha.pulls (                    -- AJOUT SEUL
  id           bigint generated always as identity primary key,
  user_id      uuid not null,
  banner_id    uuid not null references gacha.banners(id),
  batch_id     uuid not null,                 -- un tirage x10 = 10 lignes, même batch
  idempotency_key text not null,
  pull_index   int not null,                  -- n° dans le compteur de pity au moment du tirage
  item_kind    text, item_id uuid, pull_class text,
  was_featured boolean, was_pity boolean, was_guarantee boolean,
  rng_seed     bigint,                        -- audit et rejeu
  created_at   timestamptz default now(),
  unique (user_id, idempotency_key, pull_index)
);
```
**Fonction serveur** `gacha.pull(banner_id, count, idempotency_key)` (RPC `security definer`) :
1. Verrou `select … for update` sur `pity_state` et le solde de monnaie.
2. Vérifier que la bannière est `live` et que le solde est suffisant.
3. Débiter via le **ledger**.
4. Boucle de N tirages : RNG serveur → règles de pity → choix de l'objet.
5. Insérer dans `gacha.pulls`, mettre à jour `pity_state`.
6. Appliquer à la collection : nouvelle forme ou conversion en Éclats d'échange (crédit au ledger).
7. Retourner le résultat. Un second appel avec la même clé **renvoie le même résultat**.

---

## 8. Économie
```sql
create table economy.balances (
  user_id      uuid references auth.users(id),
  pack_id      uuid references content.packs(id),   -- monnaies propres à chaque livre
  currency_key text,
  amount       bigint not null default 0 check (amount >= 0),
  primary key (user_id, pack_id, currency_key)
);

create table economy.ledger (                 -- AJOUT SEUL : chaque mouvement est tracé
  id           bigint generated always as identity primary key,
  user_id      uuid not null,
  pack_id      uuid not null,
  currency_key text not null,
  delta        bigint not null,
  balance_after bigint not null,
  reason       text not null,                 -- 'gacha.pull','story.reward','idle.claim','shop.buy','admin.grant'
  ref_table    text, ref_id text,
  idempotency_key text,
  created_at   timestamptz default now()
);

create table economy.shops (
  id uuid primary key default gen_random_uuid(),
  pack_version_id uuid references content.pack_versions(id),
  key text, kind text check (kind in ('soft','exchange','event','premium')),
  rotation text                               -- 'monthly','weekly','permanent'
);

create table economy.shop_items (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references economy.shops(id),
  item_kind text, item_ref text, quantity int,
  price_currency text, price_amount int,
  stock_per_rotation int,
  conditions text                             -- ex. 'not form_maxed(item)'
);

create table economy.shop_purchases (
  user_id uuid, shop_item_id uuid, rotation_key text, count int default 0,
  primary key (user_id, shop_item_id, rotation_key)
);
```

---

## 9. Joueur
```sql
create table player.owned_variants (          -- collection de personnages
  user_id     uuid references auth.users(id),
  variant_id  uuid references content.character_variants(id),
  current_form smallint not null default 1,
  copies_total int not null default 1,
  level       int not null default 1,
  obtained_at timestamptz default now(),
  primary key (user_id, variant_id)
);

create table player.owned_artifacts (
  user_id uuid, artifact_id uuid references content.artifacts(id),
  limit_break smallint default 0 check (limit_break between 0 and 4),
  level int default 1, copies_total int default 1,
  primary key (user_id, artifact_id)
);

create table player.inventory (               -- objets empilables (tickets, jetons de forme, matériaux)
  user_id uuid, pack_id uuid, item_key text, quantity bigint default 0,
  primary key (user_id, pack_id, item_key)
);

create table player.veterans (                -- résultat d'une carrière
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null,
  variant_id  uuid not null references content.character_variants(id),
  career_run_id uuid,
  form_at_finish smallint,
  stats       jsonb not null,                 -- {essence: 18432, soul: 9120, …}
  post_upgrades jsonb default '{}',           -- améliorations idle par stat
  skills      jsonb,
  sparks      jsonb,                          -- éclats d'héritage
  score       int not null,
  grade       text not null,                  -- rang universel (G…UG+)
  locked      boolean default false,
  created_at  timestamptz default now()
);

create table player.teams (
  user_id uuid, pack_id uuid, slot smallint check (slot between 0 and 4),  -- slot 0 = MC
  veteran_id uuid references player.veterans(id),
  primary key (user_id, pack_id, slot)
);

create table player.career_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  scenario_id uuid references content.career_scenarios(id),
  trainee_variant_id uuid,
  parent_veteran_ids uuid[] check (cardinality(parent_veteran_ids) <= 2),
  deck jsonb not null,                        -- 6 cartes : 5 + 1 empruntée {artifact_id, lb, owner_id}
  seed bigint not null,
  state jsonb not null,                       -- état moteur sérialisé (tour, stats, énergie…)
  status text check (status in ('active','finished','failed','abandoned')),
  started_at timestamptz default now(), finished_at timestamptz
);

create table player.saves (                   -- Histoire et Vie libre
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  pack_version_id uuid,
  mode text check (mode in ('story_basic','story_interactive','life')),
  slot smallint, seed bigint,
  state jsonb not null, engine_version text not null,
  divergence numeric default 0,
  updated_at timestamptz default now()
);

create table player.story_progress (
  user_id uuid, arc_id uuid, mode text,
  completed boolean default false, endings_found text[] default '{}',
  primary key (user_id, arc_id, mode)
);

create table player.life_runs (               -- bilans de vie (1in8billion)
  id uuid primary key default gen_random_uuid(),
  user_id uuid, pack_version_id uuid, seed bigint,
  summary jsonb, achievements text[], ended_at timestamptz
);

create table player.idle_state (
  user_id uuid, pack_id uuid,
  last_claim_at timestamptz not null,
  buildings jsonb default '{}',
  expeditions jsonb default '[]',
  team_power numeric, team_tier int,
  primary key (user_id, pack_id)
);

create table player.achievements (
  user_id uuid, achievement_key text, pack_id uuid, unlocked_at timestamptz default now(),
  primary key (user_id, achievement_key)
);

create table player.friends (                 -- pour la carte empruntée
  user_id uuid, friend_id uuid, created_at timestamptz default now(),
  primary key (user_id, friend_id)
);

create table player.showcase (                -- la carte qu'on prête aux amis
  user_id uuid primary key, artifact_id uuid, limit_break smallint
);
```

---

## 10. Ops
```sql
create table ops.feature_flags (
  key text primary key,
  enabled boolean default false,
  roles core.app_role[] default '{admin,dev}',   -- qui y a accès
  rollout_percent smallint default 0
);

create table ops.audit_log (                  -- AJOUT SEUL : actions admin et dev
  id bigint generated always as identity primary key,
  actor_id uuid, action text, target text, before jsonb, after jsonb,
  created_at timestamptz default now()
);

create table ops.bug_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid, context jsonb, description text, screenshot_path text,
  engine_version text, seed bigint, status text default 'open',
  created_at timestamptz default now()
);
```

---

## 11. RLS et sécurité
| Table | `user` | `beta_tester` | `dev` | `admin` |
|---|---|---|---|---|
| `content.*` (version publiée) | lecture | lecture (+ brouillons bêta via flag) | lecture/écriture brouillon | tout + publication |
| `source.*`, `world.*` | — | — | lecture | tout |
| `gacha.banners` | lecture (live/ended) | idem + bêta | lecture | tout |
| `gacha.pity_state`, `gacha.pulls` | **ses lignes** (lecture) | idem | lecture de tout | lecture de tout |
| `economy.balances`, `ledger` | ses lignes (lecture) | idem | lecture | tout + `admin.grant` |
| `player.*` | ses lignes | ses lignes | lecture (debug) | tout |
| `ops.audit_log` | — | — | lecture | lecture |

- **Aucune écriture directe** du client sur `gacha.*`, `economy.*` ou les récompenses : tout passe par des **RPC `security definer`**.
- Fichiers source (EPUB/PDF) dans un **bucket Storage privé**, accessible seulement aux rôles `admin` et `dev`.

## 12. Index et performances
- `gacha.pulls (user_id, created_at desc)` pour l'historique, `(banner_id)` pour les statistiques.
- `economy.ledger (user_id, created_at desc)`.
- `world.entities using gin (aliases)` + `pg_trgm` sur `canonical_name` pour la recherche admin.
- `content.events (pack_version_id) include (modes)` + **compilation** du pack en un JSON servi en CDN (le jeu ne requête pas les événements un par un).
- Partitionnement de `gacha.pulls` et `economy.ledger` par mois si le volume l'exige.

## 13. Diagramme ER simplifié
```mermaid
erDiagram
  BOOKS ||--o{ EDITIONS : has
  EDITIONS ||--o{ FILES : has
  EDITIONS ||--o{ CHAPTERS : has
  BOOKS ||--o{ ENTITIES : contains
  ENTITIES ||--o{ FACTS : sourced_by
  ENTITIES ||--o{ RELATIONS : links
  PACKS ||--o{ PACK_VERSIONS : versions
  PACK_VERSIONS ||--o{ POWER_TIERS : defines
  PACK_VERSIONS ||--o{ CHARACTERS : defines
  CHARACTERS ||--o{ VARIANTS : has
  VARIANTS ||--o{ FORMS : has
  PACK_VERSIONS ||--o{ ARTIFACTS : defines
  PACK_VERSIONS ||--o{ BANNERS : schedules
  BANNERS ||--o{ BANNER_POOL : contains
  USERS ||--o{ PITY_STATE : has
  USERS ||--o{ PULLS : makes
  USERS ||--o{ OWNED_VARIANTS : owns
  USERS ||--o{ VETERANS : trains
  USERS ||--o{ CAREER_RUNS : plays
  USERS ||--o{ LEDGER : moves
```
