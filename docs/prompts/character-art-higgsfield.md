# Portraits des personnages avec Higgsfield (Reverend Insanity, tome 1)

Les portraits 3D (Blender + MakeHuman, `tools/portraits/`) restent l'image **par défaut** générée automatiquement pour n'importe quel livre.
Ce fichier sert à produire, à la main, des **portraits illustrés** de meilleure qualité pour les personnages importants d'un livre précis.
Le jeu prend automatiquement l'image du pack quand elle existe.

- **Source** : `D:\Claude-Work\simulation\sources\reverend-insanity-c1-c500.epub` (chapitres 1–500). Les descriptions ont été relevées dans le texte puis résumées : aucune citation du livre dans les prompts.
- **Design original** : chaque personnage est dessiné d'après sa description écrite seulement. Ne jamais donner en référence une image d'une adaptation officielle (donghua, manhua, couvertures) ni écrire « dans le style de » une œuvre existante.
- **Où mettre les images** : `content/<pack>/art/characters/<clé-du-personnage>.webp`, 768 × 1024 (3:4), personnage cadré à mi-corps, tête dans le tiers haut.
  Convertir avec `cwebp -q 85` ou laisser Claude le faire.

## Pas à pas (une image = une génération)

Higgsfield fait **une image par prompt**. C'est normal d'avoir obtenu une seule image : c'était l'étape 1.

1. **Image de style** : prompt n° 1 (Fang Yuan) + bloc de style → garde la meilleure. ✅ Fait le 01/12/2026 (`sources/Higgsfield/610dfb80…png`).
2. **Un autre personnage** : nouvelle génération → clique sur l'ajout d'image (référence) et choisis l'image de Fang Yuan → colle la phrase « Match exactly… » + le prompt du personnage + le bloc de style → génère. Recommence pour chaque personnage (12 générations au total).
3. **Évolution d'un personnage** (voir plus bas) : nouvelle génération avec **le portrait du même personnage** en référence + un prompt d'âge.
4. Range chaque image dans `sources/Higgsfield/` avec un nom lisible (`fang_yuan.png`, `fang_yuan@lv1.png`…). Claude les recadre, les convertit et les met dans le pack.

