"""Importe des portraits illustrés (Higgsfield ou autre) dans un content pack.

Les images sont nommées par clé de personnage, avec une étape d'évolution facultative :
    fang_yuan.png        → art/characters/fang_yuan.webp
    fang_yuan@lv1.png    → art/characters/fang_yuan@lv1.webp   (après la 1re amélioration)
    fang_yuan@20.png     → art/characters/fang_yuan@20.webp    (à partir de 20 ans)

Chaque image est recadrée en 3:4 (en gardant le haut : la tête) puis réduite à 768 × 1024, en WebP.
Les noms qui ne suivent pas ce format sont ignorés (ex. les UUID téléchargés tels quels).

Usage :
    python tools/portraits/import_art.py ../sources/Higgsfield content/demo-bamboo-village
    python tools/portraits/import_art.py <dossier> <pack> --only fang_yuan,fang_zheng --dry-run
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

from PIL import Image

NAME = re.compile(r'^(?P<key>[a-z][a-z0-9_]*)(?:@(?P<stage>lv\d+|\d+))?\.(?:png|jpe?g|webp)$')
W, H = 768, 1024


def crop_3_4(im: Image.Image) -> Image.Image:
    """Recadre au format 3:4 : centré en largeur, collé en haut (le visage reste dans le cadre)."""
    w, h = im.size
    if w * 4 > h * 3:  # trop large
        nw = h * 3 // 4
        x = (w - nw) // 2
        return im.crop((x, 0, x + nw, h))
    nh = w * 4 // 3
    return im.crop((0, 0, w, nh))


def import_dir(src: Path, pack: Path, only: set[str] | None, dry: bool) -> list[str]:
    known = known_keys(pack)
    dest = pack / 'art' / 'characters'
    done: list[str] = []
    for f in sorted(src.iterdir()):
        m = NAME.match(f.name)
        if not m:
            continue
        key = m['key']
        if only and key not in only:
            continue
        if known and key not in known:
            print(f'  ! {f.name} : « {key} » n’est pas un personnage du pack, ignoré')
            continue
        out = dest / f'{key}{"@" + m["stage"] if m["stage"] else ""}.webp'
        if not dry:
            dest.mkdir(parents=True, exist_ok=True)
            im = Image.open(f).convert('RGB')
            crop_3_4(im).resize((W, H), Image.LANCZOS).save(out, 'WEBP', quality=86, method=6)
        print(f'  ✓ {f.name} → {out.relative_to(pack.parent.parent) if pack.is_absolute() else out}')
        done.append(out.name)
    return done


def known_keys(pack: Path) -> set[str]:
    """Clés des personnages du pack (vide si le pack n'a pas encore de characters.yaml)."""
    p = pack / 'characters.yaml'
    if not p.exists():
        return set()
    return set(re.findall(r'^\s*-\s*key:\s*([a-z][a-z0-9_]*)\s*$', p.read_text(encoding='utf-8'), re.M))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('src', type=Path)
    ap.add_argument('pack', type=Path)
    ap.add_argument('--only', help='clés séparées par des virgules')
    ap.add_argument('--dry-run', action='store_true')
    a = ap.parse_args()
    res = import_dir(a.src, a.pack, set(a.only.split(',')) if a.only else None, a.dry_run)
    print(f'{len(res)} image(s) importée(s)' + (' (essai à blanc)' if a.dry_run else ''))
    sys.exit(0)
