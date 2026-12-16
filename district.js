import { asset } from './assets.js'
import * as T from 'three'
import { scene, library, V, box, post, orb, path, label, instance, line, solid, flush, rnd } from './world.js'
import halls from './halls.json' with { type: 'json' }
const pale = 0xe5dfcb,
  iron = 0x404849,
  red = 0x983a2c
// Continuous sidewalks follow the campus service ways rather than cutting across the lake.
const lakeside = [
  [37, 60],
  [54, 75],
  [53, 82],
  [55, 90],
  [57, 101],
  [59, 120],
  [60, 125],
  [64, 152],
  [70, 164],
  [71, 166],
  [72, 187],
  [68, 198],
  [51, 206],
  [35, 219],
  [35, 229],
  [34, 244],
  [35, 276],
  [36, 320],
  [52, 323],
]
const east = [
  [145, 31],
  [148, 68],
  [151, 93],
  [153, 116],
  [157, 154],
  [160, 193],
  [159, 217],
  [158, 225],
  [151, 246],
  [148, 255],
  [139, 273],
  [126, 295],
  [116, 307],
  [95, 323],
  [67, 338],
]
function route(points, w, material, y) {
  path(points, w + 0.42, y - 0.011, 0xaba99b)
  path(points, w, y, material)
  for (let i = 1; i < points.length - 1; i++) {
    const [x, z] = points[i]
    post(x, y - 0.025, z, w, 0.049, material)
  }
}
route(east, 7.2, 'road', 0.024)
route(lakeside, 4.24, 'stone', 0.027)
for (let p of [
  [
    [115, 31],
    [145, 31],
  ],
  [
    [148, 68],
    [112, 71],
  ],
  [
    [151, 93],
    [124, 118],
    [59, 120],
  ],
  [
    [157, 154],
    [121, 155],
  ],
  [
    [159, 179],
    [139, 197],
    [129, 201],
    [109, 202],
  ],
  [
    [34, 244],
    [122, 241],
    [148, 255],
  ],
  [
    [35, 276],
    [89, 274],
    [99, 277],
    [126, 295],
  ],
  [
    [95, 323],
    [124, 312],
    [166, 303],
  ],
])
  route(p, 4.5, 'stone', 0.017)
for (let p of [
  [
    [53, 82],
    [69, 81],
    [86, 71],
    [112, 71],
  ],
  [
    [38, 173],
    [60, 169],
    [71, 166],
    [100, 155],
    [121, 155],
  ],
  [
    [38, 70],
    [43, 83],
    [47, 108],
    [51, 139],
    [54, 151],
    [45, 164],
    [38, 173],
  ],
  [
    [60, 167],
    [61, 190],
    [52, 200],
    [31, 216],
    [29, 244],
    [27, 277],
    [26, 320],
  ],
  [
    [49, 295],
    [36, 298],
  ],
  [
    [128, 60],
    [138, 60],
    [138, 99],
  ],
  [
    [127, 98],
    [136, 98],
    [145, 112],
  ],
  [
    [136, 190],
    [149, 180],
    [150, 160],
  ],
  [
    [68, 198],
    [76, 201],
    [107, 202],
  ],
  [
    [38, 320],
    [64, 320],
    [77, 305],
    [95, 300],
    [111, 288],
  ],
])
  route(p, 2.19, 'stone', 0.033)
