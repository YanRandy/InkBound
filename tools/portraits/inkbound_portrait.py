"""
InkBound — générateur de portraits 3D (Blender + MPFB2/MakeHuman, rendu cel-shading).

Entrée : l'apparence d'un personnage (JSON, schéma `Appearance` de @inkbound/content-schema).
Sortie : un buste PNG transparent.

Usage :
  BLENDER_USER_RESOURCES=… python inkbound_portrait.py appearance.json out.png [--size 512]

Le corps vient de MPFB2 (assets CC0). Cheveux, tenue, yeux et traits du visage sont
construits ici, procéduralement : aucune ressource externe n'est nécessaire.
"""
from __future__ import annotations

import argparse
import importlib
import json
import math
import sys

import bpy  # noqa: I001 — doit précéder addon_utils
import addon_utils
import bmesh
from mathutils import Vector

MPFB = 'bl_ext.user_default.mpfb'

# ───────────────────────── Palettes ─────────────────────────
SKIN = {  # du plus clair au plus foncé
    'porcelain': (0.98, 0.86, 0.78), 'fair': (0.96, 0.80, 0.68), 'light': (0.93, 0.74, 0.60),
    'medium': (0.82, 0.60, 0.45), 'olive': (0.74, 0.56, 0.40), 'tan': (0.66, 0.46, 0.32),
    'brown': (0.50, 0.33, 0.22), 'dark': (0.34, 0.22, 0.15),
}
HAIR = {
    'black': (0.05, 0.045, 0.06), 'dark_brown': (0.18, 0.10, 0.06), 'brown': (0.36, 0.21, 0.11),
    'auburn': (0.50, 0.18, 0.09), 'red': (0.70, 0.16, 0.08), 'blonde': (0.90, 0.74, 0.42),
    'platinum': (0.92, 0.90, 0.84), 'white': (0.93, 0.93, 0.95), 'grey': (0.58, 0.58, 0.60),
    'silver': (0.78, 0.80, 0.86), 'blue': (0.18, 0.32, 0.72), 'green': (0.18, 0.52, 0.36),
    'purple': (0.40, 0.20, 0.58), 'pink': (0.92, 0.52, 0.66),
}
EYES = {
    'black': (0.08, 0.06, 0.07), 'brown': (0.40, 0.22, 0.10), 'hazel': (0.52, 0.40, 0.18),
    'amber': (0.85, 0.55, 0.12), 'green': (0.16, 0.55, 0.32), 'blue': (0.20, 0.45, 0.85),
    'grey': (0.50, 0.55, 0.60), 'red': (0.80, 0.10, 0.12), 'gold': (0.95, 0.75, 0.20),
    'purple': (0.50, 0.25, 0.75), 'silver': (0.80, 0.82, 0.88),
}
COLORS = {
    'silver': (0.78, 0.80, 0.85),
    'white': (0.94, 0.93, 0.90), 'black': (0.07, 0.07, 0.08), 'grey': (0.45, 0.46, 0.48),
    'red': (0.72, 0.12, 0.10), 'crimson': (0.55, 0.06, 0.10), 'orange': (0.90, 0.45, 0.12),
    'gold': (0.85, 0.65, 0.20), 'yellow': (0.95, 0.82, 0.30), 'green': (0.18, 0.55, 0.30),
    'jade': (0.20, 0.62, 0.50), 'teal': (0.12, 0.50, 0.55), 'blue': (0.16, 0.32, 0.70),
    'navy': (0.08, 0.12, 0.30), 'purple': (0.38, 0.18, 0.55), 'pink': (0.92, 0.55, 0.68),
    'brown': (0.38, 0.24, 0.14), 'beige': (0.85, 0.76, 0.60),
}


def srgb(c):
    """Couleur sRGB (0-1) → linéaire pour Blender."""
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (1.0,)


# ───────────────────────── Matériaux cel-shading ─────────────────────────
LIGHT_DIR = Vector((-0.45, -0.75, 0.55)).normalized()


