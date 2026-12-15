import * as T from 'three'
import sealContours from './public/sjtu-relief.json' with { type: 'json' }
import {
  scene,
  box,
  instance,
  solid,
  post,
  orb,
  path,
  line,
  paving,
  label,
  bank,
  lake,
  inside,
  rnd,
  mesh,
  flush,
  clock,
  V,
} from './world.js'
const red = 'brick',
  tile = 'plaza',
  stone = 'stone',
  ink = 0x293c40,
  bronze = 0x825334,
  iron = 0x40515a,
  sand = 0xd4c7ac,
  trim = 0x99594b,
  white = 0xf8e8c9
// Forecourt: paving, three changes of grade, western return and diagonal landings.
paving(
  [
    [-26, 2],
    [27, 2],
    [27, 38],
    [20, 43],
    [-2, 42],
    [-14, 48],
    [-26, 48],
  ],
  0.008,
  tile,
  -0.08,
  false,
)
const terraceLip = Array.from({ length: 61 }, (_, k) => [24 - k, bank(24 - k) - 5])
paving(
  [
    [-46, 48],
    [-28, 46],
    [-12, 45],
    [-6, 39],
    [4, 37],
    [9, 32],
    [15, 28],
    [26, 30],
    [28, 44],
    [27, 49],
    ...terraceLip,
    [-42, 55],
  ],
  0.022,
  stone,
  -0.09,
  false,
)
path(terraceLip, 0.22, 0.037, 0xe9dfcc)
for (const x of [-36, 24]) {
  const s = x < 0 ? -1 : 1
  paving(
    [
      [x, bank(x) - 5],
      [x, bank(x)],
      [x + s * 1.6, bank(x)],
      [x + s * 1.6, bank(x) - 5],
    ],
    0.05,
    stone,
    -1.12,
    false,
  )
}
for (let x = -25; x <= 26; x += 3.2) box(x, 0.016, 23, 0.063, 0.01, 29, trim)
for (let z = 13; z < 38; z += 3.2) box(0.6, 0.017, z, 51, 0.012, 0.071, trim)
for (let i = 0; i < 6; i++) {
  const k = i * 0.38,
    h = 0.15 * (i + 1),
    a = [
      [-25, 2],
      [26, 2],
      [26, 10 - k],
      [14, 10 - k],
      [9, 15 - k],
      [-9 - k * 0.44, 15 - k],
      [-16 - k, 22 - k * 0.44],
      [-16 - k, 37],
      [-18 - k, 39 - k * 0.3],
      [-25, 39 - k * 0.3],
    ]
  paving(a, h, i === 5 ? tile : stone, i * 0.15 - 0.02)
  path(a.slice(2), 0.084, h + 0.006, sand)
}
box(26.5, 0.46, 4, 1, 0.92, 5.7, red, true)
box(26.5, 0.46, 8, 1, 0.92, 4, red, true)
box(-26.5, 0.46, 4, 3, 0.92, 4, red, true)
for (let i = 0; i < 6; i++)
  box(-25.19 - i * 0.38, 0.45 - 0.075 * i, 23, 0.385, 0.9 - 0.15 * i, 32, stone, true)
box(0, 0.44, 0.08, 54, 0.88, 4.1, red, true)
for (let i = 0; i < 5; i++) {
  const h = 1.05 + i * 0.15
  paving(
    [
      [-28, -4],
      [27, -4],
      [27, 6],
      [11, 6],
      [11, 9.3 - i * 0.39],
      [-6, 9.3 - i * 0.39],
      [-6, 6],
      [-28, 6],
    ],
    h,
    i === 4 ? tile : stone,
    0.87 + i * 0.15,
  )
}
for (let i = 0; i < 6; i++) box(0, 1.725 + 0.15 * i, 2.55 - i * 0.37, 18, 0.15, 0.38, stone, true)
box(0, 2.095, -2.54, 18, 0.91, 6.12, stone, true)
// west side access steps, providing a continuous loop
for (let i = 0; i < 11; i++)
  box(-27.8 - i * 0.37, (1.65 - i * 0.15) / 2, 4, 0.38, 1.65 - i * 0.15, 4, stone, true)
