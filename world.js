import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { mobile } from './mobile.js'
import shore from './lake.json' with { type: 'json' }
import footprint from './library.json' with { type: 'json' }
export const scene = new T.Scene(),
  clock = { value: 0 },
  V = T.Vector3
let seed = 571
export function rnd() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
export const lake = shore.map(([x, z]) => [
  (x - 509) * 0.994 - (z - 32) * 0.11,
  (z - 32) * 0.994 + (x - 509) * 0.11,
])
// Replace the old shore between the two landings with the 2021 stepped edge.
export function bank(x) {
  return 57.8 - 3.2 * Math.tanh((x + 4) / 8) + 0.86 * Math.sin(x * 0.19)
}
lake.splice(64, 7, ...Array.from({ length: 61 }, (_, i) => [24 - i, bank(24 - i)]))
export function inside(x, z, a) {
  let hit = false
  for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
    const [u, v] = a[i],
      [s, t] = a[j]
    if (v > z != t > z && x < ((s - u) * (z - v)) / (t - v) + u) hit = !hit
  }
  return hit
}
import halls from './halls.json' with { type: 'json' }
export const solids = []
const sectors = new Map()
function index(o) {
  for (let i = Math.floor((o.l - 0.3) / 8); i <= Math.floor((o.r + 0.3) / 8); i++)
    for (let j = Math.floor((o.t - 0.3) / 8); j <= Math.floor((o.b + 0.3) / 8); j++) {
      const k = i * 1000 + j
      if (!sectors.has(k)) sectors.set(k, [])
      sectors.get(k).push(o)
    }
}
for (const [x, z, w, d, base, h] of halls.solids)
  index({ l: x - w / 2, r: x + w / 2, t: z - d / 2, b: z + d / 2, base, h })
let footLevel = 0
export function setLevel(y) {
  footLevel = y
}
export function solid(a, h, base = -10) {
  let xs = a.map((p) => p[0]),
    zs = a.map((p) => p[1])
  const o = { a, h, base, l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...zs), b: Math.max(...zs) }
  solids.push(o)
  index(o)
}
for (let [a, h] of footprint) solid(a, h === 6.55 ? 14.85 : h)
export function floor(x, z, r = 0.19, head = footLevel + 1.46) {
  let y = 0
  for (let o of sectors.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8)) || []) {
    if (o.base > head || x + r < o.l || x - r > o.r || z + r < o.t || z - r > o.b || o.h <= y) continue
    if (
      !o.a ||
      inside(x, z, o.a) ||
      inside(x + r, z, o.a) ||
      inside(x - r, z, o.a) ||
      inside(x, z + r, o.a) ||
      inside(x, z - r, o.a)
    )
      y = o.h
  }
  if (onBridge(x, z)) return 0.18
  if (x >= -36 && x <= 24 && z > bank(x) - 5 && z <= bank(x) + 0.2)
    y = -Math.min(6, Math.max(0, Math.ceil((z - bank(x) + 5) / 0.84))) * 0.16
  return y
}
export function onBridge(x, z) {
  const i = (-42 - x) / 0.42
  return i >= -1 && i < 58 && Math.abs(z - (57 + i * 0.24 - 0.88 * Math.sin(i * 0.13))) < 1.05
}
// South approach: origin at the eagle, local +v towards Dongchuan Road.
export const gateAngle = 0.236,
  cs = Math.cos(gateAngle),
  sn = Math.sin(gateAngle)
