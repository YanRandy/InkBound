# 05 — Pipeline d'ingestion des livres (EPUB / PDF → content pack)

> Version v0.2 — 30/11/2026. Objectif : **n'importe quel livre**, en un ou plusieurs fichiers, en une ou plusieurs éditions.

## Vue d'ensemble
```
[Fichiers EPUB/PDF] → 1. Parse → 2. Normalise & dédoublonne → 3. Extrait (LLM + règles)
      → 4. Fusionne (alias, coréférence, conflits) → 5. Relecture humaine (admin)
      → 6. Calibre (puissance, étoiles, stats, monnaies) → 7. Compile → [content pack vX.Y.Z]
```

## 1. Parse
- **EPUB** : `@lingo-reader/epub-parser` (ou `epub2`) → spine, table des matières, HTML des chapitres → texte propre.
- **PDF** : `unpdf` (PDF.js) → texte page par page → découpage en chapitres par regex de titres (`/^(Chapter|Chapitre)\s+\d+/`). L'OCR (Tesseract) est prévu en option pour les PDF scannés.
- Détection du **numéro de chapitre** (titre, table des matières, ordre du spine) et de la plage de chaque fichier.
- Le texte va dans un **cache local** (`.cache/ingest/`, ignoré par Git), **jamais en base**.

## 2. Normalisation et dédoublonnage
- Un hash par chapitre (texte normalisé). Si deux fichiers contiennent le même chapitre (chevauchement), on n'en garde qu'un.
- On détecte les **trous** (chapitres manquants) et on les signale dans le job.
- Plusieurs **éditions** : alignement par numéro de chapitre, puis par similarité de résumé si la numérotation diffère.

## 3. Extraction (par lots de chapitres)
Le prompt d'extraction demande un **JSON strict** (validé par zod), chapitre par chapitre :
- `entities[]` : nom, alias, type (personnage, lieu, faction, objet, capacité, créature, race), catégorie.
- `facts[]` : (entité, attribut, valeur, confiance), ex. `rank = "rank 1 initial"`.
- `relations[]` : (de, vers, type).
- `events[]` : un résumé court (≤ 300 caractères), les participants, le lieu, l'importance (1–5) et des **choix possibles** (pour l'histoire interactive).
- `power_mentions[]` : mentions du système de puissance (paliers, ressources, monnaies).

Règles et heuristiques (sans LLM) en complément : regex de rangs, de monnaies et de noms propres fréquents.
**Coût** : estimé avant de lancer (nombre de tokens × prix). Le budget est plafonné par job, et chaque chapitre est mis en cache (pas de nouvelle facturation).

## 4. Fusion
- Alias et coréférence : « Fang Yuan », « Gu Yue Fang Yuan », « le jeune maître »… → une seule entité (similarité + LLM + validation).
- Faits contradictoires entre chapitres : on garde la **chronologie** (une valeur valable de tel à tel chapitre), ce n'est pas un conflit.
- Faits contradictoires entre **éditions** → `canon_conflicts`, à trancher par l'admin.