label('包玉刚图书馆', 0, 5.98, -3.008, 4.68, 0.39, '#f9d986')
label('包玉刚图书馆', 9.04, 10.7, 1.16, 1.18, 7.15, '#ffdb73', 0, true)
for (let s of [-1, 1]) {
  let x = s * 6.68
  box(x, 2.94, 0.14, 1.14, 0.8, 1.4, 0x979c90, true)
  box(x, 3.38, 0.14, 1.25, 0.13, 1.5, sand)
  // carved entrance guardians
  for (let [y, z, w, h, d] of [
    [3.81, 0.03, 0.8, 1, 0.93],
    [4.33, 0.24, 0.85, 0.83, 0.85],
    [4.27, 0.57, 0.55, 0.32, 0.39],
  ])
    orb(x, y, z, w, h, d, 0x90998a)
  for (let j = 0; j < 12; j++)
    orb(x + Math.cos(j * 0.524) * 0.42, 4.36 + Math.sin(j * 0.524) * 0.4, 0.24, 0.23, 0.24, 0.25, 0x7b897e)
  for (let k of [-1, 1]) {
    orb(x + k * 0.23, 3.68, 0.49, 0.31, 0.54, 0.29, 0x858f83)
    orb(x + k * 0.17, 4.41, 0.602, 0.11, 0.1, 0.1, 0x384d4d)
    orb(x + k * 0.19, 4.5, 0.586, 0.264, 0.09, 0.127, 0xb2b1a2)
    orb(x + k * 0.295, 4.61, 0.41, 0.18, 0.26, 0.155, 0x858d82)
    orb(x + k * 0.236, 3.53, 0.61, 0.33, 0.18, 0.26, 0x8f998e)
    orb(x + k * 0.207, 4.19, 0.687, 0.072, 0.112, 0.066, 0xc7c1a8)
    for (let i = -1; i <= 1; i++) orb(x + k * 0.238 + i * 0.084, 3.495, 0.695, 0.087, 0.087, 0.095, 0xb6b8a6)
  }
  orb(x, 4.335, 0.732, 0.239, 0.112, 0.091, 0x5b665d)
  orb(x, 4.195, 0.703, 0.34, 0.062, 0.066, 0x596359)
  box(x, 3.32, 0.14, 1.22, 0.052, 1.47, 0x686d62)
  box(x, 2.63, 0.14, 1.23, 0.13, 1.51, 0xb0b4a4)
  for (let i = -2; i <= 2; i++) orb(x + i * 0.18, 3.055, 0.843, 0.112, 0.13, 0.063, 0xb3b6a6)
}
// North parking lot, east service road, western lakeside footpath
box(-11, 0.001, -40.8, 60, 0.035, 16, 'road')
box(-14, 0.016, -49.8, 45, 0.075, 5.7, stone)
for (let i = 0; i < 17; i++) box(-36 + i * 2.73, 0.064, -49.8, 0.09, 0.016, 5.65, white)
path(
  [
    [-43, -40],
    [21, -40],
    [49, -12],
    [31, 9],
    [31, 37],
    [37, 64],
    [52, 83],
  ],
  7,
  0.012,
  'road',
)
path(
  [
    [31, 31],
    [115, 31],
  ],
  6,
  0.011,
  'road',
)
path(
  [
    [-145, -26],
    [-48, -60],
    [80, -93],
  ],
  7,
  0.01,
  'road',
)
path(
  [
    [-62, -24],
    [-56, -35],
    [-43, -40],
    [-37, -53],
    [-43, -61],
  ],
  4,
  0.012,
  'road',
)
path(
  [
    [-58, -35],
    [-60, -21],
    [-60, -8],
    [-58, 2],
    [-52, 10],
    [-47, 23],
    [-42, 32],
    [-42, 46],
    [-38, 53],
    [-24, 52],
  ],
  2.4,
  0.019,
  stone,
)
paving(
  [
    [-8, -33.5],
    [8, -33.5],
    [8, -24],
    [-8, -24],
  ],
  0.023,
  stone,
  -0.06,
  false,
)
for (let x of [-5.4, 5.4]) {
  post(x, 0.41, -29, 0.15, 0.82, iron, true)
  post(x, 0.69, -29, 0.16, 0.1, white)
}
for (let x of [-48, -31, -18, 3, 16]) {
  box(x, 0.019, -35, 0.69, 0.018, 0.56, ink)
  for (let j = 0; j < 8; j++) box(x - 0.28 + j * 0.08, 0.032, -35, 0.038, 0.016, 0.53, 0x72797a)
}
path(
  [
    [-57, -14],
    [-58, -14],
    [-60, -17],
  ],
  3,
  0.024,
  stone,
)
path(
  [
    [-43, 30],
    [-28, 30],
    [-25, 30],
  ],
  2.4,
  0.024,
  stone,
)
for (let i = 0; i < 8; i++) box(-38 + i * 7.2, 0.03, -40, 3, 0.02, 0.12, white)
for (let i = 0; i < 9; i++) box(30.7, 0.035, 15 + i * 0.62, 5.9, 0.015, 0.31, white)
for (let i = 1; i < lake.length; i++) {
  let [x, z] = lake[i - 1],
    [u, v] = lake[i]
  if (x >= -36 && x < 25 && z < 65 && v < 65 && v > 47 && z > 47 && u >= -36) continue
  box(
    (x + u) / 2,
    -0.52,
    (z + v) / 2,
    Math.hypot(x - u, z - v) + 0.26,
    1.14,
    0.52,
    stone,
    false,
    -Math.atan2(v - z, u - x),
  )
}
for (let i = 0; i < 6; i++) {
  let top = -0.16 * (i + 1),
    edge = Array.from({ length: 61 }, (_, k) => [k - 36, bank(k - 36) - 5 + i * 0.84])
  paving(
    [
      ...edge,
      ...edge
        .slice()
        .reverse()
        .map(([x, z]) => [x, z + 0.85]),
    ],
    top,
    stone,
    top - 0.21,
    false,
  )
  path(edge, 0.13, top + 0.011, 0x9d856f)
}
// Terrace cuts through grass plane; remove the turf back to top step in world.js.
// Siyuan monument and stepped granite fountain.
const mx = 16,
  mz = 32
