import * as T from 'three'
import {
  box,
  post,
  orb,
  line,
  mesh,
  instance,
  solid,
  flush,
  label,
  scene,
  gateAngle as A,
  southPoint as point,
  southLocal,
  inside,
  lake,
} from './world.js'
import { tree, finishTrees } from './garden.js'

// Metres in the eagle / flag / gate frame. The bridge straddles Dongxin River.
const ivory = 0xf6f3e8,
  trim = 0xabb3b2,
  metal = 0x40515b,
  blue = 0x33515e,
  gold = 0xd4a556,
  stone = 0xc2b9a8,
  coal = 0x33373a
const sides = [-1, 1],
  vec = (x, y, z) => {
    const [u, v] = point(x, z)
    return [u, y, v]
  }
function b(x, y, z, w, h, d, c, block = false, angle = 0) {
  box(...vec(x, y, z), w, h, d, c, block, A + angle)
}
function o(x, y, z, w, h, d, c) {
  orb(...vec(x, y, z), w, h, d, c)
}
function pole(x, y, z, w, h, c, block = false) {
  post(...vec(x, y, z), w, h, c, block)
}
function rod(a, b, w, c) {
  line(vec(...a), vec(...b), w, c)
}
function sign(txt, x, y, z, w, h, color, a = 0) {
  label(txt, ...vec(x, y, z), w, h, color, A + a)
}
function object(geo, mat, x, y, z, angle = 0, cast = true) {
  const m = mesh(geo, mat, cast)
  m.position.set(...vec(x, y, z))
  m.rotation.y = A + angle
  return m
}
const paint = (c, opts = {}) => new T.MeshStandardMaterial({ color: c, ...opts })
function strip(points, width, y, c) {
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [u, v] = points[i]
    b(
      (x + u) / 2,
      y - 0.025,
      (z + v) / 2,
      Math.hypot(u - x, v - z) + 0.035,
      0.05,
      width,
      c,
      false,
      -Math.atan2(v - z, u - x),
    )
  }
}
function disc(x, y, z, r, h, c) {
  const m = object(new T.CylinderGeometry(r, r, h, 80), paint(c), x, y, z)
  return m
}
function decal(map, x, y, z, w, h, a = 0) {
  const mat = paint(0xffffff, { map, transparent: true, alphaTest: 0.05 })
  return object(new T.PlaneGeometry(w, h), mat, x, y, z, a, false)
}
function bed(x, z, w, d, y = 0.05) {
  b(x, y + 0.22, z, w, 0.44, d, 0x988371, true)
  b(x, y + 0.45, z, w + 0.08, 0.08, d + 0.08, 0xdac6a6, true)
  b(x, y + 0.5, z, w - 0.21, 0.04, d - 0.21, 0x4d3d28)
  for (let i = 0; i < Math.floor(w * d * 3); i++) {
    const u = x + (rand() - 0.5) * (w - 0.42),
      v = z + (rand() - 0.5) * (d - 0.42)
    o(u, y + 0.61, v, 0.62, 0.39, 0.62, 0x405938)
    o(u, y + 0.78 + rand() * 0.07, v, 0.32, 0.2, 0.33, [0xc73348, 0xe34a37, 0xffce67, 0xb52146][i % 4])
  }
}
let seed = 1357
function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
function lamp(x, z, h = 5) {
  pole(x, 0.38, z, 0.32, 0.76, metal, true)
  pole(x, h / 2, z, 0.104, h, metal)
  pole(x, h, z, 0.62, 0.14, metal)
  pole(x, h - 0.18, z, 0.41, 0.27, 0xffefcf)
  pole(x, h - 0.34, z, 0.5, 0.07, metal)
}
function bridge(seal) {
  // River cutout and granite revetments. Very slight wind ripples on the surface.
  const riverMat = paint(0x527d77, { roughness: 0.32, metalness: 0.14 })
  const river = object(
    new T.PlaneGeometry(376, 24, 240, 30).rotateX(-Math.PI / 2),
    riverMat,
    0,
    -1.44,
    167,
    0,
    false,
  )
  const pos = river.geometry.attributes.position
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, 0.039 * Math.sin(pos.getX(i) * 4 + pos.getZ(i) * 3) + 0.02 * rand())
  river.geometry.computeVertexNormals()
  for (const s of sides) {
    for (const side of sides) {
      b(side * 99.95, -0.85, 167 + s * 11.8, 176.1, 2.1, 0.55, 'stone', true)
      b(side * 99.95, 0.21, 167 + s * 11.8, 176.1, 0.16, 0.76, trim)
    }
    for (let j = -36; j <= 36; j++)
      if (Math.abs(j) > 4) {
        b(j * 3, 0.82, 167 + s * 11.8, 0.25, 1.24, 0.25, stone, true)
        if (j !== -5)
          for (const h of [0.62, 1, 1.31]) b(j * 3 - 1.5, h, 167 + s * 11.8, 3, 0.073, 0.08, metal)
      }
  }
  b(0, -0.54, 167, 24.2, 1.05, 26, 0x999182)
  b(0, -0.022, 188, 17, 0.13, 74, 'road', true)
  for (const s of sides) {
    b(s * 10, 0.015, 188, 4, 0.18, 74, 'stone', true)
    b(s * 8.04, 0.102, 188, 0.21, 0.13, 74, trim, true)
    for (let j = 0; j < 13; j++) {
      b(s * 11.72, 0.72, 155 + 2 * j, 0.25, 1.38, 0.25, ivory, true)
      b(s * 11.72, 1.44, 155 + 2 * j, 0.38, 0.12, 0.38, stone)
      if (j < 12) {
        b(s * 11.72, 0.41, 156 + 2 * j, 0.24, 0.62, 2, 0x963533, true)
        for (let k = 0; k < 7; k++) b(s * 11.72, 1, 155.16 + j * 2 + k * 0.27, 0.095, 0.63, 0.08, 0x8c3636)
      }
    }
    b(s * 11.72, 1.32, 167, 0.2, 0.14, 24, 0xb44339)
    for (let j = 0; j < 16; j++) b(s * 4.7, 0.051, 155 + 4.5 * j, 0.12, 0.012, 2.5, ivory)
    b(s * 0.18, 0.055, 205, 0.12, 0.012, 37, 0xf8c74a)
    b(s * 7.76, 0.055, 188, 0.12, 0.012, 74, ivory)
    for (const v of [163, 211]) {
      const x = s * 3.1
      b(x, 0.055, v, 0.18, 0.01, 3.4, ivory)
      for (const k of sides)
        b(x + k * 0.28, 0.057, v + s * 1.15, 0.16, 0.012, 1.32, ivory, false, -s * k * 0.5)
    }
  }
  // The northern foot is shared. The two tapered rectangular arches splay out southwards.
  const archMat = paint(ivory, { side: T.DoubleSide })
  for (const s of sides) {
    const path = new T.CatmullRomCurve3(
      [
        [0.19, 0.24, 158],
        [0.5, 5.8, 159.6],
        [1.1, 9.6, 162.6],
        [2.3, 11.38, 165.6],
        [4, 11.7, 169],
        [6.5, 10.56, 174],
        [9.5, 7.15, 179],
        [13.3, 0.22, 184.6],
      ].map(([x, y, z]) => new T.Vector3(s * x, y, z)),
    )
    const ps = [],
      ix = []
    for (let i = 0; i <= 80; i++) {
      const t = i / 80,
        p = path.getPoint(t),
        dir = path.getTangent(t),
        across = new T.Vector3(1, 0, -s * 0.4).normalize(),
        normal = new T.Vector3().crossVectors(dir, across).normalize()
      across.crossVectors(normal, dir).normalize()
      for (const [j, k] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        ps.push(
          ...p
            .clone()
            .addScaledVector(across, j * (0.32 + 0.37 * t))
            .addScaledVector(normal, k * (0.49 + 0.2 * Math.cos(t * 6)))
            .toArray(),
        )
      if (i)
        for (let j = 0; j < 4; j++) {
          const a = i * 4 + j,
            c = i * 4 + ((j + 1) % 4)
          ix.push(a - 4, c - 4, a, a, c - 4, c)
        }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(ps, 3))
    geo.setIndex(ix)
    const flat = geo.toNonIndexed()
    flat.computeVertexNormals()
    object(flat, archMat, 0, 0, 0)
    b(13.25 * s, 0.36, 184.6, 2.3, 0.75, 2.5, stone, true)
    for (let j = 0; j < 5; j++)
      rod([s * (0.1 + j * 0.14), 0.72, 158.5], [s * (0.25 + j * 0.24), 9.3, 163], 0.072, trim)
    for (let k = 0; k < 2; k++) lamp(s * 10.9, 188 + 28 * k, 6.9)
  }
  const z = 163.55
  rod([0, 9.45, z - 0.41], [0, 9.45, z + 0.41], 2.83, 0xa07332)
  for (const s of sides) {
    rod([0, 9.45, z + s * 0.4], [0, 9.45, z + s * 0.46], 2.74, 0xffebbb)
    decal(seal, 0, 9.45, z + s * 0.47, 2.68, 2.68, s > 0 ? 0 : Math.PI)
  }
  b(0, 0.44, 158, 2.66, 0.83, 3.6, 0x615a56, true)
  sign('思源门', 0, 1.45, 159.86, 2.54, 0.85, '#f5cc73')
  sign('思源门', 0, 1.45, 158.14, 2.54, 0.85, '#f5cc73', Math.PI)
  b(0, 1.4, 159, 2.85, 1.24, 1.69, 0x3e3734, true)
  bed(0, 173, 1.64, 25)
  disc(0, 0.46, 185.5, 1.61, 0.82, 0xb89868)
  pole(0, 0.47, 185.5, 2.47, 0.9, 0xb89868, true)
  // Entrance forecourt, walking lanes and gatehouse
  for (const s of sides) {
    b(14 * s, 0, 203, 4, 0.12, 42, 'plaza', true)
    for (const x of [8.5, 10.4, 12.3, 14.2]) {
      b(x * s, 0.46, 200, 0.38, 0.86, 1.52, trim, true)
      b(x * s, 0.92, 200, 0.39, 0.13, 1.55, blue)
      b(x * s, 1.04, 200.6, 0.25, 0.12, 0.27, metal)
    }
    for (let k = 0; k < 4; k++) {
      pole(s * (8.5 + 1.9 * k), 0.46, 222, 0.19, 0.92, metal, true)
      pole(s * (8.5 + 1.9 * k), 0.77, 222, 0.2, 0.1, 0xffc24d)
    }
    for (let k = 0; k < 2; k++) {
      const x = s * (1.35 + 5.8 * k)
      b(x, 0.46, 199, 1.15, 0.87, 2.62, 0xc5bcb0, true)
      b(x, 1.74, 199, 1.04, 1.8, 2.38, blue, true)
      b(x, 2.78, 199, 1.7, 0.23, 3.2, 0x47658e)
      for (const j of sides) b(x + j * 0.49, 1.77, 199, 0.1, 1.8, 2.4, trim)
    }
    for (const k of [193, 205])
      for (let j = 0; j < 10; j++) b(s * (1 + j * 0.68), 0.055, k, 0.16, 0.01, 1.57, 0xf2c76e, false, 0.48)
    for (const k of [197, 202]) for (const j of [8.3, 14.85]) pole(s * j, 1.54, k, 0.12, 3.02, trim, true)
    b(11.58 * s, 3.09, 199.5, 7, 0.23, 5.7, 0x577da0)
    bed(17.9 * s, 215, 3, 12)
  }
  b(21, 2, 199, 9, 4, 9, ivory, true)
  b(21, 2, 203.54, 7.8, 1.89, 0.13, 'glazing')
  b(16.49, 2, 199, 0.12, 1.89, 8, 'glazing')
  for (let k = -3; k <= 3; k++) {
    b(21 + k * 1.1, 2, 203.62, 0.064, 1.95, 0.07, metal)
    b(16.4, 2, 199 + k * 1.1, 0.07, 1.95, 0.064, metal)
  }
  sign('上海交通大学', 21, 3.49, 203.54, 5.36, 0.8, '#872936')
  sign('东川路 800 号', 17.61, 0.83, 203.55, 1.82, 0.34, '#153950')
  b(21, 4.17, 199, 10, 0.49, 10, trim)
  b(21, 4.45, 199, 9.5, 0.14, 9.5, coal)
  b(0, 0.015, 228, 153, 0.12, 7, 'stone', true)
  b(0, -0.04, 244, 355, 0.12, 25, 'road')
  for (let i = -11; i <= 11; i++) b(i * 0.93, 0.038, 243, 0.52, 0.02, 22, ivory)
  for (const s of sides) {
    b(51 * s, 0.03, 244, 74, 0.03, 0.15, 0xfbd269)
    for (let i = 0; i < 12; i++) b(s * (14 + i * 6), 0.032, 238, 3, 0.02, 0.16, ivory)
  }
}