def toon_material(name, color, *, shade=0.72, rim=0.18, gloss=0.0):
    """Émission seule : 2 tons (lumière / ombre) + liseré lumineux. Indépendant des lampes."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    dot = nt.nodes.new('ShaderNodeVectorMath')
    dot.operation = 'DOT_PRODUCT'
    dot.inputs[1].default_value = LIGHT_DIR
    nt.links.new(geo.outputs['Normal'], dot.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'CONSTANT'
    base = srgb(color)
    dark = tuple(c * shade for c in base[:3]) + (1,)
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = dark
    ramp.color_ramp.elements[1].position = 0.42
    ramp.color_ramp.elements[1].color = base
    if gloss > 0:
        e = ramp.color_ramp.elements.new(0.86)
        e.color = tuple(min(1, c * (1 + 4 * gloss) + gloss * 0.08) for c in base[:3]) + (1,)
    lum = 0.2126 * base[0] + 0.7152 * base[1] + 0.0722 * base[2]
    rim = rim * min(1.0, 0.25 + lum * 2)
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -1
    mr.inputs['From Max'].default_value = 1
    nt.links.new(dot.outputs['Value'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], ramp.inputs['Fac'])
    # Liseré : Fresnel en marches
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.35
    rr = nt.nodes.new('ShaderNodeValToRGB')
    rr.color_ramp.interpolation = 'CONSTANT'
    rr.color_ramp.elements[0].color = (0, 0, 0, 1)
    rr.color_ramp.elements[1].position = 0.78
    rr.color_ramp.elements[1].color = (rim, rim, rim, 1)
    nt.links.new(lw.outputs['Facing'], rr.inputs['Fac'])
    add = nt.nodes.new('ShaderNodeMix')
    add.data_type = 'RGBA'
    add.blend_type = 'ADD'
    add.inputs['Factor'].default_value = 1.0
    nt.links.new(ramp.outputs['Color'], add.inputs['A'])
    nt.links.new(rr.outputs['Color'], add.inputs['B'])
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(add.outputs['Result'], em.inputs['Color'])
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def flat_material(name, color):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = srgb(color)
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def eye_material(name, iris, center: Vector, radius: float):
    """Œil procédural vu de face : sclère, iris en dégradé, pupille, deux reflets."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeNewGeometry')
    sub = nt.nodes.new('ShaderNodeVectorMath')
    sub.operation = 'SUBTRACT'
    sub.inputs[1].default_value = center
    nt.links.new(tc.outputs['Position'], sub.inputs[0])
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(sub.outputs['Vector'], sep.inputs[0])
    comb = nt.nodes.new('ShaderNodeCombineXYZ')
    nt.links.new(sep.outputs['X'], comb.inputs['X'])
    mulz = nt.nodes.new('ShaderNodeMath')
    mulz.operation = 'MULTIPLY'
    mulz.inputs[1].default_value = 0.85  # iris légèrement ovale (plus haut que large)
    nt.links.new(sep.outputs['Z'], mulz.inputs[0])
    nt.links.new(mulz.outputs[0], comb.inputs['Z'])
    ln = nt.nodes.new('ShaderNodeVectorMath')
    ln.operation = 'LENGTH'
    nt.links.new(comb.outputs['Vector'], ln.inputs[0])
    div = nt.nodes.new('ShaderNodeMath')
    div.operation = 'DIVIDE'
    div.inputs[1].default_value = radius
    nt.links.new(ln.outputs['Value'], div.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    cr.interpolation = 'CONSTANT'
    ic = srgb(iris)
    cr.elements[0].position = 0.0
    cr.elements[0].color = (0.01, 0.01, 0.015, 1)
    cr.elements[1].position = 0.24
    cr.elements[1].color = tuple(c * 0.55 for c in ic[:3]) + (1,)
    for pos, k in ((0.40, 1.0), (0.58, 0.75)):
        e = cr.elements.new(pos)
        e.color = tuple(min(1, c * k) for c in ic[:3]) + (1,)
    e = cr.elements.new(0.66)
    e.color = (0.03, 0.025, 0.03, 1)
    e = cr.elements.new(0.71)
    e.color = (0.95, 0.94, 0.93, 1)
    nt.links.new(div.outputs['Value'], ramp.inputs['Fac'])
    # Reflets (petits cercles blancs en haut à gauche)
    hl_pos = nt.nodes.new('ShaderNodeVectorMath')
    hl_pos.operation = 'SUBTRACT'
    hl_pos.inputs[1].default_value = (-radius * 0.22, 0, radius * 0.25)
    nt.links.new(comb.outputs['Vector'], hl_pos.inputs[0])
    hl_len = nt.nodes.new('ShaderNodeVectorMath')
    hl_len.operation = 'LENGTH'
    nt.links.new(hl_pos.outputs['Vector'], hl_len.inputs[0])
    hl = nt.nodes.new('ShaderNodeMath')
    hl.operation = 'LESS_THAN'
    hl.inputs[1].default_value = radius * 0.16
    nt.links.new(hl_len.outputs['Value'], hl.inputs[0])
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs['B'].default_value = (1, 1, 1, 1)
    nt.links.new(hl.outputs[0], mix.inputs['Factor'])
    nt.links.new(ramp.outputs['Color'], mix.inputs['A'])
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(mix.outputs['Result'], em.inputs['Color'])
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


# ───────────────────────── Corps (MPFB2) ─────────────────────────
def macros_from_appearance(a: dict) -> dict:
    """Traits du livre → paramètres macro de MakeHuman (0..1)."""
    sex = a.get('sex', 'female')
    age = float(a.get('age', 25))
    # MakeHuman : 0 = 1 an, 0.1875 = 11, 0.5 = 25, 1 = 90 ans.
    if age <= 25:
        age_v = 0.5 * max(0.0, (age - 1)) / 24
    else:
        age_v = 0.5 + 0.5 * min(1.0, (age - 25) / 65)
    build = a.get('build', 'average')
    weight = {'slim': 0.30, 'average': 0.5, 'athletic': 0.5, 'muscular': 0.55, 'heavy': 0.85}[build]
    muscle = {'slim': 0.35, 'average': 0.5, 'athletic': 0.75, 'muscular': 0.95, 'heavy': 0.45}[build]
    height = {'short': 0.2, 'average': 0.5, 'tall': 0.8}[a.get('height', 'average')]
    origin = a.get('origin', {'asian': 1.0})
    tot = sum(origin.values()) or 1.0
    return {
        'gender': {'female': 0.0, 'male': 1.0}.get(sex, 0.5),
        'age': age_v,
        'muscle': muscle,
        'weight': weight,
        'height': height,
        'proportions': 0.6,
        'asian': origin.get('asian', 0) / tot,
        'caucasian': origin.get('caucasian', 0) / tot,
        'african': origin.get('african', 0) / tot,
    }


def build_body(a: dict):
    hs = importlib.import_module(MPFB + '.services.humanservice').HumanService
    ts = importlib.import_module(MPFB + '.services.targetservice').TargetService
    hop = importlib.import_module(MPFB + '.entities.objectproperties').HumanObjectProperties
    h = hs.create_human(mask_helpers=False)
    for k, v in macros_from_appearance(a).items():
        hop.set_value(k, v, entity_reference=h)
    ts.reapply_macro_details(h)
    # Fige les formes dans un nouveau maillage, puis sépare corps et aides.
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(h.evaluated_get(dg))
    groups = {g.index: g.name for g in h.vertex_groups}
    parts = {}
    for name in ('body', 'helper-hair', 'helper-l-eye', 'helper-r-eye', 'helper-tights', 'helper-skirt'):
        parts[name] = extract(me, h, name, groups)
    joints = {}
    for j in ('joint-head', 'joint-head-2', 'joint-l-eye', 'joint-r-eye', 'joint-neck', 'joint-jaw',
              'joint-l-clavicle', 'joint-r-clavicle', 'joint-spine-1', 'joint-spine-2'):
        idx = [i for i, v in enumerate(h.data.vertices) if any(groups[g.group] == j and g.weight > 0.5 for g in v.groups)]
        if idx:
            joints[j] = sum((me.vertices[i].co for i in idx), Vector()) / len(idx)
    bpy.data.objects.remove(h)
    return parts, joints


def extract(me, src, group, groups):
    """Nouvel objet avec les faces dont tous les sommets appartiennent au groupe."""
    gi = [k for k, v in groups.items() if v == group][0]
    keep = {i for i, v in enumerate(src.data.vertices) if any(g.group == gi and g.weight > 0.5 for g in v.groups)}
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    drop = [f for f in bm.faces if not all(v.index in keep for v in f.verts)]
    bmesh.ops.delete(bm, geom=drop, context='FACES_ONLY')
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context='VERTS')
    nm = bpy.data.meshes.new(group)
    bm.to_mesh(nm)
    bm.free()
    ob = bpy.data.objects.new(group, nm)
    bpy.context.scene.collection.objects.link(ob)
    for p in nm.polygons:
        p.use_smooth = True
    return ob