// Terrazzo entrance aprons and short risers
for (let [x, z, w, d] of [
  [83, 71, 26, 5.1],
  [115, 71, 16, 5.1],
  [99, 155, 24, 5.1],
  [131, 155, 20, 5.1],
  [53, 243, 17, 8],
  [86, 243, 23, 8],
  [56, 278, 14, 6],
  [83, 278, 12, 6],
]) {
  box(x, 0.03, z, w, 0.044, d, 'stone')
  for (let s of [-1, 1]) box(x, 0.054, z + s * (d / 2 - 0.26), w, 0.012, 0.105, 0x9a5445)
}
for (let [name, x, y, z, s] of halls.labels) {
  box(x + s * 0.044, y, z, 0.077, 0.83, 2.12, 0xebe5cf)
  label(name, x + s * 0.095, y, z, 3.42, 0.78, '#272f30', (s * Math.PI) / 2)
}
// Courtyard access paths, drainage seams and steel wheel stops.
for (const [x, z, w, d] of [
  [122.8, 67.3, 22.7, 2.3],
  [122.8, 75.27, 22.7, 2.36],
  [137, 151.4, 24, 2.36],
  [137, 159.5, 24, 2.36],
  [91, 238.5, 22, 2.4],
  [91, 248, 22, 2.4],
  [80, 116, 19, 2.65],
]) {
  box(x, 0.006, z, w, 0.049, d, 'stone')
  for (let i = 0; i < w - 1; i += 1.08) box(x - w * 0.5 + i + 0.55, 0.035, z, 0.04, 0.011, d - 0.23, pale)
  box(x, 0.073, z + d * 0.44, w, 0.13, 0.131, 0x797470)
}
for (let [x, z, count] of [
  [111.2, 66.21, 13],
  [111.2, 76.97, 13],
  [126, 152.85, 19],
  [126, 161.26, 15],
  [75, 237, 22],
  [76, 249.6, 15],
]) {
  box(x + count * 0.5, 0.143, z, count, 0.256, 0.67, 0x9b8974)
  for (let i = 0; i < count * 2; i++) {
    let u = x + 0.25 + i * 0.5
    orb(u, 0.543, z, 0.95, 0.91, 0.9, 0x385939)
  }
  solid(
    [
      [x, z - 0.34],
      [x + count, z - 0.34],
      [x + count, z + 0.34],
      [x, z + 0.34],
    ],
    0.89,
  )
}
// Double bike rows, racks, cobbled borders and drains
const tyre = new T.TorusGeometry(0.327, 0.026, 6, 24)
for (let [x, z, count] of [
  [120, 67, 16],
  [116, 75, 14],
  [132, 151, 16],
  [132, 159, 12],
  [84, 238, 18],
  [84, 248, 18],
  [51, 237, 9],
  [79, 75, 9],
  [91, 159, 12],
  [72, 116, 18],
]) {
  for (let i = 0; i < count; i++) {
    let u = x + i * 0.96,
      v = z + 0.45 * rnd(),
      c = [0x227683, 0x465771, iron, 0x9e4333, 0xc19135][i % 5]
    if (i % 8 === 4) continue
    for (let s of [-1, 1]) {
      instance(tyre, u, 0.38, v + s * 0.56, 1, 1, 1, 0x222c33, Math.PI / 2)
      line([u, 0.38, v + s * 0.56], [u, 1, v + s * 0.28], 0.047, c)
      line([u, 0.38, v], [u, 1, v + s * 0.28], 0.042, c)
      line([u, 0.38, v + s * 0.56], [u, 0.38, v], 0.035, iron)
      for (let k = 0; k < 10; k++)
        line(
          [u, 0.38, v + s * 0.56],
          [u, 0.38 + 0.31 * Math.cos((k * Math.PI) / 5), v + s * 0.56 + 0.31 * Math.sin((k * Math.PI) / 5)],
          0.008,
          0xa6a398,
        )
      box(u + s * 0.249, 1.01, v + 0.28, 0.115, 0.065, 0.064, 0x2e2a22)
      box(u + s * 0.14, 0.35, v, 0.1, 0.034, 0.128, 0x1f2122)
      line([u + s * 0.09, 0.39, v], [u + s * 0.09, 0.39, v - 0.56], 0.024, c)
    }
    box(u, 1.04, v - 0.28, 0.167, 0.07, 0.24, 0x292729)
    box(u, 1.01, v + 0.28, 0.56, 0.045, 0.05, iron)
    box(u, 0.86, v, 0.036, 0.035, 0.65, c)
    line([u, 0.37, v], [u - 0.18, 0.02, v - 0.14], 0.021, iron)
    if (i % 3) {
      box(u, 0.79, v + 0.596, 0.34, 0.029, 0.29, c)
      for (let s of [-1, 1]) {
        box(u + s * 0.17, 1.01, v + 0.596, 0.021, 0.021, 0.31, c)
        box(u, 1.01, v + 0.596 + s * 0.142, 0.35, 0.021, 0.024, c)
        for (let k = -2; k <= 2; k++) {
          box(u + s * 0.17, 0.9, v + 0.596 + k * 0.068, 0.014, 0.22, 0.014, c)
          box(u + k * 0.084, 0.9, v + 0.596 + s * 0.14, 0.014, 0.22, 0.014, c)
        }
      }
    }
    solid(
      [
        [u - 0.17, v - 0.91],
        [u + 0.17, v - 0.91],
        [u + 0.17, v + 0.91],
        [u - 0.17, v + 0.91],
      ],
      1.04,
    )
  }
}
for (let [x, z] of [...lakeside.slice(2), ...east.slice(1)]) {
  box(x + 1.46, 0.041, z, 0.35, 0.015, 0.66, iron)
  for (let j = 0; j < 8; j++) box(x + 1.46, 0.055, z - 0.28 + j * 0.08, 0.34, 0.014, 0.029, 0x989993)
}
for (let [x, z] of [
  [58, 79],
  [62, 116],
  [67, 149],
  [75, 167],
  [64, 194],
  [40, 211],
  [39, 237],
  [40, 266],
  [40, 286],
  [41, 317],
  [118, 123],
  [145, 109],
  [151, 165],
  [153, 199],
  [140, 251],
  [120, 292],
  [105, 240],
]) {
  post(x, 2.43, z, 0.103, 4.86, iron, true)
  post(x, 0.34, z, 0.235, 0.68, iron)
  post(x, 4.91, z, 0.66, 0.085, iron)
  post(x, 5.1, z, 0.42, 0.36, pale)
  post(x, 5.31, z, 0.7, 0.08, iron)
}
for (let [x, z] of [
  [49, 103],
  [59, 138],
  [65, 181],
  [31, 238],
  [31, 270],
  [57, 81],
  [77, 169],
  [104, 232],
  [97, 247],
  [55, 252],
]) {
  for (let i = 0; i < 5; i++) {
    box(x, 0.5, z + i * 0.102, 2.22, 0.073, 0.09, 0x975333)
    box(x, 0.61 + i * 0.093, z, 2.22, 0.08, 0.069, 0xb47346)
  }
  for (let s of [-1, 1]) box(x + s * 0.84, 0.275, z + 0.18, 0.095, 0.55, 0.52, iron)
  solid(
    [
      [x - 1.1, z],
      [x + 1.1, z],
      [x + 1.1, z + 0.51],
      [x - 1.1, z + 0.51],
    ],
    0.54,
  )
}
for (let [x, z, heading, text] of [
  [51, 77, 0, '下院'],
  [61, 147, 0, '中院'],
  [43, 214, 0, '上院'],
  [109, 34, 1.57, '思源西路'],
]) {
  post(x, 1.19, z, 0.086, 2.38, iron, true)
  box(x, 2, z, 1.85, 0.48, 0.1, red, false, heading)
  label(
    text + '  →',
    x + 0.064 * Math.sin(heading),
    2,
    z + 0.064 * Math.cos(heading),
    1.53,
    0.4,
    '#fff8e6',
    heading,
  )
}
// East-side residences and the roofline south of Nanyang South Road
for (let [x, z, w, d] of [
  [190, 47, 45, 14],
  [195, 84, 46, 14],
  [199, 120, 44, 14],
  [197, 158, 42, 13],
  [197, 219, 41, 14],
  [180, 266, 31, 16],
  [136, 351, 52, 17],
  [61, 373, 54, 17],
]) {
  box(x, 9, z, w, 18, d, 0xd0b19b)
  for (let j = 0; j < 5; j++) {
    for (let i = -w / 2 + 2; i < w / 2; i += 3.1)
      box(x + i, j * 3.4 + 2, z - d / 2, 2.2, 1.74, 0.13, 0x52616a)
    for (let i = -d / 2 + 2; i < d / 2; i += 3.1)
      box(x - w / 2, j * 3.4 + 2, z + i, 0.13, 1.74, 2.3, 0x55626a)
  }
  for (let s of [-1, 1])
    instance(
      new T.BoxGeometry(),
      x,
      19.4,
      z + s * d * 0.25,
      w + 1,
      0.27,
      d * 0.56,
      0xb45c46,
      new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), 0.38 * s),
    )
}
flush()
const areas = [
  ['lower', 98, 83],
  ['middle', 112, 167],
  ['upper', 83, 262],
].map(([name, x, z]) => ({ name, x, z }))
export function loadDistrict(loader, index, status) {
  const a = areas[index]
  status(index, 'loading')
  loader
    .loadAsync(asset(`./public/${a.name}.glb`))
    .then(({ scene: obj }) => {
      library(obj)
      a.obj = obj
      obj.traverse((m) => {
        if (m.isMesh) {
          m.geometry.computeBoundingSphere()
          m.userData.range = /_Tile|_Pane|_Paver|_Roof/.test(m.name)
            ? 220
            : /_Metal|_Plaster|_Flashing/.test(m.name)
              ? 113
              : 74
        }
      })
      status(index, 'ready')
    })
    .catch((error) => {
      console.error(error)
      status(index, 'failed')
    })
}
export function detail(p) {
  for (const a of areas) {
    if (!a.obj) continue
    a.obj.visible = Math.hypot(p.x - a.x, p.z - a.z) < 272
    if (!a.obj.visible) continue
    for (let m of a.obj.children) {
      if (!m.isMesh) continue
      const s = m.geometry.boundingSphere
      m.visible = p.distanceTo(s.center) < s.radius + m.userData.range
    }
  }
}
