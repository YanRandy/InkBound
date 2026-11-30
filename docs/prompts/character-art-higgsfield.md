# Portraits des personnages avec Higgsfield (Reverend Insanity, tome 1)

Les portraits 3D (Blender + MakeHuman, `tools/portraits/`) restent l'image **par défaut** générée automatiquement pour n'importe quel livre.
Ce fichier sert à produire, à la main, des **portraits illustrés** de meilleure qualité pour les personnages importants d'un livre précis.
Le jeu prend automatiquement l'image du pack quand elle existe.

- **Source** : `D:\Claude-Work\simulation\sources\reverend-insanity-c1-c500.epub` (chapitres 1–500). Les descriptions ont été relevées dans le texte puis résumées : aucune citation du livre dans les prompts.
- **Design original** : chaque personnage est dessiné d'après sa description écrite seulement. Ne jamais donner en référence une image d'une adaptation officielle (donghua, manhua, couvertures) ni écrire « dans le style de » une œuvre existante.
- **Où mettre les images** : `content/<pack>/art/characters/<clé-du-personnage>.webp`, 768 × 1024 (3:4), personnage cadré à mi-corps, tête dans le tiers haut.
  Convertir avec `cwebp -q 85` ou laisser Claude le faire.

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

## Personnages suivants (tomes 2 à 5)

Les autres fichiers de `sources/` couvrent les chapitres 501 à la fin. Claude relèvera leurs descriptions de la même façon quand le pack Reverend Insanity sera construit (Sprint 8) ou plus tôt si tu le demandes.
