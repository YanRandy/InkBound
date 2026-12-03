# GUIDE — Guide développeur

> Pour toi (et pour toute session Claude qui reprend le projet). Les commandes sont données pour **Windows (PowerShell)** ; elles sont identiques sous Linux/macOS sauf mention.

## 1. Prérequis
| Outil | Version | Vérifier |
|---|---|---|
| Git | 2.40+ | `git --version` |
| Node.js | **24 LTS** (exigé par Capacitor 9) | `node -v` (voir `.nvmrc`) |
| pnpm | 9+ | `corepack enable; pnpm -v` |
| GitHub CLI | récente | `gh --version` (puis `gh auth login`) |
| Supabase CLI | récente | `npx supabase --version` (Docker Desktop requis pour le local) |
| Android Studio + JDK 21 | récente | version mobile Android (`pnpm android`) |
| Xcode (macOS) | 16+ | version mobile iOS (`pnpm ios`), impossible sous Windows |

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
| `pnpm dev` | Version web en développement (http://localhost:5173, `?theme=<préréglage>` pour l'aperçu) |
| `pnpm web` | Build de production de la version web (PWA) dans `apps/game/dist` |
| `pnpm mobile:sync` | Build web + copie dans les projets Android/iOS (`cap sync`) |
| `pnpm android` / `pnpm ios` | Ouvre le projet natif dans Android Studio / Xcode |
| `pnpm dev:admin` | Panel admin |
| `pnpm test` | Tous les tests |
| `pnpm sim play --pack demo --seed 42` | Jouer dans le terminal |
| `pnpm sim auto --pack demo --runs 1000` | Simulation headless |
| `pnpm sim gacha --banner demo-char --pulls 100000` | Vérifier les taux |
| `pnpm ingest parse --book reverend-insanity` | Parse des EPUB/PDF de `sources/` |
| `pnpm db:start` / `pnpm db:reset` | Base locale + migrations + seed (voir §5 bis) |

## 5. Version web et version mobile
Un seul code (`apps/game`) donne les deux versions.
- **Web** : `pnpm web`, puis héberger `apps/game/dist` (Netlify, Vercel, Cloudflare Pages…). PWA installable, hors ligne. Mise en page ordinateur à partir de 960 px.
- **Mobile Android** :
  1. `pnpm install` (une fois) puis `pnpm mobile:sync` à **chaque** changement du code web ou des dépendances (les chemins des plugins dépendent de `node_modules`).
  2. `pnpm android` ouvre Android Studio → *Run* sur un téléphone (débogage USB) ou un émulateur. APK : *Build → Build APK(s)*.
- **Mobile iOS** : même chose avec `pnpm ios`, sur un Mac avec Xcode.
- Tout ce qui est propre au natif passe par `apps/game/src/lib/platform.ts` (sans effet sur le web). Ne pas appeler de plugin Capacitor ailleurs.
- `android/` et `ios/` sont générés par Capacitor mais **versionnés** (icônes, réglages natifs). Ne pas modifier `ios/App/CapApp-SPM/Package.swift` à la main.
- Icônes et splash : sources dans `apps/game/assets/` (icône 1024 px, splash 2732 px).

## 5 bis. Backend Supabase (Sprint 3)
Le jeu marche **sans serveur** : sans `apps/game/.env.local`, tout reste sur l'appareil.
1. Installer et lancer **Docker Desktop**.
2. `pnpm db:start` : démarre Supabase en local, applique `supabase/migrations/` et `supabase/seed.sql`, puis affiche l'URL de l'API et les clés.
3. Copier `apps/game/.env.example` en `apps/game/.env.local`, coller `API URL` et la clé **Publishable** (ou `anon`). **Jamais** la clé `service_role`.
4. `pnpm dev`, puis le bouton en haut à droite de l'accueil → se connecter.

| Compte local | Rôle | Mot de passe |
|---|---|---|
| `admin@inkbound.local` | admin | `inkbound-local` |
| `dev@inkbound.local` | dev | `inkbound-local` |
| `beta@inkbound.local` | beta_tester (bouton « Signaler un bug ») | `inkbound-local` |
| `user@inkbound.local` | user | `inkbound-local` |

| Commande | Effet |
|---|---|
| `pnpm db:reset` | Recrée la base locale (migrations + seed) |
| `pnpm db:test` | Tests pgTAP (`supabase/tests/`) |
| `pnpm db:test:nodocker` | Mêmes tests sur un PostgreSQL 16 nu (Linux, CI) |
| `pnpm db:seed` | Régénère `supabase/seed.sql` avec le moteur actuel |
| `pnpm db:stop` | Arrête Supabase |

Studio (interface de la base) : http://127.0.0.1:54323. E-mails envoyés en local : http://127.0.0.1:54324.
**Projet distant** (plus tard) : `npx supabase link --project-ref <ref>` puis `npx supabase db push`, et activer le hook `core.custom_access_token_hook` dans *Authentication → Hooks*. Ne jamais lancer le seed sur le projet distant.

## 5 ter. Panel admin (Sprint 4)
- `pnpm dev:admin` → http://localhost:5174. Sans `apps/admin/.env.local`, l'admin s'ouvre en **mode démo** : le pack YAML en mémoire, rien n'est enregistré.
- Avec Supabase local : copier `apps/admin/.env.example` en `.env.local` (mêmes valeurs que le jeu), puis se connecter avec `admin@inkbound.local` (publie) ou `dev@inkbound.local` (modifie, ne publie pas).
- Travail type : **Créer un brouillon** → modifier Puissance / Stats et monnaies / Personnages (enregistrement automatique) → **Publier** (vérification par le code du jeu, SemVer, notes).
- Une version publiée est figée ; pour la changer, on crée un nouveau brouillon.

## 6. Workflow Git & Agile
- **Branches** : `main` (stable, taguée), `develop` (intégration), `feat/S<n>-<sujet>`, `fix/<sujet>`.
- **Commits** : Conventional Commits (`feat(engine): add pity 60`, `fix(gacha): …`, `docs: …`).
- **Une PR par story**, liée à l'issue GitHub correspondante.
- **Fin de sprint** :
  1. Cocher `TODO.md`, écrire `docs/sprints/S<n>.md` (revue + rétro).
  2. Mettre à jour `CHANGELOG.md` et `CONTEXT.md` (section « État actuel »).
  3. Si le périmètre change : incrémenter la version du brief (`docs/00-project-brief.md`).
  4. Fusionner `develop` → `main`, `git tag v0.N.0`, `git push --tags`.

## 7. Ajouter un nouveau livre (procédure cible)
1. Déposer les EPUB/PDF dans `sources/<slug>/` (jamais dans Git).
2. Admin → **Livres** → créer le livre et son ou ses éditions → uploader les fichiers (bucket privé).
3. Lancer **Parse** → vérifier le rapport (chapitres, trous, chevauchements).
4. Lancer **Extract** (vérifier l'estimation de coût) → **Merge**.
5. **Revue** : valider les personnages, lieux et objets majeurs. Marquer les jouables. Proposer des variantes.
6. **Calibrage** : paliers de puissance → ★ (pas obligé d'atteindre ★10), stats, monnaies (soft, premium…).
   **Thème** : l'IA propose `meta.theme` (genres → style + palette, règles `THEME_RULES` dans `packages/content-schema/src/theme.ts`, instructions dans `docs/prompts/theme-selection.md`). Relire les points signalés (écart avec les règles, confiance < 0,6), corriger si besoin, vérifier avec `?style=…&theme=…`.
7. Créer les scénarios de carrière, les arcs d'histoire, la démographie de la Vie libre.
8. **Compiler & publier** la version du pack → planifier les premières bannières.

## 8. Conventions de code
- TypeScript **strict**. Pas de `any` dans `packages/engine`.
- Le moteur est **pur** : pas de `Math.random`, de `Date.now`, de `fetch` ni de DOM.
- Les clés de contenu sont en `snake_case` avec un préfixe de livre (`ri.events.awakening`).
- Les textes affichés passent toujours par une **clé i18n**.
- Tests à côté du code (`*.test.ts`).

## 9. Ce qu'il ne faut jamais faire
- ❌ Committer `sources/`, `.env`, des clés API ou des exports de texte de livre.
- ❌ Écrire en base directement depuis le client pour les monnaies ou le gacha (toujours des RPC serveur).
- ❌ Mettre du vocabulaire d'un livre dans `packages/engine`.
- ❌ Mettre des couleurs en dur dans les composants : toujours les variables `--ink-*` du thème.
- ❌ Ajouter une image sans vérifier sa licence (voir `../assets-libres/CREDITS.md`).
