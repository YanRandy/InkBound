# MAP — carte du code et des relations

> **Index de travail de Claude** (et de quiconque reprend le projet). À lire juste après `CONTEXT.md`.
> But : savoir **où est quoi et qui dépend de qui** sans rescanner le dépôt. On ouvre un fichier
> seulement pour le modifier ou quand cette carte ne suffit pas.
> **Règle** : toute création, déplacement ou nouvelle relation (fichier, export, table, RPC, route,
> store) se reporte ici **dans la même étape**. Dernière mise à jour : 04/12/2026 (Sprint 5).

## 1. Vue d'ensemble (sens des dépendances)

```
content/<pack>/*.yaml ──pack-tools.loadPackDir──▶ ContentPack (zod, content-schema)
        │                                              │
        │ vite-plugin-packs (apps/game)                ├─▶ engine.compilePack ─▶ EngineCore (Web Worker)
        ▼                                              │
virtual:inkbound/pack/<dossier> ─▶ lib/active-pack ◀───┤  (remplacé au boot par le pack publié)
                                                       │
content-db.splitPack ─▶ lignes content.* (Postgres) ─▶ admin (édite) ─▶ publish_version(compiled)
                                                       │
                       content.published_pack(slug) ◀─┘ ─▶ game lib/pack-source.resolvePack
```

- `content-schema` ← tout le monde. `engine` ← content-schema seulement. **Le moteur ne connaît aucun livre.**
- `content-db` ← content-schema + engine (types `BannerPool`). `pack-tools` ← content-schema (Node uniquement : tests, sim, seed).
- `apps/game` ← engine, content-schema, content-db, ui-kit. `apps/admin` ← engine, content-schema, content-db, (pack-tools en test).
- `tools/db/gen-seed.ts` ← pack-tools + content-db + engine → écrit `supabase/seed.sql`.

## 2. Packages

| Package | Fichiers clés → exports principaux |
|---|---|
| `content-schema` | `pack.ts` ContentPack/parsePack (**transform : 1re variante du MC forcée `isGacha:false`**) · `characters.ts` Character/CharacterVariant/VariantForm · `gacha.ts` BannerRules, `BANNER_PRESETS` (char_limited, artifact_limited, standard, beginner) · `registry.ts` StatDef, CurrencyDef + **CurrencyRole** (soft, premium, pull_ticket_limited, pull_ticket_standard, exchange, training) · `career.ts` CareerScenario/SupportCard · `career-ai.ts` careerPrompt/careerFromSuggestion · `theme.ts` THEME_RULES, PackTheme · `appearance.ts` · `artifacts.ts` · `skills.ts` · `power.ts` · `events.ts` · `common.ts` |
| `engine` | `core/` : `pack.ts` compilePack · `state.ts` GameState, ENGINE_VERSION, save/load · `step.ts` step/nextEvent · `effects.ts` · `rng.ts` Rng (seed) · `migrations.ts` · `dsl/` (lexer → parser → compile) · `modes/career.ts` newCareer… · `modes/gacha.ts` pullOnce/pull, applyCopies, newGachaAccount, PITY_OF, SHARDS |
| `content-db` | `rows.ts` splitPack ⇄ assembleRows/compileRows, bumpSemver, compareSemver · `gacha.ts` gachaCatalog, bannerPool · `stars.ts` starMapping · `sql.ts` rowsToSql |
| `pack-tools` | `load.ts` loadPackDir · `i18n.ts` checkI18n |
| `sim-cli` | `pnpm sim` : runGame/runAuto |
| `ui-kit` | `tween.ts` useTweenedNumber · `format.ts` · composant `TweenNumber.vue` |

## 3. App jeu `apps/game/src`

**Boot (`main.ts`)** : `resolvePack` (2,5 s, cache IDB `inkbound.pack.<slug>`) → `setActivePack` → `useEngine().usePack()` si pack ≠ embarqué → thème → stores (`provideLifeEngine`, `provideCareerPack`, `provideSaveRepo`…) → `createSyncedRepo` (IDB + cloud) → mount.

| Couche | Fichiers |
|---|---|
| Pack actif | `lib/active-pack.ts` (`active` = même forme que le module virtuel ; vues : `import { active as demo }`) · `lib/pack-source.ts` |
| Moteur | `engine/core.ts` EngineCore (newGame, choose, save, **load = sauvegarde**, **usePack = nouveau pack**) · `engine/engine.worker.ts` · `engine/client.ts` useEngine (comlink) |
| Services | `lib/gacha-service.ts` GachaService : `serverGacha` (RPC) / `localGacha` (essai, IDB `inkbound.gacha.local`) · `lib/cloud-sync.ts` · `lib/save-repo.ts` idbRepo/memoryRepo · `lib/supabase.ts` (null sans `.env`) · `lib/portraits.ts` characterPortrait · `lib/items.ts` · `lib/rank.ts` · `lib/platform.ts` (seul accès natif) |
| Stores (Pinia) | `life.ts` · `career.ts` · `gacha.ts` (provideGachaPack/Service) · `account.ts` (useFeature, rôles) |
| Routes → vues | `/` Home · `/life/new` `/life/play` `/life/summary` · `/career` CareerView · `/gacha` GachaView (+ `components/SummonReveal.vue`, `gacha.css`) · `/shop` ShopView · `/account` AccountView |
| i18n | `i18n/ui.ts` textes UI FR/EN (`gacha.*`, `shop.*`, `home.*`…) · `i18n/index.ts` usePackText (textes du livre = `active.i18n`) |
| Thème | `theme/presets.ts` applyTheme ; composants n'utilisent que `--ink-*` |

