# Prompt : scénario de Carrière tiré d'un livre

> Généré depuis `careerPrompt()` (`packages/content-schema/src/career-ai.ts`). Ne pas modifier à la main : changer le code, puis régénérer.

L'IA décrit seulement le **récit** : les lieux d'entraînement, les épreuves et les personnages qui aident le héros.
Elle ne donne **aucun nombre d'équilibrage**. `careerFromSuggestion()` calcule gains, cibles, énergie et raretés à partir des valeurs testées sur le scénario démo (≈ 90 % de carrières réussies en jouant bien).

Chaîne : fiches extraites (Sprint 8) → `careerPrompt(stats)` → réponse JSON → `CareerSuggestion.parse()` → `reviewCareerSuggestion()` (relecture admin si problème) → `careerFromSuggestion()` → `career.yaml` + textes i18n.

## Instructions envoyées à l'IA (pack démo)

```text
Tu prépares le mode Carrière d'un jeu tiré d'un livre : le joueur entraîne un personnage pendant un arc du récit, comme dans Uma Musume.
Tu reçois les fiches extraites (lieux, personnages, événements, chapitres) et de courts résumés, jamais le texte intégral.

Réponds UNIQUEMENT par un objet JSON :
{"title":"…","facilities":[{"name":"…","stat":"…","also":["…"],"calm":false,"chapters":[…]}],
 "objectives":[{"name":"…","at":0.25,"stats":["…"],"chapters":[…]}],
 "supporters":[{"character":"<clé>","specialty":"…","importance":1}],"confidence":0.0}

Règles :
- Stats du jeu (utilise seulement ces clés) : body (Corps), mind (Esprit), spirit (Souffle), luck (Chance), craft (Artisanat).
- title : le nom de l'arc ou du lieu de formation (une école, une secte, un tournoi…).
- facilities : 3 à 6 lieux où l'on s'entraîne vraiment dans le livre. Chacun entraîne une stat principale ("stat") et 0 à 2 secondaires ("also"). Ensemble, ils couvrent si possible toutes les stats. "calm": true pour un lieu reposant (bibliothèque, méditation).
- objectives : 1 à 6 épreuves marquantes de l'arc (examen, duel, tournoi, tribulation), dans l'ordre. "at" = position dans l'arc entre 0.1 et 1 ; la dernière vaut 1. "stats" = ce que l'épreuve met à l'épreuve.
- supporters : jusqu'à 12 personnages qui aident le héros à progresser (maître, rival, ami, marchand). Clé du personnage telle que dans les fiches. "importance" : 3 = mentor majeur, 2 = soutien récurrent, 1 = aide ponctuelle.
- Ne donne AUCUN nombre d'équilibrage (gains, cibles, énergie, rareté) : le jeu les calcule.
- Le héros lui-même n'est pas un soutien.
- confidence entre 0 et 1 (sous 0.6 si l'arc d'entraînement est surtout inventé).
- Jamais de citation du livre.
```

## Calcul des nombres

| Élément | Règle |
|---|---|
| Gains d'un lieu | stat principale 13 (12 si `calm`), 1re secondaire 4, 2e secondaire 3 |
| Énergie | −20, ou −6 si `calm` |
| Tour d'une épreuve | `round(at × tours) − 1` ; la dernière tombe au dernier tour |
| Cible | `(80 + 195 × position) par stat`, arrondi à 5, × nombre de stats (≈ 250 / 525 / 1350 sur 48 tours) |
| Rareté | 2 soutiens les plus importants (≥ 2) en SSR, 3 suivants en SR, le reste en R |