# ───────────────────────── Outils ─────────────────────────
def add_mod_subsurf(ob, levels=1):
    m = ob.modifiers.new('sub', 'SUBSURF')
    m.levels = levels
    m.render_levels = levels


def surface_point(body, x, z, push=0.0015):
    """Point de la peau vu de face (rayon le long de +Y), légèrement décollé."""
    origin = Vector((x, -1.0, z))
    ok, loc, normal, _ = body.ray_cast(origin, Vector((0, 1, 0)))
    if not ok:
        return None
    return loc + normal * push


def tube(name, points, radius, mat, taper=None, closed=False):
    """Courbe en tube (sourcils, bouche, mèches, cols)."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(points) - 1)
    for bp, p in zip(sp.bezier_points, points):
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    sp.use_cyclic_u = closed
    if taper:
        for bp, r in zip(sp.bezier_points, taper):
            bp.radius = r
    ob = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    return ob


def no_lines(ob):
    """Range l'objet dans la collection exclue des contours Freestyle."""
    col = bpy.data.collections.get('nolines')
    if col is None:
        col = bpy.data.collections.new('nolines')
        bpy.context.scene.collection.children.link(col)
    for c in list(ob.users_collection):
        c.objects.unlink(ob)
    col.objects.link(ob)
    return ob


def assign(ob, mat):
    ob.data.materials.clear()
    ob.data.materials.append(mat)


