"""
Rend les portraits d'un content pack (personnages humains avec `appearance`)
et les variantes du protagoniste (Vie libre), en WebP.

  python tools/portraits/render_pack.py content/demo-bamboo-village
  python tools/portraits/render_pack.py --protagonists

Prérequis : voir tools/portraits/README.md (Blender en module Python + extension MPFB2).
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import yaml
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
RENDER = HERE / 'inkbound_portrait.py'

# Protagoniste de la Vie libre : 4 variantes × 4 âges (enfant, ado, adulte, aîné).
PROTAGONIST_AGES = (7, 15, 30, 66)
PROTAGONISTS = {
    'f1': {'sex': 'female', 'build': 'slim', 'origin': {'asian': 1}, 'skinTone': 'fair', 'hairColor': 'black',
           'hairLength': 'long', 'hairStyle': 'bun', 'fringe': 'full', 'eyeColor': 'brown', 'expression': 'smile',
           'outfit': {'kind': 'hanfu', 'color': 'pink', 'trim': 'white', 'sash': 'jade'}, 'accessories': ['hairpin'],
           'accentColor': 'jade'},
    'f2': {'sex': 'female', 'build': 'athletic', 'origin': {'asian': 1}, 'skinTone': 'medium', 'hairColor': 'dark_brown',
           'hairLength': 'medium', 'hairStyle': 'ponytail', 'fringe': 'side', 'eyeColor': 'amber', 'expression': 'smirk',
           'outfit': {'kind': 'hanfu', 'color': 'teal', 'trim': 'gold', 'sash': 'navy'}, 'accentColor': 'red'},
    'm1': {'sex': 'male', 'build': 'average', 'origin': {'asian': 1}, 'skinTone': 'light', 'hairColor': 'black',
           'hairLength': 'short', 'hairStyle': 'topknot', 'fringe': 'parted', 'eyeColor': 'black', 'expression': 'neutral',
           'outfit': {'kind': 'hanfu', 'color': 'navy', 'trim': 'white', 'sash': 'gold'}},
    'm2': {'sex': 'male', 'build': 'athletic', 'origin': {'asian': 1}, 'skinTone': 'tan', 'hairColor': 'dark_brown',
           'hairLength': 'short', 'hairStyle': 'spiky', 'fringe': 'full', 'eyeColor': 'hazel', 'expression': 'smile',
           'outfit': {'kind': 'hanfu', 'color': 'orange', 'trim': 'brown', 'sash': 'brown'}},
}


def aged(base: dict, age: int) -> dict:
    a = dict(base, age=age)
    if age >= 60:
        a['hairColor'] = 'grey' if base['sex'] == 'female' else 'white'
        if base['sex'] == 'male':
            a['facialHair'] = 'beard'
        a['fringe'] = 'none' if base['sex'] == 'male' else 'parted'
    if age <= 8:
        a['build'] = 'average'
        a['accessories'] = []
    return a


def render(appearance: dict, out: Path, size: int) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        js = Path(tmp) / 'a.json'
        png = Path(tmp) / 'a.png'
        js.write_text(json.dumps(appearance), encoding='utf-8')
        r = subprocess.run([sys.executable, str(RENDER), str(js), str(png), '--size', str(size)],
                           capture_output=True, text=True, env=os.environ)
        if r.returncode != 0 or not png.exists():
            raise RuntimeError(f'échec du rendu pour {out.name} :\n{r.stderr[-2000:]}')
        Image.open(png).save(out, 'WEBP', quality=86, method=6)
    print(f'  ✓ {out.relative_to(ROOT)} ({out.stat().st_size // 1024} Ko)')


def render_pack(pack_dir: Path, size: int) -> None:
    data = yaml.safe_load((pack_dir / 'characters.yaml').read_text(encoding='utf-8'))
    for ch in data['characters']:
        a = ch.get('appearance')
        if not a or a.get('kind', 'human') != 'human':
            print(f'  · {ch["key"]} : pas de portrait humain')
            continue
        render(a, pack_dir / 'art' / 'characters' / f'{ch["key"]}.webp', size)


def render_stages(pack_dir: Path, key: str, stages: str, size: int) -> None:
    """Étapes d'évolution d'un personnage : `lv1:17,lv2:20` → <clé>@lv1.webp (17 ans), <clé>@lv2.webp (20 ans)."""
    data = yaml.safe_load((pack_dir / 'characters.yaml').read_text(encoding='utf-8'))
    ch = next(c for c in data['characters'] if c['key'] == key)
    for part in stages.split(','):
        stage, age = part.split(':')
        render(aged(ch['appearance'], int(age)), pack_dir / 'art' / 'characters' / f'{key}@{stage}.webp', size)


def render_protagonists(size: int) -> None:
    dest = ROOT / 'apps' / 'game' / 'src' / 'assets' / 'art' / 'protagonist'
    for key, base in PROTAGONISTS.items():
        for age in PROTAGONIST_AGES:
            render(aged(base, age), dest / f'{key}-{age}.webp', size)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('pack', nargs='?')
    ap.add_argument('--protagonists', action='store_true')
    ap.add_argument('--size', type=int, default=384)
    ap.add_argument('--character', help='clé du personnage (avec --stages)')
    ap.add_argument('--stages', help='étapes d’évolution, ex. lv1:17,lv2:20,lv3:24')
    args = ap.parse_args()
    if args.pack and args.stages:
        render_stages(ROOT / args.pack, args.character, args.stages, args.size)
    elif args.pack:
        render_pack(ROOT / args.pack, args.size)
    if args.protagonists:
        render_protagonists(args.size)