function square() {
  b(0, -0.025, 117, 69, 0.15, 71, 'stone', true)
  b(-45, -0.025, 117, 23, 0.15, 58, 'stone', true)
  b(0, 0.011, 151, 68, 0.106, 6, 'road', true)
  for (let i = -11; i <= 11; i++) b(i * 3, 0.054, 115, 0.018, 0.007, 66, 0x978f85)
  for (let i = 0; i <= 22; i++) b(0, 0.054, 82 + i * 3, 68, 0.007, 0.017, 0x978f85)
  for (const s of sides) {
    for (const x of [10, 18, 23]) b(s * x, 0.059, 115, 0.17, 0.009, 66, 0xe5ded1)
    for (let i = 0; i < 19; i++) b(s * 28, 0.058, 93 + i * 2.63, 5.4, 0.012, 0.08, ivory)
    b(s * 25.4, 0.058, 116.65, 0.09, 0.012, 47.4, ivory)
    for (const x of [6.9, 17.4]) b(s * x, 0.063, 115, 0.106, 0.01, 50, 0xe5be61)
    for (const v of [91, 141]) b(12.2 * s, 0.063, v, 10.6, 0.01, 0.1, 0xe5be61)
    strip(
      [
        [s * 7, 86],
        [-s * 7, 94],
      ],
      0.18,
      0.068,
      0xf5d176,
    )
    for (const v of [86, 94]) b(0, 0.061, v, 14, 0.008, 0.13, 0xf5d176)
    b(7 * s, 0.061, 90, 0.13, 0.008, 8, 0xf5d176)
    for (const v of [87, 112, 141]) lamp(32 * s, v, 7)
    for (const v of [143, 149])
      for (let i = 0; i < 6; i++) b(s * (11 + i * 0.9), 0.079, v, 0.42, 0.013, 3.8, ivory)
    for (let j = 0; j < 7; j++) pole(s * (13 + 3 * j), 0.43, 151, 0.37, 0.78, 0x9b8a78, true)
  }
  strip(
    [
      [0, 87],
      [37, 87],
      [60, 73],
      [75, 58],
      [90, 43],
    ],
    7.4,
    0.047,
    'road',
  )
  strip(
    [
      [-18, 87],
      [-48, 87],
      [-66, 76],
      [-66, 32],
      [-60, 8],
    ],
    7.2,
    0.051,
    'road',
  )
  for (let i = 0; i < 6; i++) b(34, 0.065, 84.2 + i, 3.5, 0.01, 0.48, ivory)
  // Old administration building is a background volume, not a destination.
  for (const [x, z, w, d] of [
    [52, 119, 20, 53],
    [71, 103, 45, 16],
  ]) {
    b(x, 8.42, z, w, 16.84, d, 'brick', true)
    b(x, 16.9, z, w + 0.55, 0.44, d + 0.55, trim)
    for (let j = 0; j < 5; j++) {
      const y = 2.1 + j * 3.23
      b(x, y - 1.3, z, w + 0.36, 0.22, d + 0.3, stone)
      for (let k = 2; k < d - 1; k += 3.15) b(x - w / 2, y, z - d / 2 + k, 0.23, 1.82, 2, blue)
      for (let k = 2; k < w - 1; k += 3.15) b(x - w / 2 + k, y, z + d / 2, 1.93, 1.82, 0.23, blue)
    }
  }
}
function auditorium() {
  // Rotated building grid: lobby opens SE; the glazed long elevation faces NE.
  const angle = Math.PI / 4,
    c = Math.SQRT1_2
  const uv = (x, z) => [-99 + c * (x + z), 116 + c * (z - x)]
  function block(x, y, z, w, h, d, color, stop = false, rotation = 0) {
    const [u, v] = uv(x, z)
    b(u, y, v, w, h, d, color, stop, angle + rotation)
  }
  function text(t, x, y, z, w, h, color) {
    const [u, v] = uv(x, z)
    sign(t, u, y, v, w, h, color, angle)
  }
  function pillar(x, z, h, r, col) {
    const [u, v] = uv(x, z)
    pole(u, h / 2, v, r, h, col, true)
  }
  // Plaza fan with an inset landing and 10 shallow granite treads.
  block(0, -0.053, 0, 65, 0.2, 68, 'stone', true)
  block(0, -0.059, 34, 48, 0.2, 26, 'stone', true)
  block(34, -0.067, 8, 23, 0.2, 43, 'stone', true)
  strip(
    [
      [-80, 138],
      [-54, 125],
      [-39, 120],
    ],
    23,
    0.024,
    'stone',
  )
  strip(
    [
      [-58, 109],
      [-41, 108],
    ],
    26,
    0.026,
    'stone',
  )
  const porcelain = 0xefece3,
    mull = 0x283a40
  block(-1, 10, -3, 45, 20, 46, porcelain, true)
  block(-2, 10.48, -5, 38, 21, 32, 0xe2dfd6)
  block(-1, 20, -3, 45.4, 0.31, 46.4, trim)
  block(0, 20.22, -3, 44.4, 0.15, 45.4, 0x777779)
  block(-8, 21, -9, 17, 2, 19, 0x9a9b94)
  block(-20, 7, -1, 12, 14, 26, ivory, true)
  for (const s of sides) {
    for (let i = 0; i < 7; i++) {
      block(-1, 2.6 + 2.52 * i, 20.024, 45, 0.033, 0.05, 0xc2bfb9)
      block(s * 22.52 - 1, 2.6 + 2.52 * i, -3, 0.054, 0.032, 46, 0xc8c7c1)
    }
    for (let i = 0; i < 10; i++) block(-22 + i * 4.5, 10, s * 23.022 - 3, 0.023, 19.94, 0.054, 0xd6d4ce)
  }
  // South lobby with dark recessed transom and a projecting white canopy.
  block(3, 13.25, 20.08, 25, 3.24, 0.21, 0xb2ae9f)
  block(4.4, 13.2, 20.23, 8.75, 2.63, 0.19, blue)
  for (let j = 0; j < 7; j++) block(0.1 + j * 1.43, 13.2, 20.38, 0.09, 2.7, 0.12, mull)
  block(4.4, 13.45, 20.38, 8.76, 0.11, 0.12, mull)
  for (let j = 0; j < 10; j++) {
    const h = 0.05 + (j + 1) * 0.15
    block(7, h / 2, 34.15 - j * 0.39, 30, h, 0.4, 'stone', true)
    block(7, h - 0.036, 34.35 - j * 0.39, 30, 0.063, 0.033, 0xe1d8c9)
  }
  block(7, 0.775, 25.1, 30, 1.55, 10.7, 'stone', true)
  block(7, 4.04, 22, 29, 5.03, 4, 'glazing', true)
  for (let j = 0; j <= 16; j++) {
    const u = -7.4 + j * 1.8
    block(u, 4.04, 24.07, 0.095, 5, 0.14, mull)
    if (j % 2 && j > 3 && j < 14)
      for (const s of sides) block(u + s * 0.18, 2.8, 24.19, 0.05, 0.79, 0.08, 0xc8b888)
  }
  for (const h of [1.72, 4.58, 6.28]) block(7, h, 24.08, 29, 0.115, 0.16, metal)
  for (const u of [-7.1, 1.95, 12.15, 21.35]) block(u, 4.1, 28.7, 0.65, 5.14, 0.74, porcelain, true)
  block(7, 7.15, 24.64, 31, 1.52, 11.63, 0xd8cbbd)
  block(7, 7.98, 24.64, 31.19, 0.18, 11.7, ivory)
  block(7, 6.39, 29.95, 30.85, 0.16, 0.31, 0xbba590)
  for (let j = 0; j < 3; j++) text('菁菁堂'[j], 19.86, 18.43 - j * 1.48, 20.16, 1.02, 1.16, '#292527')
  // Curtain-wall panes with varying sky tones, raised gasket grid and returns.
  block(22.5, 7.28, 1.62, 2, 14.56, 30.82, mull, true)
  for (let j = 0; j < 15; j++)
    for (let i = 0; i < 8; i++) {
      block(23.52, 0.98 + i * 1.76, -12.7 + 2.04 * j, 0.09, 1.695, 1.965, 'glazing')
    }
  for (let j = 0; j < 16; j++) block(23.61, 7.24, -13.72 + 2.04 * j, 0.16, 14.43, 0.048, mull)
  block(21.56, 15.12, -2, 0.15, 1.61, 35, 0x414747)
  for (let j = 0; j < 4; j++) block(21.57, 7.8, -17 - 1.84 * j, 0.15, 4.02, 0.82, blue)
  for (let j = 0; j < 6; j++) block(-23.59, 10, -22 + j * 6, 0.21, 12, 2.6, blue)
  // Curved wing / external stair at the west end.
  pillar(-16, 21, 9.8, 7.7, ivory)
  for (let j = 0; j < 29; j++) {
    const a = (j * Math.PI) / 38
    block(-9 - 13 * Math.sin(a), 7.15, 17 + 13 * Math.cos(a), 1.16, 1.53, 1.23, 0xd8cbbd, false, -a)
  }
  for (let j = 0; j < 12; j++) {
    const [x, z] = uv(26, -16 + j * 2.8)
    o(x, 1.12, z, 4.3, 2.35, 4.4, 0x375e35)
  }
  for (const j of [-1, 1]) {
    const [x, z] = uv(7 + j * 17, 34)
    lamp(x, z, 5.4)
    for (let k = 0; k < 6; k++) {
      const [u, v] = uv(7 + j * 16.4, 30 + k * 0.77)
      o(u, 0.89, v, 2.7, 1.86, 2.7, 0x56753e)
    }
  }
}