# ───────────────────────── Visage ─────────────────────────
def eye_texture(path, iris, lash, size=256, side='l'):
    """Œil d'anime dessiné avec PIL : forme en amande, cils épais, grand iris, reflets."""
    from PIL import Image, ImageDraw, ImageFilter
    W, H = size, int(size * 0.8)
    img = Image.new('RGBA', (W * 2, H * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    S = 2
    def box(cx, cy, rx, ry):
        return [(cx - rx) * S, (cy - ry) * S, (cx + rx) * S, (cy + ry) * S]
    ir = tuple(int(c * 255) for c in iris)
    dark_ir = tuple(int(c * 255 * 0.45) for c in iris)
    lc = tuple(int(c * 255) for c in lash)
    # Blanc de l'œil (amande)
    d.ellipse(box(W * 0.5, H * 0.55, W * 0.40, H * 0.30), fill=(250, 248, 246, 255))
    # Iris : grand ovale, dégradé sombre en haut
    cx, cy = W * 0.5, H * 0.54
    d.ellipse(box(cx, cy, W * 0.21, H * 0.33), fill=ir + (255,))
    d.ellipse(box(cx, cy - H * 0.08, W * 0.20, H * 0.22), fill=dark_ir + (255,))
    d.ellipse(box(cx, cy + H * 0.02, W * 0.15, H * 0.24), fill=ir + (255,))
    d.ellipse(box(cx, cy + H * 0.12, W * 0.11, H * 0.10), fill=tuple(min(255, int(c * 1.35) + 30) for c in ir) + (255,))
    d.ellipse(box(cx, cy - H * 0.02, W * 0.07, H * 0.13), fill=(15, 10, 18, 255))
    # Reflets
    d.ellipse(box(cx - W * 0.08, cy - H * 0.13, W * 0.06, H * 0.075), fill=(255, 255, 255, 255))
    d.ellipse(box(cx + W * 0.07, cy + H * 0.12, W * 0.03, H * 0.035), fill=(255, 255, 255, 235))
    # Masque en amande : on efface ce qui dépasse
    mask = Image.new('L', img.size, 0)
    md = ImageDraw.Draw(mask)
    md.ellipse(box(W * 0.5, H * 0.55, W * 0.40, H * 0.30), fill=255)
    img.putalpha(Image.composite(img.getchannel('A'), Image.new('L', img.size, 0), mask))
    # Cils du haut (trait épais incurvé, pointe vers l'extérieur) + trait du bas
    d = ImageDraw.Draw(img)
    d.arc(box(W * 0.5, H * 0.60, W * 0.43, H * 0.38), 195, 345, fill=lc + (255,), width=int(H * 0.11 * S))
    outer = 1 if side == 'l' else -1
    tip_x = W * (0.5 + outer * 0.43)
    d.polygon([((tip_x - outer * W * 0.06) * S, H * 0.38 * S), ((tip_x + outer * W * 0.06) * S, H * 0.30 * S),
               (tip_x * S, H * 0.52 * S)], fill=lc + (255,))
    d.arc(box(W * 0.5, H * 0.50, W * 0.36, H * 0.33), 30, 150, fill=lc + (170,), width=int(H * 0.03 * S))
    img = img.resize((W, H), Image.LANCZOS)
    img.save(path)


def eye_decal(name, tex_path, center, width, height, body_proxy):
    """Plan subdivisé devant l'œil, épousé sur le visage (shrinkwrap), texture avec transparence."""
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=12, y_subdivisions=10, size=1, location=center)
    ob = bpy.context.object
    ob.name = name
    ob.rotation_euler = (math.pi / 2, 0, 0)
    ob.scale = (width, height, 1)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    sw = ob.modifiers.new('sw', 'SHRINKWRAP')
    sw.target = body_proxy
    sw.wrap_method = 'PROJECT'
    sw.use_project_y = True
    sw.use_negative_direction = True
    sw.use_positive_direction = True
    sw.offset = 0.0012
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(tex_path)
    tex.extension = 'CLIP'
    em = nt.nodes.new('ShaderNodeEmission')
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(tex.outputs['Color'], em.inputs['Color'])
    nt.links.new(tex.outputs['Alpha'], mix.inputs['Fac'])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    ob.data.materials.append(m)
    return no_lines(ob)


def build_face(parts, joints, a):
    body = parts['body']
    hair_c = HAIR.get(a.get('hairColor', 'black'), HAIR['black'])
    iris = EYES.get(a.get('eyeColor', 'brown'), EYES['brown'])
    skin = SKIN.get(a.get('skinTone', 'light'), SKIN['light'])
    # Les globes oculaires prennent la couleur de la peau : ils bouchent l'orbite sous la décalcomanie.
    for side in ('l', 'r'):
        assign(parts[f'helper-{side}-eye'], toon_material(f'socket-{side}', skin, shade=0.8, rim=0.0))
    # Support du shrinkwrap : visage + globes
    proxy_objs = [body, parts['helper-l-eye'], parts['helper-r-eye']]
    dg = bpy.context.evaluated_depsgraph_get()
    pm = bpy.data.meshes.new('face-proxy')
    bm = bmesh.new()
    for o in proxy_objs:
        tmp = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        tmp.transform(o.matrix_world)
        bm.from_mesh(tmp)
        bpy.data.meshes.remove(tmp)
    bm.to_mesh(pm)
    bm.free()
    proxy = bpy.data.objects.new('face-proxy', pm)
    bpy.context.scene.collection.objects.link(proxy)
    proxy.hide_render = True
    big = {'anime': 1.0, 'semi': 0.8}.get(a.get('style', 'anime'), 1.0)
    lash = tuple(x * 0.5 for x in hair_c)
    for side in ('l', 'r'):
        c = joints[f'joint-{side}-eye']
        tex = f'/tmp/eye-{side}.png'
        eye_texture(tex, iris, lash, side=side)
        sx = 1 if side == 'l' else -1
        eye_decal(f'eye-{side}', tex, Vector((c.x + sx * 0.002, c.y - 0.05, c.z - 0.002)),
                  0.046 * big, 0.038 * big, proxy)
        # Sourcils : arc collé à la peau au-dessus de l'œil
        sx = 1 if side == 'l' else -1
        pts = []
        thick = {'thin': 0.0016, 'normal': 0.0022, 'thick': 0.0032}[a.get('brows', 'normal')]
        for t, dz in ((0.25, 0.024), (0.55, 0.030), (0.95, 0.028), (1.25, 0.021)):
            x = c.x + sx * (t - 0.35) * 0.024
            p = surface_point(body, x, c.z + dz, push=0.0012)
            if p:
                pts.append(p)
        if len(pts) >= 3:
            no_lines(tube(f'brow-{side}', pts, thick, flat_material(f'brow-{side}', tuple(x * 0.8 for x in hair_c)),
                 taper=[0.7, 1.0, 0.9, 0.5][: len(pts)]))
    # Bouche : petit trait légèrement courbe
    jaw = joints['joint-jaw']
    mz = jaw.z + 0.045
    mood = a.get('expression', 'neutral')
    curve = {'smile': -0.0028, 'neutral': -0.0008, 'stern': 0.0012, 'smirk': -0.0015}.get(mood, -0.0008)
    pts = []
    for i, x in enumerate((-0.016, -0.008, 0.0, 0.008, 0.016)):
        dz = curve * (1 - (x / 0.016) ** 2) * -1 if mood != 'smirk' else (0.0025 if x > 0.01 else 0)
        p = surface_point(body, x, mz + dz, push=0.0008)
        if p:
            pts.append(p)
    if len(pts) >= 3:
        no_lines(tube('mouth', pts, 0.0011, flat_material('mouth', (0.42, 0.18, 0.18)), taper=[0.4, 0.9, 1, 0.9, 0.4]))


# ───────────────────────── Cheveux ─────────────────────────
HAIR_CUT_Z = {'bald': None, 'buzz': 1.58, 'short': 1.50, 'medium': 1.38, 'long': 1.18, 'very_long': 0.0}


def build_hair(parts, joints, a):
    hair = parts['helper-hair']
    length = a.get('hairLength', 'medium')
    color = HAIR.get(a.get('hairColor', 'black'), HAIR['black'])
    mat = toon_material('hair', color, shade=0.62, rim=0.22, gloss=0.18)
    head = joints['joint-head']
    top = joints['joint-head-2']
    if length == 'bald':
        bpy.data.objects.remove(hair)
        return
    cut = HAIR_CUT_Z[length]
    h_scale = (top.z - head.z) / 0.143  # échelle de la tête par rapport au modèle de référence
    bm = bmesh.new()
    bm.from_mesh(hair.data)
    # Coupe : à l'arrière, on garde jusqu'à `cut` ; à l'avant, jamais sous le front (dégage le visage).
    # Sans frange : front dégagé (cheveux tirés en arrière) ; avec frange : la calotte s'arrête haut,
    # la frange dessine seule la lisière.
    if a.get('fringe', 'full') == 'none':
        front_limit = top.z - 0.030 * h_scale
    else:
        front_limit = joints['joint-l-eye'].z + 0.075 * h_scale
    drop = []
    for v in bm.verts:
        if cut is not None and v.co.z < cut + (top.z - 1.667):
            drop.append(v)
        elif v.co.y < head.y - 0.06 * h_scale and v.co.z < front_limit:
            drop.append(v)
    bmesh.ops.delete(bm, geom=list(set(drop)), context='VERTS')
    # Volume : on gonfle depuis le centre de la tête
    center = Vector((0, head.y + 0.01, head.z + 0.02))
    puff = 1.10 if a.get('style', 'anime') == 'anime' else 1.05
    for v in bm.verts:
        d = v.co - center
        v.co = center + d * puff
    bm.to_mesh(hair.data)
    bm.free()
    sol = hair.modifiers.new('sol', 'SOLIDIFY')
    sol.thickness = 0.012
    sol.offset = 1
    add_mod_subsurf(hair, 2)
    assign(hair, mat)
    # Couche de cuir chevelu sous la calotte : bouche les espaces entre les mèches.
    body = parts['body']
    bm = bmesh.new()
    bm.from_mesh(body.data)
    limit = front_limit if a.get('fringe', 'full') != 'none' else top.z - 0.03 * h_scale
    drop = [v for v in bm.verts if v.co.z < limit - 0.01 and not (v.co.y > head.y + 0.02 and v.co.z > (cut or 0) + 0.25)]
    drop += [v for v in bm.verts if v.co.z < head.z - 0.02]
    bmesh.ops.delete(bm, geom=list(set(drop)), context='VERTS')
    for v in bm.verts:
        v.co += v.normal * 0.006
    scalp_me = bpy.data.meshes.new('scalp')
    bm.to_mesh(scalp_me)
    bm.free()
    scalp = bpy.data.objects.new('scalp', scalp_me)
    bpy.context.scene.collection.objects.link(scalp)
    for poly in scalp_me.polygons:
        poly.use_smooth = True
    assign(scalp, mat)
    no_lines(scalp)
    # Frange : nappe épousant le front, bord inférieur en dents de scie (mèches d'anime)
    fringe = a.get('fringe', 'full')
    if fringe != 'none':
        build_bangs(parts, joints, hair, mat, fringe, h_scale)
    # Coiffures particulières
    style = a.get('hairStyle', 'loose')
    back = Vector((0, head.y + 0.085 * h_scale, top.z - 0.035))
    if style in ('bun', 'topknot'):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.038 * h_scale, location=(0, head.y + 0.03, top.z + 0.02))
        bun = bpy.context.object
        bun.scale.z = 0.8
        assign(bun, mat)
        if style == 'topknot':  # couronne de jade (guan)
            bpy.ops.mesh.primitive_cylinder_add(radius=0.026 * h_scale, depth=0.03, location=(0, head.y + 0.03, top.z + 0.055))
            assign(bpy.context.object, toon_material('guan', COLORS['jade'], gloss=0.25))
            tube('pin', [Vector((-0.06, head.y + 0.03, top.z + 0.055)), Vector((0.06, head.y + 0.03, top.z + 0.055))],
                 0.003, toon_material('pin', COLORS['gold'], gloss=0.3))
    elif style == 'twin_buns':
        for sx in (1, -1):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.034 * h_scale, location=(sx * 0.07, head.y + 0.03, top.z - 0.02))
            assign(bpy.context.object, mat)
    elif style == 'ponytail':
        pts = [back, back + Vector((0, 0.05, -0.05)), back + Vector((0, 0.07, -0.20)), back + Vector((0, 0.05, -0.36))]
        tube('ponytail', pts, 0.03, mat, taper=[0.6, 1.0, 0.8, 0.1])
        tube('band', [back + Vector((-0.02, 0.01, 0)), back + Vector((0, 0.02, 0.0)), back + Vector((0.02, 0.01, 0))],
             0.008, toon_material('band', COLORS.get(a.get('accentColor', 'red'), COLORS['red'])))
    elif style == 'spiky':
        for i in range(7):
            ang = -0.9 + i * 0.3
            base = Vector((math.sin(ang) * 0.07, head.y + 0.02 - math.cos(ang) * 0.03, top.z - 0.02))
            tip = base + Vector((math.sin(ang) * 0.06, 0.05, 0.05 + (i % 2) * 0.02))
            tube(f'spike-{i}', [base, (base + tip) / 2, tip], 0.022, mat, taper=[1, 0.6, 0.02])


