# CONTEXT — À lire en premier dans toute nouvelle session

> Ce fichier sert de **mémoire du projet** pour reprendre le travail (humain ou Claude) sans tout relire.
> **Mets à jour la section « État actuel » à la fin de chaque session ou sprint.**

## Qui / quoi
- **Porteur** : Narovana (GitHub `YanRandy`), étudiant en informatique, travaille en français (à l'aise en anglais technique).
- **Projet** : « Inkbound » (titre de travail). Jeu web/mobile **Ionic-Vue** de simulation RPG **idle + choix + gacha**, sur un **moteur générique applicable à tout livre EPUB/PDF**. Premier livre : *Reverend Insanity* (RI).
- **Dossier local** : `D:\Claude-Work\simulation`. Les EPUB de RI sont dans `sources/` (5 fichiers : c1–500, 501–1000, 1001–1500, 1501–2000, 2001–fin). **Jamais dans Git.**
- **Dépôt GitHub** : `YanRandy/InkBound` (public), cloné dans `D:\Claude-Work\simulation\InkBound`. Branche de travail : `Sprint-0`. **Seul Narovana pousse.** Commits sans aucune mention de l'IA, auteur = identité Git de Narovana.

## Décisions clés (résumé, détail dans `docs/`)
1. Moteur TS pur, déterministe (RNG avec seed), en Web Worker ; **livre = content pack** (données).
2. Échelle universelle **1–10★** ; affichage dans les termes du livre (RI : Rang 1–9 × 4 stades) ; un livre n'est pas obligé d'atteindre 10★.
3. Personnages : **★ de base → ★ max**, **1 copie = forme canonique suivante**, copies au-delà du max → **Éclats d'échange** (boutique). **Variantes** (alts Uma) avec kits différents.
4. **Gacha** type ZZZ/HSR : bannières Personnages + Artefacts (Gu pour RI), **pity 60** pour les deux. **Bonus de bienvenue** : le 1er haut rang sur n'importe quelle bannière limitée est garanti, **1 fois par compte, jamais sur la standard**. Ensuite **persos 50/50, artefacts 75/25**, garantie après une perte. **Tickets séparés limité / standard**. Pity conservée par type. Taux de base 1 %, soft pity dès 46 (+7 %) → environ 39 tirages en moyenne.
5. **Équipe = MC + 4**. **Deck carrière = 6 cartes (5 + 1 empruntée)**.
6. **Carrière** Uma-like, **stats définies par le livre et le personnage**, plafonds liés aux ★ (`1200 × 1.6^(★−1)`), progression après carrière via l'**idle** (ressources × puissance d'équipe).
7. Modes : **Histoire Basique**, **Histoire Interactive** (choix 1in8billion + divergence), **Vie libre**, **Carrière**, **Idle**.
8. Backend **choisi : Supabase** (Postgres, RLS, custom claims ; rôles admin / dev / beta_tester / user) ; tirages et monnaies **côté serveur**, historique en ajout seul, ledger, idempotence.
9. Ingestion : EPUB (lingo-reader / epub2), PDF (unpdf), extraction par **l'API Claude** en 3 passes (Haiku 5.5 puis Sonnet 5.5, mode Batch) + relecture admin. RI mesuré : 2 339 chapitres, 4,93 M mots → ≈ 9,5 $ par extraction complète. **Plafond 13 $ par job, 2 jobs IA par jour.** **Pas de texte intégral stocké.**
10. Méthode : **Scrum solo, sprints de 2 semaines, une version par sprint** (v0.0 → v1.0, voir `TODO.md`).

## Fichiers importants
| Fichier | Rôle |
|---|---|
| `docs/00-project-brief.md` | Brief versionné (actuellement **v0.2**) |
| `docs/02-game-design.md` | Toutes les règles et formules |
| `docs/03-database.md` | Schéma SQL brouillon |
| `docs/06-ideas-and-questions.md` | **Questions ouvertes Q1–Q15**, à consulter avant chaque sprint |
| `TODO.md` | Backlog et sprints |

## État actuel (mettre à jour)
- **Date** : 30/11/2026
- **Sprint** : S0 (cadrage), version v0.0.0
- **Fait** : docs complètes (brief v0.3) ; monorepo pnpm ; `content-schema` (12 tests) ; `engine` avec RNG SFC32 (13 tests) ; `pnpm check` vert.
- **En attente côté Narovana** : placer `ci.yml` dans `.github/workflows/` (dossier protégé pour Claude), pousser `Sprint-0`.
- **Méthode de travail de Claude** : le disque monté est trop lent pour `pnpm install`. Claude construit et teste dans son espace cloud, puis copie seulement les sources et le `pnpm-lock.yaml` dans le dépôt, et commite. Narovana lance `pnpm install` sur Windows.
- **Questions tranchées** : Q1–Q4 (brief v0.3). **Reste à trancher** : Q16 (bonus de bienvenue unique ou par type), Q12 (licence), Q15 (nom du projet, « Inkbound » est provisoire).
- **Sprint 1 terminé** (branche `Sprint-1`, 170 tests) : moteur jouable (DSL, effets, step, migrations), pack démo FR/EN, `pnpm sim play|auto`. Détail : `docs/sprints/S1.md`.
- **Sprint 2 terminé** (branche `Sprint-2`, 219 tests) : app Ionic-Vue jouable (Vie libre), moteur en Web Worker, sauvegarde IndexedDB, FR/EN, PWA hors ligne. Détail : `docs/sprints/S2.md`.
- **Copies vers le PC** : toujours via un dossier neuf + vérification SHA-256 sur le PC avant commit (un cache a déjà corrompu deux commits). Les images reçoivent un certificat C2PA (empreinte différente, normal).
- **Prochaine étape** : **Sprint 3**, Supabase (migrations `core.*`, rôles via custom claims + RLS, sauvegardes cloud, seed des 4 comptes).

## Préférences de travail
- Réponses et docs en **français**, termes techniques en anglais si besoin.
- Documents longs et structurés, découpés en sous-parties.
- Toujours tenir à jour : TODO, CHANGELOG, brief (versionné) et ce fichier.