export const southPoint = (u, v) => [-4.7 + u * cs + v * sn, 270 + v * cs - u * sn]
export const southLocal = (x, z) => [(x + 4.7) * cs - (z - 270) * sn, (x + 4.7) * sn + (z - 270) * cs]
let southReady = false
export function openSouth() {
  southReady = true
}
function approach(x, z) {
  if (!southReady || z < 190) return false
  const [u, v] = southLocal(x, z)
  if (v < -68 || v > 231) return false
  if (v > 154 && v < 180) return Math.abs(u) < 11.35
  if (v >= 180) return Math.abs(u) <= (v > 223 ? 24 : 16)
  if (v >= 82) return u >= -139 && u <= 33
  return u >= -72 && u <= 31
}
export function valid(x, z) {
  const bounds = x >= -68 && x <= 159 && z >= -61 && z <= (x < 16 ? 72 : 333)
  return (bounds || approach(x, z)) && (onBridge(x, z) || !inside(x, z, lake))
}
import { materials } from './surfaces.js'
export { materials }
const glass = new T.MeshStandardMaterial({ color: 0x608294, roughness: 0.25, metalness: 0.13 })
materials.glazing = glass
const surroundings = new T.WebGLCubeRenderTarget(512, {
  generateMipmaps: true,
  minFilter: T.LinearMipmapLinearFilter,
  type: T.HalfFloatType,
})
export function reflectCampus(r, hero) {
  const capture = new T.CubeCamera(0.15, 400, surroundings)
  capture.position.set(0, 8, 3)
  hero.visible = water.visible = false
  capture.update(r, scene)
  hero.visible = water.visible = true
}
glass.onBeforeCompile = (s) => {
  s.uniforms.surroundings = { value: surroundings.texture }
  s.vertexShader =
    'varying vec3 wp;\n' +
    s.vertexShader.replace(
      '#include <project_vertex>',
      `vec4 localPane=vec4(position,1.);
 #ifdef USE_INSTANCING
 localPane=instanceMatrix*localPane;
 #endif
 wp=(modelMatrix*localPane).xyz;
 #include <project_vertex>`,
    )
  s.fragmentShader =
    'uniform samplerCube surroundings;varying vec3 wp;\n' +
    s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `vec3 ref=reflect(normalize(wp-cameraPosition),inverseTransformDirection(normal,viewMatrix));float trees=sin(ref.x*29.+wp.x*.3)*.038+sin(ref.z*53.+wp.z*.3)*.04+sin(ref.x*86.+ref.z*41.)*.025;
 vec3 env=mix(vec3(.027,.108,.09),vec3(.33,.68,.91),smoothstep(.13,.18,ref.y+trees));
 float slat=step(.96,fract((wp.x+wp.z-ref.x*2.)*.79));float light=step(.93,fract((wp.y+ref.y*3.)*.92))*step(.48,fract((wp.x+wp.z+ref.z)*.35));
 vec3 ray=normalize(ref+clamp(wp-vec3(0.,8.,3.),vec3(-28.),vec3(28.))*.013);vec3 sky=textureCube(surroundings,ray,1.4).rgb;float pane=sin(floor((wp.x+wp.z)*1.15)*25.1);
 float blind=step(.78,pane)*smoothstep(.37,.4,fract(wp.y*.242));vec3 room=vec3(.026,.05,.069)+slat*.058+light*vec3(.53,.41,.17)+blind*vec3(.21,.155,.098);
 float shelter=step(41.,wp.z)*step(42.,wp.x)*step(0.,ref.z);outgoingLight=mix(room,sky*vec3(.68,.85,.94),.32+.13*ref.y+.077*pane)+.043*env;outgoingLight*=1.-.49*shelter;
 #include <opaque_fragment>`,
    )
}
export function library(obj) {
  obj.traverse((m) => {
    if (!m.isMesh) return
    m.castShadow = m.receiveShadow = true
    if (m.name === 'Brick' || m.name.endsWith('_Tile')) m.material = materials.brick
    if (m.name === 'Glass' || m.name.endsWith('_Pane')) m.material = glass
    if (m.name.endsWith('_Paver')) m.material = materials.plaza
    if (m.name.endsWith('_Metal') || m.name.endsWith('_Brass')) {
      m.material.roughness = 0.32
      m.material.metalness = 0.45
    }
  })
  obj.updateMatrixWorld(true)
  obj.traverse((m) => {
    m.matrixAutoUpdate = false
  })
  scene.add(obj)
}
export function mesh(geo, mat, cast = false) {
  let m = new T.Mesh(geo, mat)
  m.castShadow = cast
  m.receiveShadow = true
  scene.add(m)
  return m
}
const batch = new Map(),
  dummy = new T.Object3D(),
  cube = new T.BoxGeometry(),
  ball = new T.IcosahedronGeometry(0.5, 1),
  cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 16),
  plain = new T.MeshStandardMaterial()