## 5. Relecture humaine (panel admin)
- Une file de revue triée par **importance** (personnages majeurs d'abord).
- Fusionner ou séparer des entités, valider ou rejeter des faits, corriger une catégorie.
- Marquer les **personnages jouables** et proposer des **variantes** (une par arc important).

## 6. Calibrage
- Construire `power_tiers` et leur mapping vers les ★ (l'assistant propose, l'admin valide).
- Définir le registre de stats, les monnaies (soft, premium…), les catégories.
- Pour chaque variante : ★ de base et ★ max, formes, stats utilisées, croissance.
- **Indice de puissance universel** : un coefficient par palier, pour comparer des livres entre eux.

### 6 bis. Thème visuel (IA + admin)
- Un appel Sonnet 5.5 (≈ 0,01 $) avec les **métadonnées** extraites (jamais le texte) et les instructions de [`prompts/theme-selection.md`](prompts/theme-selection.md).
- Réponse validée par `ThemeSuggestion` (zod) ; réponse invalide → un nouvel essai, puis thème par défaut.
- `reviewThemeSuggestion()` signale à l'admin les écarts avec `THEME_RULES` et une confiance < 0,6. L'admin accepte ou corrige ; `meta.theme.source` vaut `ai` ou `admin`.

## 7. Compilation
- On génère le **YAML** du pack (lisible, diffable dans Git **sans texte du livre**), puis un **JSON compilé** pour le moteur.
- Validation zod + **tests de cohérence** : chaque événement est atteignable, aucune référence n'est cassée, les plafonds sont cohérents, chaque bannière a un mis en avant.
- Publication : `pack_versions.status = 'published'` (SemVer).

## Budget IA (décision du 30/11/2026)
**API retenue : Claude (Anthropic)**. La clé est stockée en **secret Supabase** (Edge Function), jamais côté client. Il faut une clé du **Claude Console**, avec une facturation séparée de l'abonnement claude.ai.

### Mesure réelle de tes sources (5 EPUB de RI)
| Fichier | Chapitres | Mots |
|---|---|---|
| c1–c500 | 501 | 1 069 061 |
| c501–1000 | 501 | 1 129 855 |
| c1001–1500 | 501 | 987 996 |
| c1501–c2000 | 501 | 1 022 747 |
| c2001–fin | 335 | 717 361 |
| **Total** | **2 339** | **4 927 020** (≈ 6,55 M tokens) |

### Estimation pour une extraction complète de RI (tarifs publics de nov. 2026)
| Passe | Modèle | Hypothèse | Coût standard | Coût Batch (−50 %) |
|---|---|---|---|---|
| 1. Extraction par chapitre | Claude Haiku 5.5 ($0,10 / $0,50 par M tokens, prompts ≤ 100k) | texte du chapitre + 1k de consigne en cache, 800 tokens de sortie | ≈ 1,6 $ | ≈ 0,8 $ |
| 2. Fusion / alias / conflits | Claude Sonnet 5.5 ($2 / $10) | JSON extrait (≈ 1,9 M tokens) +20 %, sortie 25 % | ≈ 9,2 $ | ≈ 4,6 $ |
| 3. Profils des ~300 entités majeures | Claude Sonnet 5.5 | 6k en entrée, 1,5k en sortie par entité | ≈ 8,1 $ | ≈ 4,1 $ |
| **Total livre complet** | | | **≈ 19 $** | **≈ 9,5 $** |

### Plafonds appliqués
- **Mode Batch par défaut** (asynchrone, −50 %). Une extraction complète ≈ 9,5 $.
- **Plafond par job = estimation × 1,3**, arrondi : **13 $** pour un job « livre complet RI ». Le job s'arrête proprement s'il l'atteint, et reprend plus tard grâce au cache.
- **Quota : 2 jobs IA par jour** (table `source.ai_usage_daily`, vérifiée par la RPC `ingest.start_job()`).
- **Plafond journalier : 26 $** (2 × 13 $). **Plafond mensuel proposé : 40 $** (configurable dans l'admin).
- **Cache par chapitre** : relancer un job ne refacture que les chapitres modifiés ou les passes changées.
- L'admin voit l'**estimation avant de lancer** et doit confirmer.
- L'estimation est **recalculée automatiquement** pour chaque nouveau livre (nombre de mots × tarifs en vigueur, stockés en config).

## Exemple : Reverend Insanity (tes fichiers)
| Fichier | Chapitres attendus |
|---|---|
| reverend-insanity-c1-c500.epub | 1–500 |
| reverend-insanity-c501-1000.epub | 501–1000 |
| reverend-insanity-c1001-1500.epub | 1001–1500 |
| reverend-insanity-c1501-c2000.epub | 1501–2000 |
| reverend-insanity-c2001-end.epub | 2001–fin |
Le premier job d'ingestion vérifiera la numérotation réelle, les chevauchements et les trous.
