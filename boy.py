import bpy as b, os, math
from math import pi, sin, cos
from mathutils import Vector

b.ops.wm.read_factory_settings(use_empty=True)
verts = []
faces = []
cols = []
weights = []
bones = {}


def bone(name, x, y, z, h, parent=None):
    global active
    active = name
    bones[name] = ((x, -y, z), (x, -y, z + h), parent)


def patch(c, points, n, g=None):
    start = len(verts)
    cols.extend([c] * len(points))
    verts.extend([(x, -y, z) for x, y, z in points])
    weights.extend([g or active] * len(points))
    for i in range(len(points) - n):
        a = start + i
        d = a + 1 if (i + 1) % n else a - n + 1
        faces.append((a, a + n, d + n, d))


def loft(c, x, y, profile, power=1, n=32):
    def f(a):
        return math.copysign(abs(a) ** power, a)

    patch(
        c,
        [
            (
                x + w * f(cos(i * 2 * pi / n)),
                y + d * f(sin(i * 2 * pi / n)) + (p[0] if p else 0),
                z,
            )
            for z, w, d, *p in profile
            for i in range(n)
        ],
        n,
    )


def oval(c, x, y, z, w, d, h, tilt=0):
    pts = []
    for j in range(15):
        a = (j / 14 - 0.5) * pi
        for i in range(24):
            u = w * cos(a) * cos(i * pi / 12)
            v = h * sin(a)
            pts.append(
                (
                    x + u * cos(tilt) + v * sin(tilt),
                    y + d * cos(a) * sin(i * pi / 12),
                    z + v * cos(tilt) - u * sin(tilt),
                )
            )
    patch(c, pts, 24)


def cord(c, path, r, n=10):
    pts = []
    for i, p in enumerate(path):
        t = (
            Vector(path[min(i + 1, len(path) - 1)]) - Vector(path[max(0, i - 1)])
        ).normalized()
        u = t.orthogonal().normalized()
        v = u.cross(t)
        pts.extend(
            [
                Vector(p) + r * (u * cos(j * pi * 2 / n) + v * sin(j * pi * 2 / n))
                for j in range(n)
            ]
        )
    patch(c, pts, n)


skin = "ffb681"
shadow = "de7759"
hair = "342034"
lock = "482739"
red = "ec233a"
ruby = "a71736"
cream = "fff6dc"
blue = "193561"
denim = "284f82"
gold = "ffab0e"
honey = "cc600f"
teal = "16bca5"
bone("Torso", 0, 0, 0.46, 0.265)
oval(blue, 0, 0, 0.45, 0.177, 0.126, 0.106)
loft(
    red,
    0,
    0,
    [
        (0.43, 0, 0),
        (0.437, 0.153, 0.121),
        (0.461, 0.186, 0.146),
        (0.5, 0.192, 0.147),
        (0.55, 0.174, 0.139),
        (0.68, 0.191, 0.141),
        (0.737, 0.169, 0.126),
        (0.779, 0.11, 0.095),
        (0.79, 0, 0),
    ],
    0.85,
)
loft(
    ruby, 0, 0, [(0.438, 0.17, 0.137), (0.45, 0.185, 0.143), (0.47, 0.19, 0.147)], 0.85
)
cord(
    cream,
    [
        (0, 0.146, 0.459),
        (0, 0.15, 0.53),
        (0, 0.144, 0.63),
        (0, 0.144, 0.71),
        (0, 0.12, 0.76),
    ],
    0.005,
)
oval(gold, 0, 0.151, 0.682, 0.011, 0.008, 0.024)
oval(skin, 0, 0, 0.799, 0.083, 0.08, 0.08)
oval(ruby, 0, -0.077, 0.746, 0.217, 0.155, 0.086)
oval(red, 0, -0.068, 0.765, 0.214, 0.159, 0.071)
for s in [-1, 1]:
    cord(ruby, [(s * 0.04, 0.147, 0.501), (s * 0.12, 0.119, 0.566)], 0.009)
    cord(
        cream,
        [
            (s * 0.046, 0.107, 0.759),
            (s * 0.057, 0.151, 0.686),
            (s * 0.061, 0.154, 0.643),
        ],
        0.006,
    )
    oval(gold, s * 0.061, 0.155, 0.638, 0.009, 0.009, 0.016)
    cord(
        blue,
        [
            (s * 0.143, -0.181, 0.519),
            (s * 0.174, -0.08, 0.708),
            (s * 0.146, 0.01, 0.757),
            (s * 0.143, 0.116, 0.694),
            (s * 0.15, 0.115, 0.566),
            (s * 0.177, 0.042, 0.511),
        ],
        0.026,
    )
    oval(gold, s * 0.147, 0.132, 0.638, 0.025, 0.013, 0.022)
