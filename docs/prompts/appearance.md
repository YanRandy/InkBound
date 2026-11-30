# Prompt — apparence des personnages (portrait 3D)

> Utilisé à l'ingestion (Sprint 8), après l'extraction des entités : une requête par personnage jouable ou important.
> Texte généré par le code : `appearancePrompt()` dans `packages/content-schema/src/appearance.ts`. Ne pas le modifier à la main.

## 1. Chaîne complète
1. Extraction : pour chaque personnage, l'IA résume les passages qui décrivent son physique (jamais de citation).
2. **Apparence** (Haiku 5.5 suffit, ≈ 1 500 jetons par personnage) : résumés + instructions ci-dessous → `AppearanceSuggestion` (validée par zod).
3. Relecture admin : les traits listés dans `guessed` et une confiance < 0,6 sont signalés en priorité.
4. `appearance` est écrite dans `characters.yaml`.
5. `tools/portraits/render_pack.py` rend le buste 3D (Blender + MPFB2, ≈ 5 s par personnage) → `art/characters/<clé>.webp`.
6. Le jeu affiche le portrait quand le personnage parle (`speaker` d'un événement), et dans la collection (Sprint 5).

Coût indicatif pour Reverend Insanity (~150 personnages qui comptent) : ≈ 0,3 $.

## 2. Instructions envoyées à l'IA
```text
Tu décris l'apparence physique d'un personnage de livre pour générer son portrait 3D.
Tu reçois les fiches extraites (nom, rôle, chapitres) et de courts résumés de passages qui le décrivent, jamais le texte intégral.

Règles :
- Réponds UNIQUEMENT par un objet JSON : {"character":"<clé>","appearance":{…},"confidence":0.0,"chapters":[…],"guessed":[…]}.
- Chaque valeur doit venir de ces listes, sans en inventer :
  kind : human, creature · sex : female, male, other · build : slim, average, athletic, muscular, heavy · height : short, average, tall
  skinTone : porcelain, fair, light, medium, olive, tan, brown, dark
  hairColor : black, dark_brown, brown, auburn, red, blonde, platinum, white, grey, silver, blue, green, purple, pink · hairLength : bald, buzz, short, medium, long, very_long · hairStyle : loose, bun, topknot, twin_buns, ponytail, spiky · fringe : none, full, parted, side
  eyeColor : black, brown, hazel, amber, green, blue, grey, red, gold, purple, silver · brows : thin, normal, thick · facialHair : none, mustache, goatee, beard, long_beard · expression : neutral, smile, stern, smirk
  outfit.kind : robe, hanfu, noble, armor, modern, rags · couleurs (outfit.color, outfit.trim, outfit.sash, accentColor) : white, black, grey, silver, red, crimson, orange, gold, yellow, green, jade, teal, blue, navy, purple, pink, brown, beige
  accessories (4 au plus) : eyepatch, scar, earrings, hairpin
- age : âge apparent au moment où le joueur le rencontre (entier).
- origin : mélange asian / caucasian / african entre 0 et 1, d'après le cadre du livre (un monde de xianxia chinois → asian: 1).
- Ce que le livre ne dit pas, devine-le de façon cohérente avec le rôle et le cadre, et liste ces clés dans "guessed".
- confidence : entre 0 et 1 (sous 0.6 si l'apparence est surtout devinée).
- Bête, monstre ou esprit non humain : kind "creature" (les autres champs restent remplis au plus proche).
- Jamais de citation du livre.
```

## 3. Exemple (pack de démo)
```yaml
- key: master_hu
  appearance: { sex: male, age: 72, build: slim, origin: { asian: 1 }, skinTone: light, hairColor: white,
                hairLength: medium, hairStyle: topknot, fringe: none, eyeColor: grey, brows: thick,
                facialHair: long_beard, expression: stern, outfit: { kind: robe, color: grey, trim: navy, sash: brown } }
```