def build_bangs(parts, joints, hair, mat, fringe, h_scale):
    eye = joints['joint-l-eye']
    top = joints['joint-head-2']
    dg = bpy.context.evaluated_depsgraph_get()
    # Support : visage + calotte de cheveux
    pm = bpy.data.meshes.new('bang-proxy')
    bm = bmesh.new()
    for o in (parts['body'], hair):
        tmp = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        tmp.transform(o.matrix_world)
        bm.from_mesh(tmp)
        bpy.data.meshes.remove(tmp)
    bm.to_mesh(pm)
    bm.free()
    proxy = bpy.data.objects.new('bang-proxy', pm)
    bpy.context.scene.collection.objects.link(proxy)
    proxy.hide_render = True
    bpy.context.view_layer.update()
    half_w = 0.080 * h_scale
    z_top = top.z - 0.022
    z_low = eye.z + 0.022 * h_scale
    strands = 7
    cols, rows = strands * 6, 14
    bm = bmesh.new()
    grid = []
    for r in range(rows + 1):
        row = []
        v = r / rows
        for c in range(cols + 1):
            u = c / cols
            x = -half_w + 2 * half_w * u
            # Chaque mèche finit en pointe ; une sur deux est plus courte.
            k = u * strands
            frac = k - math.floor(k)
            tip = 1 - abs(frac - 0.5) * 2
            longer = 1.0 if int(k) % 2 == 0 else 0.72
            if fringe == 'parted':
                part = abs(u - 0.5) * 2  # raie au centre : le front se dégage
                longer *= 0.35 + 0.65 * part ** 0.6
            elif fringe == 'side':
                longer *= 0.45 + 0.55 * u
            z_bottom = z_top - (z_top - z_low) * (0.55 + 0.45 * tip) * longer
            z = z_top + (z_bottom - z_top) * v
            # Projection sur la tête (visage + calotte), vue de face ; les points qui ratent sont écartés.
            ok, loc, nrm, _ = proxy.ray_cast(Vector((x, -1.0, z)), Vector((0, 1, 0)))
            row.append(bm.verts.new(loc + nrm * 0.0045) if ok else None)
        grid.append(row)
    for r in range(rows):
        for c in range(cols):
            q = (grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c])
            if all(q):
                bm.faces.new(q)
    for vtx in [v for v in bm.verts if not v.link_faces]:
        bm.verts.remove(vtx)
    me = bpy.data.meshes.new('bangs')
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new('bangs', me)
    bpy.context.scene.collection.objects.link(ob)
    for poly in me.polygons:
        poly.use_smooth = True
    sol = ob.modifiers.new('sol', 'SOLIDIFY')
    sol.thickness = 0.004
    sol.offset = 1
    assign(ob, mat)
    return ob


