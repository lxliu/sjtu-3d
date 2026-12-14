"""SJTU library, metre units. X east along facade, Z south in runtime."""

import bpy as b, math, os, json, random
from math import sin, cos, atan2, hypot, pi

b.ops.wm.read_factory_settings(use_empty=True)
random.seed(71)
colors = dict(
    Brick="ac5747",
    Cap="8a4539",
    Frame="323b45",
    Steel="bcc8c5",
    Glass="49788e",
    Warm="e9c999",
    Cream="f6e7cf",
    Shade="74625a",
    Stone="d6c9b4",
    Dark="283a42",
    Roof="566069",
    Gold="ce9a47",
    Door="21485c",
)
meshes = {}
coll = []


def face(c, pts):
    v, f = meshes.setdefault(c, ([], []))
    f.append(list(range(len(v), len(v) + len(pts))))
    v.extend((x, -z, y) for x, y, z in pts)


def slab(out, y, h, c, solid=False):
    # clockwise in map coordinates; reverse upper face
    if sum(a[0] * d[1] - d[0] * a[1] for a, d in zip(out, out[1:] + out[:1])) < 0:
        out = out[::-1]
    a = [(x, y, z) for x, z in out]
    u = [(x, y + h, z) for x, z in out]
    face(c, a)
    face(c, u[::-1])
    for i in range(len(a)):
        face(c, [a[i - 1], u[i - 1], u[i], a[i]])
    if solid:
        coll.append([out, y + h])