for j in range(21):
    z = 0.475 + j * 0.009
    cord("e0c7b4", [(-0.005, 0.149, z), (0.005, 0.149, z + 0.0015)], 0.00125, 6)
for s in [-1, 1]:
    cord(
        "ff5260",
        [(s * 0.032, 0.15, 0.5), (s * 0.083, 0.139, 0.543), (s * 0.112, 0.125, 0.557)],
        0.0027,
    )
    cord(
        "f17854",
        [
            (s * 0.073, 0.121, 0.748),
            (s * 0.086, 0.127, 0.726),
            (s * 0.089, 0.132, 0.69),
        ],
        0.003,
    )
bone("Pack", 0, -0.15, 0.714, 0.14, "Torso")


def pocket(c, y, w, d, z, h):
    loft(
        c,
        0,
        y,
        [
            (z + h * u, w * f, d * f)
            for u, f in [
                (0, 0),
                (0.012, 0.74),
                (0.05, 0.92),
                (0.15, 1),
                (0.78, 1),
                (0.91, 0.94),
                (0.98, 0.75),
                (1, 0),
            ]
        ],
        0.52,
    )


pocket(honey, -0.178, 0.173, 0.088, 0.414, 0.31)
pocket(gold, -0.192, 0.167, 0.089, 0.422, 0.308)
pocket(honey, -0.201, 0.172, 0.091, 0.579, 0.12)
pocket("ffcb25", -0.202, 0.175, 0.094, 0.594, 0.126)
pocket("f48714", -0.267, 0.122, 0.039, 0.449, 0.125)
pocket("ffbb16", -0.274, 0.119, 0.039, 0.458, 0.108)
cord(blue, [(-0.1, -0.305, 0.532), (0, -0.315, 0.532), (0.1, -0.305, 0.532)], 0.005)
oval(teal, 0.066, -0.32, 0.518, 0.009, 0.008, 0.02)
oval(cream, 0, -0.299, 0.643, 0.041, 0.009, 0.041)
oval(teal, 0, -0.308, 0.643, 0.033, 0.005, 0.033)
cord(
    cream, [(-0.024, -0.314, 0.636), (0, -0.314, 0.659), (0.024, -0.314, 0.636)], 0.005
)
# Stitched binding, side gussets, webbing and a contrasting carry handle.
cord(
    blue,
    [
        (-0.061, -0.198, 0.711),
        (-0.048, -0.226, 0.753),
        (0, -0.232, 0.764),
        (0.048, -0.226, 0.753),
        (0.061, -0.198, 0.711),
    ],
    0.009,
)
for s in [-1, 1]:
    cord(
        honey,
        [
            (s * 0.119, -0.268, 0.425),
            (s * 0.151, -0.248, 0.458),
            (s * 0.157, -0.249, 0.572),
            (s * 0.144, -0.274, 0.601),
        ],
        0.0055,
    )
    cord(
        blue,
        [
            (s * 0.101, -0.284, 0.603),
            (s * 0.101, -0.276, 0.556),
            (s * 0.101, -0.283, 0.542),
        ],
        0.009,
    )
    oval("453b42", s * 0.101, -0.291, 0.58, 0.017, 0.007, 0.021)
    oval("cee6d7", s * 0.101, -0.298, 0.582, 0.01, 0.003, 0.006)
    oval("e98519", s * 0.163, -0.181, 0.488, 0.023, 0.068, 0.066)
    cord(
        "ffd56c",
        [
            (s * 0.175, -0.232, 0.517),
            (s * 0.187, -0.18, 0.516),
            (s * 0.174, -0.127, 0.517),
        ],
        0.004,
    )
for i in range(23):
    x = (i - 11) * 0.011
    cord(
        "ffefad",
        [
            (x, -0.296 + 0.013 * (x / 0.127) ** 4, 0.618),
            (x + 0.005, -0.296 + 0.013 * (x / 0.127) ** 4, 0.618),
        ],
        0.00135,
        6,
    )