for (let i = 0; i < 3; i++) {
  post(mx, 0.067 + i * 0.045, mz, 13.8 - i * 1.14, 0.07, i % 2 ? 0xb5987e : 0xe5d6b6)
}
for (let s of [-1, 1]) {
  box(mx + s * 2.92, 0.36, mz, 0.24, 0.58, 8.24, 0xb39f8e, true)
  box(mx, 0.36, mz + s * 4, 5.9, 0.58, 0.24, 0xb39f8e, true)
}
box(mx, 0.32, mz, 5.8, 0.48, 8, 0x295960, true)
for (let i = 0; i < 4; i++) {
  post(mx, 0.84 + i * 0.43, mz, 4.35 - i * 0.06, 0.424, i % 2 ? 0xac9980 : 0xbaaa92, true)
  for (let n = 0; n < 16; n++) {
    let a = (n * Math.PI) / 8,
      rad = 2.179 - i * 0.03
    box(
      mx + rad * Math.sin(a),
      0.84 + i * 0.43,
      mz + rad * Math.cos(a),
      0.019,
      0.41,
      0.011,
      0x806f5d,
      false,
      a,
    )
  }
  post(mx, 1.05 + i * 0.43, mz, 4.38 - i * 0.06, 0.026, 0x8a7661)
}
post(mx, 2.48, mz, 2.6, 0.35, sand, true)
post(mx, 2.81, mz, 1.72, 0.39, 0xb19d83, true)
// Double-sided cast relief. Contours traced from the university's official
// 2048 px rasterization of /resource/assets/img/svg/Min-logo-pic.svg.
// Each outline is followed by its counters (letter interiors, chain links, etc.).
{
  const points = (coords) => {
    const result = []
    for (let i = 0; i < coords.length; i += 2)
      result.push(new T.Vector2((coords[i] - 1020) * 0.00114, (1020 - coords[i + 1]) * 0.00114))
    return result
  }
  const relief = new T.ExtrudeGeometry(
    sealContours.map(([outline, ...holes]) => {
      const shape = new T.Shape(points(outline))
      shape.holes = holes.map((hole) => new T.Path(points(hole)))
      return shape
    }),
    { depth: 0.032, bevelThickness: 0.002, bevelSize: 0.0015, bevelSegments: 1 },
  )
  const brass = new T.MeshStandardMaterial({ color: 0xf4bf69, metalness: 0.38, roughness: 0.43 })
  const patina = new T.MeshStandardMaterial({ color: 0x513226, metalness: 0.24, roughness: 0.62 })
  const plate = mesh(new T.CylinderGeometry(1.176, 1.176, 0.16, 144), patina, true)
  plate.rotation.x = Math.PI / 2
  plate.position.set(mx, 4.16, mz)
  for (const side of [-1, 1]) {
    const face = mesh(relief, brass, true)
    face.rotation.y = side < 0 ? Math.PI : 0
    face.position.set(mx, 4.16, mz + side * 0.08)
  }
}
for (let [i, c] of [...'饮水思源'].entries()) {
  let a = (i - 1.5) * 0.29
  label(c, mx + 2.21 * Math.sin(a), 1.64, mz + 2.21 * Math.cos(a), 0.61, 0.69, '#ffda76', a)
}
// Slanting, hollow granite sails on the lake
for (let j = 0; j < 3; j++) {
  const x = -1 + j * 3.2,
    z = 85 + j * 0.65,
    h = [5.6, 7.37, 4.8][j]
  const outer = new T.Shape()
  outer.moveTo(-0.75, 0)
  outer.quadraticCurveTo(-1.31, h * 0.48, 2.28, h)
  outer.quadraticCurveTo(1.53, h * 0.38, 2.53, 0)
  outer.closePath()
  const eye = new T.Path()
  eye.moveTo(-0.23, 0.58)
  eye.quadraticCurveTo(-0.49, h * 0.43, 1.69, h - 0.95)
  eye.quadraticCurveTo(0.88, h * 0.36, 1.86, 0.58)
  eye.closePath()
  outer.holes.push(eye)
  const m = mesh(
    new T.ExtrudeGeometry(outer, { depth: 0.88, bevelSize: 0.064, bevelThickness: 0.085, bevelSegments: 3 }),
    new T.MeshStandardMaterial({ color: 0xe9e6d2, emissive: 0x232221 }),
    true,
  )
  m.position.set(x, -1.16, z)
  m.rotation.y = 0.41
}
// Fountain spray west of the library axis
const jet = new T.BufferGeometry(),
  drops = []
