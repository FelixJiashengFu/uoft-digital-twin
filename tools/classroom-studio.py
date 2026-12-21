"""Make a portable Blender cast and theatre file, including a portrait and a tutorial.

From the repository root run:
blender -b --factory-startup --python tools/classroom-studio.py -- [studio-dir] [--preview]
"""

import sys
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

if not bpy.app.background:
    raise RuntimeError("Use Blender's background mode to build a new studio.")
root_dir = Path(__file__).resolve().parents[1]
args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
out = Path(args[0]).resolve() if args and not args[0].startswith("--") else root_dir / "qa"
out.mkdir(exist_ok=True, parents=True)
preview = "--preview" in args
bpy.ops.wm.open_mainfile(filepath=str(root_dir / "assets/LM-162.blend"), load_ui=False)
bpy.context.preferences.filepaths.save_version = 0
window = bpy.context.window
main = bpy.context.scene
main.name = "01 | LM 162 • Class portrait"
lesson = main.copy()
lesson.name = "02 | LM 162 • Tutorial"
main.render.fps = lesson.render.fps = 30
for s in [main, lesson]:
    s.render.resolution_x = 1920
    s.render.resolution_y = 1080
    s.render.resolution_percentage = 100
    s.render.engine = "CYCLES"
    s.cycles.samples = 24
    s.cycles.max_bounces = 4
    s.cycles.use_denoising = True
    s.frame_start = 1
    s.frame_end = 180
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    s.view_settings.exposure = -0.72
    s["context"] = (
        "An original illustrative game set inspired by the historical room code. All dimensions, furnishings and seating are fictional."
    )
    s.timeline_markers.new("Welcome", frame=1)
    s.timeline_markers.new("Molecular structure", frame=64)
    s.timeline_markers.new("Class wave", frame=128)
models = ["Kai", "Mina", "Jules", "Robin", "Guide"]
with bpy.data.libraries.load(str(root_dir / "assets/Campus-Cast.blend"), link=False) as (source, target):
    target.objects = [name for name in source.objects if name in models or name.endswith(" Rig")]
    target.actions = list(source.actions)
actors = {o.name: o for o in target.objects}
moves = {a.name: a for a in target.actions}
assert len(actors) == 10 and len(moves) == 7
for a in moves.values():
    a.use_fake_user = True


