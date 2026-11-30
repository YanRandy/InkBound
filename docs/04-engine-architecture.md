# 04 — Architecture du moteur et du dépôt

> Version v0.2 — 30/11/2026.

## 1. Arborescence du monorepo (cible)
```
simulation/
├─ apps/
│  ├─ game/                 # Ionic + Vue 3 (joueur) — version web (PWA) + mobile
│  │  ├─ src/theme/         # préréglages de thème par genre, applyTheme()
│  │  ├─ src/lib/platform.ts# pont web ↔ natif (barre d'état, splash, retour, vibration)
│  │  ├─ android/           # projet Android Studio (généré par Capacitor, versionné)
│  │  ├─ ios/               # projet Xcode (généré par Capacitor, versionné)
│  │  └─ assets/            # sources des icônes et du splash natifs
│  └─ admin/                # Vue 3 (admin/dev) — ou route protégée dans game/ au début
├─ packages/
│  ├─ engine/               # ★ cœur : TypeScript pur, zéro dépendance UI
│  │  ├─ src/core/          # état, RNG, horloge, sérialisation
│  │  ├─ src/dsl/           # parseur et évaluateur des conditions et effets
│  │  ├─ src/events/        # sélection d'événements, application des choix
│  │  ├─ src/modes/         # career/, story/, life/, idle/
│  │  ├─ src/gacha/         # logique pure de tirage (partagée client-simu / serveur)
│  │  ├─ src/power/         # étoiles, formes, plafonds, note
│  │  └─ src/pack/          # chargement et validation du content pack (zod)
│  ├─ content-schema/       # types et schémas zod du content pack (source de vérité)
│  ├─ ingest/               # EPUB/PDF → chapitres → extraction → brouillon de pack
│  ├─ sim-cli/              # simulations headless (équilibrage, tests de taux)
│  └─ ui-kit/               # composants Vue partagés (cartes d'événement, jauges…)
├─ content/
│  ├─ demo-bamboo-village/  # mini pack de test, écrit à la main (YAML)
│  └─ reverend-insanity/    # pack RI (YAML), généré puis relu
├─ supabase/
│  ├─ migrations/           # SQL versionné
│  ├─ functions/            # Edge Functions (pull, claim-idle, finish-career…)
│  └─ seed.sql              # comptes et données de test
├─ sources/                 # ⚠ EPUB/PDF — IGNORÉ PAR GIT
├─ docs/                    # ce dossier
└─ …
```

## 2. Principes du moteur
1. **Pur et déterministe** : `nextState = step(state, action, rng)`. Aucun `Math.random()`, aucun `Date.now()` dans le moteur. Le temps et l'aléa sont **injectés**.
2. **RNG avec seed** : un PRNG rapide (`sfc32` ou `xoshiro128**`), dont l'état est sérialisé dans la sauvegarde. Même seed + mêmes actions = même partie (utile pour le debug, les replays et la validation serveur).
3. **Données en entrée** : le moteur reçoit un `CompiledPack` validé par zod. Il ne connaît que des clés.
4. **Exécution en Web Worker** côté client, pour que l'UI reste fluide pendant les simulations et calculs d'idle.
5. **Même code côté serveur** : les Edge Functions (Deno) importent `@inkbound/engine` pour valider une fin de carrière ou calculer l'idle (anti-triche).
6. **Versionnage** : `engine_version` est stocké dans chaque sauvegarde, avec des migrations de sauvegarde (`migrations/save/v1_to_v2.ts`).

## 3. Le DSL de conditions et d'effets
- La syntaxe ressemble à des expressions JS : `stat.soul >= 500 && flag.awakened && age between 15 and 20`.
- Le **parseur** est écrit à la main (Pratt parser) ou fait avec `jsep`, puis **compilé en fonction** au chargement du pack (pas d'`eval`).
- Espaces de noms : `stat.*`, `flag.*`, `rel.<entité>`, `cur.<monnaie>`, `mode`, `turn`, `age`, `star`, `form`, `chapter`, `divergence`, `has.<objet>`.
- Les effets sont une liste de commandes typées (`set_flag`, `stat_add`, `goto`, `roll_table`, `give`, `divergence`…), validées par zod.

## 4. Modules principaux
| Module | Entrées | Sorties |
|---|---|---|
| `career` | scénario, stagiaire (forme), parents, deck, seed | état par tour → Vétéran |
| `story` | arc, mode, état | nœud courant, choix disponibles, divergence |
| `life` | démographie du pack, seed | vie tour par tour → bilan |
| `idle` | état idle, puissance d'équipe, `now` injecté | ressources à créditer (calcul fermé) |
| `gacha` | règles de la bannière, état de pity, rng | résultat + nouvel état (le serveur exécute, le client simule) |
| `power` | stats, forme, scénario | plafonds, note, rang universel et rang du livre |

## 5. Performances
- Le pack compilé (JSON gzip) est chargé une fois et mis en cache (IndexedDB).
- Les événements sont indexés par mode et par prédicats « rapides » (lieu, âge) avant d'évaluer le DSL complet.
- Objectif : **< 2 ms par tour** de carrière sur un mobile moyen, **100 000 tirages en moins d'une seconde** dans la CLI.

## 6. Tests
- **Vitest** : chaque fonction pure du moteur.
- **Tests de propriété** (fast-check) sur le gacha : jamais plus de 60 tirages sans haut rang, jamais deux pertes de 50/50 de suite, premier haut rang toujours mis en avant.
- **Tests de déterminisme** : une même seed doit donner le même hash d'état final.
- **Simulations** `sim-cli` intégrées à la CI : on échoue si les taux consolidés sortent de la tolérance.
