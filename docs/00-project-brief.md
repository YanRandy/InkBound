# 00 — Brief du projet « Inkbound » (titre de travail)

> **Version du brief : v0.5** (30/11/2026). v0.5 : 3 styles d'interface (chronique, académie, rouleau) × 6 palettes, choisis par l'IA selon les genres du livre et relus par l'admin. v0.4 : deux versions de l'app dès maintenant (web PWA + mobile Android/iOS via Capacitor), thème visuel choisi selon le genre du livre (6 préréglages), Node 24. v0.3 : Supabase confirmé, règles du gacha précisées (bonus de bienvenue, 50/50 vs 75/25, tickets limité/standard), IA d'extraction = API Claude avec budget et quota. v0.2 : refonte complète. v0.1 : brief initial en anglais.
> Document de référence. Toute décision qui change le projet doit être reportée ici **et** dans `CHANGELOG.md`.
> Documents liés : [01 Recherche](01-research.md) · [02 Game design](02-game-design.md) · [03 Base de données](03-database.md) · [04 Moteur](04-engine-architecture.md) · [05 Ingestion des livres](05-ingestion-pipeline.md) · [06 Idées & questions](06-ideas-and-questions.md) · [TODO](../TODO.md)

---

## Table des matières
1. [Vision en une phrase](#1-vision-en-une-phrase)
2. [Le principe n°1 : le moteur est le produit](#2-le-principe-n1--le-moteur-est-le-produit)
3. [Les piliers de gameplay](#3-les-piliers-de-gameplay)
4. [Les modes de jeu](#4-les-modes-de-jeu)
5. [Personnages, étoiles, variantes](#5-personnages-étoiles-variantes)
6. [Gacha, bannières, monnaies](#6-gacha-bannières-monnaies)
7. [Carrière (type Uma Musume) et stats longues](#7-carrière-type-uma-musume-et-stats-longues)
8. [Idle et puissance d'équipe](#8-idle-et-puissance-déquipe)
9. [Sources : EPUB / PDF, plusieurs versions](#9-sources--epub--pdf-plusieurs-versions)
10. [Rôles et panel admin](#10-rôles-et-panel-admin)
11. [Stack technique](#11-stack-technique)
12. [Données de test](#12-données-de-test)
13. [Méthode : Agile / Scrum, sprints, versions](#13-méthode--agile--scrum-sprints-versions)
14. [Hors périmètre (pour l'instant)](#14-hors-périmètre-pour-linstant)
15. [Risques](#15-risques)
16. [Glossaire](#16-glossaire)

---

## 1. Vision en une phrase
Un **jeu web/mobile de simulation RPG idle, à choix et à gacha** (Ionic-Vue). Le **déroulement en branches** de *1 in 8 Billion*, la **carrière d'entraînement avec un deck** d'*Uma Musume*, l'**économie gacha** de *Zenless Zone Zero* et *Honkai: Star Rail*, plus une couche **idle**. Le tout tourne sur un **moteur générique** qui transforme **n'importe quel livre (EPUB/PDF, un ou plusieurs fichiers, une ou plusieurs versions)** en un monde jouable.
**Premier livre (content pack) : *Reverend Insanity*.**

## 2. Le principe n°1 : le moteur est le produit
| Règle | Conséquence |
|---|---|
| Le moteur ne connaît **aucun** livre. | Pas un mot de « Gu », « Fang Yuan » ou « pierre primordiale » dans le code moteur. |
| Tout ce qui est propre au livre est de la **donnée** : un *content pack*. | Ajouter un livre = ajouter des données, **zéro changement de code moteur**. |
| Le système de puissance du livre est **configurable**. | Rangs 1–9 de RI, niveaux de ki de DBZ, rangs de *Shadow Slave*… tout se mappe sur une échelle universelle de 1 à 10 étoiles. |
| Les monnaies, les stats et les ressources sont **déclarées par le livre**. | RI : pierres primordiales, essence primordiale… Un autre livre : or, yen, pierres magiques… |
| Plusieurs livres peuvent coexister. | Le schéma BDD et le moteur sont multi-livres dès le départ (crossovers possibles plus tard). |

## 3. Les piliers de gameplay
1. **Choix qui comptent** (1in8billion) : chaque vie et chaque histoire part différemment (naissance, aptitude, clan, chance) et bifurque selon les choix.
2. **Entraînement profond** (Uma Musume) : une carrière = un run long avec des tours, un deck de 6 cartes, des événements, des objectifs, une note finale.
3. **Collection** (gacha HoYoverse) : bannières de personnages et bannières d'« artefacts » (l'équivalent des armes ou des cartes de soutien), pity, 50/50, copies.
4. **Progression permanente** (idle) : les ressources s'accumulent hors ligne, d'autant plus vite que l'équipe est forte, et servent à continuer de faire monter les personnages déjà entraînés.
5. **Fidélité au livre** : le vocabulaire, les rangs, les monnaies et les personnages viennent du livre, chacun avec sa référence de chapitre.

## 4. Les modes de jeu
| Mode | Inspiration | Résumé | Donne |
|---|---|---|---|
| **Histoire – Basique** | Visual novel | Suivre l'histoire canon arc par arc : quêtes principales et secondaires, combats scénarisés. | Monnaie premium, matériaux, déblocage de personnages |
| **Histoire – Interactive** | 1in8billion | Même trame, mais avec les choix 1in8billion : on peut dévier du canon (jauge de divergence), changer des alliances, mourir… | Idem + récompenses de « divergence » et succès |
| **Vie libre** | 1in8billion / BitLife | Naissance aléatoire dans le monde du livre (région, clan, aptitude), vie tour par tour jusqu'à la mort ou l'ascension. | Monnaie, succès, héritage |
| **Carrière** | Uma Musume | Entraîner **un** personnage pendant N tours avec un deck de 6 cartes. Note finale, puis le personnage devient un **Vétéran**. | Vétérans classés (rang), éclats d'héritage, monnaies |
| **Idle** | AFK / Clicker | Production passive (cultivation, expéditions, retraites) plafonnée dans le temps, multipliée par la puissance d'équipe. | Ressources d'amélioration |
| **Défis / Tournois** (v1.x) | Team Trials (Uma) | L'équipe de Vétérans affronte des équipes PNJ, puis d'autres joueurs. | Classe hebdomadaire, monnaie premium |

## 5. Personnages, étoiles, variantes
- **Échelle universelle de 1 à 10 étoiles** (par défaut). Chaque livre mappe son système de puissance dessus. **Un livre n'est pas obligé d'atteindre 10★** : dans un harem, le personnage le plus fort peut plafonner à 9★, tandis que DBS a Zeno à 10★.
- **Affichage dans les termes du livre** : on n'affiche pas « SSR » ou « UG ». On affiche « Rang 5 – Cristal violet » pour RI (le moteur garde aussi l'étoile universelle pour l'équilibrage).
- **Forme de départ et forme max** : un personnage arrive dans sa **forme la plus faible du canon** (ex. Sunny 1★ dans *Shadow Slave*, Fang Yuan Rang 1). Chaque **copie** le fait monter d'une étoile, jusqu'à sa **forme max canon**.
- **Copies au-delà du max** : elles sont converties en **monnaie d'échange**, à dépenser en copies d'autres personnages ou en nouveaux personnages (comme l'Undying Starlight de HSR).
- **Variantes** (comme les versions alternatives d'Uma) : un même personnage peut avoir plusieurs versions (période du livre, rôle, tenue) avec **des stats, des compétences et des courbes de croissance différentes**. C'est ce qui fait vivre les bannières longtemps.
- **Équipe** : **MC (personnage principal) obligatoire + 4 autres**, tirés au gacha. Équipe de 5.
- **Catégories de personnages** : MC, principal, secondaire, PNJ, antagoniste, « fodder » (regroupé en unités collectives, ex. « Gardes du clan Gu Yue »), races, animaux et bêtes (intelligents ou non).

## 6. Gacha, bannières, monnaies
- **Deux types de bannières limitées** : **Personnages** et **Artefacts** (l'arme ou la carte de soutien du livre : des Gu pour RI). Il y a aussi une bannière permanente et une bannière de débutant.
- **Pity à 60 pour les deux types** (choix projet, plus généreux que ZZZ, qui est à 90 pour les personnages et 80 pour les armes).
- **Bonus de bienvenue** : le **tout premier haut rang tiré sur une bannière limitée** (n'importe laquelle) est garanti mis en avant, **une seule fois par compte**, et **jamais sur la bannière standard**.
- Ensuite : **personnages limités en 50/50**, **artefacts limités en 75/25**. Si on perd, le suivant est garanti. La pity est conservée d'une bannière à l'autre du même type.
- **Tickets séparés** : un **ticket limité** pour les bannières limitées et un **ticket standard** pour la standard, avec des sources différentes.
- **Monnaie premium facile à gagner en jouant** (missions, histoire, carrière, défis). Pas de paywall.
- **Monnaies par livre** : soft (RI : pierres primordiales), premium (nom défini par le livre), échange (issue des copies), ressources d'entraînement (issues de l'idle).
- **Rotation des bannières** : nouvelles bannières et reruns planifiés par l'admin selon le nombre de personnages du livre, avec un outil d'aide au calendrier.

## 7. Carrière (type Uma Musume) et stats longues
- **Deck de 6 cartes : 5 à soi + 1 empruntée**, exactement comme Uma.
- **Stats propres au personnage et au livre** : pas de liste fixe Vitesse/Endurance. Le livre déclare un **registre de stats**, et chaque personnage (ou variante) en utilise un sous-ensemble, avec ses **taux de croissance** (pour RI : Essence primordiale, Corps, Âme, Sagesse, Chance, Maîtrise de voie…).
- **Stats « super longues »** : pas de plafond bas à 1 200. Les plafonds montent avec l'étoile du personnage, puis on continue au-delà en idle. Les nombres s'affichent en notation compacte (1,2 k, 3,4 M…).
- **Note finale** exprimée dans les termes du livre (et en lettre universelle en interne).
- **Héritage** : un Vétéran transmet des « éclats » (sparks) aux carrières suivantes.

## 8. Idle et puissance d'équipe
- L'idle sert **uniquement à produire des ressources** (pas à jouer à la place du joueur).
- **Production = base × multiplicateur de puissance d'équipe** (la somme des notes des Vétérans de l'équipe, comme le Team Rank d'Uma), avec un plafond hors ligne (par exemple 12 h, extensible).
- Les ressources servent à **améliorer les stats des Vétérans après la carrière** (retraite ou cultivation), à monter les artefacts, etc.

## 9. Sources : EPUB / PDF, plusieurs versions
- Formats : **EPUB et PDF**, un ou plusieurs fichiers par livre, découpés n'importe comment (tranches de chapitres, volumes).
- **Plusieurs éditions ou traductions** d'un même livre : chaque fait extrait garde sa **source, son édition et son chapitre**. Les conflits sont signalés et l'admin tranche le « canon ».
- On stocke des **données structurées et des résumés courts**, **jamais le texte intégral** dans la base ou dans le dépôt Git.
- Sources actuelles : *Reverend Insanity* en 5 EPUB (c1–500, 501–1000, 1001–1500, 1501–2000, 2001–fin), qui **ne sont pas versionnés dans Git**.

## 10. Rôles et panel admin
| Rôle | Peut |
|---|---|
| `user` | Jouer, gérer ses sauvegardes, tirer au gacha. |
| `beta_tester` | + contenu et fonctionnalités bêta (feature flags), outil de rapport de bug intégré. |
| `dev` | + console debug (seed, état, forcer un événement), éditeur de contenu, simulateur de tirages et de carrières. |
| `admin` | + utilisateurs et rôles, ingestion des livres, publication des versions de content pack, **gestion des bannières** (personnages, variantes, dates, taux, reruns), monnaies, mapping des étoiles. |

## 11. Stack technique
| Couche | Choix | Pourquoi |
|---|---|---|
| Moteur | **TypeScript pur** (`packages/engine`), déterministe (RNG avec seed), exécuté dans un **Web Worker** | Testable, rejouable, réutilisable côté serveur (validation) et en CLI (équilibrage) |
| App | **Ionic + Vue 3 + TypeScript + Pinia**. **Version web** (PWA installable, hors ligne, mise en page ordinateur sur 3 colonnes) et **version mobile** (Android/iOS via Capacitor 9) à partir du même code | Stack déjà maîtrisée, un seul code pour les deux |
| Thèmes | **3 styles** (`chronique` esprit 1in8billion, `academie` esprit Uma Musume, `rouleau` encre/xianxia) **× 6 palettes**, choisis par l'IA selon les genres du livre (`THEME_RULES`), relus par l'admin. Polices embarquées (OFL) | Chaque livre a son identité sans code spécifique |
| Backend | **Supabase (PostgreSQL + Auth + RLS + Edge Functions)** ✅ choisi | Rôles via les custom claims JWT et les politiques RLS. Les tirages se font **côté serveur** |
| Ingestion | Node/TS (`packages/ingest`) : parseur EPUB, `unpdf` / pdf.js pour le PDF, extraction par **l'API Claude** (Haiku 5.5 + Sonnet 5.5, mode Batch) et relecture humaine | ≈ 9,5 $ pour tout RI, plafond de 13 $ par job, **2 jobs IA par jour** |
| Monorepo | **pnpm workspaces** (+ Turborepo optionnel) | Moteur, app, admin et ingestion partagent les types |
| Tests | Vitest (unitaires), Playwright (e2e), simulations headless | Équilibrage et non-régression |

## 12. Données de test
- Un compte par rôle (admin, dev, beta_tester, user).
- **Mini content pack de démo** (« Le Village de Bambou », écrit à la main, sans lien avec un livre) : environ 12 personnages, 20 événements, 1 scénario de carrière, 2 bannières.
- Sauvegardes à différents stades d'avancement, historique de tirages simulé (pour tester la pity).
- Simulations automatiques : 10 000 carrières et 100 000 tirages avec seed, pour vérifier l'équilibrage et les taux.

## 13. Méthode : Agile / Scrum, sprints, versions
- **Sprints de 2 semaines**. Chaque sprint produit une **version taguée** `v0.N.0` (SemVer) et une entrée dans `CHANGELOG.md`.
- **Epics → User stories → Tâches**, suivies dans `TODO.md` (et en issues GitHub une fois le dépôt en ligne).
- **Definition of Done** : code + tests + docs mises à jour + démo jouable + pas de régression sur les simulations.
- Cérémonies (même en solo) : planning en début de sprint, revue et rétrospective en fin de sprint, notées dans `docs/sprints/`.
- Le brief est **versionné** : chaque changement de périmètre fait passer le brief à la version suivante (v0.2 → v0.3…).

## 14. Hors périmètre (pour l'instant)
- Paiements réels. La monnaie premium s'obtient en jouant ; les achats réels ne viendront éventuellement qu'après une étude légale.
- PvP en temps réel.
- Génération d'images par IA intégrée au jeu (des placeholders sont prévus).
- Crossovers entre livres (l'architecture les permet, le gameplay viendra plus tard).

## 15. Risques
| Risque | Impact | Parade |
|---|---|---|
| **Droits d'auteur** : les livres sont protégés | Fort si le projet devient public ou commercial | EPUB exclus de Git. On ne stocke que des faits et des résumés courts. Projet perso ou portfolio tant qu'il n'y a pas d'accord |
| **Réglementation gacha** (loot boxes) si argent réel | Fort | Pas d'argent réel en v1, taux affichés, pity transparente |
| Coût de l'extraction LLM sur ~2 300 chapitres | Moyen | Extraction par lots, cache, relecture ciblée, mode « règles seulement » possible |
| Périmètre énorme | Fort | Sprints courts, MVP Vie libre puis Carrière, puis gacha |
| Équilibrage d'un système à 10★ multi-livres | Moyen | Indice de puissance universel et simulateur headless |

## 16. Glossaire
- **Content pack** : ensemble versionné des données d'un livre (personnages, stats, événements, bannières…).
- **Étoile universelle (★)** : niveau de puissance de 1 à 10, commun à tous les livres.
- **Forme** : palier canonique d'un personnage (une étoile correspond à une forme).
- **Variante** : autre version d'un même personnage, avec un autre kit.
- **Vétéran** : personnage dont la carrière est terminée, avec ses stats figées puis améliorables en idle.
- **Artefact** : équivalent générique des armes ou cartes de soutien (des Gu pour RI).
- **Pity** : compteur qui garantit un tirage de haut rang au bout de N tirages.
- **Divergence** : écart entre ta partie et le canon en mode Histoire interactive.
