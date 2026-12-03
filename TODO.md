# TODO — Backlog Agile (Epics → Sprints → Versions)

> **Méthode** : Scrum solo, **sprints de 2 semaines**, une **version taguée par sprint** (`v0.N.0`).
> Légende : `[ ]` à faire · `[~]` en cours · `[x]` fait · `(P1)` priorité haute · `(P2)` moyenne · `(P3)` bonus.
> **Definition of Done (DoD)** pour chaque story : code + tests verts + docs à jour + démo jouable + CHANGELOG + tag Git.
> Questions qui bloquent un sprint : voir [`docs/06-ideas-and-questions.md`](docs/06-ideas-and-questions.md).

## Feuille de route
| Version | Sprint | Thème | Démo de fin de sprint |
|---|---|---|---|
| v0.0.0 | S0 | Cadrage & fondations | Monorepo qui build, CI verte, docs en ligne |
| v0.1.0 | S1 | Cœur du moteur | CLI : jouer 20 événements du pack démo dans le terminal |
| v0.2.0 | S2 | App Ionic-Vue + Vie libre (local) | Vivre une vie complète dans le navigateur |
| v0.3.0 | S3 | Backend, auth, rôles, sauvegardes cloud | Se connecter avec chaque rôle, sauvegarde cloud |
| v0.4.0 | S4 | Modèle de contenu + panel admin v1 | Créer un personnage, ses variantes, ses formes et ses ★ depuis l'admin |
| v0.5.0 | S5 | Gacha + économie | Tirer sur une bannière (pity 60), historique, boutique d'échange |
| v0.6.0 | S6 | Carrière v1 | Une carrière complète de 72 tours → un Vétéran classé |
| v0.7.0 | S7 | Idle + équipe + stats longues | Récolte hors ligne, amélioration des Vétérans |
| v0.8.0 | S8 | Ingestion EPUB/PDF | Importer les 5 EPUB de RI → entités en revue |
| v0.9.0 | S9 | Pack RI v1 + Histoire (Basique & Interactive) | Jouer l'arc 1 de RI dans les deux modes |
| v0.10.0 | S10 | Héritage, succès, équilibrage, bêta | Bêta fermée pour les `beta_tester` |
| v1.0.0 | S11 | Polish, Android, perfs, release | APK + web déployé |

---

