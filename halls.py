"""Minhang teaching courts. Coordinates x east, z south, y up, metres."""

import bpy as b, math, json, os
from math import pi, sin, cos, hypot, atan2

b.ops.wm.read_factory_settings(use_empty=True)
colors = {
    "Tile": "b55842",
    "Paver": "9a4936",
    "Lintel": "d0b7a5",
    "Reveal": "753e30",
    "Metal": "36424b",
    "Pane": "526b71",
    "Sill": "d1c4ae",
    "Plaster": "f5ecdb",
    "Pipe": "735345",
    "Flashing": "365670",
    "Roof": "494b4b",
    "Brass": "b08c52",
    "Wood": "734a38",
    "Shrub": "47703a",
}
materials = {}
solids = []
labels = []
wings = {}
for c, hex in colors.items():
    m = b.data.materials.new(c)
    m.use_nodes = True
    m.diffuse_color = [(int(hex[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)] + [1]
    m.node_tree.nodes.get("Principled BSDF").inputs[
        "Base Color"
    ].default_value = m.diffuse_color
    materials[c] = m


def face(c, ps):
    v, f = wings.setdefault((group, c), ([], []))
    f.append(list(range(len(v), len(v) + len(ps))))
    v.extend((x, -z, y) for x, y, z in ps)


def poly(ps, y, h, c):
    a = [(x, y, z) for x, z in ps]
    u = [(x, y + h, z) for x, z in ps]
    face(c, a)
    face(c, u[::-1])
    for i in range(len(a)):
        face(c, [a[i - 1], u[i - 1], u[i], a[i]])


def hit(x, z, w, d, y, h):
    solids.append([round(k, 4) for k in [x, z, w, d, y, y + h]])


def box(x, y, z, w, h, d, c="Tile", block=False):
    poly(
        [
            (x - w / 2, z - d / 2),
            (x + w / 2, z - d / 2),
            (x + w / 2, z + d / 2),
            (x - w / 2, z + d / 2),
        ],
        y,
        h,
        c,
    )
    if block:
        hit(x, z, w, d, y, h)


def col(x, y, z, r, h, c="Tile", block=False):
    poly(
        [(x + cos(i * pi / 8) * r, z + sin(i * pi / 8) * r) for i in range(16)], y, h, c
    )
    if block:
        hit(x, z, r * 1.82, r * 1.82, y, h)


def slab(x, z, w, d, y, c="Paver"):
    box(x, y - 0.18, z, w, 0.18, d, c, True)
    box(x, y - 0.201, z, w - 0.04, 0.022, d - 0.04, "Plaster")


def rail(x, z, w, y):
    box(x, y, z, w, 1.02, 0.21, "Tile", True)
    box(x, y + 1.02, z, w, 0.067, 0.265, "Lintel")
    box(x, y - 0.1, z + 0.135, w, 0.095, 0.079, "Flashing")


def railgaps(l, r, z, y, gaps):
    for a, b in sorted(gaps):
        if a > l:
            rail((a + l) / 2, z, a - l, y)
        l = max(l, b)
    if r > l:
        rail((r + l) / 2, z, r - l, y)


def rampwall(x, z, y, side):
    # closed stringer with contrasting top cap
    for bottom, top, c in [(-0.22, 0.84, "Tile"), (0.84, 0.92, "Metal")]:
        q = []
        for a in [-0.087, 0.087]:
            q.append(
                [
                    (x + a, y + j * side + u, z + j * 2)
                    for j, u in [(0, bottom), (1.8, bottom), (1.8, top), (0, top)]
                ]
            )
        face(c, q[0])
        face(c, q[1][::-1])
        for i in range(4):
            face(c, [q[0][i - 1], q[0][i], q[1][i], q[1][i - 1]])


def stairs(x, z, n):
    # open dogleg, two twelve-riser flights, rounded half-landings
    box(x, 0, z + 1.78, 0.21, (n - 1) * 3.6 + 1, 3.6, "Tile", True)
    for k in range(n - 1):
        h = 0.15 + 3.6 * k
        for side in [1, -1]:
            u = x - 0.88 * side
            rampwall(x - 1.67 * side, z, h + (0 if side == 1 else 3.6), side)
            for j in range(12):
                v = z + 0.15 + 0.3 * j
                top = h + 0.15 * (j + 1 if side == 1 else 24 - j)
                box(u, top - 0.24, v, 1.56, 0.24, 0.302, "Paver", True)
                box(u, top, v - side * 0.12, 1.54, 0.012, 0.055, "Lintel")
                hit(x - side * 1.67, v, 0.17, 0.3, top - 0.18, 1.12)
        y = h + 1.8
        slab(x, z + 4.42, 3.52, 1.65, y)
        pts = [
            (x + 1.76 * cos(i * pi / 20), z + 5.21 + 0.89 * sin(i * pi / 20))
            for i in range(21)
        ]
        poly(pts, y - 0.185, 0.185, "Lintel")
        hit(x, z + 5.46, 2.9, 0.59, y - 0.18, 0.18)
        for X, Z in pts:
            col(X, y, Z, 0.027, 1, "Metal")
            col(X, y + 0.98, Z, 0.145, 0.055, "Pipe")
        hit(x, z + 5.85, 3.1, 0.11, y, 1.04)
        for s in [-1, 1]:
            box(x + s * 1.67, y, z + 4.43, 0.155, 1, 1.65, "Tile", True)


def panel(x, z, w, y, s, door=False):
    def p(offset, v, width, h, t, d, c):
        box(x + offset, y + v, z + s * d, width, h, t, c)

    v = 0.02 if door else 0.95
    h = 2.69 - v
    p(0, v - 0.02, w + 0.21, h + 0.15, 0.067, 0.039, "Reveal")
    p(0, v, w, h, 0.058, 0.093, "Pane")
    for i in [-1, 1]:
        p(w * i * 0.5, v, 0.082, h, 0.156, 0.13, "Metal")
    for a in [v, 2.21, 2.7]:
        p(0, a, w, 0.063, 0.137, 0.136, "Metal")
    if door:
        p(0, v, 0.08, h, 0.153, 0.149, "Metal")
        p(0, 0.07, w, 0.22, 0.15, 0.13, "Metal")
        for a in [-0.125, 0.125]:
            p(a, 0.94, 0.04, 0.43, 0.07, 0.261, "Brass")
        p(w * 0.5 + 0.24, 1.42, 0.255, 0.15, 0.045, 0.115, "Flashing")
    else:
        for i in [-1, 0, 1]:
            p(i * w / 4, v, 0.044, h, 0.105, 0.132, "Metal")
        for s2 in [-1, 1]:
            p(w * 0.5 * s2, v - 0.06, 0.115, h + 0.22, 0.181, 0.105, "Reveal")
        p(0, v + 0.031, w, 0.032, 0.17, 0.163, "Flashing")
        p(0, v - 0.111, w + 0.26, 0.092, 0.33, 0.166, "Sill")
        p(0, 2.83, w + 0.21, 0.063, 0.206, 0.103, "Tile")


def bar(l, r, z, depth, n, steps=(), links=(), plain=False, passage=None):
    global group
    group += 1
    w = r - l
    x = (r + l) / 2
    back = z - depth
    front = z - (0 if plain else 2.69)
    d = front - back
    if passage is None:
        box(x, 0, (front + back) / 2, w, n * 3.6 + 0.17, d, "Tile", True)
        box(x, 0, (front + back) / 2, w + 0.12, 0.32, d + 0.13, "Reveal")
    else:
        for A, B in [(l, passage - 1.94), (passage + 1.94, r)]:
            if B > A:
                box((A + B) / 2, 0, (front + back) / 2, B - A, 7.35, d, "Tile", True)
        box(x, 7.35, (front + back) / 2, w, n * 3.6 - 7.18, d, "Tile", True)
        for Y in [0.15, 3.75, 7.35]:
            slab(passage, (front + back) / 2, 3.9, d + 0.06, Y)
        for s in [-1, 1]:
            for Y in [0.15, 3.75]:
                box(
                    passage + s * 1.91, Y, (front + back) / 2, 0.055, 3.38, d, "Plaster"
                )
        links = [*links, (passage - 1.94, passage + 1.94)]
    box(x, n * 3.6 + 0.18, (z + back) / 2, w + 0.1, 0.23, depth + 0.26, "Roof")
    for edge in [back, z]:
        box(x, n * 3.6 + 0.4, edge, w, 0.26, 0.15)
        box(x, n * 3.6 + 0.66, edge, w, 0.06, 0.23, "Sill")
    bays = max(2, round(w / 3.55))
    pitch = w / bays
    for k in range(n):
        y = 0.15 + 3.6 * k
        for j in range(bays):
            u = l + pitch * (j + 0.5)
            for a, s in [(back, -1), (front, 1)]:
                if (
                    passage is not None
                    and k < 2
                    and abs(u - passage) < 1.94 + pitch * 0.43
                ):
                    continue
                door = s == 1 and not plain and j % 3 == 0
                panel(u, a, 1.51 if door else pitch * 0.746, y, s, door)
            if j % 3 == 1:
                box(u, y + 0.23, back - 0.39, 0.88, 0.5, 0.42, "Sill")
                box(u, y + 0.27, back - 0.614, 0.74, 0.4, 0.046, "Metal")
                for i in range(4):
                    box(u, y + 0.32 + i * 0.09, back - 0.647, 0.74, 0.02, 0.024, "Sill")
        if not plain:
            slab(x, z - 1.37, w, 2.81, y)
            if k:
                railgaps(
                    l,
                    r,
                    z - 0.08,
                    y,
                    [(p - 1.76, p + 1.76) for p in steps] + list(links),
                )
            for j in range(bays):
                u = l + (j + 0.5) * pitch
                box(u, y + 3.14, z - 1.37, 0.18, 0.255, 2.64, "Lintel")
                if j % 2 == 0:
                    box(u + 0.45, y + 3.31, z - 1.45, 0.94, 0.073, 0.17, "Plaster")
        for side in [-1, 1]:
            X = x + side * w / 2
            if d > 7:
                box(X, y + 1.01, (back + front) / 2, 0.13, 1.76, 3.44, "Metal")
                box(
                    X + side * 0.077,
                    y + 1.08,
                    (back + front) / 2,
                    0.044,
                    1.59,
                    3.29,
                    "Pane",
                )
                for i in [-1, 0, 1]:
                    box(
                        X + side * 0.123,
                        y + 1.04,
                        (back + front) / 2 + i * 0.81,
                        0.057,
                        1.7,
                        0.058,
                        "Metal",
                    )
    for X in [l + 0.17, r - 0.17]:
        col(X, 0.12, back - 0.17, 0.079, n * 3.6, "Pipe")
        if not plain:
            col(X, 0.1, z - 0.33, 0.13, n * 3.6, "Tile", True)
    for p in steps:
        stairs(p, z, n)


def hall(x, z1, z2, w, n, name):
    global group
    group += 1
    z = (z1 + z2) / 2
    d = z2 - z1
    for k in range(n + 1):
        y = 0.15 + 3.6 * k
        slab(x, z, w, d, y, "Roof" if k == n else "Paver")
        if k and name:
            for i in range(4):
                box(
                    x, y - 0.44, z1 + 0.74 + (d - 1.48) * i / 3, w, 0.24, 0.29, "Lintel"
                )
            for i in range(3):
                box(
                    x,
                    y - 0.305,
                    z1 + 2.44 + (d - 1.48) * i / 3,
                    1.24,
                    0.097,
                    0.2,
                    "Plaster",
                )
        if k:
            for s in [-1, 1]:
                X = x + s * (w / 2 - 0.11)
                opening = 3.15 if s < 0 and name in ["下院", "中院"] else 0
                box(X, y, z + opening / 2, 0.22, 1.1, d - opening, "Tile", True)
                box(X, y + 1.1, z + opening / 2, 0.29, 0.061, d - opening, "Sill")
                if k == 1 and name:
                    labels.append([name, X + s * 0.13, y + 0.49, z, s])
    for s in [-1, 1]:
        X = x + s * (w / 2 - 0.53)
        for j in range(4):
            Z = z1 + 0.74 + (d - 1.48) * j / 3
            if name in ["下院", "中院"] and j == 1:
                Z -= 0.65
            col(X, 0, Z, 0.27, n * 3.6, "Tile", True)
            col(X, 0.15, Z, 0.31, 0.27, "Reveal")
        for j in range(6):
            box(
                x + s * (w / 2 - 1.04),
                0.15 + j * 0.48,
                z1 + 1.36,
                0.13,
                0.095,
                2.6,
                "Plaster",
            )
        for j in range(6):
            box(
                x + s * (w / 2 - 1.04),
                0.15,
                z1 + 0.15 + j * 0.48,
                0.13,
                2.49,
                0.096,
                "Plaster",
            )


def link(points):
    global group
    group += 1
    for (a, b), (c, d) in zip(points, points[1:]):
        l = hypot(c - a, d - b)
        x = (c + a) / 2
        z = (b + d) / 2
        vert = a == c
        for y in [0.15, 3.75]:
            slab(x, z, 3.28 if vert else l + 3.28, l + 3.28 if vert else 3.28, y)
        for s in [-1, 1]:
            if vert:
                box(x + s * 1.54, 3.75, z, 0.19, 1.02, max(0.1, l - 3.28), "Tile", True)
            else:
                rail(x, z + s * 1.54, max(0.1, l - 3.28), 3.75)
        n = max(1, round(l / 4.6))
        for j in range(n):
            col(
                a + (c - a) * j / n + (1.29 if vert else 0),
                0.15,
                b + (d - b) * j / n + (0 if vert else 1.29),
                0.24,
                3.45,
                "Tile",
                True,
            )


def court(offset, Z, name):
    x = offset
    bar(x + 65, x + 77, Z + 13, 13, 4)
    bar(x + 77, x + 88, Z + 16, 12, 4, [x + 81], links=[(x + 85, x + 88)])
    bar(
        x + 88,
        x + 102,
        Z + 19,
        11,
        4,
        links=[(x + 94, x + 102)],
        passage=x + 99 if offset else None,
    )
    bar(x + 102, x + 127, Z + 16, 16, 6, plain=True)
    hall(x + 102.5, Z + 16, Z + 29, 13, 5, name)
    # Entrance stair nosings, covered landing and perforated screens.
    if not offset:
        box(108.68, 0, 79.3, 0.67, 18.6, 6.75, "Tile", True)
        box(108.84, 18.6, 79.3, 0.93, 0.12, 6.94, "Sill")
        col(109.16, 0, 76.27, 0.076, 18.51, "Pipe")
        box(109.19, 0.19, 76.27, 0.28, 1.1, 0.31, "Reveal")
        for j in range(5):
            y = 3.75 + 3.6 * j
            box(106.5, y - 0.31, 71.5, 4.82, 0.121, 12.95, "Lintel")
            for i in range(3):
                box(108.39, y - 0.43, 67.9 + 3.57 * i, 0.6, 0.18, 3.51, "Reveal")
        box(108.6, 0, 71.43, 1.34, 0.6, 7.47, "Paver", True)
        for step in range(3):
            for side in [-1, 1]:
                X = 108.6 + side * (0.86 + 0.38 * step)
                Y = 0.45 - 0.15 * step
                box(X, 0, 71.43, 0.383, Y, 7.47, "Paver", True)
                box(X + side * 0.136, Y, 71.43, 0.065, 0.009, 7.46, "Sill")
    else:
        for j in range(6):
            Y = 0.15 + 3.6 * j
            box(126.2, Y, 150.31, 1.01, 0.68, 0.52, "Sill")
            box(126.2, Y + 0.1, 150.596, 0.88, 0.51, 0.065, "Metal")
            for i in range(5):
                box(126.2, Y + 0.16 + i * 0.085, 150.634, 0.85, 0.025, 0.055, "Sill")
        for X in [125.43, 131.65, 139.51]:
            col(X, 0, 150.34, 0.065, 21.69, "Pipe")
        box(125.52, 0.01, 150.32, 1.35, 0.375, 0.61, "Reveal")
    for k in range(4):
        y = 0.15 + 3.6 * k
        slab(x + 86.5, Z + 17.54, 3.08, 3.14, y)
        if k:
            rail(x + 86.5, Z + 18.91, 3.08, y)
            box(x + 85.07, y, Z + 17.5, 0.17, 1.02, 3, "Tile", True)
    bar(x + 92, x + 110, Z + 39, 10, 4, links=[(x + 92, x + 96)], passage=x + 101)
    bar(x + 82, x + 96, Z + 48, 10, 4, links=[(x + 82, x + 86)])
    bar(x + 63, x + 85, Z + 57, 12, 4, [x + 81])
    for X, Y in [(x + 94, Z + 36), (x + 83, Z + 46)]:
        hall(X, Y, Y + 10, 4.4, 4, "")
    bar(x + 114, x + 131, Z + 42, 12, 2, plain=True)
    bar(x + 104, x + 121, Z + 55, 12, 2, plain=True)
    for X, V in [(x + 122.5, Z + 36), (x + 112.5, Z + 49)]:
        box(X, 7.64, V, 17.32, 0.14, 12.3, "Flashing" if offset else "Sill")
        for j in range(13):
            box(X - 8.1 + 1.35 * j, 7.78, V, 0.055, 0.04, 12, "Metal")
    link([(x + 112, Z + 35), (x + 112, Z + 42), (x + 101, Z + 42)])


def save(name):
    global group
    for (part, c), (v, f) in wings.items():
        m = b.data.meshes.new(c)
        m.from_pydata(v, [], f)
        m.update()
        o = b.data.objects.new(f"{name}_{part}_{c}", m)
        b.context.collection.objects.link(o)
        m.materials.append(materials[c])
        o.select_set(True)
    b.ops.export_scene.gltf(
        filepath=os.path.abspath("public/" + name + ".glb"),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
    )
    b.ops.object.select_all(action="DESELECT")
    wings.clear()
    group = 0


group = 0
court(0, 49, "下院")
link(
    [
        (101, 88),
        (101, 113),
        (105, 113),
        (105, 117),
        (109, 117),
        (109, 121),
        (113, 121),
        (113, 142),
    ]
)
save("lower")
court(14, 134, "中院")
link(
    [
        (115, 173),
        (115, 198),
        (109, 198),
        (109, 202),
        (77, 202),
        (77, 208),
        (71, 208),
        (71, 224),
    ]
)
save("middle")
bar(45, 69, 232, 15, 6, plain=True)
bar(69, 87, 235, 11, 5, [81], passage=71)
bar(87, 100, 232, 11, 5)
bar(100, 113, 229, 11, 5)
bar(113, 128, 226, 11, 5)
hall(68, 232, 255, 12, 5, "上院")
bar(51, 77, 268, 14, 6, plain=True)
bar(77, 92, 269, 14, 5)
bar(92, 116, 272, 14, 5, [98])
hall(70, 268, 291, 10, 2, "")
bar(76, 90, 296, 15, 2, plain=True)
for k in range(2):
    ps = [
        (60 + 13.3 * cos(pi / 8 + j * pi / 4), 302 + 13.3 * sin(pi / 8 + j * pi / 4))
        for j in range(8)
    ]
    poly(ps, k * 5, 5, "Tile")
    poly(
        [(60 + (X - 60) * 1.007, 302 + (Z - 302) * 1.007) for X, Z in ps],
        k * 5 + 3.26,
        0.95,
        "Pane",
    )
    poly(ps, k * 5 + 4.9, 0.21, "Sill")
    for j in range(8):
        X, Z = ps[j]
        u, v = ps[(j + 1) % 8]
        hit((X + u) / 2, (Z + v) / 2, abs(X - u) + 0.13, abs(Z - v) + 0.13, 0, 10)
poly(ps, 10.15, 0.2, "Roof")
save("upper")
b.context.preferences.filepaths.save_version = 0
b.ops.wm.save_as_mainfile(filepath=os.path.abspath("halls.blend"))
json.dump(
    {"solids": solids, "labels": labels}, open("halls.json", "w"), ensure_ascii=False
)