for (let i = 0; i < 5; i++)
  for (let j = 0; j < 140; j++) {
    const a = i * 1.257,
      t = rnd(),
      r = 1 + t * 7
    drops.push(
      -37 + Math.cos(a) * r + rnd() * 0.18,
      -0.99 + t * (1 - t) * 13 + rnd() * 0.22,
      100 + Math.sin(a) * r + rnd() * 0.18,
    )
  }
jet.setAttribute('position', new T.Float32BufferAttribute(drops, 3))
scene.add(
  new T.Points(jet, new T.PointsMaterial({ color: 0xf0ffff, size: 0.126, transparent: true, opacity: 0.69 })),
)
// Island and Yanyun pavilion
post(22, -0.49, 171, 19, 1.89, 0x659642)
post(22, 0.56, 171, 6, 0.38, stone)
for (let i = 0; i < 6; i++)
  post(22 + Math.cos(i * 1.047) * 2, 2.33, 171 + Math.sin(i * 1.047) * 2, 0.23, 3.26, 0x952e21)
for (let i = 0; i < 3; i++)
  instance(new T.ConeGeometry(3.96 - i * 0.72, 1.5, 6), 22, 4.45 + i * 0.51, 171, 1, 1, 1, 0x3d4449)
post(22, 6.55, 171, 0.25, 0.91, bronze)
// Bent timber pier at west shore
for (let i = 0; i < 59; i++) {
  let x = -42 - i * 0.42,
    z = 57 + i * 0.24 - 0.88 * Math.sin(i * 0.13)
  box(x, 0.093, z, 0.49, 0.174, 2.48, 0x965632, false, 0.49)
  if (i % 4 === 0)
    for (let s of [-1, 1]) {
      post(x + s * 0.56, 0.45, z + s * 1.04, 0.1, 1.4, iron)
      line(
        [x + s * 0.56, 1, z + s * 1.04],
        [x - 1.68 + s * 0.56, 1, 57 + (i + 4) * 0.24 - 0.88 * Math.sin((i + 4) * 0.13) + s * 1.04],
        0.077,
        trim,
      )
    }
}
// Outdoor furniture
const rim = new T.TorusGeometry(0.329, 0.031, 6, 28),
  gear = new T.TorusGeometry(0.11, 0.018, 5, 18)
