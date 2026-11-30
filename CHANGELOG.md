# Changelog

Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) · Versions : [SemVer](https://semver.org/lang/fr/) — une version mineure par sprint.

## [Non publié]

## [0.2.0] — Sprint 2 (app + Vie libre) — branche `Sprint-2`
### Ajouté
- `apps/game` : Ionic 9 + Vue 3.5 + Pinia 4 + Vite 8 + Capacitor 9 ; écrans Accueil, Nouvelle vie, Tour, Bilan.
- Moteur dans un Web Worker (Comlink) via la façade `EngineCore` ; packs YAML importés par un plugin Vite (validés au build).
- `@inkbound/ui-kit` : EventCard, ChoiceButton, StatBar, LifeTimeline, `formatCompact`.
- Sauvegarde automatique IndexedDB + reprise ; i18n FR/EN ; PWA installable et hors ligne.
- Schéma : `meta.title`, drapeaux déclarés (`flags`) ; moteur : `nextEvent()`.
### Corrigé
- Fins de ligne forcées en LF (`.gitattributes`).
- `Sprint-1` : contenu manquant du commit des migrations (`c6df285`).


## [0.1.0] — Sprint 1 (cœur du moteur) — branche `Sprint-1`
### Ajouté
- Moteur : `GameState` sérialisable + hash, `step()` (draw / choose / advance), sélecteur d'événements (mode, conditions, poids, cooldown, once).
- DSL de conditions compilé sans eval (and/or/not, comparaisons, between, in, calculs, fonctions), erreurs FR avec position.
- 9 effets de choix (drapeaux, stats, objets, monnaies, relations, divergence bornée, tables de tirage, goto, fin) + fonctions d'état `has()` / `seen()`.
- Migrations de sauvegarde (`saveFormat`, chaîne n → n+1, `loadSave`).
- Pack de démo « Le Village de Bambou » : 12 personnages, 20 événements, FR + EN.
- `@inkbound/pack-tools` : chargement YAML multi-fichiers, contrôle des traductions.
- `@inkbound/sim-cli` : `pnpm sim play` et `pnpm sim auto` (rapport d'équilibrage).
### Corrigé
- Pack démo : l'« année tranquille » pouvait précéder la naissance.

### Ajouté — Sprint 0 (code)
- Monorepo pnpm 9 (workspaces `apps/*`, `packages/*`), TypeScript 6 strict, ESLint 10 avec règle de pureté du moteur, Prettier, EditorConfig, Node 22.
- `@inkbound/content-schema` : schémas zod du content pack (puissance → ★, stats, monnaies, personnages/variantes/formes, artefacts, événements/effets, règles de bannière + préréglages v0.3) et validation croisée. 12 tests.
- `@inkbound/engine` : RNG déterministe SFC32 à état sérialisable, `ENGINE_VERSION`. 13 tests.
- Script `pnpm check`. Workflow CI fourni (à placer dans `.github/workflows/`).

### Modifié — brief v0.3 (30/11/2026)
- Backend **Supabase** confirmé.
- Gacha : bonus de bienvenue 1 fois par compte (bannières limitées seulement), persos 50/50, artefacts 75/25, garantie après une perte. Tickets **limité** et **standard** séparés (table `gacha.account_flags`, règles par bannière).
- Ingestion : API Claude (Haiku 5.5 + Sonnet 5.5, Batch), mesure réelle de RI (2 339 chapitres, 4,93 M mots), budget ≈ 9,5 $ par livre, plafond 13 $ par job, quota 2 jobs par jour (`source.ai_usage_daily`).

## [0.0.0] — 2026-11-30 — Sprint 0 (cadrage)
### Ajouté
- Brief du projet **v0.2** (remplace la v0.1 en anglais) : moteur générique, 1–10★, formes et variantes, gacha pity 60, équipe MC + 4, deck de 6, stats longues, idle, Histoire Basique et Interactive, rôles.
- Recherche approfondie (`docs/01-research.md`).
- Game design (`docs/02-game-design.md`), schéma BDD (`docs/03-database.md`), architecture (`docs/04-engine-architecture.md`), pipeline d'ingestion (`docs/05-ingestion-pipeline.md`), idées et questions (`docs/06-ideas-and-questions.md`).
- `README.md`, `GUIDE.md`, `TODO.md` (12 sprints, v0.0 → v1.0), `CONTEXT.md`, `CLAUDE.md`, `.gitignore`.
