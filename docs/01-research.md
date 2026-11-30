# 01 — Recherche approfondie

> Recherche du 30/11/2026. But : comprendre précisément les jeux de référence avant de concevoir nos propres systèmes.
> Pour chaque thème : **ce qui existe** → **ce qu'on garde** → **ce qu'on change**.
> Les sources sont listées en bas du document.

## Sommaire
1. [Gacha HoYoverse : ZZZ et Honkai: Star Rail](#1-gacha-hoyoverse--zzz-et-honkai-star-rail)
2. [Uma Musume : carrière, cartes de soutien, héritage, variantes](#2-uma-musume--carrière-cartes-de-soutien-héritage-variantes)
3. [1 in 8 Billion et les simulateurs de vie](#3-1-in-8-billion-et-les-simulateurs-de-vie)
4. [Design des jeux idle](#4-design-des-jeux-idle)
5. [Conception de bases de données gacha](#5-conception-de-bases-de-données-gacha)
6. [Reverend Insanity : système de puissance](#6-reverend-insanity--système-de-puissance)
7. [Lire des EPUB et PDF en JavaScript/TypeScript](#7-lire-des-epub-et-pdf-en-javascripttypescript)
8. [Extraire personnages et relations d'un roman avec un LLM](#8-extraire-personnages-et-relations-dun-roman-avec-un-llm)
9. [Rôles et sécurité avec Supabase](#9-rôles-et-sécurité-avec-supabase)
10. [Éthique et réglementation du gacha](#10-éthique-et-réglementation-du-gacha)
11. [Synthèse : nos décisions](#11-synthèse--nos-décisions)

---

## 1. Gacha HoYoverse : ZZZ et Honkai: Star Rail

### Ce qui existe
**Zenless Zone Zero**
- Bannière de personnages : un rang S garanti tous les **90** tirages, un rang A tous les **10**.
- Bannière d'armes (W-Engines) : rang S garanti à **80** tirages, rang A tous les 10, avec 50 % de chances que le rang S soit l'arme mise en avant.
- **Soft pity** : les chances augmentent fortement quelques tirages avant la pity dure.
- **50/50** sur les bannières de personnages limitées. Si on perd, le rang S suivant est garanti.
- Bannière Bangboo : le Bangboo choisi est garanti à 80, sans 50/50.

**Honkai: Star Rail**
- Personnages : 5★ garanti à 90 (soft pity vers 75), 4★ tous les 10.
- Light Cones (armes) : 5★ garanti à 80, avec **75/25** au lieu du 50/50. Si on perd, le suivant est garanti.
- Taux de base : 0,6 % (personnage) et 0,8 % (Light Cone) pour un 5★, 5,1 % et 6,6 % pour un 4★.
- **Chaque type de bannière a son propre compteur**, et la pity est **conservée d'une bannière à l'autre du même type**.
- **Eidolons** : chaque copie d'un personnage débloque l'Eidolon suivant (E1 à E6). E1, E2, E4 et E6 ajoutent des effets, E3 et E5 montent des niveaux de compétences.
- **Undying Starlight** : monnaie obtenue grâce aux 4★/5★ et à leurs doublons. On la dépense dans la boutique *Starlight Exchange* (passes de tirage, 4★, Light Cones standard). Au-delà de E6, les doublons rapportent davantage.

### Ce qu'on garde
- Compteurs de pity séparés par **type** de bannière, et **conservés** d'une bannière à l'autre.
- La garantie après un 50/50 perdu.
- Une monnaie d'échange issue des doublons, avec sa boutique.
- Le principe des « copies = montée en puissance » (Eidolons), adapté aux **étoiles du livre**.

### Ce qu'on change
- **Pity à 60** pour les personnages comme pour les artefacts (plus généreux).
- **Premier haut rang garanti « mis en avant »** sur chaque type de bannière (onboarding sympa).
- Les copies **ne débloquent pas des Eidolons abstraits** : elles font passer le personnage à **sa forme canonique suivante** (+1★).
- Taux de base et soft pity à recalculer pour une pity à 60. Voir `02-game-design.md` §3.4.

---

## 2. Uma Musume : carrière, cartes de soutien, héritage, variantes

### Ce qui existe
- **Préparation d'une carrière** : un scénario, une stagiaire, **deux Vétérans** comme parents (héritage), et un **deck de 6 cartes de soutien** (5 à soi + 1 empruntée).
- **Tours** : entraînement (chaque installation monte certaines stats), repos, sortie, course. Chaque tour peut déclencher un **événement aléatoire** qui dépend de la stagiaire, des cartes et du scénario.
- **Objectifs** de carrière : si on rate un objectif, la carrière s'arrête.
- **Stats** : Vitesse, Endurance, Puissance, Courage (Guts), Sagesse (Wit). Plafonnées à **1 200** dans les scénarios actuels de la version globale. On peut dépasser 1 200 dans certaines conditions (aptitude S).
- **Note finale** : les stats rapportent des points de façon **non linéaire** (600 de Vitesse ≈ 1 143 pts, 1 200 ≈ 3 841 pts). Il faut par exemple 10 000 points pour le rang A.
- **Cartes de soutien** : 4 limit breaks (5 copies au total pour le **MLB**). Chaque limit break monte le niveau max de 5 (SSR : 30 → 50, SR : 25 → 45). Une SR au max vaut souvent mieux qu'une SSR à 0 LB.
- **Héritage** : à la fin d'une carrière, la stagiaire devient **Vétéran** et obtient des **éclats** (sparks) qu'elle transmet aux futures stagiaires.
- **Variantes** : des versions alternatives d'un même personnage (Wedding, Cheerleader, Summer…). Elles sont proches de l'original mais ont des **taux de croissance et des compétences différents**. Leur carrière est souvent la même, à part les événements de costume.
- **Team Trials** (PvP) : 5 courses entre équipes. Le classement par **classe** (1 à 6) donne des récompenses hebdomadaires. Le **Team Rank** dépend de la note totale des 15 Uma de l'équipe.

### Ce qu'on garde
- Le deck de **6 cartes (5 + 1 empruntée)**, la structure en tours, les objectifs bloquants, les événements liés aux cartes.
- La **note non linéaire** (il vaut mieux spécialiser que tout monter un peu).
- Les **limit breaks par copies** pour les artefacts.
- **Vétérans + éclats d'héritage**.
- Les **variantes** avec un kit différent : clé pour une durée de vie longue.
- Le **Team Rank** comme multiplicateur de l'idle.

### Ce qu'on change
- **Stats définies par le livre et par le personnage** (pas les 5 stats fixes).
- **Plafonds élevés et évolutifs** (liés à l'étoile), puis **progression après la carrière en idle**. Uma n'a pas cette deuxième phase, nous si.
- La note est exprimée **dans le vocabulaire du livre**.
- Les « courses » deviennent les **épreuves du livre** (duels, examens de clan, tribulations…).

---

## 3. 1 in 8 Billion et les simulateurs de vie

### Ce qui existe
- **1 in 8 Billion** : simulateur de vie dans le navigateur, basé sur des **statistiques démographiques réelles** de 172 pays. On naît quelque part au hasard, puis on vit scène par scène. Il existe aussi des déclinaisons « IA » qui écrivent la vie en chapitres.
- **BitLife, Life Choices, LifePaths, A New Life** : une vie entière en décisions textuelles. Chaque vie se termine par un **bilan** de choix et de succès. Certains ont un **système de karma** et des **parcours scénarisés** avec des jalons précis.
- Une critique récurrente du genre : **des choix sans vraies conséquences**, qui ressemblent à du « Tu préfères ? ».

### Ce qu'on garde
- Une **naissance aléatoire pondérée par des données** : chez nous, la démographie du **monde du livre** (régions, clans, aptitudes, sexe, statut).
- Le **bilan de fin de vie** avec succès et héritage.
- Les **parcours scénarisés** (= notre mode Histoire interactive).

### Ce qu'on change
- **Des conséquences visibles et persistantes** : des drapeaux d'état, des relations, une réputation, et une **jauge de divergence** par rapport au canon.
- Les événements proviennent du **livre** (extraits puis validés), pas d'un générateur sans mémoire.

---

## 4. Design des jeux idle
- Boucle de base : **générer des ressources → les investir pour générer plus vite → recommencer**.
- La **progression hors ligne** est le cœur du genre : revenir après une absence doit être un moment de récompense.
- Bonne pratique : **un seul code de logique** pour le jeu en ligne et le calcul hors ligne. On ne duplique pas la logique, on fait un calcul déterministe approché sans simuler chaque tick.
- Mettre des **plafonds de production à des durées différentes** selon les sources (20 min, 5 h, 2 jours…) donne envie de revenir et d'optimiser.
- **Récompenser le jeu actif** plus que l'inactivité.
- Les coûts suivent souvent une courbe exponentielle (`coût_base × 1,15^possédés`). Le prestige est souvent en racine carrée pour avoir des rendements décroissants.

**Pour nous** : l'idle est une **couche de ressources**, pas un clicker. Production = base × puissance d'équipe, avec des plafonds par source et un bonus de « retour ». Les vraies décisions restent en Carrière et en Histoire.

---

## 5. Conception de bases de données gacha
- **Le tirage se fait côté serveur** : config de la bannière → RNG + logique de pity → écriture dans l'**historique** → mise à jour de l'**inventaire** → réponse au client.
- **Historique en ajout seul** (append-only) pour l'audit et la relecture.
- **Inventaire en PostgreSQL** (transactions ACID), **configs de gacha en cache**.
- **Idempotence** (une clé par requête) pour éviter de payer deux fois en cas de retry réseau.
- Les **compteurs de pity sont des stats privées par joueur et par type de bannière**.
- Les **tickets de gacha sont des objets d'inventaire** (empilables, consommables).
- On mesure : la consommation de monnaie et les objets uniques obtenus (pour les métriques d'événement).

**Pour nous** : `gacha_pity_state` par (joueur, type de bannière), `gacha_pulls` en ajout seul, `currency_ledger` en double écriture (chaque mouvement est tracé), et une fonction serveur `pull()` dans une transaction avec une clé d'idempotence. Voir `03-database.md`.

---

## 6. Reverend Insanity : système de puissance
- La cultivation compte **neuf rangs**. Le **rang 6 sépare les Maîtres Gu mortels des Immortels Gu**.
- Chaque rang a **4 stades** : initial, intermédiaire, supérieur, pic.
- Les couleurs d'**essence primordiale** : rang 1 cuivre vert, rang 2 fer (ou acier) rouge, rang 3 argent blanc… rang 5 cristal violet. Ensuite viennent les **Immortels** (rang 6 « raisin vert », etc.).
- L'essence primordiale se trouve dans la **mer primordiale de l'ouverture** (*aperture*). Elle sert à **nourrir, utiliser et raffiner** les Gu.
- L'**aptitude** (grades A à D) détermine la capacité de l'ouverture et la vitesse de cultivation (par exemple Fang Yuan à l'éveil : grade C, environ 44 %).
- Les **pierres primordiales** sont le carburant de l'avancement : sans elles, on dépend de sa récupération naturelle.
- **Voies** (paths) : force, sagesse, sang, règle, temps, glace et neige, chance, qi, son, étoiles, transformation, âme, vol, rêve… Chaque voie a des **niveaux de maîtrise** (grand maître, grand maître suprême…) et des **marques de dao**.
- **Physiques extrêmes** : les dix physiques extrêmes (par exemple *Great Strength True Martial* pour la voie de la force).
- Le roman est découpé en arcs, et Fang Yuan monte de rang 1 à 9 au fil des ~2 300 chapitres.

**Mapping proposé RI → étoiles universelles** (à valider par l'admin) :

| ★ | RI | Exemple de forme |
|---|---|---|
| 1 | Rang 1 (cuivre vert) | Fang Yuan à l'éveil |
| 2 | Rang 2 (fer rouge) | |
| 3 | Rang 3 (argent blanc) | |
| 4 | Rang 4 (or jaune) | |
| 5 | Rang 5 (cristal violet) | |
| 6 | Rang 6 – Immortel Gu | |
| 7 | Rang 7 | |
| 8 | Rang 8 | |
| 9 | Rang 9 – Vénérable | Vénérables |
| 10 | Au-delà / existence absolue | À décider : RI atteint-il le 10★ ? (question ouverte) |

**Stats candidates pour RI** : Essence primordiale (réserve), Aptitude (récupération), Corps/Force, Âme, Sagesse (déduction), Chance, Maîtrise de voie (une par voie), Marques de dao, Contrôle des Gu.

---

## 7. Lire des EPUB et PDF en JavaScript/TypeScript
| Lib | Format | Points forts |
|---|---|---|
| `@lingo-reader/epub-parser` | EPUB | TypeScript, Node et navigateur, spine + table des matières, chapitres en HTML |
| `epub2` | EPUB | Mature, accès `flow` (chapitres) + `getChapter`, UTF-8 seulement |
| `epub` (julien-c) | EPUB | CLI + lib, métadonnées, table des matières, texte sans balises |
| `unpdf` | PDF | Build serverless de PDF.js, `extractText`, zéro dépendance, remplace `pdf-parse` |
| `pdfjs-dist` | PDF | Officiel Mozilla, très complet |
| `pdf.js-extract` | PDF | Texte + coordonnées (utile pour les mises en page), **pas d'OCR** |

**Décision** : `@lingo-reader/epub-parser` (ou `epub2` en secours) pour l'EPUB, `unpdf` pour le PDF. L'OCR (Tesseract) pour les PDF scannés viendra plus tard, en option.

---

## 8. Extraire personnages et relations d'un roman avec un LLM
- Les LLM savent lister les personnages importants, mais **ont du mal à produire des listes complètes sur un roman entier**. L'approche L3X fait d'abord une génération orientée rappel (recall), puis un filtrage.
- Les pipelines classiques en cascade (NER → coréférence → co-occurrences) accumulent les erreurs. Les approches LLM n'ont pas ce problème mais sont moins explicables.
- Le **graphe de connaissances ancré dans le temps narratif** (entités, relations, événements datés par chapitre) est l'approche des systèmes récents de « personnages conversationnels tirés de romans ».
- Les **dialogues** sont une source riche pour les relations entre personnages.

**Pour nous** :
1. Passe 1, chapitre par chapitre (petits morceaux) : mentions d'entités + événements + relations, **avec le numéro de chapitre**.
2. Passe 2 : fusion et dédoublonnage (alias, titres, coréférence), puis construction du **graphe temporel**.
3. Passe 3 : profils (personnage → formes par arc, stats estimées, étoile) et **relecture humaine** dans l'admin.
4. Tout est mis en cache et rejouable, avec un coût estimé avant de lancer.

---

## 9. Rôles et sécurité avec Supabase
- Le RBAC recommandé par Supabase : une table `user_roles` + un **Custom Access Token Hook** (une fonction Postgres appelée juste avant l'émission du JWT) qui ajoute un claim `user_role`.
- Dans les politiques **RLS**, une fonction `authorize()` lit le rôle depuis le JWT et vérifie les permissions.
- Les rôles vont dans `app_metadata` (modifiable seulement par le service), **jamais dans `user_metadata`** (modifiable par l'utilisateur).
- Un trigger `handle_new_user()` attribue le rôle `user` à l'inscription.

---

## 10. Éthique et réglementation du gacha
- La recherche identifie des **seuils de fréquence de récompense** au-delà desquels le design favorise une compulsion proche de l'addiction.
- Le **kompu gacha** (devoir compléter un set pour une récompense) est **interdit au Japon**.
- **Nos garde-fous** : pas d'argent réel en v1, taux et pity affichés, monnaie premium généreuse, historique de tirages consultable, pas de kompu gacha, pas de bannières « FOMO » sans rerun prévu.

---

## 11. Synthèse : nos décisions
| Sujet | Décision |
|---|---|
| Pity | 60 pour les personnages et les artefacts, compteur par type, conservé entre bannières |
| Garantie | 1er haut rang mis en avant, puis 50/50 avec garantie après une perte |
| Copies | +1★ = forme canonique suivante. Au-delà du max → monnaie d'échange |
| Deck | 6 cartes (5 + 1 empruntée) |
| Stats | Registre par livre, sous-ensemble par personnage, plafonds élevés liés aux ★, progression après carrière |
| Idle | Ressources seulement, multiplicateur de puissance d'équipe, plafonds par source |
| BDD | Postgres/Supabase, tirage côté serveur, historique en ajout seul, ledger de monnaies, idempotence |
| Ingestion | EPUB : lingo-reader / epub2, PDF : unpdf, LLM en 3 passes + relecture humaine |
| Rôles | user_roles + custom claims JWT + RLS |
| Éthique | Pas d'argent réel en v1, transparence |

---

## Sources
- ZZZ : charlieintel.com, beebom.com, primagames.com, game8.co
- HSR : prydwen.gg (gacha-system), game8.co, charlieintel.com, theloadout.com, sportskeeda.com (Undying Starlight), gamemarket.gg (Eidolons), honkai-star-rail.fandom.com (Starlight Exchange)
- Uma Musume : umamusu.wiki (Career Mode), game8.co (stat caps, legacy, support cards), gamewith.net (uncap), sportskeeda.com (rang A), siliconera.com (variantes), goonhammer.com et prydwen.gg (Team Trials)
- 1 in 8 Billion et simulateurs de vie : huntscreens.com, aitoolsrecap.com, moddb.com (LifePaths), browsergamers.gg (Life Choices), gamezebo.com
- Idle : gamedeveloper.com (Math of Idle Games), ericguan.substack.com, itch.io, Pecorella GDC 2016, bugnet.io
- BDD gacha : kan01234.github.io (system design), heroiclabs.com (Hiro gacha), hackmd.io
- Reverend Insanity : reverend-insanity.fandom.com (Primeval Essence, Fang Yuan/Cultivation), Wikipedia (structure en 9 rangs), extraits de chapitres
- EPUB/PDF : npm `epub2`, `@lingo-reader/epub-parser`, `unpdf` (GitHub unjs), `pdf.js-extract`, nutrient.io
- Extraction LLM : ACL LM4DH 2025 (L3X), arXiv 2412.11560, arXiv 2512.07474, arXiv 2507.04852
- Supabase : supabase.com/docs (Custom Claims & RBAC), dev.to
- Éthique : MDPI Information 16(10):890, adjust.com