export function instance(geo, x, y, z, w, h, d, c, rot = 0) {
  let mat = materials[c] || plain
  const localDetail = Math.max(w, h, d) < 1.5 && x > 38 && z > 41
  let key = geo.uuid + mat.uuid + (localDetail ? ':' + Math.floor(z / 54) : '')
  if (!batch.has(key)) batch.set(key, { geo, mat, items: [], localDetail })
  dummy.position.set(x, y, z)
  dummy.scale.set(w, h, d)
  if (typeof rot === 'number') dummy.rotation.set(0, rot, 0)
  else dummy.quaternion.copy(rot)
  dummy.updateMatrix()
  batch.get(key).items.push([dummy.matrix.clone(), new T.Color(mat === plain ? c : 0xffffff)])
}
const smallBatches = []
export function flush() {
  for (const { geo, mat, items, localDetail } of batch.values()) {
    // Only subdivide large static batches. Preserve existing detail thresholds.
    const cells = new Map()
    const split = !localDetail && items.length * (geo.index?.count ?? geo.attributes.position.count) > 90000
    for (const item of items) {
      const e = item[0].elements
      const key = split ? Math.floor(e[12] / 72) * 100 + Math.floor(e[14] / 72) : 0
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key).push(item)
    }
    for (const items of cells.values()) {
      const m = new T.InstancedMesh(geo, mat, items.length)
      items.forEach(([matrix, color], i) => {
        m.setMatrixAt(i, matrix)
        m.setColorAt(i, color)
      })
      m.castShadow = m.receiveShadow = true
      if (localDetail) {
        m.computeBoundingSphere()
        smallBatches.push(m)
      }
      m.matrixAutoUpdate = false
      scene.add(m)
    }
  }
  batch.clear()
}
export function box(x, y, z, w, h, d, c, block = false, a = 0, geo = cube) {
  instance(geo, x, y, z, w, h, d, c, a)
  if (block)
    solid(
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([s, t]) => [
        x + s * w * 0.5 * Math.cos(a) + t * d * 0.5 * Math.sin(a),
        z + t * d * 0.5 * Math.cos(a) - s * w * 0.5 * Math.sin(a),
      ]),
      y + h / 2,
    )
}
export function orb(x, y, z, w, h, d, c) {
  instance(ball, x, y, z, w, h, d, c)
}
export function post(x, y, z, w, h, c, block = false) {
  box(x, y, z, w, h, w, c, block, 0, cylinder)
}
export function line(a, b, r, c, geo = cylinder) {
  const u = new V(...a),
    v = new V(...b),
    p = u.clone().lerp(v, 0.5),
    l = u.distanceTo(v)
  instance(
    geo,
    ...p.toArray(),
    r,
    l,
    r,
    c,
    new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), v.sub(u).normalize()),
  )
}
export function path(points, w, y, c, h = 0.04) {
  for (let i = 1; i < points.length; i++) {
    let [x, z] = points[i - 1],
      [u, v] = points[i]
    box(
      (x + u) / 2,
      y - h / 2,
      (z + v) / 2,
      Math.hypot(x - u, z - v) + 0.025,
      h,
      w,
      c,
      false,
      -Math.atan2(v - z, u - x),
    )
  }
}
function shape(a) {
  return new T.Shape(a.map(([x, z]) => new T.Vector2(x, -z)))
}
export function paving(a, h, c, base = -0.05, block = true) {
  let geo = new T.ExtrudeGeometry(shape(a), { depth: h - base, bevelEnabled: false })
  geo.rotateX(-Math.PI / 2)
  let m = mesh(geo, materials[c] || new T.MeshStandardMaterial({ color: c }))
  m.position.y = base
  if (block) solid(a, h)
}
export function label(text, x, y, z, w, h, color, angle = 0, vertical = false) {
  let a = document.createElement('canvas')
  a.width = vertical || text.length === 1 ? 256 : 1536
  a.height = vertical ? 1536 : 256
  let g = a.getContext('2d')
  g.fillStyle = color
  g.font = 'bold 198px STKaiti, Kaiti SC, serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.shadowColor = '#412313'
  g.shadowBlur = 6
  g.shadowOffsetY = 6
  if (vertical) [...text].forEach((t, i) => g.fillText(t, 128, 128 + i * 256))
  else g.fillText(text, a.width * 0.5, 132, a.width * 0.97)
  let map = new T.CanvasTexture(a)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  let m = mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ transparent: true, map, depthWrite: false }),
  )
  m.position.set(x, y, z)
  m.rotation.y = angle
}
const sky = mesh(
  new T.SphereGeometry(430, 48, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { time: clock },
    vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 dir;uniform float time;
 float hash(vec2 p){return fract(sin(dot(p,vec2(52.32,91.37)))*4512.7);}float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
 void main(){vec3 d=normalize(dir);float y=max(0.,d.y);vec3 c=mix(vec3(.76,.93,1.),vec3(.046,.411,.97),smoothstep(0.,.68,pow(y,.7)));vec2 uv=d.xz/(y+.075)*1.73+vec2(time*.009,0.);float n=noise(uv)*.57+noise(uv*2.2)*.25+noise(uv*4.7)*.13+noise(uv*12.)*.05;c=mix(c,mix(vec3(.7,.83,.95),vec3(1.),smoothstep(.57,.72,n)),smoothstep(.54,.65,n)*smoothstep(.02,.19,y));c+=vec3(1.,.89,.65)*pow(max(0.,dot(d,normalize(vec3(.54,.83,.18)))),24.)*.55;gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  }),
)
scene.fog = new T.FogExp2(0xb5dded, 0.00555)
const ground = shape([
  [-300, -300],
  [300, -300],
  [300, 560],
  [-300, 560],
])
ground.holes = [
  shape(
    [
      [-188, 155],
      [188, 155],
      [188, 179],
      [-188, 179],
    ].map(([u, v]) => southPoint(u, v)),
  ),
  shape([...lake.slice(0, 65), ...lake.slice(64, 125).map(([x, z]) => [x, z - 5]), ...lake.slice(124)]),
]
const turf = mesh(new T.ShapeGeometry(ground).rotateX(-Math.PI / 2), materials.grass)
turf.position.y = -0.026
// Rasterize a shoreline falloff from the same shoreline that clips the ground.
const shoreCanvas = document.createElement('canvas')
shoreCanvas.width = shoreCanvas.height = 1024
const ctx = shoreCanvas.getContext('2d')
ctx.fillStyle = 'black'
ctx.fillRect(0, 0, 1024, 1024)
ctx.beginPath()
for (const [x, z] of lake) ctx.lineTo((x + 160) * 2.56, (z + 96) * 2.56)
ctx.closePath()
ctx.strokeStyle = 'white'
ctx.filter = 'blur(10px)'
ctx.lineWidth = 18
ctx.stroke()
const shoal = new T.CanvasTexture(shoreCanvas)
shoal.flipY = false
const shader = Reflector.ReflectorShader
export const water = new Reflector(new T.ShapeGeometry(shape(lake)), {
  textureWidth: mobile ? 448 : 896,
  textureHeight: mobile ? 256 : 512,
  multisample: 0,
  clipBias: 0.0002,
  shader: {
    ...shader,
    uniforms: { ...shader.uniforms, time: clock, shoal: { value: shoal } },
    vertexShader: 'varying vec2 coord;\n' + shader.vertexShader.replace('vUv =', 'coord=position.xy;vUv ='),
    fragmentShader: `uniform sampler2D tDiffuse,shoal;uniform float time;varying vec4 vUv;varying vec2 coord;
 void main(){vec2 p=coord;float t=time;float a=sin(p.y*8.+sin(p.x*1.4+t)*1.4+t*2.)+.55*sin(p.x*3.6+p.y*16.-t*2.5)+.32*sin(p.x*5.-p.y*27.+t*4.);float b=cos(p.x*1.8+p.y*2.-t)+.52*cos(p.y*4.2-t);vec2 uv=vUv.xy/vUv.w+vec2(b*.002,a*.006);vec3 ref=texture2D(tDiffuse,uv).rgb;
 float edge=texture2D(shoal,(vec2(p.x,-p.y)+vec2(160.,96.))/400.).r;
 float f=clamp(.22+vUv.w*.008,.23,.69);
 vec3 base=mix(vec3(.024,.179,.151),vec3(.117,.306,.221),edge);
 float ripple=sin(4.6*p.x+3.8*p.y+t*.81+1.5*b)*.006;
 vec3 color=mix(base+a*vec3(.008,.016,.014)+ripple,ref*vec3(.87,.94,.97),f);
 color+=smoothstep(1.56,1.83,a)*.32*(1.-smoothstep(30.,100.,vUv.w));gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`,
  },
})
water.rotation.x = -Math.PI / 2
water.position.y = -1.02
scene.add(water)
// Reject the planar lake only when its entire outline lies outside one
// frustum plane. The usual bounding sphere spans almost the whole campus.
const shoreline = water.geometry.attributes.position
const clip = new T.Frustum(),
  vp = new T.Matrix4()