def build_facial_hair(parts, joints, a):
    kind = a.get('facialHair', 'none')
    if kind == 'none':
        return
    body = parts['body']
    color = HAIR.get(a.get('hairColor', 'black'), HAIR['black'])
    mat = toon_material('beard', color, shade=0.62, rim=0.2, gloss=0.1)
    jaw = joints['joint-jaw']
    mz = jaw.z + 0.045
    if kind in ('mustache', 'goatee', 'beard', 'long_beard'):
        for sx in (1, -1):
            pts = [p for p in (surface_point(body, sx * dx, mz + dz, 0.003)
                               for dx, dz in ((0.002, 0.012), (0.014, 0.008), (0.026, -0.004))) if p]
            if len(pts) == 3:
                tube(f'mustache-{sx}', pts, 0.0045, mat, taper=[0.6, 1.0, 0.15])
    if kind in ('goatee', 'beard', 'long_beard'):
        chin = surface_point(body, 0, jaw.z - 0.012, 0.004) or Vector((0, jaw.y - 0.01, jaw.z - 0.012))
        length = {'goatee': 0.05, 'beard': 0.08, 'long_beard': 0.20}[kind]
        width = {'goatee': 0.012, 'beard': 0.03, 'long_beard': 0.026}[kind]
        pts = [chin + Vector((0, 0.004, 0.022)), chin, chin + Vector((0, -0.012, -length * 0.5)),
               chin + Vector((0, -0.006, -length))]
        tube('beard', pts, width, mat, taper=[0.6, 1.0, 0.75, 0.02])
        if kind == 'beard':
            for sx in (1, -1):
                side = [p for p in (surface_point(body, sx * dx, jaw.z + dz, 0.004)
                                    for dx, dz in ((0.055, 0.05), (0.045, 0.01), (0.022, -0.012))) if p]
                if len(side) == 3:
                    tube(f'jawbeard-{sx}', side, 0.012, mat, taper=[0.5, 1.0, 0.8])