function bike(x, z, i) {
  const c = [0xe3ac18, 0x38b3bb, 0x3668ad, 0xdf5737, iron][i % 5]
  for (let s of [-1, 1]) {
    instance(rim, x + s * 0.57, 0.4, z, 1, 1, 1, ink)
    for (let k = 0; k < 5; k++)
      line(
        [x + s * 0.57, 0.4, z],
        [x + s * 0.57 + Math.cos(k * 1.257) * 0.31, 0.4 + Math.sin(k * 1.257) * 0.31, z],
        0.009,
        0xa3aeae,
      )
    line([x + s * 0.57, 0.4, z], [x, 0.39, z], 0.036, c)
    line([x + s * 0.57, 0.4, z], [x + s * 0.29, 1.06, z], 0.048, c)
    line([x + s * 0.29, 0.92, z], [x, 0.39, z], 0.048, c)
  }
  instance(gear, x, 0.39, z + 0.04, 1, 1, 1, ink)
  line([x - 0.27, 0.83, z], [x + 0.29, 0.88, z], 0.052, c)
  box(x - 0.3, 1.08, z, 0.27, 0.074, 0.15, ink)
  box(x + 0.32, 1.12, z, 0.074, 0.054, 0.53, iron)
  box(x + 0.61, 0.885, z, 0.31, 0.028, 0.38, c)
  for (let s of [-1, 1]) {
    box(x + 0.61, 1.12, z + s * 0.19, 0.31, 0.021, 0.023, c)
    box(x + 0.61 + s * 0.15, 1.12, z, 0.023, 0.021, 0.38, c)
    for (let j = -2; j <= 2; j++) {
      box(x + 0.61 + j * 0.07, 1, z + s * 0.19, 0.014, 0.24, 0.014, c)
      box(x + 0.61 + s * 0.15, 1, z + j * 0.09, 0.014, 0.24, 0.014, c)
    }
  }
}
for (let i = 0; i < 24; i++) {
  if ([6, 7, 8, 9, 10, 17, 18].includes(i)) continue
  let z = 15 + i * 0.96,
    x = 27.45 + rnd() * 0.41
  bike(x, z, i)
  solid(
    [
      [x - 1, z - 0.22],
      [x + 1, z - 0.22],
      [x + 1, z + 0.22],
      [x - 1, z + 0.22],
    ],
    1.14,
  )
}
const tyre = new T.CylinderGeometry(0.35, 0.35, 0.24, 24),
  hub = new T.CylinderGeometry(0.22, 0.22, 0.266, 16),
  axle = new T.Quaternion().setFromAxisAngle(new V(0, 0, 1), Math.PI / 2)
