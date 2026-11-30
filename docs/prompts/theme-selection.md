# Prompt — choix du thème visuel d'un livre

> Utilisé à l'ingestion (Sprint 8, `packages/ingest`), après la passe d'extraction des entités.
> Le texte des instructions est **généré par le code** : `themeSelectionPrompt()` dans `packages/content-schema/src/theme.ts`.
> Ne pas modifier le texte ci-dessous à la main : modifier `THEME_RULES` (et ses tests), puis régénérer cette page.

## 1. Où ça se place dans le pipeline
1. Extraction (Haiku 5.5 puis Sonnet 5.5) → métadonnées du livre : titre, synopsis court (≤ 120 mots, écrit par l'IA), système de puissance, lieux, personnages principaux.
2. **Classification du thème** (Sonnet 5.5, un seul appel, ≈ 2 000 jetons) : ces métadonnées + les instructions ci-dessous.
3. Validation : la réponse passe par `ThemeSuggestion` (zod). Réponse invalide → un seul nouvel essai, puis thème par défaut `themeForGenres([])`.
4. Revue : `reviewThemeSuggestion()` liste les points à signaler (écart avec les règles, confiance < 0,6). L'admin accepte, corrige le style ou la palette, puis publie. `source` passe à `admin` s'il change quelque chose.
5. Le pack publié contient `meta.theme` : `style`, `preset`, `genres`, `source`.

**Jamais de texte intégral envoyé**, seulement les métadonnées extraites. Coût négligeable par rapport à l'extraction (≈ 0,01 $).

## 2. Instructions envoyées à l'IA
```text
Tu classes un livre pour choisir le thème visuel de son jeu.
Tu reçois des métadonnées extraites (titre, synopsis court, système de puissance, lieux, personnages principaux), jamais le texte intégral.

1. Choisis de 1 à 4 genres, du principal au secondaire, UNIQUEMENT dans cette liste :
xianxia, wuxia, historical_asian, mythology_asian, fantasy, isekai, litrpg, school, sports, idol, romance, harem, slice_of_life, scifi, cyberpunk, modern, thriller, mystery, literary, realistic, horror, gothic, dark_fantasy.
2. Le genre principal fixe le style et la palette selon ces règles :
- xianxia → style rouleau, palette xianxia
- wuxia → style rouleau, palette xianxia
- historical_asian → style rouleau, palette xianxia
- mythology_asian → style rouleau, palette xianxia
- fantasy → style academie, palette fantasy
- isekai → style academie, palette fantasy
- litrpg → style academie, palette fantasy
- school → style academie, palette fantasy
- sports → style academie, palette fantasy
- idol → style academie, palette romance
- romance → style academie, palette romance
- harem → style academie, palette romance
- slice_of_life → style academie, palette romance
- scifi → style chronique, palette scifi
- cyberpunk → style chronique, palette scifi
- modern → style chronique, palette modern
- thriller → style chronique, palette modern
- mystery → style chronique, palette modern
- literary → style chronique, palette modern
- realistic → style chronique, palette modern
- horror → style chronique, palette gothic
- gothic → style chronique, palette gothic
- dark_fantasy → style chronique, palette gothic
3. Tu peux t'écarter des règles seulement si le ton du livre le justifie clairement (ex. une romance très sombre → palette gothic). Explique-le dans « reasons ».
4. Styles disponibles :
- chronique : Chronique — sombre et documentaire (esprit 1in8billion) : scène pixel-art, fiche du destin, police slab.
- academie : Académie — lumineux et énergique (esprit Uma Musume) : personnage, boîte de dialogue, rangs en lettres.
- rouleau : Rouleau d'encre — xianxia : papier de riz, lavis, calligraphie, sceaux.
5. Réponds UNIQUEMENT par un objet JSON, sans texte autour :
{"genres":["…"],"style":"…","preset":"…","confidence":0.0,"reasons":"…"}
- confidence entre 0 et 1 (sous 0.6 si le livre est ambigu) ;
- reasons : 400 caractères au plus, en français, sans citer le livre.
```

## 3. Exemples attendus
| Livre | Réponse attendue |
|---|---|
| Reverend Insanity | `{"genres":["xianxia","dark_fantasy"],"style":"rouleau","preset":"xianxia","confidence":0.9,…}` |
| Lord of the Mysteries | `{"genres":["dark_fantasy","mystery"],"style":"chronique","preset":"gothic","confidence":0.85,…}` |
| Une romance de lycée | `{"genres":["romance","school"],"style":"academie","preset":"romance","confidence":0.9,…}` |
| Un isekai à système | `{"genres":["isekai","litrpg"],"style":"academie","preset":"fantasy","confidence":0.9,…}` |
| Un cyberpunk | `{"genres":["cyberpunk","thriller"],"style":"chronique","preset":"scifi","confidence":0.9,…}` |

## 4. Les trois styles
| Style | Inspiration | Ce qui change |
|---|---|---|
| `chronique` | 1in8billion | Fond sombre, scène pixel-art du lieu, « fiche du destin » (portrait pixel, ligne type passeport), barres de stats multicolores, police slab (Zilla Slab) + mono (IBM Plex Mono) |
| `academie` | Uma Musume | Fond lumineux illustré (ciel, montagnes), personnage au centre, boîte de dialogue avec étiquette de nom, rangs en lettres (G → S) colorés, boutons bombés, police arrondie (M PLUS Rounded 1c) |
| `rouleau` | peinture à l'encre chinoise | Papier de riz, montagnes au lavis, soleil vermillon, carte en rouleau, choix en tablettes de jade, rangs en sceaux, calligraphie (Ma Shan Zheng) + Cinzel |
