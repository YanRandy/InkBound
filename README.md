# Inkbound (titre de travail)

**Un moteur de simulation RPG idle, à choix et à gacha, qui transforme n'importe quel livre (EPUB/PDF) en jeu jouable.**
Premier livre : *Reverend Insanity*.

> Statut : 🟢 **Sprint 2 terminé — v0.2.0**, plus la branche `design-themes` : **thèmes par genre de livre**, **version web** (ordinateur + PWA hors ligne) et **version mobile** (Android/iOS), 3 styles d’interface choisis par l’IA selon le livre. 257 tests.

```bash
corepack enable && pnpm install && pnpm check   # Node 24 requis
pnpm sim play --seed 42        # jouer une vie au Village de Bambou (terminal)
pnpm sim auto --runs 1000      # simuler 1000 vies
pnpm dev                       # version web → http://localhost:5173
pnpm mobile:sync && pnpm android   # version mobile → Android Studio
```

## Deux versions, un seul code
| Version | Comment | Détails |
|---|---|---|
| **Web** | `pnpm web` → `apps/game/dist` (à héberger tel quel) | PWA installable et jouable hors ligne. Sur ordinateur (≥ 960 px) : stats, carte et parcours de la vie sur 3 colonnes |
| **Mobile** | `pnpm mobile:sync` puis `pnpm android` (Android Studio) ou `pnpm ios` (Xcode, Mac) | Application native Capacitor : icône et splash InkBound, barre d'état aux couleurs du thème, bouton retour Android, vibration aux choix |

## Un style par livre, choisi par l'IA
Trois styles d'interface complets (mise en page, décors, polices), colorés par 6 palettes :

| Style | Esprit | Pour les genres |
|---|---|---|
| `chronique` | *1 in 8 Billion* : sombre, scène pixel-art, fiche du destin | science-fiction, moderne, thriller, horreur, dark fantasy |
| `academie` | *Uma Musume* : lumineux, personnage, dialogue, rangs G → S | fantasy, isekai, école, romance, harem, slice of life |
| `rouleau` | peinture à l'encre : lavis, calligraphie, sceaux | xianxia, wuxia, historique asiatique |

À l'import d'un livre, l'IA choisit les genres puis le style et la palette selon des règles écrites dans le code ([`docs/prompts/theme-selection.md`](docs/prompts/theme-selection.md)) ; l'admin relit. Résultat dans `pack.yaml` :
```yaml
meta:
  theme:
    style: rouleau        # chronique | academie | rouleau
    preset: xianxia       # xianxia | fantasy | scifi | romance | modern | gothic
    genres: [xianxia, dark_fantasy]
    source: ai            # ai | admin | default
```
Aperçu : `http://localhost:5173/?style=academie&theme=romance`.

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
Ionic + Vue 3 + TypeScript · Capacitor 9 (Android/iOS) · PWA · moteur TypeScript pur et déterministe (Web Worker) · Supabase (PostgreSQL, Auth, RLS) · monorepo pnpm · Vitest · Node 24.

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

## Crédits des ressources
- Polices : Cormorant Garamond, Inter, Orbitron — SIL Open Font License 1.1.
- Assets libres à venir (hors dépôt pour l'instant) : Kenney (CC0), game-icons.net (CC BY 3.0, attribution obligatoire). Détail dans `../assets-libres/CREDITS.md`.

## Licence
À définir (voir la question Q12). Proposition : MIT pour le code.