def camera(scene, pos, look, lens):
    data = bpy.data.cameras.new("LM | Camera")
    obj = bpy.data.objects.new(scene.name + " | Shot", data)
    scene.collection.objects.link(obj)
    obj.location = pos
    obj.rotation_euler = (Vector(look) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    data.lens = lens
    data.clip_start = 0.06
    scene.camera = obj


def lamp(scene, name, pos, target, watt, size, tint):
    light = bpy.data.lights.new(name, "AREA")
    light.energy = watt
    light.shape = "DISK"
    light.size = size
    light.color = tint
    obj = bpy.data.objects.new(name, light)
    scene.collection.objects.link(obj)
    obj.location = pos
    obj.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()


def new_cast(scene):
    people = bpy.data.collections.new(scene.name[0:2] + " • Characters")
    scene.collection.children.link(people)
    return people


def person(scene, group, name, loc, rotation, motion):
    r = actors[name + " Rig"].copy()
    m = actors[name].copy()
    r.data = r.data.copy()
    r.name = scene.name[:2] + " • " + name + " • Pose"
    m.name = scene.name[:2] + " • " + name
    group.objects.link(r)
    group.objects.link(m)
    m.parent = r
    m.modifiers[0].object = r
    r.location = loc
    r.rotation_euler = (0, 0, rotation)
    r.hide_render = True
    r.hide_viewport = False
    m.hide_render = m.hide_viewport = False
    r.animation_data_clear()
    ad = r.animation_data_create()
    track = ad.nla_tracks.new()
    track.name = name + " • " + motion
    action = moves[motion]
    strip = track.strips.new(motion, 1, action)
    strip.repeat = 180 / (action.frame_range[1] - action.frame_range[0])
    strip.extrapolation = "HOLD"
    assert len(r.data.bones) == 17 and len(m.vertex_groups) == 17
    scene.view_layers[0].update()
    r.hide_set(True, view_layer=scene.view_layers[0])
    return r, m


def material(label, colour, metal=0.0, rough=0.33):
    m = bpy.data.materials.new(label)
    m.use_nodes = True
    sh = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    sh.inputs["Base Color"].default_value = (*colour, 1)
    sh.inputs["Roughness"].default_value = rough
    sh.inputs["Metallic"].default_value = metal
    m.diffuse_color = (*colour, 1)
    return m


window.scene = main
# Frame the rear of the stage, keeping the central aisle and blackboards clear.
main.objects["Screen | topic"].hide_render = True
main.objects["Screen | topic"].hide_viewport = True
main.objects["Projector glow"].data.energy = 115
camera(main, (0, 9.2, 1.165), (0, 13.42, 0.33), 18.38)
group = new_cast(main)
for name, x, y, rot, motion in [
    ("Mina", -1.97, 13.47, 0.29, "Wave"),
    ("Kai", -1.00, 13.66, 0.11, "Idle"),
    ("Guide", 0.05, 13.74, 0, "Wave"),
    ("Jules", 1.04, 13.66, -0.119, "Clap"),
    ("Robin", 2.01, 13.51, -0.25, "Idle"),
]:
    person(main, group, name, (x, y, -1.234), rot, motion)
lamp(main, "Portrait • warm softbox", (-2.5, 9.753, 1.89), (0, 13.23, 0.004), 278, 3.78, (1, 0.851, 0.709))
lamp(main, "Portrait • fill", (2.5, 11.04, 1.378), (0, 13.23, 0.004), 151, 3.246, (0.762, 0.885, 1))
lamp(main, "Portrait • rim", (0.5, 15.46, 2.74), (0, 13.23, 0.004), 239, 2.138, (1, 0.792, 0.528))
main.render.filepath = "//Campus-class-photo.png"
main.frame_set(23)
window.scene = lesson
camera(lesson, (0.275, 3.459, 1.471), (-0.036, 13.25, 0.712), 22.95)
team = new_cast(lesson)
for name, side, col, k in [("Mina", -1, 1, 4), ("Kai", -1, 0, 4), ("Jules", 1, 0, 4), ("Robin", 1, 1, 4)]:
    x = side * (1.66 + 0.675 * col)
    y = 4.538 + k * 0.94
    z = -0.155 * (k + 1)
    person(lesson, team, name, (x, y + 0.044, z), pi, "Sit")
person(lesson, team, "Guide", (-0.683, 13.59, -1.234), 0.25, "Wave")
lamp(lesson, "Tutorial • stage", (1.0, 11.24, 2.41), (1.0, 13.734, 0.012), 235, 3.623, (0.903, 0.95, 1))
carbon = material("C | graphite", (0.032, 0.055, 0.083), 0.29)
hydrogen = material("H | ceramic", (0.926, 0.917, 0.758), 0.1)
bond = material("Bond | nickel", (0.158, 0.267, 0.282), 0.56)
brass = material("Bond | brass", (0.655, 0.352, 0.11), 0.5)
navy = material("Display | base", (0.017, 0.083, 0.098), 0.43)
root = bpy.data.objects.new("Benzene • turntable", None)
lesson.collection.objects.link(root)
root.empty_display_size = 0.081
root.location = (1.174, 14.13, 0.20)


def stick(p, q, r, mat, owner=root):
    a, b = Vector(p), Vector(q)
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=r, depth=(a - b).length)
    ob = bpy.context.active_object
    ob.name = mat.name
    ob.parent = owner
    ob.location = (a + b) / 2
    ob.rotation_euler = (b - a).to_track_quat("Z", "X").to_euler()
    ob.data.materials.append(mat)