bone("Head", 0, 0, 0.797, 0.22, "Torso")
loft(
    skin,
    0,
    0,
    [
        (0.786, 0, 0, 0.058),
        (0.796, 0.09, 0.108, 0.057),
        (0.825, 0.168, 0.176, 0.048),
        (0.88, 0.256, 0.228, 0.03),
        (0.94, 0.296, 0.262, 0.012),
        (1.04, 0.3, 0.281),
        (1.17, 0.288, 0.265),
        (1.27, 0.206, 0.195),
        (1.31, 0, 0),
    ],
    0.94,
    48,
)
oval(skin, 0, 0.277, 0.964, 0.032, 0.021, 0.023)
cord(
    "913d36",
    [
        (-0.064, 0.26, 0.908),
        (-0.036, 0.269, 0.894),
        (0, 0.271, 0.889),
        (0.036, 0.269, 0.894),
        (0.064, 0.26, 0.908),
    ],
    0.006,
)
for s in [-1, 1]:
    oval(skin, s * 0.296, 0.01, 0.963, 0.054, 0.046, 0.075, s * 0.26)
    oval(shadow, s * 0.314, 0.048, 0.966, 0.025, 0.009, 0.04)
    cord(
        "ffb382",
        [
            (s * 0.31, 0.058, 0.944),
            (s * 0.323, 0.057, 0.966),
            (s * 0.311, 0.059, 0.982),
        ],
        0.0052,
    )
    oval("fa8e73", s * 0.179, 0.219, 0.94, 0.047, 0.012, 0.021)
    for j in range(3):
        oval(
            "cf7555",
            s * (0.158 + 0.018 * j),
            0.233 - 0.011 * j,
            0.955 + 0.006 * (j % 2),
            0.004,
            0.006,
            0.004,
        )
    cord(
        hair,
        [
            (s * 0.054, 0.264, 1.119),
            (s * 0.111, 0.251, 1.136),
            (s * 0.159, 0.223, 1.129),
        ],
        0.012,
    )
    bone("Eye" + str(s + 1), s * 0.109, 0.255, 1.017, 0.05, "Head")
    for c, u, y, z, w, d, h in [
        (hair, 0.111, 0.254, 1.025, 0.061, 0.025, 0.083),
        (cream, 0.111, 0.257, 1.018, 0.06, 0.026, 0.081),
        ("642e24", 0.103, 0.276, 1.017, 0.043, 0.017, 0.065),
        ("24172b", 0.103, 0.283, 1.023, 0.036, 0.014, 0.054),
        ("ffffff", 0.091, 0.296, 1.05, 0.015, 0.005, 0.019),
        ("ffd589", 0.118, 0.292, 0.981, 0.008, 0.006, 0.008),
    ]:
        oval(c, s * u, y, z, w, d, h)
active = "Head"
oval(hair, 0, -0.073, 1.1, 0.327, 0.255, 0.284)
oval(hair, 0, 0.002, 1.217, 0.324, 0.29, 0.183)
for s in [-1, 1]:
    oval(hair, s * 0.272, 0.088, 1.135, 0.049, 0.075, 0.134, s * -0.17)
    for j in range(5):
        oval(
            hair,
            s * (0.25 - 0.054 * j),
            -0.121 - 0.033 * j,
            1.016 - 0.015 * j,
            0.069,
            0.071,
            0.137,
            -s * 0.24,
        )
for i in range(8):
    oval(
        lock if i % 3 == 1 else hair,
        (i - 3.5) * 0.073,
        0.205 - abs(i - 3.5) * 0.021,
        1.244 - 0.012 * abs(i - 3.5),
        0.082,
        0.104,
        0.133,
        0.69 if i < 6 else -0.53,
    )
for i in range(17):
    a = (i - 8) * 0.153
    u = sin(a)
    v = cos(a)
    oval(
        "3b2131" if i % 3 else "462534",
        0.27 * u,
        -0.066 - 0.213 * v,
        1.057 + 0.016 * sin(i * 2),
        0.061,
        0.046,
        0.114,
        0.24 + 0.38 * u,
    )
    cord(
        "512b37",
        [
            (0.277 * u, -0.067 - 0.232 * v, 1.054),
            (0.27 * u + 0.014, -0.061 - 0.243 * v, 1.13),
            (0.21 * u + 0.044, -0.061 - 0.218 * v, 1.243),
        ],
        0.0021,
        6,
    )
