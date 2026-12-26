"""The drawer fronts and the caliper, rendered square on in the cabinet's own steel. Materials: web/src/assets/box/SOURCES.md.

BOX_DIR=<work folder> blender -b -P parts.py -- res=1 spp=200 shots=drawers,rule,slider
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
# Materials and shape helpers are the cabinet's. Its scene starts at the first marker, its lights at the second.
SOURCE = open(os.path.join(HERE, "cabinet.py")).read()
exec(SOURCE.split("# ---------- cabinet:")[0])
exec("def area(" + SOURCE.split("def area(")[1].split("\narea(")[0])

def polygon(points, depth, y, mat, bevel):
    """An upright plate cut to an outline of (x, z) points, its back at y."""
    mesh = bpy.data.meshes.new("plate"); n = len(points)
    mesh.from_pydata([(x, y - depth, z) for x, z in points] + [(x, y, z) for x, z in points], [],
                     [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)])
    o = bpy.data.objects.new("plate", mesh); sc.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
    return add(o, mat, bevel, 4)

RIM = metal("rim", "Metal009", 6, (1.6, 1.6, 1.6), .2, .36, .12, .3)
ENAMEL = plain("enamel", (.93, .93, .90), .38)
DARK = plain("dark", (.022, .024, .028), .36, 0, .3, 1300)
groups = {"drawers": [], "rule": [], "slider": []}

def collect(name, build):
    before = set(sc.collection.objects); build(); groups[name] = [o for o in sc.collection.objects if o not in before]

# ---------- eight drawer fronts, each cut from its own piece of the scan
FW, FH, PX, PZ = .1464, .1003, .150, .1039
def drawers():
    for i in range(8):
        cx, cz = (i % 4 - 1.5) * PX, (.5 - i // 4) * PZ
        def at(x, y, z): return (cx + x, y, cz + z)
        cube((FW, .008, FH), at(0, 0, 0), STEEL, .0016)
        lx, lz = -.0325, .0325
        cube((.0720, .0024, .0225), at(lx, -.0048, lz), RIM, .0008); cube((.0660, .0016, .0165), at(lx, -.0058, lz), ENAMEL, .0003)
        for s in (-1, 1): cyl(.0011, .0012, at(lx + s * .0345, -.0062, lz), NICKEL, .0003, v=24)
        pull = cube((.050, .019, .0165), at(0, -.0125, -.0265), None, 0); add(pull, None, .0068, 6)
        bpy.context.view_layer.objects.active = pull; pull.select_set(True); bpy.ops.object.modifier_apply(modifier="b")
        cut(pull, cube((.043, .015, .020), at(0, -.0118, -.0315), None, .003)); pull.data.materials.clear(); add(pull, NICKEL, .0005, 3)
        cube((.043, .0006, .010), at(0, -.0042, -.0295), HOLE, 0)
        for sx in (-1, 1):
            for sz in (-1, 1): cyl(.0021, .0014, at(sx * (FW / 2 - .007), -.0044, sz * (FH / 2 - .007)), NICKEL, .0005, v=32)

# ---------- the caliper, in the drawing units of Limits.tsx
UNIT = .0002
def shape(points, x0=0): return [((x + x0 - 550) * UNIT, (150 - y) * UNIT) for x, y in points]
def arc(cx, cy, r, a, b, n=8): return [(cx + r * math.cos(math.radians(a + (b - a) * i / n)), cy + r * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]
def curve(p0, p1, p2, p3, n=14):
    return [tuple(sum(c * p[k] for c, p in zip(((1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3), (p0, p1, p2, p3))) for k in (0, 1)) for t in [i / n for i in range(1, n + 1)]]
def rule():
    beam = arc(1080, 104, 8, -90, 0) + arc(1080, 168, 8, 0, 90) + arc(20, 168, 8, 90, 180) + arc(20, 104, 8, 180, 270)
    polygon(shape(beam), .006, .003, STEEL, .0008)
    jaw = [(920, 58)] + arc(1066, 68, 10, -90, 0) + arc(1066, 196, 10, 0, 90) + [(970, 206)] + curve((970, 206), (956, 246), (940, 272), (920, 284))
    polygon(shape(jaw), .011, .004, STEEL, .0010)
def slider():
    jaw = [(0, 58), (0, 284)] + curve((0, 284), (-20, 272), (-36, 246), (-50, 206)) + arc(-172, 196, 10, 90, 180) + arc(-172, 68, 10, 180, 270)
    polygon(shape(jaw, 550), .015, .004, DARK, .0010)
    for x in (-160, -22): cyl(.0016, .0014, ((x) * UNIT, -.0114, (150 - 188) * UNIT), NICKEL, .0004, v=40)
    cyl(.0044, .0090, (-91 * UNIT, -.0040, (150 - 48) * UNIT), NICKEL, .0008, rot=(0, 0, 0), v=28)

for name, build in (("drawers", drawers), ("rule", rule), ("slider", slider)): collect(name, build)

# ---------- light: the same key from the upper left, and one graded card for the steel to reflect
area((.5, .6), (-.7, -1.1, 1.0), (0, 0, 0), float(arg.get("key", 16)), (1, .968, .925))
glow((1.9, 1.3), (.30, -1.0, -.05), (0, 0, 0), 18, float(arg.get("hi", 1.5)), float(arg.get("lo", .35)), (1, .985, .96))
world = bpy.data.worlds.new("w"); sc.world = world; world.use_nodes = True
next(x for x in world.node_tree.nodes if x.type == "BACKGROUND").inputs[0].default_value = (*[float(arg.get("room", .03))] * 3, 1)
cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; eye = bpy.data.objects.new("c", cam); sc.collection.objects.link(eye); sc.camera = eye
eye.location = (0, -2, 0); eye.rotation_euler = (math.pi / 2, 0, 0)
r = sc.render; r.engine = "CYCLES"; r.film_transparent = True; r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"; r.resolution_percentage = int(RES * 100)
gpu = bpy.context.preferences.addons["cycles"].preferences; gpu.compute_device_type = "METAL"; gpu.get_devices()
for d in gpu.devices: d.use = d.type != "CPU"
sc.cycles.device = "GPU"; sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
for shot in SHOTS.split(","):
    for name, objects in groups.items():
        for o in objects: o.hide_render = name != shot
    r.resolution_x, r.resolution_y, cam.ortho_scale = (2400, 832, 4 * PX) if shot == "drawers" else (2200, 600, 1100 * UNIT)
    r.filepath = S + f"box/{arg.get('tag', '')}{shot}.png"; bpy.ops.render.render(write_still=True)
