"""Make the campus cast in Blender. Run from the repository root:
blender -b --factory-startup --python tools/avatars.py -- [studio-dir] [--render]

One shared humanoid armature, five interchangeable weighted meshes, seven
in-place actions. The game uses the embedded GLB. The editable studio copy
has one instance of the rig per student, arranged for an optional cast photo.
"""

import math
import sys
from itertools import pairwise
from math import atan2, cos, pi, sin, sqrt
from pathlib import Path

import bpy
from mathutils import Euler, Vector

ROOT = Path(__file__).resolve().parents[1]
args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
STUDIO = Path(args[0]).resolve() if args and not args[0].startswith("--") else ROOT / "qa"
STUDIO.mkdir(parents=True, exist_ok=True)
ASSETS = ROOT / "data"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "College Circle"
scene.render.fps = 30
scene.render.film_transparent = False
scene.render.resolution_percentage = 100
scene.render.resolution_x = 2100
scene.render.resolution_y = 1140
scene.view_settings.view_transform = "Standard"
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.engine = "CYCLES"
scene.cycles.samples = 10
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 3
scene.world = bpy.data.worlds.new("Sky fill")
scene.world.use_nodes = True
bg = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs["Color"].default_value = (0.83, 0.91, 1, 1)
bg.inputs["Strength"].default_value = 0.58
scene.frame_start = 1
scene.frame_end = 90
bpy.context.preferences.filepaths.save_version = 0

# Metres. The students look toward -Y in Blender and +Z in glTF.
# Rest centres for shoulders, elbows, wrists, hips, knees and ankles.
arm = bpy.data.armatures.new("Campus skeleton")
rig = bpy.data.objects.new("Campus", arm)
scene.collection.objects.link(rig)
rig.show_in_front = True
arm.display_type = "OCTAHEDRAL"
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")


def joint(name, a, b, parent=None):
    bone = arm.edit_bones.new(name)
    bone.head, bone.tail = a, b
    if parent:
        bone.parent = arm.edit_bones[parent]


joint("Pelvis", (0, 0, 0.864), (0, 0, 1.005))
joint("Spine", (0, 0, 1.005), (0, 0, 1.245), "Pelvis")
joint("Chest", (0, 0, 1.245), (0, 0, 1.431), "Spine")
joint("Neck", (0, 0, 1.431), (0, 0, 1.517), "Chest")
joint("Head", (0, 0, 1.517), (0, 0, 1.80), "Neck")
sides = [("L", 1), ("R", -1)]
for side, s in sides:
    joint("UpperArm" + side, (0.215 * s, 0, 1.342), (0.278 * s, 0.003, 1.075), "Chest")
    joint("Forearm" + side, (0.278 * s, 0.003, 1.075), (0.286 * s, -0.029, 0.847), "UpperArm" + side)
    joint("Hand" + side, (0.286 * s, -0.029, 0.847), (0.289 * s, -0.04, 0.724), "Forearm" + side)
    joint("Thigh" + side, (0.103 * s, 0, 0.864), (0.103 * s, -0.007, 0.481), "Pelvis")
    joint("Shin" + side, (0.103 * s, -0.007, 0.481), (0.103 * s, 0, 0.101), "Thigh" + side)
    joint("Foot" + side, (0.103 * s, 0, 0.101), (0.103 * s, -0.148, 0.058), "Shin" + side)
bpy.ops.object.mode_set(mode="OBJECT")