for (let i = 0; i < 7; i++) {
  let x = -33 + i * 5.5,
    z = -49.3,
    color = [0xe0e5ed, 0x325370, 0x893431, 0xc7cccb][i % 4]
  box(x, 0.65, z, 1.84, 0.69, 4.21, color, true)
  box(x, 1.19, z - 0.25, 1.62, 0.54, 2.25, 0x294054)
  box(x, 1.5, z - 0.25, 1.67, 0.08, 2.34, color, true)
  box(x, 0.46, z + 2.12, 1.3, 0.22, 0.06, ink)
  box(x, 0.51, z + 2.16, 0.47, 0.16, 0.04, 0x167cb8)
  for (let s of [-1, 1]) {
    box(x + s * 0.62, 0.82, z + 2.13, 0.45, 0.18, 0.046, white)
    box(x + s * 0.68, 0.84, z - 2.13, 0.41, 0.18, 0.046, 0xe13232)
    box(x + s * 0.814, 1.21, z - 0.25, 0.055, 0.56, 0.1, ink)
    box(x + s * 0.98, 1.1, z + 0.77, 0.26, 0.16, 0.14, color)
    for (let k of [-1, 1]) {
      let wx = x + s * 0.88,
        wz = z + 1.38 * k
      instance(tyre, wx, 0.415, wz, 1, 1, 1, ink, axle)
      instance(hub, wx, 0.415, wz, 1, 1, 1, 0xb2b9c3, axle)
      line([x + s * 0.84, 1.48, z - 0.25 + 1.13 * k], [x + s * 0.86, 0.95, z - 0.25 + 1.72 * k], 0.096, color)
    }
  }
  for (let k of [-1, 1])
    instance(
      new T.BoxGeometry(1.62, 0.07, 0.78),
      x,
      1.21,
      z - 0.25 + k * 1.42,
      1,
      1,
      1,
      0x355263,
      new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), k * 0.73),
    )
}
for (let [x, z] of [
  [-32, 52],
  [-17, 50],
  [2, 46],
  [22, 47],
  [-35, 28],
]) {
  for (let j = 0; j < 5; j++) {
    box(x, 0.5, z + j * 0.116, 2.32, 0.064, 0.102, 0xb36936)
    box(x, 0.59 + j * 0.116, z, 2.32, 0.1, 0.073, 0xa4582c)
  }
  for (let s of [-1, 1]) box(x + 0.89 * s, 0.28, z + 0.23, 0.1, 0.54, 0.52, iron)
  solid(
    [
      [x - 1.16, z],
      [x + 1.16, z],
      [x + 1.16, z + 0.56],
      [x - 1.16, z + 0.56],
    ],
    0.54,
  )
}
for (let [x, z] of [
  [-29, 44],
  [-48, 15],
  [-58, -6],
  [-55, -32],
  [-27, -35],
  [16, -39],
  [26, 25],
  [24, 44],
  [-14, 46],
  [37, 38],
]) {
  post(x, 2.49, z, 0.112, 4.97, iron, true)
  post(x, 0.34, z, 0.29, 0.64, ink)
  post(x, 4.88, z, 0.74, 0.065, ink)
  post(x, 5.1, z, 0.55, 0.36, white)
  post(x, 5.31, z, 0.83, 0.1, ink)
}
// Curving pale facade of the Cheng Ji Art Museum on the western landing
for (let i = 0; i < 13; i++) {
  let a = (i - 6) * 0.105,
    x = -106 + Math.cos(a) * 19,
    z = 57 + Math.sin(a) * 19
  box(x, 4, z, 10, 8, 3, 0xdadcd6, false, -a)
  box(x + 4.91 * Math.cos(a), 4.6, z + 4.91 * Math.sin(a), 0.32, 5.2, 2.88, 0x416d80, false, -a)
  box(x, 8.26, z, 11, 0.43, 3.19, 0xf6f5eb, false, -a)
  for (let k of [2.4, 5.7, 7.6])
    box(x + 5.08 * Math.cos(a), k, z + 5.08 * Math.sin(a), 0.37, 0.14, 2.92, 0xf7eee5, false, -a)
}
// eastern and southern skyline
for (let [x, z, w, h, d] of [
  [-90, 205, 34, 14, 22],
  [-15, 258, 35, 15, 22],
  [-13, -99, 84, 14, 17],
]) {
  box(x, h / 2, z, w, h, d, red)
  for (let j = 2; j < h; j += 3.6) {
    for (let k = -w / 2 + 2; k < w / 2 - 1; k += 3) box(x + k, j, z - d / 2, 2.48, 1.83, 0.24, 0x496176)
    for (let k = -d / 2 + 2; k < d / 2 - 1; k += 3) box(x - w / 2, j, z + k, 0.21, 1.74, 2.5, 0x496176)
  }
  box(x, h, z, w + 0.33, 0.28, d + 0.33, white)
}
flush()
