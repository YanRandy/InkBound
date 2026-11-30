# 02 — Game Design Document (GDD)

> Version v0.2 — 30/11/2026. Ce document dit **comment le jeu fonctionne**. Les chiffres sont des **valeurs de départ** : on les ajuste avec le simulateur (Sprint 10).
> Partout, « le livre » = le content pack actif (RI par défaut).

## Sommaire
1. [Boucle de jeu globale](#1-boucle-de-jeu-globale)
2. [Personnages : étoiles, formes, variantes, catégories](#2-personnages--étoiles-formes-variantes-catégories)
3. [Gacha](#3-gacha)
4. [Monnaies et économie](#4-monnaies-et-économie)
5. [Mode Carrière (Uma-like)](#5-mode-carrière-uma-like)
6. [Stats longues et progression après carrière](#6-stats-longues-et-progression-après-carrière)
7. [Idle et puissance d'équipe](#7-idle-et-puissance-déquipe)
8. [Mode Histoire : Basique et Interactive](#8-mode-histoire--basique-et-interactive)
9. [Mode Vie libre (1in8billion)](#9-mode-vie-libre-1in8billion)
10. [Système d'événements et de choix](#10-système-dévénements-et-de-choix)
11. [Récompenses par mode](#11-récompenses-par-mode)
12. [Exemples concrets avec Reverend Insanity](#12-exemples-concrets-avec-reverend-insanity)
13. [Interface : écrans principaux](#13-interface--écrans-principaux)

---

## 1. Boucle de jeu globale
```
          ┌───────────── Histoire (Basique / Interactive) ─────────────┐
          │                                                            │
  Gacha ──► Collection (personnages + artefacts) ──► Carrière ──► Vétérans ──► Équipe (MC + 4)
    ▲                                                     │                     │
    │                                                     ▼                     ▼
 Monnaie premium ◄── Missions / Histoire / Défis    Éclats d'héritage     Puissance d'équipe
    ▲                                                                           │
    └──────────────── Idle (ressources) ◄───────────────────────────────────────┘
                              │
                              ▼
               Amélioration des Vétérans (stats longues)
```
- **Court terme** (5–15 min) : un chapitre d'histoire, quelques tours de carrière, récupérer l'idle.
- **Moyen terme** (une soirée) : finir une carrière, faire une bannière.
- **Long terme** (semaines) : monter un personnage de 1★ à sa forme max, faire grimper les Vétérans, finir un arc en interactif avec toutes les branches.

---

## 2. Personnages : étoiles, formes, variantes, catégories

### 2.1 Échelle universelle de puissance (★1 à ★10)
| ★ | Sens universel (indicatif) |
|---|---|
| 1 | Débutant, humain ordinaire entraîné |
| 2 | Talent local |
| 3 | Élite régionale |
| 4 | Puissance de premier plan d'une région |
| 5 | Sommet du monde « mortel » |
| 6 | Seuil surhumain ou immortel |
| 7 | Puissance continentale |
| 8 | Puissance mondiale |
| 9 | Sommet absolu de l'univers du livre |
| 10 | Au-dessus de l'univers (rarissime, ex. Zeno dans DBS) |

- Chaque livre déclare un **`power_system`** : une liste ordonnée de **paliers**, chacun mappé sur une ★ (plusieurs paliers peuvent partager une ★).
- L'interface **affiche le palier du livre** (« Rang 3 · Argent blanc »). L'★ sert à l'équilibrage, au matchmaking et aux taux du gacha.
- **Un livre n'a pas à atteindre ★10.** Exemple de calibrage : livre harem, ★max = 9 ; DBS, Zeno = 10.

### 2.2 Rareté = ★ de base, pas la puissance max
- Chaque personnage a une **★ de base** (la forme dans laquelle on l'obtient) et une **★ max** (le sommet de son canon).
- **Rareté du tirage** : on regroupe les ★ de base en **3 classes de rareté** pour le gacha.

| Classe de tirage | ★ de base | Taux (§3) |
|---|---|---|
| **Haut rang** (« Or ») | ★ max ≥ 7 **ou** personnage majeur | 1 % + pity |
| **Rang moyen** (« Violet ») | ★ max 4–6 | 9 % + pity à 10 |
| **Commun** (« Bleu ») | ★ max ≤ 3, fodder, bêtes | reste |

> Pourquoi ce découplage : Sunny (*Shadow Slave*) est **1★ à l'obtention**, mais c'est un personnage majeur avec une ★ max élevée. Il doit donc être rare **et** commencer faible.

### 2.3 Formes : les copies font avancer dans le canon
- La forme n°k d'un personnage correspond à un **palier canonique** (souvent un arc du livre) : nom, portrait, compétences, **taux de croissance**, plafonds de stats.
- **1 copie = +1 forme**, jusqu'à la ★ max.
  - Fang Yuan (exemple) : forme 1 = Rang 1 (éveil). Il faut 8 copies pour atteindre la forme 9 (Rang 9).
  - Sunny (exemple) : forme 1 = 1★. Le nombre de copies nécessaires = nombre de formes du canon − 1.
- **Copies au-delà de la forme max** : converties en **Éclats d'échange** (la monnaie d'échange, §4).
- Option de confort : un **jeton de forme** (rare, gagné en histoire) peut remplacer une copie.

### 2.4 Variantes (les « alts » d'Uma)
- Une **variante** est la même personne dans **un autre contexte** : une autre période, une autre identité, un autre rôle, une autre tenue.
- Chaque variante a **ses propres** stats utilisées, taux de croissance, compétences, événements de carrière, formes et bannière.
- Les variantes d'un même personnage **ne peuvent pas être dans la même équipe** (une seule incarnation à la fois).
- C'est ce qui donne de la **durée de vie** : un livre avec 40 personnages jouables peut produire plus de 120 variantes.

### 2.5 Catégories et unités collectives
| Catégorie | Exemple RI (indicatif) | Jouable ? | Gacha ? |
|---|---|---|---|
| MC | Fang Yuan | Oui, **toujours dans l'équipe** | Ses variantes oui. Sa forme de base est donnée gratuitement |
| Principal | Personnages majeurs d'un arc | Oui | Bannières limitées |
| Secondaire | Membres de clans, rivaux | Oui | Bannières standard et limitées |
| PNJ | Marchands, anciens | Parfois (cartes artefact ou soutien) | Rarement |
| Antagoniste | Ennemis d'arc | Oui (variantes « boss ») | Limitées |
| Fodder | « Gardes du clan Gu Yue » | **Unité collective** (un groupe = une carte) | Commun |
| Races | Humains, variant-humains… | Via les personnages | — |
| Bêtes | Bêtes sauvages, rois-bêtes, bêtes désolées | Oui si intelligentes. Sinon **artefact ou familier** | Commun / rang moyen |

### 2.6 Équipe
- **5 places** : **MC (place fixe) + 4 places au choix** parmi les personnages obtenus au gacha (ou leurs Vétérans).
- La **puissance d'équipe** (§7) se calcule sur les 5 Vétérans placés.
- Synergies (v1.x) : des liens du livre (même clan, même voie, relation canon) donnent des bonus.

---

## 3. Gacha

### 3.1 Types de bannières
| Bannière | Contenu | Pity haut rang | Pity rang moyen | Mise en avant |
|---|---|---|---|---|
| **Personnages – limitée** | 1 haut rang mis en avant + 3 rang moyen mis en avant | **60** | 10 | **50/50**, garanti après une perte |
| **Artefacts – limitée** | 1 artefact haut rang mis en avant + 3 rang moyen | **60** | 10 | **75/25**, garanti après une perte |
| **Permanente (standard)** | Tout le pool standard | 60 | 10 | Aucune. **Pas de 1er garanti** |
| **Débutant** | Pool réduit, −20 % de prix | 40 | 10 | Choix d'un haut rang standard à la fin |
| **Rerun** | Ancienne bannière limitée | 60 | 10 | Mêmes règles, **la pity est conservée** |

### 3.2 Règles de pity et de garantie
1. **Un compteur par type** (personnages, artefacts, permanente). La pity est **conservée** entre bannières du même type et **remise à 0** à chaque haut rang.
2. **Bonus de bienvenue (une seule fois par compte)** : le **tout premier haut rang tiré sur n'importe quelle bannière limitée** (personnages ou artefacts) est **mis en avant à 100 %**. Ce bonus est consommé ensuite, et il **ne s'applique jamais à la bannière standard**. *(Décision du 30/11/2026)*
3. Ensuite :
   - **Personnages limités → 50/50** : si on gagne, mis en avant ; si on perd, un haut rang standard, et le **suivant est garanti** mis en avant.
   - **Artefacts limités → 75/25** : même logique, 75 % de chances d'avoir l'artefact mis en avant, garanti après une perte.
4. **Rang moyen** : garanti tous les 10 tirages, avec 50 % de chances d'être l'un des 3 mis en avant.
5. Pas de pity « 2e copie ». La garantie se transmet comme chez HoYoverse.

### 3.3 Taux (valeurs de départ, calculées)
- Haut rang : **1,0 %** de base. **Soft pity** à partir du 46e tirage : +7 % par tirage. **Hard pity** au 60e.
- Résultat calculé : **≈ 39 tirages en moyenne** par haut rang, soit un **taux consolidé d'environ 2,56 %**.
- Mis en avant (régime 50/50) : ≈ 58 tirages en moyenne, **120 au pire**. Le tout premier mis en avant coûte au pire 60.
- Rang moyen : 9 % de base, garanti au 10e.
- Les taux sont **stockés en base par bannière** et **affichés au joueur**.

### 3.4 Coûts, tickets séparés et générosité
- **Deux tickets différents**, comme les passes Special / Standard de HSR :
  - **Ticket limité** (`pull_ticket_limited`) : **seulement** sur les bannières limitées (personnages et artefacts).
  - **Ticket standard** (`pull_ticket_standard`) : **seulement** sur la bannière standard (et débutant).
- On achète les tickets avec la monnaie premium : **160 premium = 1 ticket** (limité ou standard), ou on les gagne directement (missions, histoire, boutique d'échange).
- Les sources ne sont **pas les mêmes** : les récompenses d'histoire et d'événements donnent surtout des tickets limités, les paliers de niveau et la connexion surtout des tickets standard. La boutique d'échange vend les deux, à des prix différents.
- Objectif de générosité (F2P) : **environ 1 haut rang mis en avant garanti tous les 21 jours** en jouant normalement (≈ 120 tirages par cycle de bannière de 3 semaines). Les F2P ont donc toujours au minimum la garantie.

### 3.5 Doublons → Éclats d'échange
| Obtenu | Éclats d'échange |
|---|---|
| Copie de haut rang (avant la forme max) | 10 |
| Copie de haut rang au-delà de la forme max | **40** |
| Copie de rang moyen (avant max) | 2 |
| Copie de rang moyen au-delà du max | 8 |
| Commun | 0 (ou poussière de ressource) |

**Boutique d'échange** : copies de personnages standard, passes de tirage, artefacts standard, jetons de forme. Rotation mensuelle. Les personnages déjà à la forme max ne sont plus vendus (comme HSR, qui ne vend plus un personnage déjà E6).

### 3.6 Planification des bannières (admin)
- Le **calendrier** est généré à partir du **roster du livre** : nombre de personnages par catégorie, variantes non encore sorties, reruns éligibles (pas de rerun avant N cycles).
- Pattern par défaut : **cycles de 3 semaines**, 2 phases par cycle, 1 personnage limité + 1 artefact signature par phase.
- L'admin voit : les personnages **jamais sortis**, ceux **sortis mais sans rerun**, et les **variantes prêtes**. Il peut glisser-déposer dans le calendrier.
- **Simulateur** intégré : distribution de tirages pour une bannière donnée (100 000 runs avec seed).

---

## 4. Monnaies et économie
Chaque livre déclare **ses** monnaies dans le content pack. Le moteur ne connaît que des **rôles** de monnaie.

| Rôle moteur | RI (proposition) | Autre livre (exemple) | Source | Usage |
|---|---|---|---|---|
| `soft` | Pierres primordiales | Or, yen, dollars | Partout | Montée de niveau, boutique, entraînement |
| `premium` | *Pierres d'essence immortelle* (à valider) | Pierres magiques | Missions, histoire, défis, connexion | Tirages |
| `pull_ticket_limited` | Ticket limité (nom par livre) | — | Histoire, événements, achat avec premium, boutique d'échange | Bannières **limitées** uniquement |
| `pull_ticket_standard` | Ticket standard (nom par livre) | — | Connexion, niveaux, achat avec premium, boutique d'échange | Bannière **standard** uniquement |
| `exchange` | Éclats d'échange | — | Doublons | Boutique d'échange |
| `training_res_*` | Herbes, viande de Gu, matériaux immortels | Potions, minerais | **Idle** et carrière | Améliorer les Vétérans et les artefacts |
| `legacy_shards` | Éclats d'héritage | — | Fin de carrière | Héritage (sparks) |
| `event_*` | Selon l'événement | — | Événements limités | Boutique d'événement |

Toutes les transactions passent par un **ledger** (cf. `03-database.md`) : rien ne se modifie sans écriture tracée.

---

## 5. Mode Carrière (Uma-like)

### 5.1 Préparation
1. Choisir **le scénario** (fourni par le livre, ex. « Académie du clan Gu Yue – 3 ans »).
2. Choisir **la stagiaire** (n'importe quel personnage ou variante possédé, y compris le MC).
3. Choisir **2 Vétérans** comme parents (héritage, éclats).
4. Composer le **deck de 6 cartes : 5 à soi + 1 empruntée** (à un ami ou au pool PNJ).
   - Une carte = un **artefact** ou un **personnage en mode soutien** (comme les cartes de soutien d'Uma, qui sont des personnages).
   - On ne peut pas mettre une carte du même personnage que la stagiaire.

### 5.2 Le tour
Chaque scénario définit **T tours** (ex. 72 = 3 ans × 24 demi-mois). À chaque tour :

| Action | Effet |
|---|---|
| **S'entraîner** dans une installation | Monte 1 à 3 stats. Les cartes présentes ce tour-là ajoutent des bonus. **Entraînement d'amitié** si l'affinité de la carte est au max |
| **Se reposer** | Rend de l'énergie |
| **Sortir / Se détendre** | Monte la motivation, peut déclencher des événements sociaux |
| **Épreuve** (l'équivalent d'une course) | Combat, examen ou tribulation. Coûte de l'énergie, donne des points et des récompenses |
| **Infirmerie** | Soigne les états négatifs |
| **Spécial scénario** | Ex. RI : « Raffiner un Gu », « Nourrir ses Gu », « Explorer l'héritage » |

- **Énergie** (0–100) : l'entraînement en coûte, avec un risque d'échec si elle est basse.
- **Motivation** (5 niveaux) : un multiplicateur de gain.
- **Indices** (hints) : des cartes qui apportent des compétences à apprendre.
- **Événement de fin de tour** (probabiliste) : il vient de la stagiaire, des cartes, du scénario ou du livre. Voir §10.

### 5.3 Objectifs
- Une **liste d'objectifs datés** par scénario (ex. « Atteindre Rang 1 stade intermédiaire avant le tour 12 », « Réussir l'examen du clan au tour 24 »).
- **Rater un objectif termine la carrière** (avec un « réessai » limité par carrière, comme les horloges d'Uma).
- Les objectifs **varient selon la variante** de la stagiaire (fidèles à son arc).

### 5.4 Formules de gain (base)
```
gain_stat = base_installation[stat]
          × (1 + Σ bonus_entraînement_cartes)
          × (1 + motivation_mult)
          × taux_croissance_personnage[stat]
          × (amitié ? (1 + Σ bonus_amitié) : 1)
          × (1 + bonus_scénario)
```
- `taux_croissance_personnage` vient de la **forme et de la variante** (ex. +20 % en Âme).
- Les cartes ont des **niveaux** (limit break par copies, 4 LB → MLB) qui débloquent des effets.

### 5.5 Note finale et rang
```
note = Σ_stats f(stat) + Σ_compétences points + bonus_objectifs
f(x) = a · x^1.35        (non linéaire : il vaut mieux se spécialiser)
```
- La **note** est convertie en **rang universel** (G → UG+, interne) et **affichée dans le vocabulaire du livre** (RI : « Évaluation du clan : Grade A, Rang 3 pic »).
- Fin de carrière : la stagiaire devient un **Vétéran** (instantané de ses stats, compétences et éclats).

### 5.6 Héritage
- 2 parents donnent des **éclats** (stats, aptitudes, compétences, éclats « canon » propres au livre) avec une chance de se déclencher à des tours fixes.
- **Affinité** entre parents et enfant (relations canon du livre : même clan, maître-disciple, ennemis…).

---

## 6. Stats longues et progression après carrière
**Demande : des stats construites en carrière qui peuvent aller très loin, puis être améliorées en idle.**

### 6.1 Registre de stats par livre
Le content pack déclare les stats disponibles, par exemple pour RI :

| Clé | Nom affiché | Rôle |
|---|---|---|
| `essence` | Essence primordiale | Réserve d'énergie, puissance des Gu |
| `aptitude` | Aptitude | Récupération, vitesse de cultivation |
| `body` | Corps | PV, force physique |
| `soul` | Âme | Résistance mentale, contrôle |
| `wisdom` | Sagesse | Déduction, réussite des raffinages |
| `luck` | Chance | Événements favorables |
| `path_<voie>` | Maîtrise de la voie X | Une par voie pratiquée |
| `dao_marks` | Marques de dao | Multiplicateur de voie (à partir de ★6) |

Chaque **personnage ou variante** choisit **3 à 7 stats** dans ce registre. Fang Yuan n'a pas les mêmes stats qu'une bête désolée.

### 6.2 Plafonds liés aux étoiles
```
plafond_carrière(stat, forme) = 1200 × 1.6^(★_forme − 1)    // ★1 : 1 200 · ★5 : 7 864 · ★9 : 51 540
plafond_absolu(stat, forme)   = plafond_carrière × 3        // atteignable seulement après la carrière (idle)
```
- Les valeurs s'affichent en **notation compacte** (12,3 k, 1,2 M).
- Monter de forme (copie) **relève les plafonds** d'un Vétéran déjà formé, ce qui donne une raison de garder ses anciens Vétérans.

### 6.3 Amélioration après carrière (« Retraite / Cultivation fermée »)
- On dépense des **ressources d'entraînement (idle)** + du `soft` pour monter une stat d'un Vétéran.
- Coût exponentiel : `coût(n) = c0 × 1.07^n`, avec n = nombre d'améliorations déjà faites sur cette stat.
- Soft cap à 80 % du plafond absolu (coût ×2), puis hard cap au plafond absolu.

---

## 7. Idle et puissance d'équipe
### 7.1 Puissance d'équipe
```
puissance_équipe = Σ_{5 Vétérans} note_vétéran × (1 + 0.05 × synergies)
palier_équipe    = palier(puissance_équipe)        // 20 paliers, comme le Team Rank d'Uma
```
### 7.2 Production
```
prod_par_heure(res) = base(res) × mult_palier(palier_équipe) × (1 + bonus_bâtiments)
mult_palier(p)      = 1.15^p
```
- **Plafonds hors ligne différents par source** (ex. herbes 4 h, essence 12 h, matériaux rares 48 h).
- **Bonus de retour** : récupérer manuellement (actif) donne +10 %.
- **Expéditions** : envoyer des Vétérans hors de l'équipe pendant X heures (choisi par le joueur) pour une ressource ciblée.
- Le calcul hors ligne est **déterministe et approché** (fermé), **dans le moteur partagé** (pas de logique dupliquée).

---

## 8. Mode Histoire : Basique et Interactive
### 8.1 Structure
`Livre → Arcs → Chapitres de jeu → Scènes → Nœuds (texte, choix, combat, récompense)`.
- Un « chapitre de jeu » couvre une **plage de chapitres du livre** (ex. RI c1–c20).
- Chaque nœud garde sa **référence source** (édition, chapitre).

### 8.2 Basique
- On suit le **canon** : les choix sont surtout cosmétiques ou tactiques (en combat) et ne changent pas l'histoire.
- Ça débloque : des personnages (forme de base), des jetons de forme, de la monnaie premium et l'**accès aux arcs** pour le mode Interactif.

### 8.3 Interactive (1in8billion dans le canon)
- Mêmes scènes, mais avec des **choix qui modifient l'état** : relations, réputation, ressources, survie d'un personnage, alliances.
- **Jauge de divergence** (0–100 %) : plus on s'écarte, plus les scènes canon sont remplacées par des scènes « et si… » (générées à partir de modèles et validées par l'admin).
- **Points d'ancrage** : certains événements canon majeurs restent obligatoires, mais leur **issue** peut changer selon l'état.
- **Fins multiples** par arc, plus un **arbre des branches découvertes** (pour la rejouabilité et la collection).

---

## 9. Mode Vie libre (1in8billion)
1. **Naissance** : tirage pondéré par la « démographie » du livre (région, clan, famille, aptitude, physique spécial rare).
2. **Âges** : enfance → éveil (pour RI, l'éveil de l'ouverture vers 15 ans) → jeunesse → maturité → vieillesse.
3. **Tours** : 1 tour = 1 an (enfance) puis 1 saison (vie adulte). Choix contextuels.
4. **Mort ou ascension** → **bilan** (comme 1in8billion) : chronologie, succès, rang atteint, personnages rencontrés.
5. **Héritage** : un objet, un éclat ou une monnaie qui passe à la vie suivante.

---

## 10. Système d'événements et de choix
Un événement est un objet de données :
```yaml
id: ri.c003.awakening_ceremony
source: { book: reverend-insanity, edition: en-wuxiaworld, chapter: 3 }
modes: [story_basic, story_interactive, life]
when: "age >= 15 && !flag.awakened && location == 'qing_mao_mountain'"
weight: 100
text_key: ri.events.awakening.intro
choices:
  - id: accept
    text_key: ri.events.awakening.accept
    effects:
      - roll: { table: aptitude_grade, into: stat.aptitude }
      - set_flag: awakened
  - id: flee
    when: "mode == 'story_interactive' || mode == 'life'"
    effects:
      - divergence: +15
      - goto: ri.branch.never_awakened
```
- **DSL de conditions** : comparaisons sur les stats, drapeaux, âge, lieu, mode, relations, chapitre atteint, ★.
- **Effets** : stat ±, drapeau, objet, monnaie, relation, divergence, `goto`, tirage dans une table, démarrer un combat, donner une récompense.
- **Poids et cooldowns** pour les événements aléatoires (carrière et vie libre).
- **Localisation** : les textes sont dans des fichiers i18n par clé (FR/EN).

---

## 11. Récompenses par mode
| Mode | Premium | Soft | Ress. d'entraînement | Autre |
|---|---|---|---|---|
| Histoire Basique (1er passage) | ★★★ | ★★ | ★ | Personnages de base, jetons de forme |
| Histoire Interactive | ★★ (par fin et branche nouvelle) | ★★ | ★ | Succès, titres |
| Carrière | ★ | ★★ | ★★ | Vétéran classé, éclats d'héritage |
| Vie libre | ★ | ★★ | ★ | Héritage, succès |
| Idle | — | ★★★ | ★★★ | — |
| Défis / Tournois | ★★ (hebdo) | ★ | ★ | Classe |
| Missions quotidiennes et hebdo | ★★ | ★ | ★ | Tickets |

---

## 12. Exemples concrets avec Reverend Insanity
> Exemples **de design**, à valider après l'extraction depuis tes EPUB (références de chapitre à vérifier).

- **MC** : Fang Yuan, forme 1 = Rang 1 initial, aptitude grade C. ★ max 9. Stats : essence, aptitude, sagesse, âme, chance, voies multiples.
- **Variantes envisageables** : « Fang Yuan – Montagne Qing Mao », « Fang Yuan – Immortel », « Fang Yuan – Démon vénérable ». Chacune a son kit et ses objectifs de carrière.
- **Artefacts** = **Gu** : rareté selon le rang du Gu. Limit break par copies (4 LB). Effets d'entraînement (ex. un Gu qui accélère la récupération d'essence = +% gain `essence`).
- **Scénario de carrière n°1** : « Académie du clan Gu Yue » (72 tours). Objectifs : éveil, rang 1 intermédiaire, examen, rang 2…
- **Unités fodder** : gardes de clan, bandits, meutes de loups (bêtes).
- **Monnaies** : soft = pierres primordiales. Premium = nom à choisir (« essence immortelle », « pierres d'essence immortelle »).

---

## 13. Interface : écrans principaux
1. **Accueil** : l'équipe (MC + 4) mise en scène, la récolte idle, les notifications de bannières.
2. **Histoire** : une carte des arcs, la progression Basique/Interactive, l'arbre des branches.
3. **Carrière** : préparation (stagiaire, parents, deck 6), écran de tour (installations, énergie, motivation, calendrier, objectifs), événements en cartes animées.
4. **Gacha** : bannières, taux, compteur de pity visible, historique, animation de tirage.
5. **Collection** : personnages (formes, variantes), artefacts, Vétérans.
6. **Idle** : productions, plafonds, expéditions.
7. **Boutiques** : soft, échange, événement.
8. **Profil** : succès, statistiques, paramètres, langue.
9. **Admin / Dev** (selon le rôle) : voir `03-database.md` §9 et `TODO.md` Sprint 4.

**Direction artistique** : une identité par livre, en deux couches choisies dans le content pack (`meta.theme`).

*Le style* fixe la mise en page, les décors et les polices :

| Style | Esprit | Écran de jeu |
|---|---|---|
| `chronique` | *1 in 8 Billion* | Fond sombre, scène pixel-art du lieu, « fiche du destin » (portrait pixel, ligne type passeport), barres de stats multicolores, événement en police slab |
| `academie` | *Uma Musume* | Ciel et montagnes illustrés, personnage au centre, boîte de dialogue avec étiquette, tuiles de stats colorées avec rang G → S, boutons bombés |
| `rouleau` | peinture à l'encre | Papier de riz et lavis, âge en sinogrammes, portrait-sceau, carte en rouleau, choix en tablettes jade / vermillon, rangs en sceaux |

*La palette* colore le style : `xianxia`, `fantasy`, `scifi`, `romance`, `modern`, `gothic` (une teinte claire et une sombre chacune, contraste testé).

*Le choix* : à l'import, l'IA classe le livre (1 à 4 genres parmi 23) ; le genre principal donne style + palette (`THEME_RULES`). L'admin relit (écarts et confiance < 0,6 signalés). Instructions : [`prompts/theme-selection.md`](prompts/theme-selection.md).