# ───────────────────────── Tenue ─────────────────────────
def build_outfit(parts, joints, a):
    body = parts['body']
    tights = parts['helper-tights']
    outfit = a.get('outfit', {})
    kind = outfit.get('kind', 'robe')
    main = COLORS.get(outfit.get('color', 'jade'), COLORS['jade'])
    trim = COLORS.get(outfit.get('trim', 'gold'), COLORS['gold'])
    neck = joints['joint-neck']
    # Haut du vêtement : les aides « collant » entre la taille et le cou, gonflées.
    bm = bmesh.new()
    bm.from_mesh(tights.data)
    top_z = neck.z + (0.005 if kind in ('robe', 'hanfu', 'noble') else -0.03)
    drop = [v for v in bm.verts if v.co.z > top_z or v.co.z < joints['joint-spine-1'].z - 0.25]
    bmesh.ops.delete(bm, geom=drop, context='VERTS')
    for v in bm.verts:
        v.co += v.normal * (0.008 if kind != 'armor' else 0.014)
    bm.to_mesh(tights.data)
    bm.free()
    add_mod_subsurf(tights, 1)
    gloss = 0.25 if kind in ('armor', 'noble') else 0.08
    assign(tights, toon_material('cloth', main, shade=0.66, gloss=gloss))
    trim_mat = toon_material('trim', trim, gloss=0.3)
    chest_y = min(v.co.y for v in tights.data.vertices if abs(v.co.x) < 0.02) - 0.004
    if kind in ('robe', 'hanfu', 'noble'):
        # Col croisé (gauche sur droite), avec sous-col blanc
        inner = toon_material('undercollar', COLORS['white'], shade=0.85)
        def sp(x, z, push=0.007):
            return surface_point(tights, x, z, push=push) or Vector((x, chest_y, z))
        # Pan droit (dessous) : du cou jusqu'au centre
        tube('collar-under', [sp(-0.045, top_z - 0.012), sp(-0.02, top_z - 0.05), sp(0.0, top_z - 0.085)], 0.0075, trim_mat)
        # Sous-col blanc qui dépasse
        tube('collar-white', [sp(0.034, top_z - 0.006, 0.006), sp(0.0, top_z - 0.06, 0.006), sp(-0.06, top_z - 0.15, 0.006)],
             0.006, inner)
        # Pan gauche (dessus) : du cou jusque sous le bras opposé
        tube('collar-over', [sp(0.045, top_z - 0.012, 0.009), sp(0.01, top_z - 0.07, 0.009), sp(-0.07, top_z - 0.17, 0.009),
                             sp(-0.11, top_z - 0.20, 0.009)], 0.0085, trim_mat)
        # Ceinture
        waist = neck.z - 0.40
        ring = []
        for i in range(16):
            ang = i / 16 * math.tau
            x, y = math.sin(ang) * 0.17, math.cos(ang) * 0.12
            ring.append(Vector((x, y - 0.02, waist)))
        tube('sash', ring, 0.02, toon_material('sash', COLORS.get(outfit.get('sash', 'red'), COLORS['red'])), closed=True)
    elif kind == 'armor':
        for sx in (1, -1):
            c = joints['joint-l-clavicle' if sx > 0 else 'joint-r-clavicle']
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.075, location=(sx * 0.19, c.y + 0.01, c.z - 0.01))
            pad = bpy.context.object
            pad.scale = (1.0, 1.0, 0.55)
            assign(pad, toon_material('pad', trim, gloss=0.35))
    elif kind == 'modern':
        ring = []
        for i in range(14):
            ang = i / 14 * math.tau
            ring.append(Vector((math.sin(ang) * 0.055, neck.y + math.cos(ang) * 0.05 - 0.005, top_z - 0.005)))
        tube('neckline', ring, 0.006, trim_mat, closed=True)
    # Accessoires
    acc = set(a.get('accessories', []))
    eye_l, eye_r = joints['joint-l-eye'], joints['joint-r-eye']
    if 'eyepatch' in acc:
        bpy.ops.mesh.primitive_cylinder_add(radius=0.02, depth=0.006, location=(eye_r.x, eye_r.y - 0.02, eye_r.z),
                                            rotation=(math.pi / 2, 0, 0))
        assign(bpy.context.object, toon_material('patch', COLORS['black']))
    if 'scar' in acc:
        pts = [p for p in (surface_point(body, eye_l.x + dx, eye_l.z + dz, 0.0012)
                           for dx, dz in ((-0.006, 0.03), (0.0, 0.0), (0.006, -0.03))) if p]
        if len(pts) == 3:
            no_lines(tube('scar', pts, 0.0012, flat_material('scar', (0.55, 0.25, 0.25))))
    if 'earrings' in acc:
        for sx in (1, -1):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.006, location=(sx * 0.074, joints['joint-head'].y + 0.0, eye_l.z - 0.05))
            assign(bpy.context.object, toon_material('earring', trim, gloss=0.4))
    if 'hairpin' in acc:
        top = joints['joint-head-2']
        tube('hairpin', [Vector((0.05, top.y, top.z - 0.02)), Vector((0.09, top.y + 0.02, top.z - 0.04))], 0.003,
             toon_material('hairpin', trim, gloss=0.4))
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.01, location=(0.05, top.y - 0.005, top.z - 0.018))
        assign(bpy.context.object, toon_material('flower', COLORS.get(a.get('accentColor', 'pink'), COLORS['pink'])))


