# CONTEXT — À lire en premier dans toute nouvelle session

> Ce fichier sert de **mémoire du projet** pour reprendre le travail (humain ou Claude) sans tout relire.
> **Mets à jour la section « État actuel » à la fin de chaque session ou sprint.**

## Qui / quoi
- **Porteur** : Narovana (GitHub `YanRandy`), étudiant en informatique, travaille en français (à l'aise en anglais technique).
- **Projet** : « Inkbound » (titre de travail). Jeu **Ionic-Vue en deux versions** (web PWA + mobile Android/iOS via Capacitor) de simulation RPG **idle + choix + gacha**, sur un **moteur générique applicable à tout livre EPUB/PDF**. Premier livre : *Reverend Insanity* (RI).
- **Dossier local** : `D:\Claude-Work\simulation`. Les EPUB de RI sont dans `sources/` (5 fichiers : c1–500, 501–1000, 1001–1500, 1501–2000, 2001–fin). **Jamais dans Git.**
- **Dépôt GitHub** : `YanRandy/InkBound` (public), cloné dans `D:\Claude-Work\simulation\InkBound`. Une branche par sprint (`Sprint-0`, `Sprint-1`, `Sprint-2`) + `design-themes` (branche actuelle). **Seul Narovana pousse.** Commits sans aucune mention de l'IA, auteur = identité Git de Narovana.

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
11. **Deux versions de l'app, un seul code** (`apps/game`) : **web** (PWA hors ligne, mise en page ordinateur ≥ 960 px sur 3 colonnes) et **mobile** (projets `android/` et `ios/` Capacitor 9, versionnés). Tout le natif passe par `src/lib/platform.ts`. **Node 24** requis.
12. **Thème = style + palette, choisis selon les genres du livre** :
    - 3 styles d'interface : `chronique` (esprit 1in8billion), `academie` (esprit Uma Musume), `rouleau` (encre, xianxia) ;
    - 6 palettes : xianxia, fantasy, scifi, romance, modern, gothic ;
    - choix par **l'IA à l'ingestion** selon `THEME_RULES` (le genre principal décide), réponse validée par zod (`ThemeSuggestion`), **relue par l'admin** ;
    - RI → `rouleau` + `xianxia` ; LotM → `chronique` + `gothic`. Les composants n'utilisent que les variables `--ink-*`.

## Fichiers importants
| Fichier | Rôle |
|---|---|
| `docs/00-project-brief.md` | Brief versionné (actuellement **v0.4**) |
| `docs/02-game-design.md` | Toutes les règles et formules |
| `docs/03-database.md` | Schéma SQL brouillon |
| `docs/06-ideas-and-questions.md` | **Questions ouvertes Q1–Q17**, à consulter avant chaque sprint |
| `packages/content-schema/src/theme.ts` | Styles, palettes, genres, `THEME_RULES`, format de réponse de l'IA |
| `docs/prompts/theme-selection.md` | Instructions données à l'IA pour classer un livre (générées depuis le code) |
| `apps/game/src/theme/presets.ts` | Bases des 3 styles × 6 palettes, `applyTheme()` |
| `apps/game/src/lib/platform.ts` | Pont web ↔ natif |
| `../assets-libres/CREDITS.md` | Images libres téléchargées (hors dépôt), liens et licences |
| `TODO.md` | Backlog et sprints |
| `docs/MAP.md` | **Carte du code** : packages, exports, tables/RPC, routes, relations, pièges. À tenir à jour |

## État actuel (mettre à jour)
- **Date** : 04/12/2026 · **Version** : v0.5.0 (branche `Sprint-5`, non committée tant que le PC manque de place) · **348 tests + 86 tests pgTAP**, `pnpm check` vert.
- **Sprint 0** ✅ (cadrage, monorepo). **Sprint 1** ✅ (branche `Sprint-1`, moteur jouable : DSL, effets, step, migrations, pack démo FR/EN, `pnpm sim`). **Sprint 2** ✅ (branche `Sprint-2`, app Ionic-Vue Vie libre, Web Worker, IndexedDB, PWA). **Sprint 3** ✅ (branche `Sprint-3`, Supabase : comptes, 4 rôles, RLS, sauvegardes cloud, flags, audit, bugs ; projet distant pas encore créé). **Sprint 4** ✅ (branche `Sprint-4`, contenu en base `content.*`, panel admin v1, publication de versions). **Sprint 5** ✅ (branche `Sprint-5`, gacha + économie : moteur, `gacha.*` / `economy.*`, écrans Invocation et Boutique, bannières et simulateur dans l'admin, le jeu lit le pack publié). Détails : `docs/sprints/S*.md`.
- **Branche `design-themes`** (partie de `Sprint-2`) :
  - 3 styles d'interface complets (chronique, académie, rouleau) × 6 palettes, choisis par l'IA selon les genres ; décors SVG/pixel-art (version téléphone et version large), personnage, rangs G → S, polices embarquées ;
  - **version web** : mise en page ordinateur, PWA corrigée (`workbox-window`) ;
  - **version mobile** : projets Android/iOS, icônes et splash, barre d'état, bouton retour, vibration ;
  - passage à Node 24 ;
  - portraits des personnages en 3D (Blender + MakeHuman/MPFB, `tools/portraits/`), schéma `appearance`, orateur des événements, bouton « Effets » sous les choix ;
  - **carrière Uma-like en avance (Sprint 6)** : schéma, moteur `career`, scénario démo, écran `/career`. Reste : deck limit break, événements de fin de tour, indices/compétences, rang du livre, Vétérans côté serveur.
- **Assets libres** (hors dépôt) : `D:\Claude-Work\simulation\assets-libres\` → `game-icons/` (4 239 SVG, CC BY 3.0, crédit obligatoire), `kenney/` (10 packs CC0), `CREDITS.md`. Pas encore utilisés dans l'app.
- **En attente côté Narovana** :
  - `pnpm install` (Node 24) ; Docker Desktop puis `pnpm db:start` pour tester les comptes (GUIDE §5 bis) ;
  - placer `ci.yml` (dossier `Claude outputs`) dans `.github/workflows/` ;
  - pousser `Sprint-1`, `Sprint-2`, `design-themes`, `Sprint-3`, `Sprint-4`, `Sprint-5` ;
  - taguer `v0.1.0`, `v0.2.0` ;
  - tester l'APK avec `pnpm mobile:sync && pnpm android`.
- **Méthode de travail de Claude** : le disque monté est trop lent pour `pnpm install`. Claude construit et teste dans son espace cloud (Node 24 pour la CLI Capacitor), puis copie les sources et le `pnpm-lock.yaml` vers le PC via un dossier neuf, **vérifie chaque fichier par SHA-256 sur le PC**, puis commite (sans mention de l'IA, sans push).
- **Questions** : Q1–Q4 et Q13 tranchées. **Reste** : Q12 (licence), Q15 (nom), Q16 (bonus de bienvenue unique ou par type).
- **Prochaine étape** : **Sprint 6**, carrière v1 (deck 6 cartes et limit break, événements de fin de tour, rang du livre, Vétérans côté serveur). Restes P2 du Sprint 5 : limite de la bannière débutant, console dev, écran rôles/flags.

## Préférences de travail
- Réponses et docs en **français**, termes techniques en anglais si besoin.
- Documents longs et structurés, découpés en sous-parties.
- Toujours tenir à jour : TODO, CHANGELOG, brief (versionné) et ce fichier.
