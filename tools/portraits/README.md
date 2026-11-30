# Portraits 3D des personnages (Blender + MakeHuman)

Génère un buste cel-shading (WebP, fond transparent) pour chaque personnage d'un content pack,
à partir de son `appearance` (décrite par l'IA, schéma `Appearance` de `@inkbound/content-schema`).

```
appearance (YAML du pack) ──► inkbound_portrait.py (Blender) ──► art/characters/<clé>.webp ──► jeu
```

## Ce qui est utilisé
| Élément | Source | Licence |
|---|---|---|
| Corps humain (maillage, 1 477 morphologies : âge, sexe, carrure, origine, visage) | [MPFB2](https://github.com/makehumancommunity/mpfb2) (MakeHuman pour Blender) | Assets **CC0** ; code GPLv3 (reste dans l'outil, jamais dans le jeu) |
| Cheveux, frange, barbes, tenues, yeux d'anime, cel-shading, contours | `inkbound_portrait.py` (procédural) | celle du projet |
| Rendu | Blender 5.3 en module Python (`bpy`), Cycles CPU + Freestyle | GPL (outil) |

Les images produites ne contiennent aucune logique de programme : d'après la licence MPFB (§ D),
elles sont libres de droits. Le jeu n'embarque que les images WebP.

## Installation (une fois)
```bash
python3.13 -m venv .venv-portraits
.venv-portraits/bin/pip install bpy pillow pyyaml          # Blender 5.3 en module (~350 Mo)
# MPFB2 : zip GitHub (copie dans D:\Claude-Work\simulation\assets-libres\makehuman\mpfb2-master.zip)
unzip mpfb2-master.zip && (cd mpfb2-master/src/mpfb && zip -qr ../../../mpfb-ext.zip .)
export BLENDER_USER_RESOURCES=$PWD/.blender-user           # profil Blender local
.venv-portraits/bin/python -c "import bpy; bpy.ops.extensions.package_install_files(filepath='mpfb-ext.zip', repo='user_default', enable_on_install=True); bpy.ops.wm.save_userpref()"
```

## Utilisation
```bash
export BLENDER_USER_RESOURCES=$PWD/.blender-user
.venv-portraits/bin/python tools/portraits/render_pack.py content/demo-bamboo-village   # personnages du pack
.venv-portraits/bin/python tools/portraits/render_pack.py --protagonists               # héros de la Vie libre
.venv-portraits/bin/python tools/portraits/inkbound_portrait.py apparence.json sortie.png --size 512
```
≈ 5 s par portrait sur CPU. Les bêtes (`kind: creature`) n'ont pas de portrait humain.

## Traits pris en compte
Sexe, âge (le corps et le visage vieillissent), carrure, taille, origine (asiatique / caucasienne / africaine),
teint, cheveux (couleur, longueur, coiffure : chignon, couronne de jade, deux macarons, queue-de-cheval, pics),
frange (pleine, raie, de côté, aucune), yeux (couleur), sourcils, barbe (moustache, bouc, barbe, longue barbe),
expression, tenue (robe, hanfu à col croisé, noble, armure, moderne, haillons) et ses couleurs, accessoires
(cache-œil, cicatrice, boucles d'oreilles, épingle à cheveux).

## Limites connues (v1)
- Pas de vrais vêtements ni coiffures MakeHuman : les packs d'assets (CC0) ne sont téléchargeables
  que sur makehumancommunity.org, inaccessible depuis l'environnement de génération. Si tu les télécharges,
  ils pourront remplacer les tenues procédurales (`HumanService.add_mhclo_asset`).
- Pose en A (bras écartés), hors cadre pour un buste.