function lakeInView(cam) {
  cam.updateMatrixWorld()
  clip.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
  for (const plane of clip.planes) {
    const n = plane.normal,
      d = plane.constant + n.y * water.position.y
    let outside = true
    for (let i = 0; i < shoreline.count; i++) {
      if (n.x * shoreline.getX(i) - n.z * shoreline.getY(i) + d >= -0.01) {
        outside = false
        break
      }
    }
    if (outside) return false
  }
  // Reflector mirrors horizontal UVs. Only shade texels the water can
  // sample, including both ripple offsets and the bilinear filter footprint.
  // When the lake crosses the eye plane the projected bounds are unbounded.
  const rt = water.getRenderTarget()
  const e = vp.elements,
    y = water.position.y
  let l = 1,
    r = 0,
    b = 1,
    t = 0
  rt.scissorTest = false
  for (let i = 0; i < shoreline.count; i++) {
    const x = shoreline.getX(i),
      z = -shoreline.getY(i)
    const w = e[3] * x + e[7] * y + e[11] * z + e[15]
    if (w <= cam.near) return true
    const u = 0.5 - (0.5 * (e[0] * x + e[4] * y + e[8] * z + e[12])) / w
    const v = 0.5 + (0.5 * (e[1] * x + e[5] * y + e[9] * z + e[13])) / w
    l = Math.min(l, u)
    r = Math.max(r, u)
    b = Math.min(b, v)
    t = Math.max(t, v)
  }
  const left = Math.max(0, Math.floor((l - 0.004) * rt.width) - 2)
  const bottom = Math.max(0, Math.floor((b - 0.012) * rt.height) - 2)
  const width = Math.min(rt.width, Math.ceil((r + 0.004) * rt.width) + 2) - left
  const height = Math.min(rt.height, Math.ceil((t + 0.012) * rt.height) + 2) - bottom
  if (width <= 0 || height <= 0) return false
  rt.scissor.set(left, bottom, width, height)
  rt.scissorTest = true
  return true
}
export function updateWorld(t, cam) {
  clock.value = t
  water.visible = lakeInView(cam)
  water.material.uniforms.time.value = t
  sky.position.copy(cam.position)
  for (const m of smallBatches)
    m.visible = cam.position.distanceTo(m.boundingSphere.center) < m.boundingSphere.radius + 76
}