function flagAndMap(inlay) {
  // A four-riser approach to the stone inlay. The grass shoulders remain open.
  for (let i = 0; i < 4; i++) {
    const h = 0.05 + 0.15 * (i + 1)
    b(0, h / 2, 82.1 - i * 0.46, 22, h, 0.47, 'stone', true)
    b(0, h - 0.025, 82.335 - i * 0.46, 22, 0.04, 0.017, ivory)
  }
  b(0, 0.325, 60.35, 22, 0.65, 40.3, 'stone', true)
  for (const s of sides) {
    b(10.83 * s, 0.67, 60.35, 0.33, 0.11, 40.3, trim, true)
    b(9.97 * s, 0.66, 60.35, 0.12, 0.022, 40.3, metal)
    for (let j = 0; j < 13; j++) o(s * 11.79, 0.51, 42 + j * 3, 1.66, 1.06, 2.94, 0x58763f)
  }
  for (let i = 0; i < 4; i++) {
    const h = 0.65 - 0.15 * (i + 1)
    b(0, h / 2, 39.97 - i * 0.46, 22, h, 0.47, 'stone', true)
  }
  const mosaic = decal(inlay, 0, 0.665, 56.4, 18.8, 18.8)
  mosaic.rotateX(-Math.PI / 2)
  bed(0, 74.6, 15, 3.4, 0.65)
  for (const s of sides)
    for (let i = 0; i < 7; i++) pole(s * 9.54, 1.02, 44 + i * 5.6, 0.21, 0.75, metal, true)
  for (let i = 0; i < 3; i++)
    b(0, 0.735 + i * 0.158, 43.5, 4.6 - i * 0.6, 0.17, 3.44 - i * 0.48, 0xaa9c93, true)
  b(0, 1.64, 43.5, 1.6, 1, 1.24, 0x7d6256, true)
  b(0, 2.16, 43.5, 1.74, 0.11, 1.36, trim, true)
  const poleMat = paint(0xd0cfc7, { roughness: 0.31, metalness: 0.46 })
  object(new T.CylinderGeometry(0.07, 0.148, 21, 24), poleMat, 0, 12.7, 43.5)
  pole(0, 1.8, 43.5, 0.3, 3.6, trim, true)
  o(0, 23.27, 43.5, 0.26, 0.29, 0.26, gold)
  rod([0.17, 2.1, 43.5], [0.095, 23.13, 43.5], 0.019, ivory)
  const cloth = document.createElement('canvas')
  cloth.width = 900
  cloth.height = 600
  const ctx = cloth.getContext('2d')
  ctx.scale(30, 30)
  ctx.fillStyle = '#de2910'
  ctx.fillRect(0, 0, 30, 20)
  ctx.fillStyle = '#ffde00'
  for (const [x, y, r] of [
    [5, 5, 3],
    [10, 2, 1],
    [12, 4, 1],
    [12, 7, 1],
    [10, 9, 1],
  ]) {
    ctx.beginPath()
    for (let j = 0; j < 10; j++) {
      const a = (r === 3 ? -Math.PI / 2 : Math.atan2(5 - y, 5 - x)) + (j * Math.PI) / 5,
        sz = j % 2 ? r * 0.382 : r
      ctx.lineTo(x + sz * Math.cos(a), y + sz * Math.sin(a))
    }
    ctx.fill()
  }
  const map = new T.CanvasTexture(cloth)
  map.colorSpace = T.SRGBColorSpace
  const flag = object(
    new T.PlaneGeometry(4.5, 3, 36, 14),
    paint(0xffffff, { map, side: T.DoubleSide, emissive: 0x391005 }),
    0,
    21.54,
    43.5,
    0.34,
  )
  const p = flag.geometry.attributes.position,
    uv = flag.geometry.attributes.uv
  return (t) => {
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i),
        a = 10 * u - 3.8 * t + v
      p.setXYZ(
        i,
        0.1 + 4.42 * u,
        (v - 0.5) * 3 - 0.34 * u + 0.11 * u * Math.cos(a),
        u * (0.42 * Math.sin(a) + 0.11 * Math.sin(a * 2.4)),
      )
    }
    p.needsUpdate = true
    flag.geometry.computeVertexNormals()
  }
}