bone("Tuft", 0, 0, 1.342, 0.11, "Head")
oval(lock, 0.033, 0.021, 1.384, 0.047, 0.052, 0.096, 0.95)
oval(hair, -0.021, 0, 1.393, 0.044, 0.041, 0.074, -0.55)
for s in [-1, 1]:
    k = str(s + 1)
    x = 0.192 * s
    bone("Arm" + k, x, 0, 0.696, 0.139, "Torso")
    oval(red, x + s * 0.024, 0, 0.632, 0.076, 0.087, 0.132, -s * 0.3)
    bone("Elbow" + k, s * 0.235, 0, 0.552, 0.108, "Arm" + k)
    oval(red, s * 0.239, 0.012, 0.516, 0.069, 0.072, 0.092)
    oval(ruby, s * 0.244, 0.019, 0.466, 0.067, 0.071, 0.035)
    oval(cream, s * 0.244, 0.022, 0.453, 0.064, 0.065, 0.024)
    oval(skin, s * 0.244, 0.028, 0.411, 0.054, 0.059, 0.064)
    for j in range(4):
        oval(skin, s * 0.25, 0.073 - j * 0.027, 0.38 + 0.004 * j, 0.039, 0.019, 0.037)
    oval(skin, s * 0.212, 0.071, 0.418, 0.027, 0.033, 0.04, s * 0.34)
    x = s * 0.093
    bone("Thigh" + k, x, 0, 0.459, 0.127, "Torso")
    loft(
        denim,
        x,
        0,
        [
            (0.279, 0.072, 0.078),
            (0.294, 0.09, 0.093),
            (0.355, 0.092, 0.103),
            (0.437, 0.086, 0.113),
            (0.464, 0.053, 0.079),
            (0.47, 0, 0),
        ],
        0.86,
    )
    loft(
        blue,
        x,
        0,
        [(0.276, 0.081, 0.088), (0.282, 0.091, 0.095), (0.306, 0.091, 0.097)],
    )
    oval(skin, x, 0.005, 0.264, 0.069, 0.069, 0.076)
    bone("Knee" + k, x, 0, 0.251, 0.121, "Thigh" + k)
    oval(skin, x, 0, 0.208, 0.062, 0.063, 0.072)
    loft(
        cream,
        x,
        0,
        [
            (0.092, 0.058, 0.06),
            (0.17, 0.066, 0.066),
            (0.197, 0.068, 0.068),
            (0.2, 0.062, 0.062),
        ],
    )
    loft(teal, x, 0, [(0.166, 0.067, 0.067), (0.18, 0.068, 0.068)])
    bone("Foot" + k, x, 0, 0.111, 0.07, "Knee" + k)
    for c, z, h, w, d in [
        (blue, 0.001, 0.022, 0.092, 0.144),
        (cream, 0.017, 0.046, 0.096, 0.148),
        (red, 0.051, 0.074, 0.09, 0.142),
    ]:
        loft(
            c,
            x,
            0.038,
            [
                (z, 0, 0),
                (z + 0.002, w * 0.92, d * 0.92),
                (z + h * 0.28, w, d),
                (z + h * 0.76, w * 0.98, d * 0.98),
                (z + h, w * 0.84, d * 0.85),
                (z + h + 0.001, 0, 0),
            ],
            0.72,
        )
    oval(red, x, 0, 0.114, 0.085, 0.098, 0.051)
    oval(cream, x, 0.141, 0.077, 0.081, 0.045, 0.039)
    for j in range(6):
        cord(
            "31344a",
            [
                (x - 0.08, -0.041 + j * 0.033, 0.01),
                (x + 0.08, -0.041 + j * 0.033, 0.01),
            ],
            0.005,
            6,
        )
    cord(
        cream,
        [
            (x + s * 0.079, -0.047, 0.092),
            (x + s * 0.092, 0.017, 0.08),
            (x + s * 0.087, 0.076, 0.103),
        ],
        0.008,
    )
    cord(
        honey,
        [(x - 0.043, -0.092, 0.1), (x, -0.104, 0.091), (x + 0.043, -0.092, 0.1)],
        0.004,
    )
    oval(gold, x, -0.094, 0.114, 0.027, 0.016, 0.044)
    for j in range(3):
        cord(
            cream,
            [
                (x - 0.045, 0.067 + j * 0.019, 0.143 - j * 0.006),
                (x, 0.067 + j * 0.019, 0.158 - j * 0.009),
                (x + 0.045, 0.067 + j * 0.019, 0.143 - j * 0.006),
            ],
            0.007,
        )
mesh = b.data.meshes.new("Xiaoman")
mesh.from_pydata(verts, [], faces)
mesh.update()
obj = b.data.objects.new("Xiaoman", mesh)
b.context.collection.objects.link(obj)
attr = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
for i, c in enumerate(cols):
    attr.data[i].color_srgb = [int(c[j : j + 2], 16) / 255 for j in (0, 2, 4)] + [1]
for p in mesh.polygons:
    p.use_smooth = True
rig = b.data.armatures.new("Skeleton")
arm = b.data.objects.new("Explorer", rig)
b.context.collection.objects.link(arm)
b.context.view_layer.objects.active = arm
arm.select_set(True)
b.ops.object.mode_set(mode="EDIT")
for name, (a, d, parent) in bones.items():
    joint = rig.edit_bones.new(name)
    joint.head = a
    joint.tail = d
    if parent:
        joint.parent = rig.edit_bones[parent]
b.ops.object.mode_set(mode="OBJECT")
obj.parent = arm
obj.modifiers.new("Skin", "ARMATURE").object = arm
for key in bones:
    obj.vertex_groups.new(name=key).add(
        [i for i, n in enumerate(weights) if n == key], 1, "REPLACE"
    )
b.context.preferences.filepaths.save_version = 0
b.ops.wm.save_as_mainfile(filepath=os.path.abspath("boy.blend"))
b.ops.export_scene.gltf(
    filepath=os.path.abspath("public/boy.glb"),
    export_vertex_color="ACTIVE",
    export_format="GLB",
)
