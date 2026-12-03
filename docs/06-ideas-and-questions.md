# 06 — Idées supplémentaires et questions ouvertes

> Mettre à jour ce fichier à chaque réponse. Une question tranchée passe dans le brief (nouvelle version) et dans le CHANGELOG.

## A. Questions ouvertes (à trancher)
| # | Question | Proposition par défaut | Bloque |
|---|---|---|---|
| ~~Q1~~ | ✅ Tranché : **Supabase** | — | — |
| ~~Q2~~ | ✅ Tranché : **API Claude**, budget calculé (≈ 9,5 $ par livre en Batch), **2 jobs par jour** max | — | — |
| ~~Q3~~ | ✅ Tranché : bonus de bienvenue **une seule fois par compte**, sur n'importe quelle bannière limitée, **jamais sur la standard** | — | — |
| ~~Q4~~ | ✅ Tranché : artefacts **75/25**, personnages **50/50**, garantie après une perte dans les deux cas | — | — |
| Q16 | (appliqué par défaut au Sprint 5, réversible) Le bonus de bienvenue est **unique pour tout le compte** (si ton 1er haut rang limité est un artefact, la bannière perso n'en a plus), ou **un pour les persos + un pour les artefacts** ? | Unique pour tout le compte (lecture littérale) | Sprint 5 |
| ~~Q5~~ | ✅ Tranché (04/12) : le **MC est offert** (forme de base) ; ses **variantes** passent au gacha, comme les alts d'Uma Musume | — | — |
| Q6 | Équipe : « MC + 4 » = l'équipe de **Vétérans** (puissance d'équipe et idle). Les 4 sont libres parmi ta collection ? | Oui | Sprint 7 |
| Q7 | Cartes de deck : **artefacts seulement**, ou aussi des **personnages en mode soutien** (comme Uma) ? | Les deux | Sprint 6 |
| ~~Q8~~ | ✅ Tranché (04/12, provisoire) : **★9 pour les Vénérables**, ★10 réservé aux cas « hors univers » | — | — |
| ~~Q9~~ | ✅ Tranché (04/12) : monnaie premium de RI = **« Essence immortelle »**, utilisée d'abord pour les **bannières limitées** (test) | — | — |
| Q17 | Monnaie de la **bannière standard** de RI ? (proposé le 04/12) | Un **ticket standard** comme pour la démo, nommé **« Jeton du clan »** (les ressources distribuées par le clan Gu Yue) ; ticket limité = **« Sceau du Destin »** ; les deux s'achètent avec l'Essence immortelle (160 = 1). Les **Pierres primordiales** restent la monnaie courante (boutique, progression), avec quelques Jetons du clan par mois en boutique | Sprint 8 (pack RI) |
| Q10 | Langue du jeu : FR, EN ou les deux dès le départ ? | i18n FR + EN dès le Sprint 2 | Sprint 2 |
| Q11 | Projet **perso / portfolio**, ou sortie publique ? (droits des livres) | Perso / portfolio | Release |
| Q12 | **Licence** du dépôt public (MIT pour le code ? contenu non distribué) | MIT pour le code, rien du livre | Sprint 0 |
| Q13 | Art : placeholders procéduraux, ou assets / générés ? | ✅ Thèmes par genre + assets libres (Kenney CC0, game-icons CC BY 3.0) dans `simulation/assets-libres/` | Sprint 2 |
| Q14 | Social : amis + carte empruntée **en v1**, ou PNJ seulement au début ? | PNJ en v0.6, amis en v0.10 | Sprint 6 |
| Q15 | Nom du projet : « Inkbound » te va ? | À toi de voir | — |

## B. Idées en plus (à accepter, refuser ou reporter)
1. **Arbre des branches** façon *Detroit: Become Human* en fin d'arc : on voit les embranchements découverts et les pourcentages des joueurs.
2. **Journal du destin** : chaque vie ou carrière produit une **chronique** illustrée, partageable en image.
3. **Codex** : une encyclopédie du livre qui se débloque en jouant (personnages, lieux, Gu), avec les références de chapitre. Tu as déjà l'expérience de LotM Codex.
4. **Mode « Et si… »** : des scénarios de carrière hors canon (ex. « Et si X était né dans un autre clan »), sortis comme événements limités.
5. **Synergies canon** : bonus d'équipe quand des personnages liés dans le livre sont ensemble (maître-disciple, frères, ennemis jurés → malus ou bonus « rivalité »).
6. **Spoiler guard** : le jeu masque les infos au-delà du chapitre atteint en mode Histoire (important pour un roman de plus de 2 000 chapitres).
7. **Calendrier des saisons** du livre : événements limités calés sur des arcs.
8. **Mode crossover** (long terme) : grâce à l'échelle ★ universelle et à l'indice de puissance, des tournois entre livres.
9. **Replays** : comme tout est déterministe, on peut partager une carrière par sa seed et ses actions.
10. **Accessibilité** : mode lecture (taille du texte, contraste), lecture vocale des scènes (TTS).
11. **Télémétrie d'équilibrage** (anonyme, opt-in) : quels choix sont pris, quels objectifs échouent.
12. **Éditeur visuel d'événements** dans l'admin (graphe de nœuds) au lieu d'éditer du YAML.

## C. Décisions déjà prises (historique)
| Date | Décision |
|---|---|
| 30/11/2026 | Moteur générique, livre = content pack |
| 30/11/2026 | Ionic-Vue + TypeScript, moteur TS pur en Web Worker |
| 30/11/2026 | 1–10★ universelles, affichage dans les termes du livre, pas d'obligation d'atteindre 10★ |
| 30/11/2026 | Copies = forme suivante, au-delà du max → monnaie d'échange |
| 30/11/2026 | Pity 60 personnages et artefacts, 1er garanti, puis 50/50 |
| 30/11/2026 | Deck de 6 cartes (5 + 1 empruntée) |
| 30/11/2026 | Équipe = MC + 4 |
| 30/11/2026 | Modes : Histoire Basique, Histoire Interactive, Vie libre, Carrière, Idle |
| 30/11/2026 | Les EPUB ne sont jamais versionnés dans Git |
| 30/11/2026 | Backend : Supabase |
| 30/11/2026 | Bonus de bienvenue : 1er haut rang limité garanti, 1 fois par compte, pas sur la standard |
| 30/11/2026 | Persos limités 50/50, artefacts limités 75/25, garantie après une perte |
| 30/11/2026 | Tickets séparés : limité vs standard |
| 30/11/2026 | IA d'extraction : API Claude (Haiku 5.5 + Sonnet 5.5, Batch), plafond par job 13 $, 2 jobs par jour |