function eagle() {
  // Standing bronze, layered overlapping primaries and coverts on a lifted V.
  const bronze = 0x403931,
    dark = 0x302c28,
    edge = 0x625342,
    granite = 0xa46c60
  for (const [r, h, c] of [
    [13, 0.025, 0xd5ccc0],
    [10.6, 0.033, 0x806c63],
    [8.6, 0.045, 0xbab6a3],
    [6.4, 0.054, 0x62544b],
  ])
    disc(0, h - 0.04, 0, r, 0.08, c)
  for (let j = 0; j < 36; j++) {
    const a = (j * Math.PI) / 18
    b(11.76 * Math.sin(a), 0.036, 11.76 * Math.cos(a), 0.048, 0.014, 2.32, 0x83786f, false, a)
    b(9.55 * Math.sin(a), 0.045, 9.55 * Math.cos(a), 1.43, 0.017, 1.61, j % 2 ? 0x626c60 : 0x826c5b, false, a)
  }
  for (let j = 0; j < 95; j++) {
    const a = j * 2.4,
      r = 3.5 + rand() * 1.5
    o(r * Math.sin(a), 0.3, r * Math.cos(a), 0.85, 0.59, 0.86, 0x385735)
    o(r * Math.sin(a), 0.57, r * Math.cos(a), 0.64, 0.32, 0.58, j % 3 ? 0xbf3344 : 0xf29281)
  }
  for (const s of sides) {
    strip(
      [
        [s * 6, 0],
        [s * 18, 0],
        [s * 28, 2],
      ],
      1.65,
      0.061,
      'stone',
    )
    strip(
      [
        [s * 5, s * 5],
        [s * 18, s * 17],
        [s * 25, s * 24],
      ],
      1.7,
      0.058,
      'stone',
    )
  }
  strip(
    [
      [-24, -23],
      [-13, -12],
      [-5, -4],
    ],
    1.72,
    0.06,
    'stone',
  )
  strip(
    [
      [-6, 5],
      [-22, 20],
      [-42, 39],
    ],
    1.7,
    0.06,
    'stone',
  )
  for (let i = 0; i < 4; i++) b(0, 0.14 + i * 0.156, 0, 5.6 - i * 0.5, 0.165, 5.2 - i * 0.5, 0x897168, true)
  b(0, 2.11, 0, 3.46, 2.97, 3.1, granite, true)
  b(0, 3.59, 0, 3.51, 0.13, 3.16, 0x906459, true)
  b(0, 2.46, 1.575, 2.3, 1.05, 0.067, 0x4f4941)
  sign('雄鹰展翅', 0, 2.57, 1.62, 1.91, 0.53, '#e0c58c')
  sign('一九九六年', 0, 2.2, 1.62, 1.04, 0.2, '#c3ad86')
  const ball = new T.SphereGeometry(0.5, 14, 10)
  function form(x, y, z, w, h, d, c = bronze, tilt = 0, roll = 0) {
    const q = new T.Quaternion().setFromEuler(new T.Euler(tilt, A, roll, 'YXZ'))
    instance(ball, ...vec(x, y, z), w, h, d, c, q)
  }
  // Contour rings in horizontal slices define the torso, neck and rocky perch.
  function loft(rows, c) {
    const pts = [],
      id = []
    const count = 24
    rows.forEach(([y, w, d, z], i) => {
      for (let j = 0; j < count; j++) {
        const a = (j * Math.PI * 2) / count,
          k = i * count + j,
          next = i * count + ((j + 1) % count),
          noise = 1 + 0.045 * Math.sin(j * 17 + i * 4)
        pts.push(w * Math.cos(a) * noise, y, z + d * Math.sin(a) * noise)
        if (i) id.push(k - count, k, next, next, next - count, k - count)
      }
    })
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    g.setIndex(id)
    g.computeVertexNormals()
    object(g, paint(c, { metalness: 0.32, roughness: 0.51, side: T.DoubleSide }), 0, 0, 0)
  }
  loft(
    [
      [3.6, 1.37, 1.27, 0],
      [3.85, 1.24, 0.98, 0],
      [4.19, 0.85, 0.73, 0.08],
      [4.61, 0.54, 0.66, 0.12],
      [4.68, 0.04, 0.04, 0.08],
    ],
    dark,
  )
  loft(
    [
      [4.44, 0.23, 0.29, -0.48],
      [5.04, 0.58, 0.66, -0.28],
      [5.74, 0.82, 0.8, 0],
      [6.37, 0.93, 0.89, 0.21],
      [6.96, 0.69, 0.56, 0.36],
      [7.35, 0.395, 0.5, 0.47],
      [7.69, 0.42, 0.49, 0.58],
      [7.88, 0.28, 0.28, 0.62],
      [7.96, 0.018, 0.03, 0.61],
    ],
    bronze,
  )
  for (let j = -4; j <= 4; j++) form(j * 0.147, 5.08, -0.93, 0.23, 2.72, 0.26, bronze, 0.6, j * 0.071)
  for (const s of sides) {
    form(s * 0.52, 5.19, 0.16, 0.75, 1.65, 0.83, bronze, 0.09, -s * 0.15)
    form(s * 0.52, 4.68, 0.48, 0.46, 0.7, 0.55, dark, 0.42)
    for (let j = -1; j <= 1; j++) form(s * 0.5 + j * 0.17, 4.49, 0.76, 0.14, 0.29, 0.7, edge, 0.29, j * 0.13)
    for (let k = 0; k < 6; k++)
      form(
        s * (0.18 + k * 0.054),
        7.09,
        0.7 - 0.14 * k,
        0.24,
        0.85,
        0.27,
        k % 2 ? bronze : edge,
        0.55,
        s * 0.21,
      )
    form(s * 0.302, 7.7, 0.855, 0.12, 0.126, 0.12, 0x151513)
    form(s * 0.29, 7.79, 0.89, 0.29, 0.135, 0.44, edge, 0.09, s * 0.19)
    // Span, top, trailing edge, depth. Wing tips sweep back slightly.
    const rows = [
      [0.45, 6.88, 5.63, 0.41],
      [1.12, 7.15, 5.8, 0.49],
      [2, 7.91, 6.09, 0.46],
      [3.2, 8.72, 6.9, 0.39],
      [4.4, 9.27, 7.86, 0.26],
      [5.29, 9.81, 8.93, 0.16],
      [5.8, 10.5, 10.31, 0.034],
    ]
    const ps = [],
      ix = []
    rows.forEach(([x, top, low, r], i) => {
      for (let j = 0; j < 16; j++) {
        const a = (Math.PI * j) / 8,
          k = i * 16 + j,
          n = i * 16 + ((j + 1) % 16)
        ps.push(s * x, (top + low) / 2 + (top - low) * 0.5 * Math.cos(a), 0.15 - 0.095 * x + r * Math.sin(a))
        if (i) ix.push(k - 16, k, n, n, n - 16, k - 16)
      }
    })
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(ps, 3))
    geo.setIndex(ix)
    geo.computeVertexNormals()
    object(geo, paint(bronze, { side: T.DoubleSide }), 0, 0, 0)
    for (let i = 0; i < 32; i++) {
      const x = 0.95 + i * 0.143,
        t = (x - 0.95) / 4.45,
        y = 5.98 + 3.8 * t * t + 0.65 * t
      const a = 0.32 + t * 0.51
      form(s * x, y, -0.1 * x, 0.29, 1.36 + 0.56 * t, 0.35, i % 3 ? dark : bronze, -0.12, -s * a)
    }
    for (const side of sides)
      for (let layer = 0; layer < 3; layer++)
        for (let j = 0; j < 21 - layer * 2; j++) {
          const x = 0.86 + j * 0.218,
            t = x / 5.8,
            y = 6.17 + 0.58 * x + layer * 0.26 - 0.28 * Math.sin(t * 5)
          form(
            s * x,
            y,
            0.15 - 0.095 * x + side * (0.47 - 0.27 * t),
            0.34,
            1.01 - 0.13 * layer,
            0.18,
            (j + layer) % 4 ? bronze : edge,
            -0.09,
            -s * (0.49 + 0.48 * t),
          )
        }
  }
  form(0.015, 7.61, 1.15, 0.44, 0.32, 0.56, edge, 0.16)
  form(0.02, 7.48, 1.36, 0.19, 0.34, 0.17, dark, -0.21)
  for (let j = 0; j < 6; j++)
    for (let k = -3; k <= 3; k++)
      form(
        k * 0.182,
        5.56 + 0.212 * j,
        0.74 + 0.056 * j - 0.047 * k * k,
        0.21,
        0.4,
        0.16,
        (k + j) % 4 ? bronze : edge,
        0.3,
        -k * 0.12,
      )
}