**Filigrane** : en offre gratuite, Higgsfield ajoute « HIGGSFIELD AI » en bas à droite. Ces images vont très bien pour essayer ; pour les images finales du jeu, il faut une offre qui les fournit sans filigrane (Claude ne l'efface pas).

## Avec le connecteur Higgsfield (Claude génère lui-même)

Depuis le 01/12/2026, Claude lance les générations directement (modèle Nano Banana 2, 3:4, 1k, image de référence = un ancien résultat de ton historique Higgsfield, cité par son identifiant de job).

1. Claude génère et affiche le résultat dans la conversation.
2. **Toi** : enregistre chaque image dans `sources/Higgsfield/` sous le nom `<clé>.png` ou `<clé>@lv1.png` (le réseau de Claude et celui du dossier partagé ne peuvent pas télécharger depuis Higgsfield).
3. **Claude** : `python tools/portraits/import_art.py ../sources/Higgsfield content/<pack>` → recadrage 3:4, 768 × 1024, WebP, dans `art/characters/`. Les noms inconnus du pack sont ignorés.

| Job Higgsfield | Image | Fichier attendu |
|---|---|---|
| `3b8e41cb-…` (30/11) | Fang Yuan, 15 ans — **image de style** | `fang_yuan.png` (déjà copiée) |
| `5f79a230-…` (01/12) | Fang Zheng | `fang_zheng.png` |
| `225d7f37-…` (01/12) | Fang Yuan vers 18 ans | `fang_yuan@lv1.png` |

## Budget : 100 crédits par mois (offre Lite annuelle)

Une image Nano Banana 2 en 1k coûte **1,5 crédit** → environ **66 images par mois**. Ordre de priorité :

| Priorité | Quoi | Images | Crédits |
|---|---|---|---|
| 1 | Casting du tome 1 de Reverend Insanity (portraits de base, prompts ci-dessous) | 12 | 18 |
| 2 | Évolutions des 3 personnages principaux (`@lv1` à `@lv3`) | 9 | 14 |
| 3 | Pack démo : remplacer les 10 portraits 3D les plus vus (Mei, Maître Hu, Lin…) | 10 | 15 |
| 4 | Réserve pour refaire les ratés (≈ 1 sur 3) | ~13 | 20 |
| — | **Total** | ~44 | **≈ 67** |

Le reste (≈ 30 crédits) sert le mois suivant aux personnages des tomes 2 à 5 ou aux décors.
Règles : **une** variante par génération (pas 4), 1k seulement (2k ou 4k coûte plus), et les portraits 3D Blender restent l'image par défaut de tout personnage sans illustration.

## Réglages Higgsfield

| Étape | Modèle | Pourquoi |
|---|---|---|
| 1. Image de style (une fois) | **Nano Banana 2** (`nano_banana_2`), 3:4, 1k | Le catalogue Higgsfield le réserve aux nouveaux personnages illustrés. |
| 2. Tous les autres personnages | **Nano Banana 2**, 3:4, 1k, **image de référence = l'image de style retenue** | Garde le même trait, les mêmes couleurs et le même cadrage pour tout le casting. |
| (option) Fiche personnage face/profil | **Seedream 5.5** (`seedream_5_5`), fond transparent | Le catalogue le réserve aux fiches personnage. |

Ton compte est en **offre gratuite (7,88 crédits)** : de quoi tester l'image de style et quelques personnages seulement. Lance une seule variante à la fois et garde les meilleures.

## Bloc de style (à coller à la fin de chaque prompt)

```text
Style: polished anime gacha-game character art, half-body portrait, 3:4 vertical, character centered, head in the upper third, looking slightly toward the viewer. Clean confident line art, soft cel shading with gentle gradients, subtle rim light, rich but harmonious colors inspired by Chinese ink painting (jade green, ink black, warm gold accents). Plain softly textured parchment background with a faint ink-wash mountain silhouette, no text, no logo, no watermark, no frame. Consistent proportions for a cast of characters in the same game.
```

Pour les personnages 2 à 12, ajoute avant le bloc de style :

```text
Match exactly the art style, line weight, shading, color palette, framing and background of the reference image. Different character.
```

## Prompts par personnage

### 1. Fang Yuan (`ri.char.fang_yuan`) — image de style

```text
Fang Yuan, a 15-year-old Chinese youth from a mountain clan in a xianxia world. Slim build, pale skin, neat black hair tied up in a simple topknot with a few loose strands, narrow calm black eyes that look deep and cold like a still well, faint indifferent half-smile, straight eyebrows. Wears a plain deep green cotton clan robe with a darker green sash and simple cloth belt pouch. One hand slightly raised, a small glowing golden cicada-shaped insect resting on his fingertip. Bamboo village mood, light spring rain in the air. Mature, unsettling composure that contrasts with his young face.
```

### 2. Fang Zheng (`ri.char.fang_zheng`)

```text
Fang Zheng, a 15-year-old Chinese boy, twin brother of a cold youth but with an open honest face: thin, slightly shorter, same black hair but untidy, big bright earnest eyes, slightly flushed cheeks, shy hopeful smile. Wears a clean green clan student robe with a light jade trim. A faint jade-green protective glow shimmers over his skin like polished jade, and a small crescent of pale blue moonlight floats above his open palm.
```

### 3. Gu Yue Bo, chef du clan (`ri.char.gu_yue_bo`)

```text
Gu Yue Bo, the clan leader, a man in his late fifties. Grizzled white hair combed back into a topknot with a plain jade pin, short neat grey beard, kind but tired eyes, gentle fatherly smile with a hint of worry, one finger pressed to his temple. Wears a dignified layered dark green robe with gold embroidery of mountains, wide sleeves, a clan jade token at his belt.
```

### 4. L'ancien de l'académie (`ri.char.academy_elder`)

```text
The clan academy elder, a stern man around fifty. Long face, thick eyebrows often drawn together, thin moustache, sharp evaluating eyes. Black hair with grey at the temples in a tight topknot. Wears a formal ink-blue teacher's robe over a white inner robe, holding a rolled bamboo-slip register under one arm. A faint silvery-white aura around his hand.
```

### 5. Shen Cui, la servante (`ri.char.shen_cui`)

```text
Shen Cui, a young household maid around 18. Modest and neat: black hair in a simple bun with a single small pearl hairpin, soft features, polite lowered gaze with a slightly calculating glint. Wears a plain green robe with long sleeves over trousers and embroidered cloth shoes. Holding a folded clean robe in both hands. Fully clothed, modest pose.
```

### 6. Bai Ning Bing (`ri.char.bai_ning_bing`)

```text
Bai Ning Bing, a 15-year-old prodigy of a rival village. Strikingly beautiful androgynous face, snow-white hair falling to the shoulders, crystal-clear ice-blue eyes with an arrogant, bored, coldly amused look. Wears an immaculate white battle robe with silver trim and a pale blue sash. Thin frost mist and tiny ice crystals drift around him; one hand holds a short blade made of clear ice.
```

### 7. Shang Xin Ci (`ri.char.shang_xin_ci`)

```text
Shang Xin Ci, a gentle and very beautiful young woman around 16, traveling with a merchant caravan. Long silky black hair partly tied with a jade hairpin, long delicate eyebrows, warm intelligent eyes, kind small smile. Wears a light green blouse and long skirt like a delicate lotus, holding an open thread-bound book against her chest. Calm, wise and compassionate presence. Fully clothed, graceful pose.
```

### 8. Xiao Die, la suivante (`ri.char.xiao_die`)

```text
Xiao Die, a lively servant girl around 15. Round face, big expressive eyes mid eye-roll, black hair in two small buns with pink ribbons, slightly pouting lips. Wears a simple pink and cream servant outfit with an apron, holding a jade hairpin she is about to offer to her lady. Loyal, sharp-tongued, protective.
```

### 9. Tie Ruo Nan (`ri.char.tie_ruo_nan`)

```text
Tie Ruo Nan, a 15-year-old girl from a famous righteous detective clan. Heroic look: sharp sword-like eyebrows, eyes bright as stars, slightly tanned skin, high aquiline nose, determined red lips. Black hair in a high practical ponytail. Wears close-fitting dark red and black investigator clothing with leather bracers and an iron family badge. A tiny glowing scouting insect perched on her shoulder; she is inspecting a clue with keen excitement.
```

### 10. Jia Fu, le marchand (`ri.char.jia_fu`)

```text
Jia Fu, leader of a merchant caravan, a short and fat man in his forties. Round jovial face full of warm commercial smiles, small shrewd eyes, a long scar running down one cheek, thin moustache. Wears a long-sleeved mustard-yellow silk robe with brown trim and a fat coin purse, one chubby hand raised in greeting. Friendly on the surface, calculating underneath.
```

### 11. Chi Shan (`ri.char.chi_shan`)

```text
Chi Shan, a towering clan warrior in his twenties, almost two meters tall. Massive powerful build, reddish skin radiating heat with faint warm steam, short spiky black hair, square jaw, steady fierce eyes. Bare-chested even in winter, wearing only dark red loose trousers, a wide leather belt and wrist wraps. Arms crossed, reliable and intimidating.
```

### 12. Shang Yan Fei (`ri.char.shang_yan_fei`)

```text
Shang Yan Fei, the powerful lord of a merchant clan in his thirties, famously handsome. Long blood-red hair flowing down to his waist, sharp cold eyes, lips pressed together with decisive determination. Wears a black robe with gold-inlaid cuffs and a high collar, a jade seal at his belt. Faint scarlet flames curl from the tips of his hair.
```

## Évolution : le personnage vieillit à chaque amélioration

Le jeu choisit lui-même la bonne image (`apps/game/src/lib/portraits.ts`, `characterPortrait()`) :

| Fichier dans `art/characters/` | Quand il s'affiche |
|---|---|
| `fang_yuan.webp` | au départ |
| `fang_yuan@lv1.webp` | après la 1re amélioration (en Carrière : 1re épreuve réussie ; plus tard : ★ d'un Vétéran) |
| `fang_yuan@lv2.webp`, `@lv3`… | après la 2e, la 3e… |
| `fang_yuan@20.webp` | à partir de 20 ans (mode Vie) |

Le jeu prend toujours l'étape la plus avancée déjà atteinte, avec un fondu lumineux au changement. Il manque une étape ? Il garde la précédente.

Pour que ce soit **le même visage** qui vieillit, la référence est toujours le portrait de départ du personnage (pas l'image de style d'un autre). Prompts pour Fang Yuan :

```text
Same person as the reference image, same face shape, eyes, hairline and art style, same framing and background. Now about 18 years old: slightly taller and leaner, sharper jawline, colder and more confident gaze, hair still black in a topknot with a few longer loose strands. Wears a darker green clan robe with a black sash and a small jade token. A faint green-gold glow of power around one hand.
```

```text
Same person as the reference image, same face and art style, same framing and background. Now in his early twenties: adult features, sharp cheekbones, calm unreadable eyes with a hint of menace, long black hair half tied up with a simple dark hairpin. Wears a black and deep-green layered robe with subtle gold embroidery, wide sleeves. Several tiny glowing insect-like spirits orbit him.
```

```text
Same person as the reference image, same face and art style, same framing and background. Now a mature man around thirty: composed, dignified and dangerous, faint lines at the eyes, long black hair flowing loose over the shoulders. Wears an elegant dark robe with a high collar and immortal-style flowing outer cloak. A soft aura like distant stars behind him.
```

Pour un autre personnage, garde la même structure : « Same person as the reference image… Now about N years old: » + ce qui change (visage, cheveux, vêtements, aura).
Les portraits 3D (Blender) savent aussi le faire : `python tools/portraits/render_pack.py content/<pack> --character <clé> --stages lv1:19,lv2:24,lv3:30`. Le vieillissement y est plus discret.

## Personnages suivants (tomes 2 à 5)

Les autres fichiers de `sources/` couvrent les chapitres 501 à la fin. Claude relèvera leurs descriptions de la même façon quand le pack Reverend Insanity sera construit (Sprint 8) ou plus tôt si tu le demandes.
