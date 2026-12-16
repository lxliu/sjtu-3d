import * as T from 'three'
import {
  V,
  rnd,
  mesh,
  scene,
  clock,
  box,
  orb,
  post,
  solid,
  instance,
  line,
  inside,
  lake,
  flush,
} from './world.js'
const bark = 'bark',
  taper = new T.CylinderGeometry(0.32, 0.54, 1, 9),
  cells = new Map()
// Leaf sprays are drawn as cutout clusters with canopy-space normals for soft volume.
const canvas = document.createElement('canvas')
canvas.width = canvas.height = 256
const g = canvas.getContext('2d')
for (let i = 0; i < 138; i++) {
  const a = rnd() * Math.PI * 2,
    r = Math.sqrt(rnd()) * 99,
    x = 128 + r * Math.cos(a),
    y = 128 + r * Math.sin(a)
  g.save()
  g.translate(x, y)
  g.rotate(a + rnd() * 0.9)
  g.fillStyle = `hsl(65,${rnd() * 26}%,${73 + rnd() * 26}%)`
  g.beginPath()
  g.moveTo(-22, 0)
  g.quadraticCurveTo(1, -14, 24, 0)
  g.quadraticCurveTo(0, 16, -22, 0)
  g.fill()
  g.strokeStyle = '#526a2740'
  g.beginPath()
  g.moveTo(-22, 0)
  g.lineTo(18, 0)
  g.stroke()
  g.restore()
}
const leaves = new T.CanvasTexture(canvas)
leaves.colorSpace = T.SRGBColorSpace
const mat = new T.MeshLambertMaterial({
  map: leaves,
  alphaTest: 0.37,
  side: T.DoubleSide,
  vertexColors: true,
  emissive: 0x0a1802,
})
mat.onBeforeCompile = (s) => {
  s.uniforms.time = clock
  s.vertexShader =
    'uniform float time;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
 transformed.x+=.064*sin(position.z*.91+time*1.46+position.x*.42)*uv.y;transformed.z+=.043*cos(position.y+time*2.)*uv.y;`,
    )
  s.fragmentShader = s.fragmentShader
    .replace(
      '#include <alphatest_fragment>',
      `#include <alphatest_fragment>
 float fade=smoothstep(1.65,3.75,length(vViewPosition));
 if(fade<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;`,
    )
    .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal*=faceDirection;')
}
function spray(x, y, z, w, h, c, n, a) {
  // Coalesce small foliage draws, retaining all leaves and their normals.
  const key = Math.floor(x / 52) + ':' + Math.floor(z / 52)
  if (!cells.has(key)) cells.set(key, { p: [], n: [], c: [], u: [], i: [] })
  let cell = cells.get(key),
    i = cell.p.length / 3
  for (let j = 0; j < 4; j++) {
    const dx = j === 1 || j === 2 ? 0.5 : -0.5,
      dy = j >= 2 ? 0.5 : -0.5
    cell.p.push(x + dx * w * Math.cos(a), y + dy * h, z + dx * w * Math.sin(a) + dy * h * 0.19)
    cell.c.push(c.r, c.g, c.b)
    cell.n.push(...n)
    cell.u.push(dx + 0.5, dy + 0.5)
  }
  cell.i.push(i, i + 1, i + 2, i, i + 2, i + 3)
}
const palette = [0x628745, 0x457340, 0x74933a, 0x366648, 0x869d45]
function crown(x, y, z, r, color, num = 48) {
  const base = new T.Color(color)
  orb(x, y, z, r * 1.65, r * 1.36, r * 1.65, base.clone().multiplyScalar(0.57))
  for (let i = 0; i < num; i++) {
    let a = i * 2.39996,
      b = (i / num) * 2 - 1,
      dx = Math.sqrt(1 - b * b) * Math.cos(a),
      dz = Math.sqrt(1 - b * b) * Math.sin(a),
      k = r * (0.79 + rnd() * 0.24),
      w = r * (0.54 + rnd() * 0.31) * Math.sqrt(58 / num)
    spray(
      x + dx * k,
      y + b * k * 0.77,
      z + dz * k,
      w,
      w * (0.78 + rnd() * 0.6),
      base.clone().multiplyScalar((0.93 + b * 0.39) * (0.81 + rnd() * 0.47)),
      [dx, b + 0.36, dz],
      -a + 1.57 + rnd() - 0.5,
    )
  }
}
export function tree(x, z, s = 1, willow = false, y = 0) {
  const far = x < -75 || x > 164 || (z > 70 && x < 30) || z < -67,
    wood = willow ? 'willow' : 'bark',
    green = palette[Math.floor(rnd() * palette.length)]
  if (!far) {
    post(x, y + 1.45 * s, z, 0.57 * s, 3.32 * s, wood, true)
    for (let i = 0; i < 6; i++) {
      let a = i * 1.047
      line(
        [x, y + 0.73 * s, z],
        [x + Math.sin(a) * 0.68 * s, y, z + Math.cos(a) * 0.68 * s],
        0.34 * s,
        wood,
        taper,
      )
    }
  } else post(x, y + 2 * s, z, 0.66 * s, 4 * s, wood)
  for (let i = 0; i < (far ? 3 : 7); i++) {
    let a = i * 2.4 + z,
      dist = (i === 0 ? 0.27 : 1.5 + rnd() * 0.74) * s,
      u = x + Math.cos(a) * dist,
      v = z + Math.sin(a) * dist,
      h = y + (i === 0 ? 7.43 : 4.86 + rnd() * 1.62) * s
    line([x, y + (2.12 + rnd()) * s, z], [u, h, v], 0.29 * s, bark, taper)
    if (!far)
      for (let k of [-1, 1])
        line(
          [(x + u) * 0.5, y + 3.72 * s, (z + v) * 0.5],
          [u + k * s * Math.sin(a), h - 0.3 * s, v + k * s * Math.cos(a)],
          0.138 * s,
          bark,
          taper,
        )
    crown(u, h, v, (far ? 3 : 1.59 + rnd() * 0.7) * s, willow ? 0x829d44 : green, far ? 10 : z > 62 ? 42 : 74)
    if (willow)
      for (let j = 0; j < 8; j++) {
        const k = a + rnd() * 2 - 1,
          l = 4 + rnd() * 3
        for (let b = 0; b < l; b++) {
          let d = (1.39 + Math.sin(b * 0.48) * 0.55) * s
          spray(
            u + Math.cos(k) * d,
            Math.max(1.36, h - b * 0.58 * s),
            v + Math.sin(k) * d,
            0.31 * s,
            1.18 * s,
            new T.Color(0x72943b).multiplyScalar(0.66 + rnd() * 0.54),
            [Math.cos(k), 0.35, Math.sin(k)],
            1.57 - k,
          )
        }
      }
  }
}
for (let [x, z, s] of [
  [-26, 14, 1.39],
  [-18.7, 14, 1.02],
  [-33, 9, 1.17],
  [-43, 9, 1.23],
  [-48, 1, 1.04],
  [-55, -6, 1.1],
  [-56, 11, 1.3],
  [-51, 22, 1.26],
  [-46, 37, 1.14],
  [-39, 44, 1.41],
  [-30, 43, 1.49],
  [-30, 33, 1.27],
  [-33, 26, 0.96],
  [-28, 20, 0.88],
  [-43, -33, 1],
  [-40, -46, 1],
  [22, -46, 1],
  [31, -38, 1.1],
  [47, -31, 1.32],
  [51, -24, 1.45],
  [38, 19, 1.04],
  [41, 26, 1.2],
  [36, 42, 1.15],
  [40, 54, 1.34],
  [30, 48, 1],
])
  tree(x, z, s)
for (let i = 0; i < 9; i++) {
  let x = -34 + i * 6.95,
    z = 49 + Math.cos(i * 0.63) * 1.12
  box(x, 0.061, z, 2.35, 0.12, 2.35, 0xb7a582)
  box(x, 0.135, z, 2.12, 0.04, 2.12, 0x4c5530)
  tree(x, z, 0.54 + rnd() * 0.3, true)
}
for (let i = 0; i < 190; i++) {
  let x = rnd() * 249 - 134,
    z = rnd() * 291 - 79
  if ((x < -71 || (x > 55 && z < -10) || z < -53 || (z > 69 && x < 30)) && !inside(x, z, lake))
    tree(x, z, 0.87 + rnd() * 0.87)
}
for (const [x, z] of [
  [44, 71],
  [47, 81],
  [50, 93],
  [49, 106],
  [53, 116],
  [53, 130],
  [56, 145],
  [57, 158],
  [48, 164],
  [42, 180],
  [55, 189],
  [43, 198],
  [31, 214],
  [30, 229],
  [26, 249],
])
  if (!inside(x, z, lake)) tree(x, z, 0.92 + rnd() * 0.38, true)

for (let [x, z] of [
  [15, 169],
  [17, 175],
  [24, 177],
  [28, 168],
  [21, 164],
])
  tree(x, z, 0.66 + rnd() * 0.43, true, 0.24)
for (let i = 0; i < 7; i++) tree(-69 - i * 4, 60 + Math.cos(i) * 3, 0.89 + rnd() * 0.41, true)
function bush(x, y, z, r) {
  crown(x, y + 0.66 * r, z, r, 0x408832, 43)
}
for (let i = 0; i < 14; i++) bush(-33 + i * 1.36, i < 2 ? 0 : Math.min(1.65, (i - 2) * 0.54), 3.42, 1.02)
for (let [x, z, w, d, y] of [
  [18.7, 3.85, 15, 3.6, 1.65],
  [-11, 5.2, 6.8, 3, 1.65],
  [-8, 8, 3.5, 2, 0.9],
  [12.8, 8, 3.5, 2, 0.9],
  [-20, 23, 3, 4, 0.9],
  [-20, 31, 3, 4, 0.9],
]) {
  box(x, y + 0.35, z, w, 0.7, d, 'brick', true)
  box(x, y + 0.72, z, w + 0.1, 0.1, d + 0.1, 0xd89d78, true)
  box(x, y + 0.78, z, w - 0.32, 0.09, d - 0.34, 0x543227)
  for (let i = 0; i < w - 1; i += 1.48) bush(x - w / 2 + 1 + i, y + 0.75, z, 0.81 + rnd() * 0.41)
  for (let i = 0; i < w * 17; i++) {
    let u = x + (rnd() - 0.5) * (w - 0.41),
      v = z + d * 0.38 - rnd() * 0.38
    orb(u, y + 0.93, v, 0.34, 0.38, 0.31, 0x55871c)
    orb(u, y + 1.13 + rnd() * 0.13, v, 0.125, 0.102, 0.125, [0xff6782, 0xf73560, 0xffdcc7, 0xfff3d6][i % 4])
  }
}
for (let j = 0; j < 19; j++) bush(-46 + j * 1.28, 0, -54, 0.9 + rnd() * 0.49)
for (let j = 0; j < 80; j++) {
  let x = -47 + rnd() * 18,
    z = 10 + rnd() * 32
  if (Math.abs(z - 30) > 2.3 && x < -37) bush(x, 0, z, 0.46 + rnd() * 0.41)
}
for (let i = 0; i < 50; i++) {
  const x = -42 + rnd() * 13,
    z = 16 + rnd() * 25
  if (Math.abs(z - 30) < 2) continue
  for (let j = 0; j < 11; j++) {
    const u = x + rnd() * 0.85,
      v = z + rnd() * 0.67,
      h = 0.19 + rnd() * 0.18
    line([u, 0, v], [u + 0.06, h, v], 0.014, 0x46832b)
    orb(u + 0.06, h, v, 0.109, 0.082, 0.102, j % 4 ? 0xfdf3bc : 0xffbb18)
  }
}
for (let [x, z] of [
  [65, 70],
  [74, 76],
  [88, 74],
  [61, 92],
  [61, 108],
  [83, 112],
  [90, 111],
  [109, 105],
  [134, 82],
  [137, 57],
  [125, 112],
  [80, 147],
  [89, 162],
  [78, 175],
  [85, 171],
  [84, 198],
  [131, 172],
  [142, 191],
  [135, 121],
  [56, 208],
  [84, 211],
  [103, 210],
  [127, 208],
  [134, 225],
  [94, 237],
  [112, 237],
  [119, 259],
  [124, 267],
  [48, 252],
  [40, 257],
  [48, 281],
  [56, 286],
  [94, 283],
  [105, 289],
  [75, 303],
  [82, 314],
  [48, 316],
  [40, 327],
]) {
  tree(x, z, 0.91 + rnd() * 0.56)
  for (let i = 0; i < 6; i++) bush(x + Math.cos(i) * 1.5, 0, z + Math.sin(i) * 1.5, 0.65 + rnd() * 0.4)
}
for (let j = 0; j < 43; j++) {
  let z = 35 + j * 7.1
  tree(168 + rnd() * 5, z, 0.95 + rnd() * 0.75)
  if (j % 2 === 1) tree(176 + rnd() * 3, z, 1.29)
}
for (let j = 5; j < 22; j++) tree(9 + j * 7.6, 354 + rnd() * 9, 1 + rnd())
for (let [x, z, w] of [
  [66, 46, 59],
  [79, 131, 59],
  [48, 214, 19],
  [85, 251, 28],
  [76, 110, 12],
  [85, 164, 9],
  [68, 84, 9],
  [110, 75, 9],
  [77, 236, 17],
  [99, 236, 14],
  [71, 280, 9],
]) {
  for (let i = 0; i < w; i += 1.08) bush(x + i, 0, z, 0.64 + rnd() * 0.26)
}
for (let [x, z, count] of [
  [111.2, 66.21, 13],
  [111.2, 76.97, 13],
  [126, 152.85, 19],
  [126, 161.26, 15],
  [75, 237, 22],
  [76, 249.6, 15],
]) {
  for (let i = 0; i < count; i += 0.68) crown(x + i, 0.785, z, 0.62 + rnd() * 0.12, 0x4d772e, 36)
}
for (let [x, z] of [
  [115, 77.5],
  [113, 77],
  [123, 77.8],
  [137, 163],
  [86, 250],
  [106, 237],
]) {
  const h = 6 + rnd() * 2
  post(x, h * 0.45, z, 0.23, h * 0.9, bark, true)
  for (let i = 0; i < 10; i++) {
    let r = 2.3 - i * 0.19,
      y = 1.72 + h * 0.101 * i
    for (let j = 0; j < 6; j++) {
      let a = j * 1.047 + i * 0.809,
        u = x + r * Math.sin(a),
        v = z + r * Math.cos(a)
      line([x, y + 0.35, z], [u, y, v], 0.085, bark, taper)
      crown((u + x) * 0.5, y + 0.18, (v + z) * 0.5, 0.51 * r + 0.15, 0x275b45, 14)
    }
  }
}
for (let i = 0; i < 9800; i++) {
  let x = 40 + rnd() * 103,
    z = 42 + rnd() * 271
  if (!(
    (z > 111 && z < 117 && x < 94 && x > 65) ||
    (x > 125 && x < 139 && z > 212 && z < 236) ||
    (x > 95 && x < 122 && z > 227 && z < 236) ||
    (x > 76 && x < 96 && z > 195 && z < 200) ||
    (x > 63 && x < 76 && z > 83 && z < 93) ||
    (x > 81 && x < 97 && z > 158 && z < 166) ||
    (x > 42 && x < 48 && z > 231)
  ))
    continue
  spray(x, 0.09, z, 0.23, 0.22, new T.Color(i % 21 ? 0x69873c : 0xf4d398), [0, 1, 0], rnd() * 6)
}
for (let i = 0; i < 6300; i++) {
  let x = rnd() * 124 - 66,
    z = rnd() * 113 - 58
  if (
    !(
      (x < -27 && x > -44 && z > 8 && z < 44 && Math.abs(z - 30) > 1.6) ||
      (x > 36 && z > 15 && Math.abs(z - 31) > 4) ||
      z < -54 ||
      (x < -52 && z > 1 && z < 28)
    ) ||
    inside(x, z, lake)
  )
    continue
  spray(x, 0.104, z, 0.38, 0.32, new T.Color(i % 22 ? 0x8bc530 : 0xffee86), [0, 1, 0], rnd() * 6)
}
export function finishTrees() {
  for (let { p, n, u, c, i } of cells.values()) {
    let geo = new T.BufferGeometry()
    for (let [key, arr, num] of [
      ['position', p, 3],
      ['normal', n, 3],
      ['color', c, 3],
      ['uv', u, 2],
    ])
      geo.setAttribute(key, new T.Float32BufferAttribute(arr, num))
    geo.setIndex(i)
    geo.computeBoundingSphere()
    geo.boundingSphere.radius += 0.08 // maximum wind displacement
    mesh(geo, mat, true).matrixAutoUpdate = false
  }
  cells.clear()
  flush()
}
finishTrees()