def box(x, y, z, w, h, d, c, angle=0, solid=False):
    slab(
        [
            (
                x + u * w * cos(angle) - v * d * sin(angle),
                z + u * w * sin(angle) + v * d * cos(angle),
            )
            for u, v in [(-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (-0.5, 0.5)]
        ],
        y,
        h,
        c,
        solid,
    )


def pillar(x, z, y, h, r, c, solid=False):
    slab(
        [(x + r * cos(i * pi / 16), z + r * sin(i * pi / 16)) for i in range(32)],
        y,
        h,
        c,
        solid,
    )


# facade follows floor plate clockwise; outward is to the right of tangent in Blender XY
def edge(a, d, y, h, kind):
    x, z = a
    dx, dz = d[0] - x, d[1] - z
    l = hypot(dx, dz)
    t = atan2(dz, dx)

    def strip(s, v, w, height, depth, offset, c):
        box(
            x + (s * dx + offset * dz) / l,
            y + v,
            z + (s * dz - offset * dx) / l,
            w,
            height,
            depth,
            c,
            t,
        )

    strip(l / 2, h - 0.12, l, 0.12, 0.19, 0.045, "Cap")
    if y == 0:
        strip(l / 2, 0, l, 0.36, 0.16, 0.05, "Shade")
    if kind == "blank":
        return
    if kind == "screen":
        strip(l / 2, 0, l, h, 0.08, 0.09, "Glass")
        N = max(1, round(l / 1.3))
        for i in range(N + 1):
            strip(i * l / N, 0, 0.105, h, 0.21, 0.16, "Frame")
        for i in range(1, 4):
            strip(l / 2, i * h / 4, l, 0.065, 0.16, 0.15, "Frame")
        return
    small = kind in ["small", "back"]
    n = max(1, round(l / (2.35 if small else 3.6)))
    span = l / n
    for i in range(n):
        u = (i + 0.5) * span
        w = min(span - 0.28, 0.84 if small else span - 0.32)
        wh = 1.38 if small else 1.97
        v = (2.64 if y == 0 else 1.12) + (0.0 if small else -0.13)
        if w < 0.38:
            continue
        strip(u, v - 0.09, w + 0.16, wh + 0.17, 0.08, 0.03, "Shade")
        strip(u, v, w, wh, 0.038, 0.093, "Glass")
        for k in [-1, 1]:
            strip(u + k * w * 0.5, v, 0.074, wh, 0.16, 0.11, "Frame")
        for k in [0, 0.78, 1]:
            strip(u, v + wh * k, w, 0.065, 0.15, 0.11, "Frame")
        if not small:
            for k in [-0.25, 0, 0.25]:
                strip(u + w * k, v, 0.045, wh, 0.11, 0.115, "Frame")
            if random.random() < 0.32:
                strip(u, v + wh - 0.14, w - 0.08, 0.1, 0.045, 0.123, "Cream")
        strip(u, v - 0.1, w + 0.23, 0.09, 0.28, 0.125, "Stone")
        if kind == "bay":
            strip(u, v - 0.37, w + 0.32, 0.23, 0.31, 0.12, "Cap")
            strip(u, v + wh + 0.06, w + 0.32, 0.14, 0.31, 0.12, "Brick")


def level(points, y, h, kinds, solid=False):
    slab(points, y, h, "Brick", solid)
    for i, a in enumerate(points):
        edge(a, points[(i + 1) % len(points)], y, h, kinds.get(i, "wide"))
    slab(points, y + h, 0.035, "Roof")


# grid pitch 7.4 m, traced from design studio floor plans 061–066
west = [
    (-49, -30),
    (-34, -30),
    (-26.5, -22.5),
    (-8, -22.5),
    (-6, -24.4),
    (6, -24.4),
    (8, -22.5),
    (15.5, -30),
    (30.5, -30),
    (45.5, -15),
]
base = west + [
    (33, -2.5),
    (12, -2.5),
    (10, -5.9),
    (-10, -5.9),
    (-10, 0),
    (-12, 2),
    (-34, 2),
    (-49, -13),
]
level(
    base,
    0,
    6.55,
    {
        1: "blank",
        2: "back",
        3: "blank",
        4: "back",
        5: "blank",
        6: "small",
        7: "back",
        9: "small",
        10: "screen",
        11: "screen",
        12: "screen",
        13: "screen",
        14: "screen",
        15: "wide",
        16: "wide",
    },
    True,
)
mid = west + [
    (30.5, 0),
    (15.5, 0),
    (13.5, -2),
    (13.5, -5.9),
    (-9, -5.9),
    (-9, 0),
    (-11, 2),
    (-34, 2),
    (-49, -13),
]
for j in range(2):
    level(
        mid,
        6.55 + j * 4.15,
        4.15,
        {
            1: "blank",
            2: "back",
            3: "blank",
            4: "back",
            5: "blank",
            6: "small",
            7: "back",
            9: "small",
            10: "small",
            11: "blank",
            12: "small",
            13: "screen",
            14: "screen",
            15: "screen",
            16: "bay" if j == 0 else "wide",
            17: "bay",
        },
    )
# projecting east name pier, high bridge, upper recessed gallery
slab([(9, 1.1), (13.5, -2), (13.5, -6), (9, -6)], 6.55, 8.3, "Brick")
box(9.05, 6.55, -1.87, 4.55, 8.3, 6, "Brick")
box(9.05, 6.46, -1.87, 4.56, 0.1, 6, "Cap")
upper = [
    (-41.5, -22.5),
    (-8, -22.5),
    (-6, -24.4),
    (8, -24.4),
    (14, -30),
    (30.5, -30),
    (45.5, -15),
    (30.5, 0),
    (23, 0),
    (21, 2),
    (-32, 2),
    (-41.5, -7.5),
]
level(
    upper,
    14.85,
    4.18,
    {
        0: "back",
        1: "blank",
        2: "small",
        3: "small",
        4: "back",
        6: "small",
        7: "small",
        8: "blank",
        9: "wide",
    },
)
roof = [
    (-32, -22.5),
    (-8, -22.5),
    (-6, -24.4),
    (8, -24.4),
    (14, -30),
    (30.5, -30),
    (45.5, -15),
    (33, -2.5),
    (19, -2.5),
    (17, -4),
    (-30, -4),
    (-32, -6),
]
level(
    roof,
    19.03,
    3.76,
    {
        0: "back",
        1: "blank",
        2: "back",
        3: "small",
        4: "back",
        6: "small",
        7: "small",
        8: "blank",
        9: "screen",
    },
)
box(-6.8, 21.86, -2, 49, 1.08, 4, "Brick")
box(-6.8, 22.94, -2, 49, 0.1, 4.1, "Cap")
for i in range(7):
    pillar(-29.6 + i * 7.4, -0.68, 19.03, 2.83, 0.29, "Brick")
for x, z in [(-34, -11), (23, -23)]:
    pts = [
        (x - 7, z - 5),
        (x + 3, z - 5),
        (x + 7, z - 1),
        (x + 7, z + 6),
        (x - 3, z + 6),
        (x - 7, z + 2),
    ]
    level(
        pts,
        19.03 if x < 0 else 22.79,
        3.53,
        {0: "blank", 1: "small", 2: "blank", 3: "wide", 4: "small", 5: "blank"},
    )
for i in range(16):
    box(-23 + 2 * i, 22.82, -12, 1.52, 0.4, 2.6, "Steel")
# stairs protruding on west and north
for x, z, w, d, top in [
    (-52.6, -15, 7.2, 3.4, 14.85),
    (-46, -15, 5.9, 3.4, 19.03),
    (-39, -15, 6.3, 3.4, 21.7),
    (20, -31, 3.6, 2.5, 21.8),
    (-2, -24.5, 4, 2, 18.7),
]:
    box(x, 0, z, w, top, d, "Brick", 0, True)
    box(x, top, z, w + 0.2, 0.19, d + 0.2, "Cap")
    for j in range(1, int(top / 4) + 1):
        if x < -30:
            box(x - w / 2 - 0.03, 4 * j - 1, z, 0.1, 1.3, d - 0.26, "Glass")
            box(x - w / 2 - 0.09, 4 * j - 1, z, 0.1, 1.3, 0.07, "Frame")
        else:
            box(x, 4 * j - 1, z - d / 2 - 0.04, w - 0.6, 1.2, 0.12, "Glass")
# Entrance trim, north service porch, vents and downpipes
for x in [-44, -36, -24, -15, 10, 27]:
    z = -30 if x in [-44, -36, 27] else -22.5
    if x == 10:
        continue
    pillar(x, z - 0.21, 0.1, 14.7, 0.077, "Shade")
    for j in range(7):
        pillar(x, z - 0.21, 0.84 + j * 2, 0.064, 0.091, "Steel")
for x in [-4.8, 1.5, 4.15]:
    box(x, 0, -24.69, 2.05, 2.93, 0.32, "Door", 0, True)
    for u in [-0.96, 0, 0.96]:
        box(x + u, 0, -24.91, 0.068, 2.93, 0.075, "Steel")
    for y in [0.22, 1.22, 2.28]:
        box(x, y, -24.9, 1.98, 0.065, 0.07, "Steel")
box(0, 3.18, -25.47, 12.3, 0.26, 2.39, "Frame")
for x in [-5.85, 5.85]:
    pillar(x, -26.42, 0, 3.18, 0.106, "Steel", True)
for x in [-23, -19, -15, -11]:
    box(x, 0.37, -22.71, 2.36, 1.06, 0.22, "Frame")
    for i in range(8):
        box(x, 0.44 + 0.13 * i, -22.86, 2.32, 0.054, 0.13, "Shade")
for z in [-28, -21, -10]:
    pillar(-49.25, z, 0, 14.83, 0.093, "Cap")
    box(-49.29, 0.32, z, 0.36, 0.81, 0.48, "Steel")
for i in range(9):
    x = -47 + i * 1.32
    for z in [-17, -13]:
        box(x, 14.87, z, 0.075, 0.85, 0.075, "Steel")
for z in [-17, -13]:
    box(-41.8, 15.72, z, 10.6, 0.068, 0.068, "Frame")
# colonnade and coffers
for x in [-11.1, -3.7, 3.7, 11.1, 18.5, 25.9]:
    pillar(x, 0.04, 1.57, 13.27, 0.51, "Brick", True)
    pillar(x, 0.04, 1.6, 1.18, 0.58, "Stone")
    for y, r, material in [
        (1.68, 0.615, "Shade"),
        (2.54, 0.61, "Stone"),
        (2.73, 0.597, "Cap"),
        (2.78, 0.542, "Stone"),
    ]:
        pillar(x, 0.04, y, 0.048, r, material)
    pillar(x, 0.04, 14.68, 0.16, 0.59, "Cap")
box(0.5, 14.65, -2.05, 23, 0.2, 8.1, "Cream")
for j in range(13):
    box(-10.8 + j * 1.86, 14.43, -2, 0.22, 0.24, 8, "Stone")
for j in range(5):
    box(0.5, 14.43, 1.88 - j * 1.92, 23, 0.25, 0.22, "Stone")
for x in [-7.4, -3.7, 0, 3.7, 7.4]:
    box(x, 2.48, -5.44, 0.16, 12, 0.36, "Frame")
    for y in [4.1, 8.34, 12.46]:
        box(x, y, -5.2, 0.12, 0.2, 0.14, "Warm")
box(0, 5.8, -4.46, 8.1, 0.38, 2.86, "Frame")
box(0, 5.7, -4.42, 7.92, 0.1, 2.72, "Cream")
for j in range(6):
    x = (j - 2.5) * 1.23
    box(x, 2.5, -3.37, 1.2, 3.23, 0.13, "Door", 0, True)
    for dx in [-0.57, 0.57]:
        box(x + dx, 2.51, -3.27, 0.075, 3.17, 0.08, "Steel")
    box(x, 2.58, -3.28, 1.14, 0.19, 0.08, "Steel")
    box(x, 3.88, -3.28, 1.15, 0.078, 0.08, "Gold")
    box(x, 5.09, -3.28, 1.15, 0.08, 0.08, "Steel")
    handle = x + (0.4 if j % 2 == 0 else -0.4)
    pillar(handle, -3.143, 3.32, 0.84, 0.026, "Gold")
    for y in (3.36, 4.1):
        box(handle, y, -3.205, 0.042, 0.048, 0.163, "Gold")
        box(handle, y - 0.015, -3.257, 0.083, 0.079, 0.08, "Steel")
    for y in (2.86, 4.81):
        box(
            x + (-0.48 if j % 2 == 0 else 0.48), y, -3.205, 0.067, 0.149, 0.051, "Frame"
        )
    box(x, 2.554, -3.053, 1.2, 0.021, 0.165, "Steel")
    box(x, 5.15, -3.29, 1.11, 0.49, 0.051, "Glass")
    box(x, 5.668, -3.72, 0.4, 0.034, 0.19, "Warm")
    for i in range(6):
        box(x - 0.43 + i * 0.17, 3.84, -3.225, 0.088, 0.034, 0.016, "Gold")
for i in range(4):
    for j in range(6):
        pillar(-9.87 + j * 3.72, 0.92 - i * 1.92, 14.593, 0.066, 0.116, "Frame")
        pillar(-9.87 + j * 3.72, 0.92 - i * 1.92, 14.579, 0.027, 0.092, "Warm")
for j in range(24):
    box(0, 2.553, -2.88 + j * 0.04, 6.87, 0.012, 0.022, "Shade")
for s in [-1, 1]:
    box(s * 3.77, 2.5, -4.49, 0.13, 3.2, 2.3, "Door", 0, True)
# east connecting bridge to information building, clear passage underneath
bridge = [(32, -2), (39, -9), (50, 2), (43, 9)]
level(bridge, 6.63, 4.33, {1: "small", 3: "small"})
level(bridge, 10.96, 4.16, {})
level(
    [(43, 9), (50, 2), (66, 2), (73, -2), (87, -2), (87, 14), (49, 14)],
    0,
    15.12,
    {0: "blank", 1: "back", 2: "small"},
    True,
)
for x, z in [(34, -2), (39, -6), (41, 5), (46, 0)]:
    pillar(x, z, 0, 6.65, 0.43, "Brick", True)
for name, (v, f) in meshes.items():
    m = b.data.meshes.new(name)
    m.from_pydata(v, [], f)
    m.update()
    o = b.data.objects.new(name, m)
    b.context.collection.objects.link(o)
    mat = b.data.materials.new(name)
    mat.diffuse_color = [
        (int(colors[name][i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)
    ] + [1]
    mat.use_nodes = True
    mat.node_tree.nodes.get("Principled BSDF").inputs[
        "Base Color"
    ].default_value = mat.diffuse_color
    m.materials.append(mat)
b.context.preferences.filepaths.save_version = 0
b.ops.wm.save_as_mainfile(filepath=os.path.abspath("library.blend"))
b.ops.export_scene.gltf(
    filepath=os.path.abspath("public/library.glb"), export_format="GLB"
)
json.dump(coll, open("library.json", "w"))