def lin(c):
    u = [int(c[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return [(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in u] + [1.0]


def tint(a, b, t):
    return "".join(f"{round((1 - t) * int(a[k : k + 2], 16) + t * int(b[k : k + 2], 16)):02x}" for k in (0, 2, 4))


cloth = bpy.data.materials.new("Campus palette • vertex colours")
cloth.use_nodes = True
shader = next(n for n in cloth.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
shader.inputs["Roughness"].default_value = 0.83
paint = cloth.node_tree.nodes.new("ShaderNodeVertexColor")
paint.layer_name = "Fabric"
paint.location = (-420, 220)
cloth.node_tree.links.new(paint.outputs["Color"], shader.inputs["Base Color"])


# Build surfaces as ring lofts with soft bevels. Weights are authored per
# ring, so the knitted elbow and knee folds bend with the skeleton.
def begin():
    global verts, faces, colors, groups
    verts, faces, colors, groups = [], [], [], {}


def add(xyz, color, bone):
    i = len(verts)
    verts.append(tuple(xyz))
    colors.append(color)
    ws = bone if isinstance(bone, dict) else {bone: 1}
    for b, w in ws.items():
        if w > 0:
            groups.setdefault(b, {}).setdefault(w, []).append(i)
    return i


def blend(a, b, t):
    return {a: 1 - t, b: t}


def stitch(rings, close=True):
    n = len(rings[0])
    if close:
        faces.append(tuple(reversed(rings[0])))
    for a, b in pairwise(rings):
        for j in range(n):
            k = (j + 1) % n
            faces.append((a[j], a[k], b[k], b[j]))
    if close:
        faces.append(tuple(rings[-1]))


def spow(a, p):
    return math.copysign(abs(a) ** p, a)


def loft(bone, color, levels, n=12, p=1.0, turn=0.0):
    # Levels are (z,x,y,horizontal radius,depth[,bone[,colour]]).
    rings = []
    for level in levels:
        z, x, y, rx, ry = level[:5]
        b = level[5] if len(level) > 5 else bone
        c = level[6] if len(level) > 6 else color
        ring = []
        for i in range(n):
            t = (i + 0.5) * 2 * pi / n
            u = rx * spow(cos(t), p)
            v = ry * spow(sin(t), p)
            ring.append(add((x + u * cos(turn) - v * sin(turn), y + u * sin(turn) + v * cos(turn), z), c, b))
        rings.append(ring)
    stitch(rings)


def ball(bone, c, center, r, rot=(0, 0, 0), n=10, h=6):
    mat = Euler(rot).to_matrix()
    rings = []
    for j in range(h + 1):
        phi = pi * ((j + 0.13) / (h + 0.26) - 0.5)
        row = []
        for i in range(n):
            t = 2 * pi * i / n
            v = Vector((r[0] * cos(t) * cos(phi), r[1] * sin(t) * cos(phi), r[2] * sin(phi)))
            row.append(add(Vector(center) + mat @ v, c, bone))
        rings.append(row)
    stitch(rings)


def box(b, c, xyz, size, rad=0.011):
    x, y, z = xyz
    w, d, h = (q / 2 for q in size)
    a = min(rad, w * 0.6, d * 0.6, h * 0.7)
    loft(
        b,
        c,
        [(z - h, x, y, w - a, d - a), (z - h + a, x, y, w, d), (z + h - a, x, y, w, d), (z + h, x, y, w - a, d - a)],
        12,
        0.34,
    )


def cord(b, c, pts, r, n=6):
    rings = []
    for j, q in enumerate(pts):
        d = (Vector(pts[min(j + 1, len(pts) - 1)]) - Vector(pts[max(j - 1, 0)])).normalized()
        a = d.cross(Vector((0, 1, 0) if abs(d.y) < 0.93 else (1, 0, 0))).normalized()
        u = d.cross(a)
        rings.append(
            [add(Vector(q) + r * (cos(i * 2 * pi / n) * a + sin(i * 2 * pi / n) * u), c, b) for i in range(n)]
        )
    stitch(rings)


def finish(name):
    data = bpy.data.meshes.new(name + " • outfit")
    data.from_pydata(verts, [], faces)
    data.update()
    data.polygons.foreach_set("use_smooth", [True] * len(faces))
    attr = data.color_attributes.new(name="Fabric", type="BYTE_COLOR", domain="POINT")
    data.color_attributes.active_color = attr
    lut = {c: lin(c) for c in set(colors)}
    attr.data.foreach_set("color", [v for c in colors for v in lut[c]])
    data.materials.append(cloth)
    model = bpy.data.objects.new(name, data)
    scene.collection.objects.link(model)
    model.parent = rig
    for b, weights in groups.items():
        group = model.vertex_groups.new(name=b)
        for w, indices in weights.items():
            group.add(indices, w, "REPLACE")
    mod = model.modifiers.new("Deform • Campus", "ARMATURE")
    mod.object = rig
    return model


# Palette and fitted accessories for the four player presets and the guide.
CAST = [
    # Name, skin, hair, jacket, rib, undershirt, trousers, bag, pocket, shoes
    ("Kai", "efad7d", "2c2230", "2562b6", "153566", "f7efe1", "293952", "d47637", "f2af55", "efeee9"),
    ("Mina", "e8a07b", "482635", "f9e4b9", "c88e59", "934635", "38554e", "944534", "c77354", "fbf0dd"),
    ("Jules", "975439", "211a26", "9c2c4c", "571f3c", "ffe6bb", "414363", "222d43", "42648a", "fff6e5"),
    ("Robin", "f0b18d", "813b22", "198177", "125251", "e8eddb", "273249", "e5bb73", "ffe4a1", "e4ede7"),
    ("Guide", "c77d51", "39242b", "f2a42a", "a45228", "ffefd1", "274164", "146264", "47bbb1", "f9ecce"),
]
WHITE = "fff9ef"
INK = "211b2d"


def face(k, skin, hair, coat, rib):
    b = "Head"
    shade = tint(skin, "a54538", 0.45)
    line = tint(skin, "670d28", 0.76)
    # tapered jaw, cheeks, temples and brow
    loft(
        b,
        skin,
        [
            (1.466, 0, -0.033, 0.061, 0.066),
            (1.477, 0, -0.034, 0.088, 0.091),
            (1.502, 0, -0.022, 0.120, 0.119),
            (1.552, 0, -0.008, 0.149, 0.145),
            (1.621, 0, 0, 0.155, 0.153),
            (1.70, 0, 0.004, 0.154, 0.15),
            (1.758, 0, 0.012, 0.125, 0.119),
            (1.796, 0, 0.016, 0.065, 0.067),
        ],
        20,
        0.88,
    )
    for s in (-1, 1):
        ball(b, skin, (s * 0.151, -0.003, 1.559), (0.032, 0.025, 0.044))
        ball(b, shade, (s * 0.162, -0.024, 1.558), (0.013, 0.006, 0.022), n=8, h=4)
        if k in (1, 3):
            ball(b, "ffc95c", (s * 0.165, -0.024, 1.523), (0.009, 0.009, 0.012), n=8, h=4)
        # Dark eyes with warm irises, reflected light and an eyelid.
        ball(b, INK, (s * 0.065, -0.142, 1.592), (0.017, 0.009, 0.024), (0, s * 0.03, s * 0.30), n=12)
        ball(b, "794034", (s * 0.065, -0.150, 1.584), (0.010, 0.003, 0.008), (0, 0, s * 0.30), n=8, h=4)
        ball(b, "fffbee", (s * 0.065 - 0.004, -0.151, 1.601), (0.005, 0.0035, 0.0055), n=8, h=4)
        cord(
            b,
            hair,
            [
                (s * 0.038, -0.152, 1.639),
                (s * 0.065, -0.147, 1.646),
                (s * 0.087, -0.139, 1.644),
                (s * 0.099, -0.13, 1.638),
            ],
            0.0065,
        )
        ball(
            b,
            tint(skin, "df6465", 0.44),
            (s * 0.099, -0.124, 1.554),
            (0.021, 0.003, 0.008),
            (0, 0, s * 0.54),
            n=8,
            h=4,
        )
    ball(b, tint(skin, "d17051", 0.18), (0, -0.151, 1.559), (0.016, 0.015, 0.014), n=10, h=5)
    cord(
        b,
        line,
        [
            (-0.031, -0.142, 1.528),
            (-0.02, -0.145, 1.52),
            (0, -0.146, 1.517),
            (0.019, -0.145, 1.52),
            (0.033, -0.142, 1.532),
        ],
        0.0043,
    )
    if k in (2, 4):
        for s in (-1, 1):
            cord(
                b,
                INK,
                [
                    (
                        s * 0.069 + 0.051 * cos(a * pi / 9),
                        -0.16 + s * 0.014 * cos(a * pi / 9),
                        1.594 + 0.044 * sin(a * pi / 9),
                    )
                    for a in range(19)
                ],
                0.0045,
            )
            cord(b, INK, [(s * 0.12, -0.146, 1.606), (s * 0.158, -0.012, 1.597), (s * 0.157, 0.012, 1.574)], 0.004)
        cord(b, INK, [(-0.019, -0.161, 1.595), (0, -0.164, 1.602), (0.019, -0.161, 1.595)], 0.004)
    light = tint(hair, "d09069", 0.12)
    ball(b, hair, (0, 0.055, 1.66), (0.169, 0.141, 0.164), n=18, h=9)
    for s in (-1, 1):
        ball(b, hair, (s * 0.144, -0.032, 1.661), (0.028, 0.061, 0.077), (0.3, 0, 0))
    if k == 0:
        # A swept fringe with chunky, overlapping locks.
        ball(b, hair, (0, 0.001, 1.749), (0.18, 0.165, 0.115), n=16, h=7)
        for j, (x, y, z, r, tilt) in enumerate(
            [
                (-0.105, -0.109, 1.716, 0.060, -0.34),
                (-0.058, -0.126, 1.737, 0.098, 0.31),
                (0.015, -0.129, 1.747, 0.100, 0.55),
                (0.102, -0.102, 1.725, 0.093, -0.39),
            ]
        ):
            ball(b, light if j == 1 else hair, (x, y, z), (0.059, 0.052, r), (0, tilt, 0), n=12)
    if k == 1:
        ball(b, hair, (0, 0.09, 1.838), (0.108, 0.097, 0.10), n=14, h=8)
        ball(b, "dd9648", (0, 0.088, 1.789), (0.103, 0.098, 0.027))
        for s in (-1, 1):
            ball(
                b,
                light if s == 1 else hair,
                (s * 0.07, -0.075, 1.741),
                (0.109, 0.093, 0.068),
                (0.25, s * 0.38, 0),
                n=14,
            )
            ball(b, hair, (s * 0.144, -0.078, 1.611), (0.019, 0.024, 0.09), (-0.1, -s * 0.08, 0))
        ball(b, hair, (0, 0.016, 1.761), (0.168, 0.15, 0.086), n=16)
    if k == 2:
        for j in range(12):
            a = 2 * pi * j / 12
            ball(
                b,
                hair if j % 3 else light,
                (0.132 * cos(a), 0.008 + 0.123 * sin(a), 1.738 + 0.013 * sin(7 * a)),
                (0.069, 0.069, 0.074),
                n=9,
                h=5,
            )
        ball(b, hair, (0, 0.005, 1.778), (0.154, 0.144, 0.101), n=14, h=7)
        for j in range(5):
            ball(
                b,
                light if j % 2 else hair,
                ((j - 2) * 0.055, -0.084, 1.81 - 0.018 * abs(j - 2)),
                (0.066, 0.066, 0.064),
                n=9,
                h=5,
            )
    if k == 3:
        for s in (-1, 1):
            ball(b, hair, (s * 0.143, 0.063, 1.516), (0.053, 0.094, 0.172), (0, -s * 0.09, 0), n=12)
            ball(b, light, (s * 0.156, -0.044, 1.536), (0.034, 0.052, 0.133), (0.14, -s * 0.1, 0), n=10)
        ball(b, hair, (0, 0.13, 1.535), (0.179, 0.08, 0.181), n=12)
        ball(b, rib, (0, 0.005, 1.724), (0.186, 0.181, 0.135), n=18, h=7)
        ball(b, coat, (0, -0.136, 1.702), (0.181, 0.118, 0.022), (0.09, 0, 0), n=18)
        ball(b, "f3c377", (0, -0.172, 1.765), (0.025, 0.007, 0.025), n=10)
    if k == 4:
        ball(b, "157a7d", (0, 0.016, 1.749), (0.182, 0.18, 0.143), n=18, h=8)
        loft(
            b,
            "1b9999",
            [
                (1.662, 0, 0.01, 0.185, 0.182),
                (1.672, 0, 0.01, 0.194, 0.193),
                (1.73, 0, 0.01, 0.191, 0.191),
                (1.737, 0, 0.01, 0.184, 0.18),
            ],
            20,
        )
        box(b, WHITE, (0, -0.182, 1.70), (0.049, 0.008, 0.035), 0.003)
        box(b, "e58632", (0, -0.189, 1.7), (0.027, 0.006, 0.009), 0.002)


def student(k, scheme):
    name, skin, hair, coat, rib, inner, pants, bag, pocket, shoes = scheme
    begin()
    p, sp, ch = "Pelvis", "Spine", "Chest"
    cuff = tint(pants, "0b122b", 0.28)
    loft(p, pants, [(0.785, 0, 0, 0.163, 0.100), (0.83, 0, 0, 0.19, 0.124), (0.91, 0, 0, 0.176, 0.109)], 16, 0.82)
    for side, s in sides:
        thigh, shin, foot = "Thigh" + side, "Shin" + side, "Foot" + side
        x = 0.103 * s
        loft(
            shin,
            pants,
            [
                (0.144, x, 0.005, 0.066, 0.068),
                (0.193, x, 0.003, 0.073, 0.072),
                (0.271, x, 0.012, 0.079, 0.082),
                (0.39, x, 0.001, 0.08, 0.081),
                (0.443, x, -0.001, 0.082, 0.081, blend(shin, thigh, 0.15)),
                (0.478, x, -0.01, 0.088, 0.087, blend(shin, thigh, 0.5)),
                (0.512, x, -0.004, 0.086, 0.092, blend(shin, thigh, 0.87)),
                (0.564, x, 0.003, 0.087, 0.091, thigh),
                (0.693, x, 0.001, 0.094, 0.104, thigh),
                (0.813, x, 0, 0.099, 0.114, blend(thigh, p, 0.16)),
                (0.885, 0.095 * s, 0, 0.084, 0.101, blend(thigh, p, 0.69)),
            ],
            12,
            0.9,
        )
        loft(
            shin,
            cuff,
            [
                (0.128, x, 0, 0.061, 0.061),
                (0.138, x, 0, 0.069, 0.07),
                (0.177, x, 0.002, 0.075, 0.073),
                (0.183, x, 0.002, 0.072, 0.071),
            ],
        )
        loft(
            foot,
            shoes,
            [
                (0.018, x, -0.051, 0.077, 0.144),
                (0.06, x, -0.051, 0.075, 0.143),
                (0.084, x, -0.042, 0.075, 0.139),
                (0.107, x, -0.014, 0.068, 0.103),
                (0.154, x, 0.003, 0.061, 0.069),
                (0.16, x, 0.001, 0.055, 0.064),
            ],
            12,
            0.66,
        )
        loft(
            foot,
            "faf1dc",
            [
                (0.002, x, -0.051, 0.072, 0.139),
                (0.01, x, -0.051, 0.081, 0.15),
                (0.037, x, -0.051, 0.082, 0.15),
                (0.045, x, -0.051, 0.079, 0.146),
            ],
            12,
            0.62,
        )
        for j in range(3):
            box(foot, rib, (x, -0.129 + 0.022 * j, 0.101 + 0.01 * j), (0.066, 0.009, 0.007), 0.002)
        box(foot, coat, (x, 0.082, 0.077), (0.05, 0.016, 0.041), 0.003)
        cord(
            foot,
            coat,
            [(x + s * 0.069, -0.1, 0.06), (x + s * 0.074, -0.048, 0.066), (x + s * 0.069, 0.008, 0.105)],
            0.011,
        )
    # Mid-weight jacket, rib knit, shoulder seams and sleeve stripes.
    loft(
        sp,
        coat,
        [
            (0.82, 0, 0, 0.19, 0.136, p),
            (0.868, 0, 0, 0.216, 0.144, p),
            (0.935, 0, 0, 0.219, 0.141, blend(p, sp, 0.32)),
            (1.05, 0, 0, 0.20, 0.132, sp),
            (1.194, 0, 0, 0.226, 0.148, blend(sp, ch, 0.27)),
            (1.309, 0, 0, 0.249, 0.148, ch),
            (1.375, 0, 0, 0.226, 0.128, ch),
            (1.408, 0, 0, 0.164, 0.112, ch),
            (1.43, 0, 0, 0.108, 0.096, ch),
        ],
        16,
        0.82,
    )
    loft(
        p,
        rib,
        [
            (0.803, 0, 0, 0.184, 0.127),
            (0.811, 0, 0, 0.201, 0.139),
            (0.854, 0, 0, 0.206, 0.142),
            (0.864, 0, 0, 0.196, 0.137),
        ],
        16,
        0.82,
    )
    loft("Neck", skin, [(1.352, 0, 0, 0.075, 0.069), (1.506, 0, 0, 0.065, 0.063)], 12)
    loft(
        ch,
        rib,
        [
            (1.386, 0, 0, 0.138, 0.116),
            (1.424, 0, 0, 0.137, 0.118),
            (1.456, 0, 0, 0.105, 0.098),
            (1.462, 0, 0, 0.092, 0.088),
        ],
        16,
    )
    for side, s in sides:
        upper, lower, hand = "UpperArm" + side, "Forearm" + side, "Hand" + side
        sleeve = inner if k == 2 else coat
        loft(
            upper,
            sleeve,
            [
                (0.862, 0.286 * s, -0.028, 0.06, 0.063, lower),
                (0.914, 0.284 * s, -0.022, 0.074, 0.076, lower),
                (0.97, 0.287 * s, -0.014, 0.081, 0.081, lower),
                (1.037, 0.28 * s, -0.002, 0.076, 0.083, blend(lower, upper, 0.15)),
                (1.078, 0.278 * s, 0.003, 0.082, 0.088, blend(lower, upper, 0.5)),
                (1.121, 0.268 * s, 0.002, 0.081, 0.091, blend(lower, upper, 0.87)),
                (1.207, 0.253 * s, 0.001, 0.083, 0.092),
                (1.306, 0.231 * s, 0, 0.097, 0.103),
                (1.359, 0.214 * s, 0, 0.087, 0.09, blend(upper, ch, 0.28)),
                (1.395, 0.203 * s, 0, 0.04, 0.051, blend(upper, ch, 0.68)),
            ],
        )
        loft(
            lower,
            rib,
            [
                (0.826, 0.287 * s, -0.028, 0.052, 0.056),
                (0.839, 0.287 * s, -0.028, 0.059, 0.063),
                (0.894, 0.284 * s, -0.026, 0.071, 0.074),
                (0.9, 0.284 * s, -0.026, 0.068, 0.07),
            ],
        )
        if k in (0, 2, 4):
            for v in [0, 0.036]:
                x = (0.248 - v * 0.24) * s
                loft(
                    upper,
                    inner if k != 2 else coat,
                    [
                        (1.208 + v, x, 0, 0.088 + v * 0.17, 0.096 + v * 0.14),
                        (1.224 + v, x - 0.004 * s, 0, 0.092 + v * 0.17, 0.098 + v * 0.14),
                    ],
                )
        ball(hand, skin, (s * 0.287, -0.041, 0.780), (0.043, 0.052, 0.079), (0.12, 0, 0), n=10)
        ball(hand, skin, (s * 0.262, -0.078, 0.791), (0.026, 0.03, 0.044), (-0.21, s * 0.1, 0), n=8)
        # backpack straps curve around the shoulders
        cord(
            ch,
            bag,
            [
                (s * 0.139, 0.174, 1.263),
                (s * 0.154, 0.09, 1.381),
                (s * 0.157, 0.001, 1.412),
                (s * 0.163, -0.1, 1.374),
                (s * 0.159, -0.134, 1.27),
                (s * 0.17, -0.118, 1.164),
                (s * 0.199, -0.04, 1.051),
                (s * 0.195, 0.072, 1.025),
                (s * 0.14, 0.144, 1.03),
            ],
            0.022,
            8,
        )
        box(ch, INK, (s * 0.161, -0.152, 1.237), (0.044, 0.013, 0.042), 0.004)
        box(ch, pocket, (s * 0.161, -0.161, 1.237), (0.035, 0.006, 0.012), 0.002)
    if k in (0, 3):
        # hood, drawstrings, kangaroo pocket and a screen-printed T
        ball(ch, coat, (0, 0.096, 1.359), (0.202, 0.118, 0.100), n=16)
        for s in (-1, 1):
            cord(
                ch, inner, [(s * 0.069, -0.107, 1.429), (s * 0.066, -0.144, 1.364), (s * 0.083, -0.156, 1.298)], 0.005
            )
            ball(ch, inner, (s * 0.081, -0.156, 1.295), (0.007, 0.007, 0.012), n=7, h=4)
        loft(
            sp,
            tint(coat, rib, 0.22),
            [(0.899, 0, -0.116, 0.152, 0.036), (0.945, 0, -0.116, 0.144, 0.037), (1.035, 0, -0.12, 0.098, 0.033)],
            12,
            0.7,
        )
        box(ch, inner, (0, -0.15, 1.248), (0.098, 0.012, 0.026), 0.002)
        box(ch, inner, (0, -0.151, 1.208), (0.03, 0.012, 0.072), 0.002)
    else:
        cord(
            sp,
            rib,
            [
                (0, -0.137, 0.838),
                (0, -0.149, 0.923),
                (0, -0.135, 1.07),
                (0, -0.152, 1.23),
                (0, -0.15, 1.323),
                (0, -0.115, 1.416),
            ],
            0.007,
        )
        for i, y in enumerate([-0.153, -0.146, -0.151, -0.163]):
            ball(sp if i < 3 else ch, inner, (0, y, 0.927 + i * 0.104), (0.012, 0.009, 0.012), n=7, h=4)
        box(ch, rib, (0.079, -0.15, 1.236), (0.083, 0.012, 0.084), 0.005)
        box(ch, inner, (0.079, -0.157, 1.25), (0.063, 0.012, 0.02), 0.003)
        if k == 4:
            for s in (-1, 1):
                cord(
                    ch,
                    "0b6877",
                    [
                        (s * 0.089, 0, 1.437),
                        (s * 0.085, -0.109, 1.416),
                        (s * 0.036, -0.165, 1.241),
                        (0, -0.171, 1.142),
                    ],
                    0.009,
                )
            box(sp, "f9f6e6", (0, -0.168, 1.098), (0.089, 0.019, 0.12), 0.007)
            box(sp, "0e8587", (0, -0.179, 1.129), (0.076, 0.007, 0.034), 0.003)
            box(sp, "265073", (0, -0.18, 1.087), (0.048, 0.006, 0.011), 0.003)
    # Game-facing details on the back, visible in third person.
    cord(ch, bag, [(-0.06, 0.17, 1.311), (-0.041, 0.181, 1.382), (0.041, 0.181, 1.382), (0.06, 0.17, 1.311)], 0.014)
    loft(
        ch,
        bag,
        [
            (0.903, 0, 0.190, 0.133, 0.072),
            (0.935, 0, 0.187, 0.169, 0.09),
            (1.192, 0, 0.184, 0.168, 0.096),
            (1.293, 0, 0.182, 0.151, 0.084),
            (1.338, 0, 0.18, 0.11, 0.07),
            (1.344, 0, 0.18, 0.075, 0.041),
        ],
        16,
        0.60,
    )
    box(ch, pocket, (0, 0.275, 1.034), (0.298, 0.079, 0.195), 0.024)
    box(ch, bag, (0, 0.311, 1.086), (0.267, 0.013, 0.012), 0.003)
    box(ch, "f5dcaf", (-0.096, 0.322, 1.067), (0.013, 0.012, 0.041), 0.004)
    box(ch, "f9ecd4", (0, 0.28, 1.217), (0.085, 0.015, 0.069), 0.006)
    # Mountain patch and a small brass stud
    cord(ch, rib, [(0.031, 0.293, 1.204), (0, 0.293, 1.233), (-0.031, 0.293, 1.204)], 0.008)
    ball(ch, "ffb83f", (-0.023, 0.294, 1.231), (0.008, 0.006, 0.008), n=7, h=4)
    box(ch, rib, (0.158, 0.212, 1.049), (0.064, 0.102, 0.132))
    loft(
        ch,
        inner,
        [(1.077, 0.162, 0.213, 0.034, 0.041), (1.184, 0.162, 0.213, 0.032, 0.041), (1.20, 0.162, 0.213, 0.024, 0.03)],
        10,
    )
    box(ch, rib, (0.162, 0.213, 1.211), (0.05, 0.051, 0.027), 0.004)
    face(k, skin, hair, coat, rib)
    return finish(name)


models = [student(i, style) for i, style in enumerate(CAST)]


# Each step solves the two-link leg against a planted foot. During the swing
# phase the heel lifts, passes under the pelvis and reaches out for contact.
def pose(bone, angles, frame, offset=None):
    pb = rig.pose.bones[bone]
    rest = pb.bone.matrix_local.to_3x3()
    pb.rotation_mode = "QUATERNION"
    rotation = angles.to_matrix() if hasattr(angles, "to_matrix") else Euler(angles, "XYZ").to_matrix()
    q = (rest.inverted() @ rotation @ rest).to_quaternion()
    if frame > 1 and pb.rotation_quaternion.dot(q) < 0:
        q.negate()
    pb.rotation_quaternion = q
    pb.keyframe_insert(data_path="rotation_quaternion", frame=frame)
    if offset is not None:
        pb.location = rest.inverted() @ Vector(offset)
        pb.keyframe_insert(data_path="location", frame=frame)


def action(name, count):
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    rig.animation_data_create().action = act
    moving = name in ("Walk", "Run")
    run = name == "Run"
    for frame in range(1, count + 2):
        t = (frame - 1) / count
        a = t * 2 * pi
        wave = sin(pi * t) ** 0.65 if name == "Wave" else 0.0
        sway = (0.039 if moving else 0.014) * sin(a)
        height = (0.778 + 0.074 * sin(a + 0.62) ** 2 if run else 0.811 + 0.041 * sin(a) ** 2) if moving else 0.8655
        if name == "Sit":
            height = 0.557
        pose("Pelvis", (0, sway * 0.35, sway * 0.82), frame, (sway * 0.49, 0, height - 0.864))
        pose("Spine", (0.129 if run else 0.027 + 0.012 * sin(a), -sway * 0.72, -sway * 1.5), frame)
        pose("Chest", (0.01 * cos(a), 0.018 * sin(a), -0.08 * cos(a) if moving else 0.04 * sin(a)), frame)
        pose("Neck", (-0.07 if run else 0, 0, 0), frame)
        pose(
            "Head", (0.016 * sin(2 * a) - 0.024, 0.025 * sin(a), 0.042 * cos(a) if moving else 0.127 * sin(a)), frame
        )
        for side, s in sides:
            phase = (t + (0 if s == 1 else 0.5)) % 1
            contact = 0.346 if run else 0.5
            reach = 0.309 if run else 0.258
            if moving:
                if phase < contact:
                    f = phase / contact
                    along = reach * (2 * f - 1)
                    tilt = -0.105 * (1 - f) ** 4 + (0.42 if run else 0.22) * f**5
                    lift = 0.0065 + 0.166 * max(tilt, 0)
                else:
                    f = (phase - contact) / (1 - contact)
                    along = reach * cos(pi * f) + (0.14 if run else 0.033) * sin(2 * pi * f)
                    tilt = (
                        (0.42 if run else 0.22) * (1 - f)
                        - 0.105 * f
                        + (0.80 if run else 0.27) * sin(2 * pi * f) * sin(pi * f)
                    )
                    lift = 0.0065 + 0.166 * max(tilt, 0) + (0.175 if run else 0.081) * sin(pi * f) ** 2
                down = height - 0.101 - lift
                angle = atan2(along, down)
                bend = math.acos(min(0.9999, sqrt(along * along + down * down) / 0.763))
                hip = angle - bend + 0.018
                knee = 2 * bend - 0.036
                ankle = tilt - hip - knee
                swing = (0.65 if run else 0.398) * cos(phase * 2 * pi)
            else:
                hip, knee, ankle, swing = -0.048, 0.096, -0.048, 0.025 * sin(a) * s
            if name == "Sit":
                hip, knee, ankle, swing = -1.354, 1.37, -0.016, 0
            pose("Thigh" + side, (hip, -sway * 0.45, 0), frame)
            pose("Shin" + side, (knee, 0, 0), frame)
            pose("Foot" + side, (ankle, 0, -0.045 * s), frame)
            up = (swing + (0.38 if run else 0.092), -0.012 * s, 0)
            fore = (-1.12 if run else -0.225, 0, 0)
            hand = (0, 0, 0)
            if name == "Sit":
                up = (-0.43 - 0.018 * cos(a), 0.068 * s, 0)
                fore = (-1.13, 0.17 * s, 0)
                hand = (0.088, 0.023 * s, 0)
            if name == "Cheer":
                up = (-0.28, -s * (2.073 + 0.14 * cos(a * 2)), s * 0.13)
                fore = (-0.44, -s * (0.659 + 0.18 * cos(a * 2)), 0)
                hand = (0.14, 0.21 * s * sin(a * 3), 0)
            if name == "Clap":
                spread = 0.121 * (0.5 + 0.5 * cos(a * 4))
                up = Vector((s * 0.063, 0.003, -0.267)).rotation_difference(
                    Vector((s * (0.031 + spread * 0.38), -0.165, -0.216))
                )
                fore = Vector((s * 0.008, -0.032, -0.228)).rotation_difference(
                    up.inverted() @ Vector((s * (-0.142 + spread * 0.45), -0.151, 0.094))
                )
                hand = Vector((s * 0.003, -0.011, -0.123)).rotation_difference(
                    (up @ fore).inverted() @ Vector((s * (-0.093 + spread * 0.37), -0.068, 0.066))
                )
            if s < 0 and name == "Wave":
                up = (-0.28 * wave, 0.97 * wave, -0.05 * wave)
                fore = (-0.14 - 0.23 * wave, (1.95 + 0.24 * sin(a * 3)) * wave, 0.26 * wave)
                hand = (0.04 * wave, 0.26 * wave * sin(a * 3 + 0.5), 0)
            pose("UpperArm" + side, up, frame)
            pose("Forearm" + side, fore, frame)
            pose("Hand" + side, hand, frame)
    return act


walk = action("Walk", 26)
run = action("Run", 19)
wave = action("Wave", 49)
sit = action("Sit", 75)
cheer = action("Cheer", 54)
clap = action("Clap", 51)
idle = action("Idle", 90)
scene.frame_set(1)
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(
    filepath=str(ASSETS / "students.glb"),
    export_format="GLB",
    export_yup=True,
    export_skins=True,
    export_animations=True,
    export_animation_mode="ACTIONS",
    export_materials="EXPORT",
    export_vertex_color="ACTIVE",
    export_optimize_animation_size=True,
    export_frame_range=False,
)


# Make an editable, laid-out cast rather than five overlapping meshes.
def place(obj, at):
    obj.rotation_euler = (Vector(at) - obj.location).to_track_quat("-Z", "Y").to_euler()


def light(name, xyz, watts, size, color):
    source = bpy.data.lights.new(name, "AREA")
    source.energy = watts
    source.shape = "DISK"
    source.size = size
    source.color = color
    lamp = bpy.data.objects.new(name, source)
    scene.collection.objects.link(lamp)
    lamp.location = xyz
    place(lamp, (0, 0, 1.1))


light("Window", (-3, -4, 5.5), 380, 4.8, (1, 0.92, 0.825))
light("Backlight", (2.8, 2.5, 4), 460, 3.4, (0.83, 0.92, 1))
light("Bounce", (3.5, -3, 2.4), 110, 5, (0.82, 0.94, 1))
cam = bpy.data.cameras.new("Cast portrait")
camera = bpy.data.objects.new("Cast portrait", cam)
scene.collection.objects.link(camera)
camera.location = (0, -9.5, 2.07)
cam.type = "ORTHO"
cam.ortho_scale = 4.76
place(camera, (0, 0, 0.98))
scene.camera = camera
bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.005))
floor = bpy.context.object
floor.name = "Studio sweep"
paper = bpy.data.materials.new("Blue paper")
paper.use_nodes = True
next(n for n in paper.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"].default_value = lin(
    "bed3df"
)
floor.data.materials.append(paper)
for i, m in enumerate(models):
    r = rig if i == 0 else rig.copy()
    if i:
        scene.collection.objects.link(r)
        m.parent = r
        m.modifiers[0].object = r
    r.name = CAST[i][0] + " Rig"
    r.location = ((i - 2) * 0.887, abs(i - 2) * 0.116, 0)
    r.rotation_euler.z = (2 - i) * 0.13
    r.animation_data.action = wave if i == 4 else idle
    r.show_in_front = False
    r.hide_render = True
    r.hide_set(True)
scene.frame_set(23)
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        area.spaces.active.region_3d.view_perspective = "CAMERA"
        area.spaces.active.shading.color_type = "VERTEX"
        area.spaces.active.overlay.show_overlays = False
bpy.ops.wm.save_as_mainfile(filepath=str(STUDIO / "Campus-Cast.blend"), compress=True)
if "--render" in args:
    scene.render.filepath = str(STUDIO / "Campus-Cast.png")
    bpy.ops.render.render(write_still=True)
    scene.render.film_transparent = True
    floor.hide_render = True
    scene.render.resolution_x = scene.render.resolution_y = 184
    cam.ortho_scale = 0.714
    scene.frame_set(1)
    for i, m in enumerate(models):
        centre = m.parent.location.copy()
        m.parent.rotation_euler.z = 0.12
        camera.location = centre + Vector((0, -5, 1.74))
        place(camera, centre + Vector((0, 0, 1.596)))
        scene.render.filepath = str(ASSETS / (CAST[i][0] + ".png"))
        bpy.ops.render.render(write_still=True)
