"""Build an original teaching theatre for the campus walk in Blender 5.2.
Run from the repo with blender -b --factory-startup --python tools/theatre.py -- [studio-dir] [--render].
Coordinates are metres, +Y leads toward the teaching wall (-Z after glTF export).
This visualisation is a game set, not an as-built drawing of a U of T room.
"""

import random
import sys
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Euler, Vector

root = Path(__file__).resolve().parents[1]
args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
studio = Path(args[0]).resolve() if args and not args[0].startswith("--") else root / "qa"
studio.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.name = "LM 162 | Teaching theatre · interpretive model"
scene.render.engine = "CYCLES"
scene.cycles.samples = 14
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = True
scene.render.resolution_x = 1800
scene.render.resolution_y = 1100
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.view_settings.view_transform = "AgX"
scene.world = bpy.data.worlds.new("Daylight")
scene.world.use_nodes = True
bg = next(node for node in scene.world.node_tree.nodes if node.type == "BACKGROUND")
bg.inputs["Color"].default_value = (0.78, 0.87, 1, 1)
bg.inputs["Strength"].default_value = 0.35


def linear(s):
    rgb = [int(s[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(u / 12.92 if u <= 0.04045 else ((u + 0.055) / 1.055) ** 2.4 for u in rgb) + (1.0,)


def material(label, emission=0, colour=None):
    m = bpy.data.materials.new(label)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    shader = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Roughness"].default_value = 0.76
    if colour:
        shader.inputs["Base Color"].default_value = linear(colour)
        tone = linear(colour)
    else:
        vertex = nodes.new("ShaderNodeVertexColor")
        vertex.layer_name = "Swatches"
        vertex.location = (-420, 200)
        m.node_tree.links.new(vertex.outputs["Color"], shader.inputs["Base Color"])
        tone = (1.0, 0.90, 0.72, 1.0)
    if emission:
        shader.inputs["Emission Color"].default_value = tone
        shader.inputs["Emission Strength"].default_value = emission
    return m


paint = material("Architectural swatches")
fabric = material("Woven seats")
fixtures = material("Opal lights", 2.5)
birch = "ce9562"
oak = "af754b"
blond = "dfa879"
warm = "efe6d8"
plaster = "e5ddce"
soffit = "f0ebdf"
iron = "243342"
silver = "a0aaa9"
rail = "485660"
chair = "295d76"
chalk = "153c40"
black = "0e1d29"
rng = random.Random(162)


def mult(c, t):
    return "".join(f"{max(0, min(255, int(int(c[i : i + 2], 16) * t))):02x}" for i in (0, 2, 4))


class Batch:
    def __init__(self, name, mat=paint):
        self.name = name
        self.mat = mat
        self.verts = []
        self.faces = []
        self.colours = []

    def box(self, c, x, y, z, w, d, h, rotation=None, bevel=0):
        # Horizontal chamfers are part of the mesh. The linked seat mesh can
        # therefore carry rounded corners at every row without bloated exports.
        start = len(self.verts)
        X, Y, Z = w * 0.5, d * 0.5, h * 0.5
        r = min(bevel, 0.93 * X, 0.93 * Y)
        xy = (
            [(-X, -Y), (X, -Y), (X, Y), (-X, Y)]
            if r == 0
            else [
                (-X + r, -Y),
                (X - r, -Y),
                (X, -Y + r),
                (X, Y - r),
                (X - r, Y),
                (-X + r, Y),
                (-X, Y - r),
                (-X, -Y + r),
            ]
        )
        R = Euler(rotation).to_matrix() if rotation else None
        n = len(xy)
        for sign in [-1, 1]:
            for u, v in xy:
                p = Vector((u, v, sign * Z))
                if R:
                    p = R @ p
                self.verts.append((p.x + x, p.y + y, p.z + z))
                self.colours.append(mult(c, 0.93) if sign < 0 else c)
        self.faces.append(tuple(start + i for i in range(n - 1, -1, -1)))
        self.faces.append(tuple(start + n + i for i in range(n)))
        for j in range(n):
            k = (j + 1) % n
            self.faces.append((start + j, start + k, start + k + n, start + j + n))

    def pipe(self, c, a, b, r=0.022, n=8):
        A = Vector(a)
        B = Vector(b)
        axis = (B - A).normalized()
        v = axis.orthogonal().normalized()
        u = axis.cross(v)
        start = len(self.verts)
        for centre in [A, B]:
            for i in range(n):
                t = i * 2 * pi / n
                self.verts.append(tuple(centre + r * (cos(t) * v + sin(t) * u)))
                self.colours.append(c)
        for j in range(n):
            k = (j + 1) % n
            self.faces.append((start + j, start + k, start + k + n, start + j + n))
        self.faces.extend([tuple(start + i for i in range(n - 1, -1, -1)), tuple(start + n + i for i in range(n))])

    def make(self):
        data = bpy.data.meshes.new(self.name)
        data.from_pydata(self.verts, [], self.faces)
        data.update()
        a = data.color_attributes.new(name="Swatches", type="BYTE_COLOR", domain="POINT")
        data.color_attributes.active_color = a
        lut = {c: linear(c) for c in set(self.colours)}
        a.data.foreach_set("color", [channel for c in self.colours for channel in lut[c]])
        data.materials.append(self.mat)
        obj = bpy.data.objects.new(self.name, data)
        scene.collection.objects.link(obj)
        return obj


# Each of the ninety-six seat/desk assemblies is a linked asset.
seat = Batch("Seat frame")
pad = Batch("Seat textile", fabric)
seat.box(iron, 0, 0, 0.026, 0.25, 0.32, 0.046, bevel=0.042)
seat.box(rail, 0, 0, 0.23, 0.105, 0.138, 0.415, bevel=0.02)
seat.box("1e3445", 0, 0.042, 0.408, 0.50, 0.413, 0.072, bevel=0.055)
seat.box("193043", 0, -0.161, 0.715, 0.516, 0.073, 0.558, (0.113, 0, 0), 0.03)
pad.box("357189", 0, 0.04, 0.459, 0.496, 0.424, 0.093, bevel=0.068)
pad.box(chair, 0, -0.154, 0.73, 0.494, 0.116, 0.52, (0.113, 0, 0), 0.043)
pad.box("4585a0", 0, -0.181, 0.995, 0.469, 0.095, 0.045, (0.113, 0, 0), 0.022)
seat.box("163347", 0, -0.22, 0.792, 0.40, 0.013, 0.064, (0.113, 0, 0))
seat.box(silver, 0.165, -0.225, 0.802, 0.063, 0.009, 0.024, (0.113, 0, 0))
for s in [-1, 1]:
    seat.box(iron, s * 0.272, 0.021, 0.509, 0.038, 0.1, 0.246)
    seat.box(iron, s * 0.274, 0.058, 0.644, 0.06, 0.344, 0.044, bevel=0.023)
    seat.box(oak, s * 0.274, 0.062, 0.672, 0.06, 0.327, 0.015, bevel=0.015)
frame = seat.make()
cloth = pad.make()
steps = Batch("Aisles and platforms")
desks = Batch("Maple writing ledges")
walls = Batch("Auditorium shell")
wood = Batch("Oak acoustic baffles")
glow = Batch("Luminous strips", fixtures)
av = Batch("Lectern and projectors")
mirror = Batch("Teaching wall")
# Walking surfaces align to the collision profile in teaching.js.
steps.box("455769", 0, 2.15, -0.097, 14, 4.3, 0.194)
for k in range(8):
    y = 4.30 + 0.94 * k
    z = -0.155 * (k + 1)
    steps.box("435668" if k % 2 == 0 else "415567", 0, y + 0.47, z - 0.13, 14, 0.94, 0.26)
    for x, width in [(0, 2.51), (-6.22, 1.53), (6.22, 1.53)]:
        steps.box("c5ab84", x, y - 0.024, z + 0.156, width, 0.048, 0.009)
        steps.box("283b4c", x, y + 0.004, z + 0.077, width, 0.02, 0.138)
    for s in [-1, 1]:
        for col in range(6):
            x = s * (1.66 + col * 0.675)
            for original, label in [(frame, "Frame"), (cloth, "Textile")]:
                if (s, col, k) == (-1, 0, 0):
                    obj = original
                else:
                    obj = original.copy()
                    scene.collection.objects.link(obj)
                obj.name = f"{label} {k + 1:02d} {'L' if s < 0 else 'R'}{col + 1}"
                obj.location = (x, y + 0.238, z)
        desks.box("754c34", s * 3.343, y + 0.758, z + 0.699, 4.06, 0.336, 0.076, bevel=0.03)
        desks.box(blond, s * 3.343, y + 0.758, z + 0.736, 4.085, 0.349, 0.044, bevel=0.036)
        desks.box("935632", s * 3.343, y + 0.918, z + 0.52, 3.99, 0.035, 0.33)
        for u in [1.42, 3.34, 5.25]:
            desks.box(iron, s * u, y + 0.78, z + 0.35, 0.07, 0.137, 0.7)
            desks.box(rail, s * u, y + 0.78, z + 0.026, 0.105, 0.242, 0.052)
        for j in range(3):
            desks.box(rail, s * (1.95 + j * 1.37), y + 0.825, z + 0.763, 0.174, 0.075, 0.011, bevel=0.014)
        for u in [1.37, 5.35]:
            glow.box("ffecd0", s * u, y + 0.75, z + 0.152, 0.042, 0.087, 0.025)
steps.box("c39164", 0, 14.16, -1.343, 14, 4.68, 0.206)
for j in range(14):
    steps.box("875e47", 0, 11.86 + j * 0.34, -1.238, 14, 0.012, 0.004)
for s in [-1, 1]:
    steps.box("273b4a", s * 3.34, 4.276, 0.165, 4.12, 0.07, 0.33)
    steps.box(oak, s * 3.34, 4.263, 0.34, 4.16, 0.11, 0.063, bevel=0.018)
    for k in range(4):
        steps.box(birch, s * (1.78 + k * 1.04), 4.231, 0.17, 0.98, 0.019, 0.274)
    # Staggered acoustic panels with a warm timber base and narrow shadow joints.
    walls.box(iron, s * 7.055, 8.25, 1.68, 0.134, 16.51, 6.2)
    for k in range(11):
        y = 0.746 + k * 1.5
        base = -0.155 * max(0, min(8, int((y - 4.3) / 0.94) + 1))
        wood.box(mult(oak, 0.95 + 0.09 * rng.random()), s * 6.956, y, base - 0.12, 0.107, 1.479, 1.95)
        wood.box(blond, s * 6.93, y, base + 0.885, 0.137, 1.49, 0.074)
        high = base + 0.952
        walls.box(
            mult(plaster, 0.93 + 0.07 * rng.random()), s * 6.962, y, (high + 3.67) / 2, 0.105, 1.459, 3.67 - high
        )
        if k % 3 == 1:
            for q in range(3):
                wood.box("bd8f67", s * 6.865, y - 0.20 + q * 0.20, (high + 3.66) / 2, 0.115, 0.054, 3.66 - high)
        walls.box("d8cfbb", s * 6.969, y, 4.16, 0.108, 1.468, 0.89)
    wood.box(birch, s * 6.845, 8.25, 3.738, 0.21, 16.5, 0.102)
    glow.box("fff7db", s * 6.742, 8.25, 3.781, 0.033, 16.48, 0.033)
    for j in range(8):
        y = 4.26 + 0.94 * j
        z = -0.155 * j
        steps.box(rail, s * 6.772, y + 0.47, z + 0.853, 0.048, 0.97, 0.048, (-0.164, 0, 0))
        steps.box(rail, s * 6.837, y, z + 0.921, 0.152, 0.046, 0.044)
        glow.box("fffbd7", s * 6.865, y + 0.63, z + 0.152, 0.032, 0.157, 0.074)

walls.box(soffit, 0, 8.25, 4.765, 14, 16.5, 0.17)
for j in range(9):
    y = 1.14 + j * 1.76
    walls.box("ced0c6", 0, y, 4.639, 13.9, 0.036, 0.07)
    for x in [-4.55, 0, 4.55]:
        walls.box("687272", x, y - 0.4, 4.59, 2.43, 0.199, 0.124)
        glow.box("fff7e8", x, y - 0.4, 4.516, 2.35, 0.164, 0.031)
for x in [-6.39, -5.97, -2.77, -2.42, -2.07, 2.07, 2.42, 2.77, 5.97, 6.39]:
    wood.box(birch, x, 8.27, 4.53, 0.081, 16.4, 0.32)
# Stage with acoustic wall, flanking blackboards, projection and equipment.
walls.box("283641", 0, 16.56, 1.69, 14.14, 0.19, 6.16)
for j in range(76):
    x = -6.924 + j * 0.1845
    wood.box(mult(oak, 0.84 + rng.random() * 0.29), x, 16.391, 1.66, 0.143, 0.178, 5.96)
mirror.box(black, 0, 16.18, 1.38, 6.4, 0.19, 3.74)
mirror.box("e5efea", 0, 16.066, 1.38, 6.19, 0.042, 3.48)
mirror.box("1d323b", 0, 16.045, 3.287, 6.59, 0.18, 0.121)
for s in [-1, 1]:
    mirror.box("c3c7b9", s * 4.974, 16.164, 0.57, 3.12, 0.177, 2.2)
    mirror.box(chalk, s * 4.974, 16.061, 0.57, 3.02, 0.047, 2.09)
    mirror.box(silver, s * 4.974, 16.012, -0.536, 3.15, 0.192, 0.047)
    av.box(iron, s * 5.97, 15.978, 2.93, 0.47, 0.39, 0.81, bevel=0.047)
    for t in [0, 0.27]:
        av.pipe("12242f", (s * 5.97, 15.732, 2.81 + t), (s * 5.97, 15.77, 2.81 + t), 0.118, 14)
    glow.box("fff8e0", s * 4.97, 16.013, 2.064, 2.88, 0.116, 0.049)
av.box("2b3b45", -3.35, 14.19, -1.166, 2.09, 0.82, 0.148, bevel=0.045)
av.box(oak, -3.35, 14.19, -0.686, 1.92, 0.734, 0.95, bevel=0.063)
av.box(iron, -3.35, 14.19, -0.209, 2.16, 0.891, 0.075, bevel=0.052)
av.box("bc8956", -3.35, 13.819, -0.683, 1.84, 0.019, 0.811)
av.box(iron, -3.43, 14.133, -0.026, 0.109, 0.119, 0.32)
av.box("213141", -3.43, 14.09, 0.176, 0.685, 0.065, 0.39, (-0.17, 0, 0), 0.027)
av.pipe(iron, (-2.756, 14.121, -0.178), (-2.756, 14.121, 0.305), 0.013)
av.pipe(iron, (-2.756, 14.121, 0.305), (-2.852, 14.256, 0.368), 0.015)
av.box(rail, 0, 8.97, 4.251, 0.083, 0.081, 0.72)
av.box("e5e1d6", 0, 8.97, 3.89, 0.738, 0.493, 0.212, bevel=0.07)
av.pipe(black, (0.21, 9.205, 3.89), (0.21, 9.272, 3.89), 0.084, 16)
for j in range(7):
    av.box(rail, -0.27 + j * 0.047, 8.718, 3.89, 0.021, 0.012, 0.106)
for batch in (steps, desks, walls, wood, glow, mirror, av):
    batch.make()

# Export the reusable physical room before adding the LM-specific studio
# graphics. The runtime sets its own room code and subject on the screens.
bpy.ops.export_scene.gltf(
    filepath=str(root / "data" / "theatre.glb"),
    export_format="GLB",
    export_yup=True,
    export_animations=False,
    export_materials="EXPORT",
    export_vertex_color="ACTIVE",
    export_cameras=False,
)


# The editable studio scene includes the back wall, the room sign and a
# short entrance vestibule. Keep these separate for further art direction.
back = Batch("LM 162 | Entrance gallery")
for s in [-1, 1]:
    back.box(plaster, s * 4.225, -0.071, 2.32, 5.55, 0.16, 4.64)
    back.box(iron, s * 1.462, -0.12, 1.55, 0.146, 0.285, 3.1)
    back.box(oak, s * 4.225, -0.158, 0.51, 5.55, 0.09, 1.02)
    back.box(birch, s * 2.194, -0.22, 1.454, 1.427, 0.081, 2.908)
    back.box(iron, s * 2.157, -0.276, 1.721, 0.683, 0.054, 1.23)
    back.box("aac6c5", s * 2.157, -0.314, 1.721, 0.596, 0.044, 1.17)
    back.box(silver, s * 1.69, -0.334, 1.135, 0.047, 0.075, 0.55)
back.box(plaster, 0, -0.07, 3.84, 3, 0.17, 1.75)
back.box(iron, 0, -0.091, 2.997, 3.14, 0.321, 0.155)
back.box("0d564f", 0, -0.229, 3.465, 3.45, 0.143, 0.738)
back.box("cbc1ac", 0, -2.66, -0.11, 14, 5.4, 0.22)
back.make()
green = material("Emerald", 0.04, "115555")
ink = material("Ink", 0.03, "123649")
white = material("White print", 0.2, "fff7e6")
letter = material("Chalk", 0.23, "f0ead4")


def text(name, value, x, y, z, size, mat):
    data = bpy.data.curves.new(name, "FONT")
    data.body = value
    data.align_x = "CENTER"
    data.align_y = "CENTER"
    data.size = size
    data.extrude = 0.002
    data.materials.append(mat)
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.rotation_euler.x = pi / 2
    obj.location = (x, y, z)


text("Door sign", "LM 162", 0, -0.317, 3.454, 0.465, white)
text("Screen | heading", "LASH MILLER    /    CHEMISTRY", 0, 16.016, 2.46, 0.225, green)
text("Screen | room", "LM 162", 0, 16.016, 1.503, 1.16, ink)
text("Screen | topic", "Molecular structure", 0, 16.016, 0.576, 0.315, green)
text("Right board", "E  =  h  ν", 4.974, 16.022, 0.691, 0.395, letter)
text("Right board 2", "λ  =  c / ν", 4.974, 16.022, 0.236, 0.274, letter)
ring = Batch("Aromatic ring", letter)
for j in range(6):
    a = j * pi / 3
    b = (j + 1) * pi / 3
    for r in [0.736, 0.594] if j % 2 else [0.736]:
        ring.pipe(
            "fff9ef",
            (-4.97 + r * sin(a), 16.012, 0.571 + r * cos(a)),
            (-4.97 + r * sin(b), 16.012, 0.571 + r * cos(b)),
            0.018,
        )
ring.make()


def aim(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat("-Z", "Y").to_euler()


def area(name, loc, target, power, w, colour):
    bulb = bpy.data.lights.new(name, "AREA")
    bulb.energy = power
    bulb.size = w
    bulb.color = colour
    lamp = bpy.data.objects.new(name, bulb)
    scene.collection.objects.link(lamp)
    lamp.location = loc
    aim(lamp, target)


for y in [1.45, 6.4, 11.6, 14.4]:
    for x in [-3.25, 3.25]:
        area("Ceiling light", (x, y, 4.09), (x, y + 0.64, 0), 490, 4.9, (1.0, 0.909, 0.798))
area("Daylight", (0, -0.91, 3.1), (0, 5, 1), 1300, 4.8, (0.739, 0.889, 1))
area("Projector glow", (0, 14.51, 2.38), (0, 16.36, 1.42), 310, 3.2, (0.78, 0.906, 1))
camdata = bpy.data.cameras.new("Rear gallery")
camera = bpy.data.objects.new("Rear gallery", camdata)
scene.collection.objects.link(camera)
camera.location = (0.94, 0.91, 2.46)
camdata.lens = 23.8
aim(camera, (0, 12.5, 1.336))
scene.camera = camera
for a in bpy.context.screen.areas:
    if a.type == "VIEW_3D":
        a.spaces.active.region_3d.view_perspective = "CAMERA"
        a.spaces.active.overlay.show_overlays = False
        a.spaces.active.shading.color_type = "VERTEX"
scene.render.filepath = "//LM-162.png"
bpy.ops.wm.save_as_mainfile(filepath=str(studio / "LM-162.blend"), compress=True)
if "--render" in args:
    scene.render.filepath = str(studio / "LM-162.png")
    bpy.ops.render.render(write_still=True)
