# Inkbound (titre de travail)

**Un moteur de simulation RPG idle, à choix et à gacha, qui transforme n'importe quel livre (EPUB/PDF) en jeu jouable.**
Premier livre : *Reverend Insanity*.

> Statut : 🟢 **Sprint 2 terminé — v0.2.0**. La **Vie libre est jouable dans le navigateur** (et hors ligne, installable sur téléphone) avec le pack de démo. 219 tests.

```bash
corepack enable && pnpm install && pnpm check
pnpm sim play --seed 42        # jouer une vie au Village de Bambou
pnpm sim auto --runs 1000      # simuler 1000 vies
pnpm --filter @inkbound/game dev   # l'app → http://localhost:5173
```

## Le concept
| Inspiration | Ce qu'on en prend |
|---|---|
| *1 in 8 Billion* | Vies et histoires qui bifurquent selon tes choix |
| *Uma Musume* | Carrière d'entraînement en tours avec un deck de 6 cartes, Vétérans, héritage, variantes de personnages |
| *Zenless Zone Zero* / *Honkai: Star Rail* | Bannières personnages et artefacts, pity, 50/50, copies qui renforcent |
| Jeux idle | Ressources hors ligne, d'autant plus que ton équipe est forte |

**Le livre fournit tout le contenu** : personnages, système de puissance (affiché dans ses propres termes et mappé sur une échelle universelle de 1 à 10★), monnaies, stats, événements. **Le moteur ne connaît aucun livre.**

## Modes de jeu
- **Histoire – Basique** : suivre le canon.
- **Histoire – Interactive** : le canon, avec des choix façon 1in8billion et une jauge de divergence.
- **Vie libre** : naître quelque part dans le monde du livre et vivre jusqu'à la fin.
- **Carrière** : entraîner un personnage (deck de 6 cartes), qui devient un Vétéran classé.
- **Idle** : produire des ressources pour faire monter ses Vétérans.

## Stack
Ionic + Vue 3 + TypeScript · moteur TypeScript pur et déterministe (Web Worker) · Supabase (PostgreSQL, Auth, RLS) · monorepo pnpm · Vitest.

## Documentation
| Doc | Contenu |
|---|---|
| [`docs/00-project-brief.md`](docs/00-project-brief.md) | Brief du projet (versionné) |
| [`docs/01-research.md`](docs/01-research.md) | Recherche : gacha, Uma, 1in8billion, idle, BDD, RI, parsing, LLM |
| [`docs/02-game-design.md`](docs/02-game-design.md) | Game design : étoiles, formes, variantes, gacha, carrière, idle, histoire |
| [`docs/03-database.md`](docs/03-database.md) | Schéma PostgreSQL, RLS |
| [`docs/04-engine-architecture.md`](docs/04-engine-architecture.md) | Architecture du moteur et du monorepo |
| [`docs/05-ingestion-pipeline.md`](docs/05-ingestion-pipeline.md) | EPUB/PDF → content pack |
| [`docs/06-ideas-and-questions.md`](docs/06-ideas-and-questions.md) | Questions ouvertes et idées |
| [`TODO.md`](TODO.md) | Backlog agile, sprints et versions |
| [`GUIDE.md`](GUIDE.md) | Guide développeur (installation, workflow, ajouter un livre) |
| [`CONTEXT.md`](CONTEXT.md) | Contexte pour reprendre le projet dans une nouvelle session |
| [`CHANGELOG.md`](CHANGELOG.md) | Historique des versions |

## Droits d'auteur
Ce dépôt **ne contient aucun livre**. Les fichiers EPUB/PDF restent en local (`sources/`, ignoré par Git). Les content packs ne contiennent que des données structurées et des résumés courts. Les œuvres appartiennent à leurs auteurs. Projet personnel et non commercial.

## Licence
À définir (voir la question Q12). Proposition : MIT pour le code.
