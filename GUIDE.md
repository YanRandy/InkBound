# GUIDE — Guide développeur

> Pour toi (et pour toute session Claude qui reprend le projet). Les commandes sont données pour **Windows (PowerShell)** ; elles sont identiques sous Linux/macOS sauf mention.

## 1. Prérequis
| Outil | Version | Vérifier |
|---|---|---|
| Git | 2.40+ | `git --version` |
| Node.js | 22 LTS | `node -v` |
| pnpm | 9+ | `corepack enable; pnpm -v` |
| GitHub CLI | récente | `gh --version` (puis `gh auth login`) |
| Supabase CLI | récente | `npx supabase --version` (Docker Desktop requis pour le local) |
| Android Studio | (Sprint 11) | pour l'APK |

## 2. Dépôt GitHub
- Dépôt : **https://github.com/YanRandy/InkBound**, cloné dans `D:\Claude-Work\simulation\InkBound`.
- Les EPUB restent dans `D:\Claude-Work\simulation\sources\`, **en dehors** du dépôt.
- **Seul le mainteneur pousse.** Claude commite en local, sans aucune mention de l'IA.

## 3. Installation (à partir du Sprint 0, une fois le monorepo créé)
```powershell
git clone https://github.com/YanRandy/InkBound.git
cd InkBound
corepack enable          # active pnpm (version fixée dans package.json)
pnpm install
pnpm check               # format + lint + typecheck + tests
```
Les livres (EPUB/PDF) restent dans un dossier `sources/` **hors du dépôt**.

## 4. Commandes courantes (cible)
| Commande | Effet |
|---|---|
| `pnpm --filter @inkbound/game dev` | App joueur (Vite, http://localhost:5173) |
| `pnpm --filter @inkbound/game build` | Build de production (PWA) dans `apps/game/dist` |
| `pnpm dev:admin` | Panel admin |
| `pnpm test` | Tous les tests |
| `pnpm sim play --pack demo --seed 42` | Jouer dans le terminal |
| `pnpm sim auto --pack demo --runs 1000` | Simulation headless |
| `pnpm sim gacha --banner demo-char --pulls 100000` | Vérifier les taux |
| `pnpm ingest parse --book reverend-insanity` | Parse des EPUB/PDF de `sources/` |
| `npx supabase start` / `db reset` | Base locale + migrations + seed |

## 5. Workflow Git & Agile
- **Branches** : `main` (stable, taguée), `develop` (intégration), `feat/S<n>-<sujet>`, `fix/<sujet>`.
- **Commits** : Conventional Commits (`feat(engine): add pity 60`, `fix(gacha): …`, `docs: …`).
- **Une PR par story**, liée à l'issue GitHub correspondante.
- **Fin de sprint** :
  1. Cocher `TODO.md`, écrire `docs/sprints/S<n>.md` (revue + rétro).
  2. Mettre à jour `CHANGELOG.md` et `CONTEXT.md` (section « État actuel »).
  3. Si le périmètre change : incrémenter la version du brief (`docs/00-project-brief.md`).
  4. Fusionner `develop` → `main`, `git tag v0.N.0`, `git push --tags`.

## 6. Ajouter un nouveau livre (procédure cible)
1. Déposer les EPUB/PDF dans `sources/<slug>/` (jamais dans Git).
2. Admin → **Livres** → créer le livre et son ou ses éditions → uploader les fichiers (bucket privé).
3. Lancer **Parse** → vérifier le rapport (chapitres, trous, chevauchements).
4. Lancer **Extract** (vérifier l'estimation de coût) → **Merge**.
5. **Revue** : valider les personnages, lieux et objets majeurs. Marquer les jouables. Proposer des variantes.
6. **Calibrage** : paliers de puissance → ★ (pas obligé d'atteindre ★10), stats, monnaies (soft, premium…).
7. Créer les scénarios de carrière, les arcs d'histoire, la démographie de la Vie libre.
8. **Compiler & publier** la version du pack → planifier les premières bannières.

## 7. Conventions de code
- TypeScript **strict**. Pas de `any` dans `packages/engine`.
- Le moteur est **pur** : pas de `Math.random`, de `Date.now`, de `fetch` ni de DOM.
- Les clés de contenu sont en `snake_case` avec un préfixe de livre (`ri.events.awakening`).
- Les textes affichés passent toujours par une **clé i18n**.
- Tests à côté du code (`*.test.ts`).

## 8. Ce qu'il ne faut jamais faire
- ❌ Committer `sources/`, `.env`, des clés API ou des exports de texte de livre.
- ❌ Écrire en base directement depuis le client pour les monnaies ou le gacha (toujours des RPC serveur).
- ❌ Mettre du vocabulaire d'un livre dans `packages/engine`.