## 4. Admin `apps/admin/src` (port 5174, `pnpm dev:admin`)

- `stores/session.ts` : `repo` (ContentRepo) + `banners` (BannerRepo) ; mode démo = `memory-repo` / `memoryBanners`, sinon `supabase-repo` / `supabaseBanners`.
- `stores/draft.ts` : brouillon en cours (lignes `content.*`).
- `lib/banners.ts` : buildBanner, roster, proposeSchedule (cycles 3 sem.), simulate (20 000 joueurs).
- Routes : `/login` · `/` Packs · `/banners/:slug` Bannières · `/v/:slug/:id` + `power`, `registry`, `characters`, `publish`.

## 5. Base Supabase (`supabase/migrations`, ordre)

| Migration | Schéma → objets |
|---|---|
| `…090000_core` | core.profiles, user_roles, permissions, role_permissions, **authorize(perm)**, custom_access_token_hook (claim `user_roles`), handle_new_user |
| `…090100_player_saves` | player.saves, save_conflicts, **put_save** |
| `…090200_ops` | ops.feature_flags, audit_log, bug_reports, **my_features** |
| `…120000_content` | content.packs, pack_versions (draft→published→archived, `compiled`), tables par type, guard_draft (security definer), **create_draft, publish_version, search** |
| `…20261204090000_economy_gacha` | content.**published_pack** · economy.balances, ledger (append-only), starter_grants, move (interne), **my_wallet, admin_grant, buy**, shop_items, purchases · player.collection, ensure_mc · gacha.banners, accounts, pity, requests (idempotence), pulls, **my_state, pull(banner,count,key)** |

Tests pgTAP : `supabase/tests/{database,content,gacha}.test.sql` (34 + 22 + 30). Sans Docker : `pnpm db:test:nodocker` (`tools/db/test-local.sh`, PG16 + stub).
Seed (`pnpm db:seed` → `supabase/seed.sql`) : comptes `admin@ / dev@ / beta@ / user@inkbound.local` (mdp `inkbound-local`, **local uniquement**), user@ = `00000000-0000-4000-a000-000000000004`, bannières `…c000-000000000001` (lanterns_2026) et `…0002` (standard), dons de départ, 6 articles de boutique.

## 6. Relations transverses (« si je change X, je touche Y »)

- **Règles gacha** : engine `modes/gacha.ts` ⇄ SQL `gacha.high_chance/pick/pull` ⇄ `content-schema/gacha.ts` presets. Changer un taux = les trois + tests TS et pgTAP.
- **Pool d'une bannière** : `content-db.bannerPool` est utilisé par admin `buildBanner`, game `localBanners`, `gen-seed`. Variantes limitées exclues de la permanente (liste `limitedOnly`).
- **Monnaies** : rôle dans le pack (`CurrencyRole`) → `economy.currency_of(pack, role)` côté serveur ; le jeu passe par `itemInfo`.
- **Texte du livre** : clés i18n plates (`demo.ev.birth.text`) dans `content/<pack>/i18n/*.yaml` → `active.i18n` → `usePackText`. Dans l'admin : `d.text(key)`.
- **Portraits** : `content/<pack>/art/characters/<clé>[@lvN|@âge].webp` → vite-plugin-packs (`portraits`, `portraitStages`) → `characterPortrait()`. Import Higgsfield : `tools/portraits/import_art.py`.
- **Nouvelle route** : `router.ts` + bouton Home + textes `ui.ts` (FR et EN).
- **Nouvelle table** : migration + RLS + permission dans `core.permissions` si écriture + pgTAP + `docs/03`.

## 7. Pièges connus

- RLS filtre un UPDATE **en silence** : pour tester un refus, utiliser INSERT (42501).
- plpgsql : pas de variable nommée comme une colonne (`response`, `grp`) → préfixe `v_` / `resp`.
- Tests SQL : ne pas lire `auth.users` en `authenticated` → UUID fixes du seed.
- `EngineCore.load` = charger une **sauvegarde** ; changer de pack = `usePack`.
- Le slug du pack démo est `demo_bamboo` (dossier `demo-bamboo-village`).
- Prettier reformate : relire le texte exact avant un remplacement par script.
- Higgsfield : pas de téléchargement depuis le conteneur ni le PC → Narovana enregistre les images ; références = ids de jobs (ancre Fang Yuan `3b8e41cb-f782-4bd6-bfd6-3b59a7d26f0e`).
- PC : l'environnement Linux de Claude demande ~17 Go libres ; sans ça, pas de `git` (copie de fichiers seulement).
- `vite --configLoader runner` obligatoire (Vite 8).

## 8. Commandes

`pnpm check` (format + lint + types + tests) · `pnpm dev` / `pnpm dev:admin` · `pnpm sim` · `pnpm db:seed` · `pnpm db:test[:nodocker]` · `pnpm mobile:sync`.