# ───────────────────────── Rendu ─────────────────────────
def setup_render(joints, size, out):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 24
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0
    sc.render.film_transparent = True
    sc.render.resolution_x = size
    sc.render.resolution_y = int(size * 1.25)
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    sc.render.filepath = out
    # Contours Freestyle (traits d'encre)
    sc.render.use_freestyle = True
    sc.render.line_thickness_mode = 'RELATIVE'
    vl = sc.view_layers[0]
    vl.use_freestyle = True
    fs = vl.freestyle_settings
    ls = fs.linesets[0] if fs.linesets else fs.linesets.new('lines')
    ls.select_by_visibility = True
    ls.select_silhouette = ls.select_border = True
    ls.select_crease = False
    if bpy.data.collections.get('nolines'):
        ls.select_by_collection = True
        ls.collection = bpy.data.collections['nolines']
        ls.collection_negation = 'EXCLUSIVE'
    if ls.linestyle is None:
        ls.linestyle = bpy.data.linestyles.new('ink')
    ls.linestyle.color = (0.10, 0.06, 0.08)
    ls.linestyle.thickness = 1.25 * size / 512
    # Caméra : buste, légèrement de trois quarts
    head = joints['joint-head']
    cam_data = bpy.data.cameras.new('cam')
    cam_data.lens = 85
    cam = bpy.data.objects.new('cam', cam_data)
    sc.collection.objects.link(cam)
    eye = joints['joint-l-eye']
    target = Vector((0, head.y - 0.02, eye.z - 0.13))
    cam.location = target + Vector((-0.30, -1.30, 0.06))
    d = target - cam.location
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    bpy.ops.render.render(write_still=True)


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument('appearance')
    ap.add_argument('out')
    ap.add_argument('--size', type=int, default=512)
    args = ap.parse_args(argv)
    a = json.load(open(args.appearance, encoding='utf-8'))
    addon_utils.enable(MPFB, default_set=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    addon_utils.enable(MPFB, default_set=True)
    parts, joints = build_body(a)
    skin = SKIN.get(a.get('skinTone', 'light'), SKIN['light'])
    assign(parts['body'], toon_material('skin', skin, shade=0.80, rim=0.12))
    add_mod_subsurf(parts['body'], 1)
    bpy.data.objects.remove(parts['helper-skirt'])
    build_face(parts, joints, a)
    build_hair(parts, joints, a)
    build_facial_hair(parts, joints, a)
    build_outfit(parts, joints, a)
    setup_render(joints, args.size, args.out)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