## EPIC A — Fondations & outillage
### Sprint 0 — v0.0.0 · Cadrage & fondations
**Objectif** : un dépôt propre, documenté, qui build et teste automatiquement.
- [x] (P1) Brief v0.2, recherche, GDD, schéma BDD, architecture, pipeline d'ingestion (`docs/`)
- [x] (P1) README, GUIDE, CONTEXT, CHANGELOG, `.gitignore` (EPUB exclus)
- [x] (P1) Dépôt GitHub `YanRandy/InkBound` créé, branche `Sprint-0`
- [ ] (P1) Choisir la licence (Q12) et ajouter `LICENSE`
- [x] (P1) Init du monorepo **pnpm workspaces** (`apps/*`, `packages/*`) + `packages/content-schema` (zod, 12 tests) + `packages/engine` (RNG SFC32, 13 tests)
- [ ] (P2) Créer les paquets restants au fil des sprints : `apps/game` (S2), `apps/admin` (S4), `packages/ingest` (S8), `packages/sim-cli` (S1), `packages/ui-kit` (S2)
- [x] (P1) TypeScript 6 strict partagé (`tsconfig.base.json`), ESLint 10 (+ règle de pureté du moteur), Prettier, EditorConfig
- [x] (P1) Vitest 5 configuré (racine + paquets), commande `pnpm check`
- [~] (P1) GitHub Actions : `ci.yml` écrit et testé (format, lint, typecheck, tests, garde-fou droits d'auteur), **à placer à la main dans `.github/workflows/`** (dossier protégé pour Claude)
- [ ] (P2) Template d'issue (bug, story), template de PR, labels (epic, sprint, priorité). *Dans `.github/` : à faire par Narovana ou fournis en fichiers*
- [ ] (P2) GitHub Projects (tableau Kanban) lié aux issues
- [ ] (P3) Husky + lint-staged + commitlint (Conventional Commits)
- [ ] Rétro S0 → `docs/sprints/S0.md`

---

## EPIC B — Moteur (`packages/engine`)
### Sprint 1 — v0.1.0 · Cœur du moteur
**Objectif** : un moteur pur et déterministe qui exécute des événements à choix.
- [x] (P1) `content-schema` : schémas zod (pack, stats, monnaies, power tiers, personnages, variantes, formes, événements)
- [x] (P1) PRNG avec seed (`sfc32`) + sérialisation de son état
- [x] (P1) `GameState` + `step(state, action, pack)` : actions `draw`, `choose`, `advance` (aléa via le RNG de l'état)
- [x] (P1) DSL de conditions : tokenizer → parseur (descente récursive) → compilation en fonctions. 76 tests
- [x] (P1) Effets : `set_flag`, `stat_add`, `give`, `currency_add`, `relation_add`, `divergence`, `roll_table`, `goto`, `end` + lien DSL ↔ état (`stateContext`, `has()`, `seen()`)
- [x] (P1) Sélecteur d'événements : index par mode, conditions DSL, poids, cooldown, `once`. *(Index par lieu/âge : optimisation reportée, inutile tant que les packs sont petits)*
- [x] (P1) **Pack démo « Le Village de Bambou »** en YAML : 12 personnages (toutes catégories), 20 événements, 2 tables (famille, talent) + `packages/pack-tools` (chargement YAML, vérification i18n)
- [x] (P1) `sim-cli` : `pnpm sim play --seed 42` (interactif, textes FR) et `pnpm sim auto --runs 1000` (rapport : fins, stats, drapeaux, fréquence des événements, contenu jamais vu, `--json`)
- [x] (P1) Test de déterminisme (même seed → même hash d'état final, 200 graines → histoires variées)
- [x] (P2) i18n des textes du pack : `fr.yaml` + `en.yaml` complets, vérifiés par test (aucune clé manquante ni orpheline), `pnpm sim play --locale en`
- [x] (P2) Migrations de sauvegarde : champ `saveFormat`, chaîne de migrations `n → n+1`, `loadSave()` renvoie les migrations appliquées
- [x] Revue + rétro S1 → `docs/sprints/S1.md`

---

## EPIC C — Application joueur (`apps/game`)
### Sprint 2 — v0.2.0 · App Ionic-Vue + Vie libre (local)
**Objectif** : vivre une vie complète du pack démo dans le navigateur.
- [x] (P1) Scaffold Ionic 9 + Vue 3.5 + TS + Pinia 4 + Vue Router 4 + Capacitor 9 (Vite 8), thème « encre et papier » clair/sombre
- [x] (P1) Le moteur tourne dans un **Web Worker** (Comlink) : façade `EngineCore` testée, packs YAML importés via un plugin Vite (validés au build)
- [x] (P1) Écrans : Accueil, Nouvelle vie (graine), Tour de vie (stats + carte + choix, raccourcis 1-9), Bilan (fin, stats, marques du destin, frise) — testés en vrai navigateur
- [x] (P1) Sauvegarde locale (IndexedDB) automatique après chaque choix + reprise au lancement (« Continuer ma vie »), sauvegarde corrompue ignorée
- [x] (P1) Thème de base (variables CSS `--ink-*`) + composants `ui-kit` : EventCard, ChoiceButton, StatBar, LifeTimeline
- [x] (P2) Animations des cartes d'événement (transition, respecte « réduire les animations »), nombres compacts (`formatCompact` : 12,3 k / 4,2 M)
- [x] (P2) i18n FR/EN : vue-i18n pour l'interface, textes du livre via le pack, choix de langue mémorisé
- [x] (P3) PWA : installable (manifeste + icônes), jouable entièrement hors ligne (service worker, moteur compris) — vérifié en navigateur
- [x] Revue + rétro S2 → `docs/sprints/S2.md`

---

## Hors sprint — Design & plateformes (branche `design-themes`)
**Objectif** : une identité visuelle par genre de livre, et deux versions de l'app (web + mobile).
- [x] (P1) `meta.theme` dans le content pack : 6 préréglages (xianxia, fantasy, scifi, romance, modern, gothic), couleurs et arrondi surchargeables, validation stricte
- [x] (P1) `applyTheme()` : variables CSS posées au démarrage selon le pack, `?theme=<préréglage>` pour l'aperçu
- [x] (P1) Refonte visuelle « Encre & Or » : cartes en dégradé + liseré lumineux, choix avec halo, barres dégradées, titre doré, fonds d'ambiance par genre
- [x] (P1) Polices embarquées hors ligne (OFL-1.1), contraste WCAG AA testé pour chaque thème
- [x] (P1) **3 styles d'interface** (retour : la v1 était trop uniforme) : `chronique` (1in8billion : scène pixel-art, fiche du destin, barres multicolores, Zilla Slab + IBM Plex Mono), `academie` (Uma Musume : décor lumineux, personnage, dialogue, rangs G → S, M PLUS Rounded), `rouleau` (lavis, calligraphie Ma Shan Zheng, sceaux, Cinzel) — sur accueil, nouvelle vie, jeu et bilan, téléphone et ordinateur
- [x] (P1) Style + palette **choisis par l'IA selon les genres** : `BookGenre` (23 genres), `THEME_RULES`, `ThemeSuggestion` (zod), `reviewThemeSuggestion()`, instructions générées (`docs/prompts/theme-selection.md`)
- [ ] (P1) Brancher la classification (thème, apparence, carrière : `docs/prompts/`) dans `packages/ingest` (Sprint 8) + écran de revue admin du thème (Sprint 4)
- [ ] (P2) Art fourni par le pack (scène pixel-art, portrait, personnage) à la place des dessins par défaut
- [x] (P1) **Version web** : mise en page ordinateur (≥ 960 px) — jeu sur 3 colonnes (stats | carte | parcours), bilan sur 2 colonnes ; PWA corrigée (`workbox-window`, le service worker ne s'enregistrait pas)
- [x] (P1) **Version mobile** : projets Android et iOS (Capacitor 9), icônes et splash InkBound, barre d'état aux couleurs du thème, bouton retour Android, vibration au choix, pas de service worker en natif
- [x] (P1) Passage à **Node 24** (exigé par la CLI Capacitor 9)
- [x] (P2) Assets libres téléchargés hors dépôt (`simulation/assets-libres/`, `CREDITS.md`)
- [ ] (P1) Tester l'APK sur un vrai téléphone (Android Studio)
- [ ] (P2) Écran « Crédits » dans l'app (attribution game-icons CC BY 3.0, polices OFL)
- [ ] (P2) Sélecteur de style dans les paramètres (aperçu des 3 styles × 6 palettes)

---

## EPIC D — Backend, comptes, rôles
### Sprint 3 — v0.3.0 · Backend, auth, rôles, sauvegardes cloud
**Objectif** : des comptes, 4 rôles, des sauvegardes synchronisées.
- [x] (P1) Trancher Q1 → **Supabase**
- [x] (P1) Projet Supabase local (`supabase/config.toml`, `pnpm db:start`) — **distant à créer**
- [x] (P1) Migrations : `core.*` (profiles, user_roles, permissions, role_permissions)
- [x] (P1) Custom Access Token Hook (claim `user_roles`) + fonction `core.authorize()` + RLS
- [x] (P1) Trigger d'inscription → profil + rôle `user`
- [x] (P1) `player.saves` + synchronisation (le dernier écrit gagne, conflit signalé)
- [x] (P1) `supabase/seed.sql` : admin@, dev@, beta@, user@ + sauvegardes de démo
- [x] (P1) Écrans Connexion / Inscription / Profil
- [x] (P2) `ops.feature_flags` + composable `useFeature('x')`
- [x] (P2) `ops.audit_log` + `ops.bug_reports` (bouton « Signaler un bug » pour `beta_tester`)
- [x] (P2) Tests RLS (pgTAP ou tests d'intégration)
- [ ] Revue + rétro S3

---

## EPIC E — Contenu & panel admin
### Sprint 4 — v0.4.0 · Modèle de contenu + admin v1
**Objectif** : gérer depuis l'admin le système de puissance, les personnages, les variantes, les formes et les monnaies.
- [x] (P1) Migrations `content.*` (packs, versions, power_tiers, stat_defs, currency_defs, characters, variants, forms, artifacts, skills)
- [x] (P1) Admin : CRUD Power tiers + **mapping ★1–10** (aperçu « Rang 3 · Pic → ★3 »)
- [x] (P1) Admin : registre de stats et monnaies (rôles soft, premium…)
- [x] (P1) Admin : personnages → variantes → formes (★ de base, ★ max, stats utilisées, croissance)
- [x] (P1) Catégories (MC, principal, secondaire, PNJ, antagoniste, fodder collectif, bête)
- [x] (P1) Publication d'une version de pack (brouillon → publié, SemVer, compilation JSON)
- [x] (P1) Trancher Q5, Q8, Q9
- [ ] (P2) Console dev : changer la seed, éditer l'état, forcer un événement *(reportée au Sprint 5)*
- [x] (P2) Recherche (pg_trgm) dans les entités et personnages
- [ ] Revue + rétro S4

---

## EPIC F — Gacha & économie
### Sprint 5 — v0.5.0 · Gacha + économie
**Objectif** : des tirages serveur fiables, une pity transparente, des copies qui font monter les formes.
- [x] (P1) Trancher Q3, Q4 → bonus de bienvenue 1 fois par compte (limitées seulement), persos 50/50, artefacts 75/25
- [x] (P1) Trancher Q16 (bonus de bienvenue unique ou par type) *(unique par compte, par défaut)*
- [x] (P1) Moteur `gacha` pur : taux de base, soft pity (dès 46, +7 %), hard pity 60, rang moyen à 10, bonus de bienvenue, 50/50 persos, 75/25 artefacts, garantie
- [x] (P1) Tickets **limité** et **standard** séparés (+ achat avec premium, sources distinctes)
- [x] (P1) Tests de propriété (fast-check) + simulation de 100 000 tirages (taux consolidé ≈ 2,5 %)
- [x] (P1) Migrations `gacha.*` + `economy.*` (balances, ledger, shops)
- [x] (P1) RPC `gacha.pull(banner, count, idempotency_key)` (transaction, verrous, ledger, collection)
- [x] (P1) Copies → **forme +1** ; au-delà du max → **Éclats d'échange**
- [x] (P1) Écran Gacha : bannières, taux affichés, compteur de pity, animation x1/x10, historique
- [x] (P1) Boutique d'échange (rotation mensuelle, pas de vente d'un personnage déjà au max)
- [x] (P1) Admin bannières : créer, planifier, mise en avant, rerun, **calendrier** à partir du roster
- [x] (P2) Simulateur de bannière dans l'admin (distribution des tirages)
- [ ] (P2) Bannière débutant (pity 40) *(règles + admin faits ; limite 20 tirages / 1 fois par compte à faire)*
- [x] (P1) Le jeu télécharge la dernière version publiée du pack (`compiled` + traductions), repli sur le pack embarqué
- [ ] (P2) Admin : rôles et feature flags ; console dev *(reportées au Sprint 7)*
- [ ] Revue + rétro S5

---

## EPIC G — Carrière (Uma-like)
### Sprint 6 — v0.6.0 · Carrière v1
**Objectif** : une carrière complète, du deck de 6 cartes jusqu'au Vétéran classé.
- [x] (P1) `content.career_scenarios` (installations, objectifs, actions spéciales, note)
- [x] (P1) Moteur `career` : tours, énergie, motivation, entraînement, repos, sortie, épreuve, infirmerie
- [x] (P1) Formule de gain (croissance de la forme, cartes, amitié, motivation)
- [ ] (P1) Deck **6 cartes : 5 à soi + 1 empruntée (PNJ)**, limit break 0–4 (MLB)
- [ ] (P1) Événements de fin de tour (stagiaire, cartes, scénario)
- [x] (P1) Objectifs bloquants + 1 réessai
- [ ] (P1) Note non linéaire → rang universel → rang affiché du livre *(note et rang G→SS faits côté moteur ; rang du livre à faire)*
- [ ] (P1) Fin de carrière → `player.veterans` *(`toVeteran()` fait ; stockage serveur au Sprint 3+)* (validation serveur par rejeu de la seed)
- [x] (P1) UI : préparation, écran de tour, calendrier, objectifs, résultats
- [ ] (P2) Indices (hints) et compétences achetables
- [x] (P2) Scénario démo (48 tours) — « Académie du mont Qing »
- [ ] Revue + rétro S6

---

## EPIC H — Idle, équipe, stats longues
### Sprint 7 — v0.7.0 · Idle + équipe + progression après carrière
- [ ] (P1) Équipe : slot 0 = MC (fixe) + 4 slots (Q6). Interdiction de 2 variantes du même personnage
- [ ] (P1) Puissance d'équipe → 20 paliers → multiplicateur `1.15^palier`
- [ ] (P1) Moteur `idle` : production fermée, plafonds par source, bonus de retour actif
- [ ] (P1) RPC `idle.claim()` (temps serveur, anti-triche)
- [ ] (P1) Amélioration des Vétérans : coût `c0 × 1.07^n`, soft cap 80 %, hard cap = plafond absolu
- [ ] (P1) Plafonds liés aux ★ (`1200 × 1.6^(★−1)`, ×3 en absolu)
- [ ] (P2) Expéditions (envoyer un Vétéran pendant X heures)
- [ ] (P2) Notifications locales (Capacitor) « Récolte pleine »
- [ ] Revue + rétro S7

---

## EPIC I — Ingestion des livres
### Sprint 8 — v0.8.0 · Ingestion EPUB/PDF
- [x] (P1) Trancher Q2 → **API Claude**, ≈ 9,5 $ par livre (Batch), plafond 13 $ par job
- [ ] (P1) Clé API Claude (Console) en secret Supabase + client Batch API
- [ ] (P1) Quota **2 jobs IA par jour** + plafonds journalier et mensuel (`source.ai_usage_daily`, RPC `ingest.start_job`)
- [ ] (P1) Estimation de coût affichée et confirmée avant chaque job
- [ ] (P1) `packages/ingest` : parse EPUB (lingo-reader / epub2) et PDF (unpdf)
- [ ] (P1) Détection des numéros de chapitre, des chevauchements et des trous. Rapport par fichier
- [ ] (P1) Migrations `source.*` + `world.*`. Upload dans un bucket **privé**
- [ ] (P1) Extraction par lots (JSON strict zod) + cache + estimation de coût
- [ ] (P1) Fusion (alias, coréférence), faits datés par chapitre, conflits entre éditions
- [ ] (P1) Admin : file de revue (valider, fusionner, rejeter), marquer comme jouable
- [ ] (P1) **Lancer sur les 5 EPUB de RI** → rapport (chapitres, entités, conflits)
- [ ] (P2) Assistant de calibrage (paliers → ★, proposition de stats et monnaies)
- [ ] (P3) OCR des PDF scannés
- [ ] Revue + rétro S8

---

## EPIC J — Pack Reverend Insanity + Histoire
### Sprint 9 — v0.9.0 · Pack RI v1 + Histoire Basique & Interactive
- [ ] (P1) Calibrage RI : 9 rangs × 4 stades → ★, stats RI, monnaies RI
- [ ] (P1) Roster v1 : MC + ~20 personnages et variantes de l'arc 1, unités fodder, bêtes
- [ ] (P1) Artefacts v1 = Gu (~30), effets par niveau
- [ ] (P1) Arc 1 en mode **Basique** (nœuds canon, combats scénarisés, récompenses)
- [ ] (P1) Arc 1 en mode **Interactif** : choix à effets, **jauge de divergence**, points d'ancrage, 3+ fins
- [ ] (P1) Scénario de carrière RI n°1 (« Académie du clan », 72 tours)
- [ ] (P1) Vie libre RI : démographie (régions, clans, aptitudes A–D, physiques rares)
- [ ] (P1) Spoiler guard (pas d'infos au-delà du chapitre atteint)
- [ ] (P2) Arbre des branches découvertes
- [x] (P2) Thème visuel RI (encre, sceaux) → style `rouleau` + palette `xianxia` (branche `design-themes`)
- [ ] Revue + rétro S9

---

## EPIC K — Méta, équilibrage, bêta
### Sprint 10 — v0.10.0 · Héritage, succès, équilibrage, bêta fermée
- [ ] (P1) Héritage : 2 parents, éclats, affinité basée sur les relations canon
- [ ] (P1) Succès (toutes les sources) + titres
- [ ] (P1) Missions quotidiennes et hebdo → monnaie premium (vérifier l'objectif de 120 tirages / 21 jours)
- [ ] (P1) `sim-cli balance` (étendre `auto`) : 10 000 carrières, distribution des notes, économie sur 90 jours simulés
- [ ] (P1) Ouverture aux `beta_tester` (flag), formulaire de feedback
- [ ] (P2) Amis + carte empruntée réelle (Q14)
- [ ] (P2) Défis / Tournois PNJ (classes hebdo)
- [ ] Revue + rétro S10 → `docs/sprints/S10.md`

---

## EPIC L — Release
### Sprint 11 — v1.0.0 · Polish, Android, perfs, release
- [~] (P1) Build Android (Capacitor) + icône + splash : projet Android, icônes et splash prêts (branche `design-themes`) ; reste à signer et publier l'APK
- [ ] (P1) Perfs : < 2 ms par tour de carrière, chargement du pack < 1 s (cache)
- [ ] (P1) Accessibilité (taille du texte, contraste), tests e2e Playwright des parcours clés
- [ ] (P1) Déploiement web (Netlify/Vercel/Cloudflare Pages) + Supabase de prod
- [ ] (P1) Docs utilisateur + docs « ajouter un livre »
- [ ] (P2) Télémétrie opt-in
- [ ] Revue finale + rétro + tag `v1.0.0`

---

## Backlog non planifié (icebox)
- [ ] Crossovers entre livres (tournois inter-univers)
- [ ] Éditeur visuel d'événements (graphe de nœuds)
- [ ] Partage de replay (seed + actions)
- [ ] Chronique illustrée partageable
- [ ] Codex débloquable
- [ ] Lecture vocale (TTS) des scènes
- [~] iOS : projet Xcode prêt (branche `design-themes`), à compiler sur un Mac