def atom(pos, r, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=26, ring_count=14, radius=r)
    ob = bpy.context.active_object
    ob.name = mat.name
    ob.parent = root
    ob.location = pos
    ob.data.materials.append(mat)
    for p in ob.data.polygons:
        p.use_smooth = True


def at(i, r):
    return (r * cos(i * pi / 3), 0, r * sin(i * pi / 3))


for i in range(6):
    a = at(i, 0.591)
    b = at(i, 0.938)
    atom(a, 0.142, carbon)
    atom(b, 0.088, hydrogen)
    stick(a, b, 0.031, bond)
    stick(a, at(i + 1, 0.591), 0.035, bond)
    if i % 2 == 0:
        stick(at(i, 0.471), at(i + 1, 0.471), 0.019, brass)
for za, zb, r, m in [
    (-1.24, -1.16, 0.492, navy),
    (-1.16, -1.137, 0.412, brass),
    (-1.137, -0.758, 0.067, navy),
    (-0.758, -0.711, 0.315, bond),
]:
    stick((1.174, 14.13, za), (1.174, 14.13, zb), r, m, None)
for f, angle in [(1, -0.52), (38, 0), (90, 0.785), (143, 0), (181, -0.52)]:
    root.rotation_euler.z = angle
    root.keyframe_insert("rotation_euler", index=2, frame=f)
lesson.frame_set(30)
lesson.render.filepath = "//Campus-tutorial.png"
# The two sets of rigs are independent and their animation actions are shared.
for obj in actors.values():
    if not obj.users_collection:
        bpy.data.objects.remove(obj, do_unlink=True)
imported = [
    x
    for collection in (
        bpy.data.objects,
        bpy.data.armatures,
        bpy.data.meshes,
        bpy.data.actions,
        bpy.data.materials,
        bpy.data.images,
    )
    for x in collection
    if x.library
]
assert not imported
for lib in list(bpy.data.libraries):
    bpy.data.libraries.remove(lib, do_unlink=True)
assert not bpy.data.libraries
for s in [main, lesson]:
    assert len([o for o in s.objects if o.type == "ARMATURE"]) == 5
    assert len([o for o in s.objects if o.name.startswith("Frame ")]) == 96
info = bpy.data.texts.new("READ ME • Campus Walk")
info.write("""LM 162 · VIRTUAL CAMPUS

Scene 01  A class photo in the virtual teaching theatre.
Scene 02  A short tutorial with an animated benzene model.

Choose a scene from the top right menu. Press Numpad 0 for the camera and
Space to play six seconds of motion. To edit a character, unhide their Pose
armature in the Outliner. All seven source actions are included.

场景 01 是合影，场景 02 是课堂。右上角可以切换场景。
小键盘 0 进入相机视图，空格播放。编辑人物时可在大纲视图显示 Pose 骨架。

This original game set uses a historical classroom number. Its dimensions,
seats and arrangement are illustrative.
""")
window.scene = main
main.frame_set(23)
for a in bpy.context.screen.areas:
    if a.type == "VIEW_3D":
        a.spaces.active.region_3d.view_perspective = "CAMERA"
        a.spaces.active.overlay.show_overlays = False
        a.spaces.active.shading.color_type = "VERTEX"
if not preview:
    bpy.ops.wm.save_as_mainfile(filepath=str(out / "Campus-in-class.blend"), compress=True)
for s, n in [(main, "Campus-class-photo"), (lesson, "Campus-tutorial")]:
    window.scene = s
    if preview:
        s.render.resolution_percentage = 51
        s.cycles.samples = 5
    s.render.filepath = str(out / (n + ("-test" if preview else "") + ".png"))
    bpy.ops.render.render(write_still=True, scene=s.name)
    print("RENDERED", s.name)
