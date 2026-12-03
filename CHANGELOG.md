# Changelog

Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) · Versions : [SemVer](https://semver.org/lang/fr/) — une version mineure par sprint.

## [Non publié]
### Ajouté — Sprint 5 (branche `Sprint-5`)
- **Moteur gacha pur** (`packages/engine/src/modes/gacha.ts`) : taux de base, soft pity dès 46, hard pity 60, rang moyen garanti à 10, bonus de bienvenue, 50/50 persos et 75/25 artefacts avec garantie, copies → forme +1 puis éclats. 100 000 tirages simulés + tests de propriété (fast-check).
- **Économie et gacha serveur** : migration `economy.*` / `gacha.*` (soldes, journal append-only, dons de départ, collection, bannières, pity, tirages idempotents, boutique mensuelle) ; RPC `gacha.pull`, `gacha.my_state`, `economy.buy`, `economy.my_wallet`, `economy.admin_grant`. 30 tests pgTAP dont 3 600 vrais tirages.
- **Écran Invocation** `/gacha` (bannières, taux, pity, sceau d'encre puis cartes retournées, historique, mode essai hors ligne) et **Boutique** `/shop`.
- **Admin : Bannières** : calendrier, roster des hauts rangs, proposition de 4 cycles de 3 semaines, édition, **simulateur** (20 000 joueurs : moyenne, médiane, 90 %, pire cas, histogramme).
- **Le jeu charge la dernière version publiée** du pack (2,5 s max), la garde en cache et retombe sur le cache puis sur le pack de l'app.
- Schéma : la 1re variante du MC n'est jamais au gacha (Q5) ; préréglage débutant corrigé (soft pity 26 < pity 40).
- Décisions : Q16 appliquée par défaut (bonus de bienvenue unique par compte), Q17 proposée (tickets standard / limité nommés pour RI).
### Ajouté — Sprint 4 (branche `Sprint-4`)
- **Contenu en base** : migration `content.*` (packs, versions brouillon → publiée → archivée, paliers, stats, monnaies, drapeaux, personnages, variantes et formes, artefacts, compétences, événements/tables/carrière/cartes, textes), versions publiées figées, `create_draft`, `publish_version` (permission `pack.publish`, SemVer croissante, audit), `search` (pg_trgm). 22 tests pgTAP.
- **`packages/content-db`** : passage pack ↔ lignes sans perte (`splitPack`, `compileRows`), aperçu ★1–10, SemVer, SQL de seed. Le seed importe le pack de démo (0.1.0 publiée).
- **Panel admin** `apps/admin` (`pnpm dev:admin`) : connexion admin/dev, mode démo sans serveur, packs et versions, Puissance (paliers et ★), Stats et monnaies, Personnages (variantes, stats utilisées, croissance, formes), Publier.
- Schéma : compétences (`Skill`, `pack.skills`).
- Décisions : Q5 (MC offert, variantes au gacha), Q8 (★9 Vénérables), Q9 (Essence immortelle, bannières limitées).
### Ajouté — Sprint 3 (branche `Sprint-3`)
- **Supabase** : `supabase/config.toml`, 3 migrations (`core`, `player`, `ops`), `seed.sql` (4 comptes locaux + 2 parties de démo générées par le moteur), 34 tests pgTAP (`pnpm db:test`, ou `pnpm db:test:nodocker`).
- **Comptes et rôles** : profils, rôles `admin` / `dev` / `beta_tester` / `user`, 14 permissions ; Custom Access Token Hook (claim `user_roles`), `core.authorize()`, RLS sur toutes les tables ; trigger d'inscription (profil + rôle `user`).
- **Sauvegardes dans le cloud** : RPC `player.put_save` (le dernier qui écrit gagne, conflit signalé, version écrasée gardée) ; dans l'app, IndexedDB d'abord puis envoi groupé, récupération à la connexion.
- **Écran Compte** (connexion, inscription, profil, état de la synchro) et bouton compte sur l'accueil. Sans serveur configuré, le jeu reste 100 % hors ligne.
- **Feature flags** (`ops.feature_flags`, `ops.my_features()`, `useFeature()`), **journal d'audit** (flags et rôles), **rapports de bug** avec bouton « Signaler un bug » pour bêta, dev et admin.
### Ajouté — branche `design-themes`
- **Portraits qui évoluent** : un personnage peut avoir des images d'étape (`<clé>@lv1.webp`, `@lv2`… ou `@20` pour un âge) ; le jeu affiche l'étape la plus avancée atteinte (`characterPortrait()`), avec un fondu lumineux. En Carrière, l'élève change de portrait à chaque épreuve réussie. Démo : Mei à 16, 19, 24 et 30 ans (`render_pack.py --character mei --stages lv1:19,lv2:24,lv3:30`). Guide Higgsfield : pas à pas et prompts de vieillissement.
- **Animations adoucies** : compteurs animés pour les stats, l'énergie et la note (`TweenNumber`, `useTweenedNumber` dans `ui-kit`) ; les rangs apparaissent avec un petit rebond ; carte d'événement sans flou (trop lourd sur mobile) avec arrivée des choix en cascade ; pas de clignotement gris quand on clique un choix ; transitions entre les panneaux de la carrière ; tout est coupé si l'appareil demande moins d'animations.
- **IA → Carrière** : `CareerSuggestion`, `reviewCareerSuggestion()`, `careerFromSuggestion()`, `careerPrompt()` et `docs/prompts/career.md`. L'IA décrit les lieux, épreuves et soutiens tirés du livre ; le jeu calcule seul les nombres d'équilibrage.
- `docs/prompts/character-art-higgsfield.md` : prompts de portraits illustrés pour 12 personnages du tome 1 de Reverend Insanity, tirés des descriptions du livre.
- **Carrière (esprit Uma Musume)**, première version jouable du Sprint 6 :
  - schéma `careerScenarios` (installations, objectifs bloquants, plafond de stats, réessais) et `supportCards` (rareté R/SR/SSR, spécialité, bonus d'entraînement et d'amitié), validés contre les stats et les personnages du pack ;
  - moteur pur et déterministe `modes/career.ts` : tours et calendrier, énergie, motivation (5 niveaux), blessure, niveau des installations, taux d'échec, cartes réparties au hasard, amitié (lien ≥ 80 dans sa spécialité), épreuves avec chance de réussite, réessai, note non linéaire et rang G → SS, conversion en Vétéran ;
  - scénario démo « Académie du mont Qing » (48 tours, 5 installations, 3 objectifs, 6 cartes) ;
  - écran `/career` : choix de l'élève et aperçu du deck, date et objectif, barre d'énergie arc-en-ciel, gains prévus avant de valider, cartes présentes et leur lien, effet arc-en-ciel d'amitié, résultat du tour, écran de fin avec rang ; raccourcis clavier ; sauvegarde automatique (IndexedDB) ; bouton « Carrière » sur l'accueil.
- **3 styles d'interface** choisis selon le genre du livre : `chronique` (esprit 1in8billion), `academie` (esprit Uma Musume), `rouleau` (peinture à l'encre). Chacun a ses décors (version téléphone et version large), ses polices et ses composants : scène pixel-art et fiche du destin, personnage et boîte de dialogue, rouleau et sceaux. Rangs G → S des stats, âge en sinogrammes (rouleau).
- Schéma : `meta.theme.style`, `genres`, `source` ; `BookGenre` (23 genres), `THEME_RULES` (genre → style + palette), `themeForGenres()`, `ThemeSuggestion` (réponse de l'IA validée par zod), `reviewThemeSuggestion()`, `themeSelectionPrompt()`.
- `docs/prompts/theme-selection.md` : instructions de l'IA pour classer un livre (générées depuis le code).
- Polices : Zilla Slab, IBM Plex Mono, M PLUS Rounded 1c, Ma Shan Zheng, Cinzel (OFL-1.1). Orbitron retirée.
- **Thèmes par genre de livre** : `meta.theme` dans le content pack (`xianxia`, `fantasy`, `scifi`, `romance`, `modern`, `gothic`), couleurs hexadécimales et arrondi surchargeables, validation stricte. Le pack de démo est en `xianxia`.
- `applyTheme()` / `themeToCssVars()` (`apps/game/src/theme/presets.ts`), aperçu par `?style=<style>&theme=<palette>`.
- Refonte visuelle « Encre & Or » de l'interface et des composants `ui-kit`.
- Polices embarquées (Cormorant Garamond, Inter, Orbitron — OFL-1.1).
- **Version web** : mise en page ordinateur (jeu sur 3 colonnes avec le parcours de la vie, bilan sur 2 colonnes, accueil agrandi).
- **Version mobile** : projets natifs `apps/game/android` et `apps/game/ios` (Capacitor 9), icônes et splash InkBound, plugins `app`, `haptics`, `splash-screen`, `status-bar` ; module `src/lib/platform.ts`.
- Scripts : `pnpm dev`, `pnpm web`, `pnpm mobile:sync`, `pnpm android`, `pnpm ios`.
### Modifié
- **Node 24** requis (`.nvmrc`, `engines`), car la CLI Capacitor 9 l'exige.
- Manifeste PWA : couleurs du thème xianxia, orientation libre (tablette et ordinateur).
- Ionic : palette sombre pilotée par le thème (`dark.class.css`) au lieu du réglage du système.
### Corrigé
- PWA : le service worker ne s'enregistrait pas (`workbox-window` manquant). Il est maintenant enregistré seulement sur le web, jamais dans l'app native.
- `TODO.md` : ligne de revue du Sprint 10 erronée.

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
- Monorepo pnpm 9 (workspaces `apps/*`, `packages/*`), TypeScript 6 strict, ESLint 10 avec règle de pureté du moteur, Prettier, EditorConfig, Node 22 (passé à Node 24 ensuite).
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