function landscape() {
  function plant(x, z, s, willow = false) {
    const [u, v] = point(x, z)
    if (inside(u, v, lake)) return
    tree(u, v, s, willow)
    if ((v > 70 && u < 30) || u < -75) {
      const r = 0.29 * s
      solid(
        [
          [u - r, v - r],
          [u + r, v - r],
          [u + r, v + r],
          [u - r, v + r],
        ],
        3 * s,
      )
    }
  }
  for (let j = 0; j < 10; j++) {
    plant(-56 + j * 5.4, 25 + rand() * 6, 1.08 + rand() * 0.55)
    plant(-62 + rand() * 5, -21 + j * 8, 1.16 + rand() * 0.46)
    plant(20 + rand() * 5, -17 + j * 9.9, 1.13 + rand() * 0.39)
  }
  for (const [x, z, s] of [
    [-40, -8, 1.24],
    [-32, -14, 1.1],
    [-20, -15, 1.35],
    [-34, 8, 1.27],
    [-53, 72, 1.3],
    [-47, 77, 1.4],
    [10, 26, 1.16],
    [15, 19, 1.24],
    [-8, 26, 1.4],
    [-37, 28, 1.2],
    [-31, 31, 1.06],
    [-23, 28, 1.24],
  ])
    plant(x, z, s)
  for (const side of sides) {
    for (let i = 0; i < 13; i++) {
      plant(side * (21 + i * 8), 182 + rand() * 7, 1.09 + rand() * 0.58, i % 4 === 1)
      plant(side * (23 + rand() * 11), 190 + i * 2.75, 1 + rand() * 0.47)
      plant(side * (39 + i * 7.3), 148 + rand() * 3, 1.04 + rand() * 0.42)
    }
    for (let i = 0; i < 8; i++) plant(36 + side * 1.6, 94 + i * 7 + side, 1.13 + rand() * 0.26)
  }
  for (let j = 0; j < 10; j++) plant(-135 + j * 6.7, 72 + rand() * 4, 1 + rand() * 0.55)
  for (let i = 0; i < 18; i++) plant(-125 + i * 14, 260 + rand() * 7, 1.3 + rand() * 0.63)
  for (let i = 0; i < 24; i++) plant(-82 - rand() * 17, -38 + 4.3 * i, 1.15 + rand() * 0.58)
  for (let i = 0; i < 12; i++) plant(-143 + rand() * 5, 74 + 6.9 * i, 1.16 + rand() * 0.58)
  for (let i = 0; i < 24; i++) {
    const a = rand() * Math.PI * 2,
      x = -35 + Math.cos(a) * 18,
      z = 57 + Math.sin(a) * 18
    o(x, 0.39, z, 1.5 + rand(), 0.88 + rand(), 1.6, 0x597935)
  }
  finishTrees()
}

export async function buildSouth() {
  const loader = new T.TextureLoader()
  const [seal, inlay] = await Promise.all(
    ['gate-seal', 'inlay'].map((name) =>
      loader.loadAsync(new URL(`./public/${name}.webp?v=1`, import.meta.url).href),
    ),
  )
  for (const t of [seal, inlay]) {
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 8
  }
  const zones = []
  function zone(center, radius, build) {
    const start = scene.children.length
    build()
    flush()
    const group = new T.Group()
    group.add(...scene.children.slice(start))
    scene.add(group)
    zones.push({ center, radius, group })
  }
  let wave
  zone(178, 136, () => bridge(seal))
  zone(119, 155, () => {
    square()
    auditorium()
  })
  zone(58, 155, () => {
    wave = flagAndMap(inlay)
  })
  zone(0, 156, eagle)
  zone(99, 192, landscape)
  return (time, p) => {
    const [, v] = southLocal(p.x, p.z)
    for (const area of zones) area.group.visible = Math.abs(v - area.center) < area.radius
    if (zones[2].group.visible) wave(time)
  }
}
