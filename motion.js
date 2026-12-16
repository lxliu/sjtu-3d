import * as T from 'three'
import { scene, V, floor } from './world.js'
// Project the animated silhouette without updating the entire campus shadow map every frame.
export function motion(r, hero) {
  const target = new T.WebGLRenderTarget(192, 192),
    light = new T.OrthographicCamera(-1.5, 1.5, 1.5, -1.5, 0.1, 12),
    matrix = new T.Matrix4(),
    white = new T.MeshBasicMaterial({ color: 0xffffff })
  // Draw just the actor for the silhouette pass, not the entire campus.
  const actor = new T.Scene()
  actor.add(hero)
  actor.overrideMaterial = white
  scene.add(actor)
  const offset = new V(2.95, 4.85, 1.4)
  light.layers.set(4)
  hero.traverse((o) => {
    if (o.isMesh) o.layers.enable(4)
  })
  const decal = new T.Mesh(
    new T.PlaneGeometry(4, 4).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { projection: { value: matrix }, shade: { value: target.texture } },
      vertexShader: `uniform mat4 projection;varying vec2 st;void main(){vec4 p=modelMatrix*vec4(position,1.);st=(projection*p).xy*.5+.5;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `uniform sampler2D shade;varying vec2 st;void main(){float mask=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++)mask+=texture2D(shade,st+vec2(i,j)*.005).r;gl_FragColor=vec4(.04,.041,.065,mask*.012);}`,
    }),
  )
  scene.add(decal)
  const dust = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 1),
      new T.MeshBasicMaterial({ color: 0xffe3b0, transparent: true, opacity: 0.48, depthWrite: false }),
      24,
    ),
    d = new T.Object3D(),
    bits = []
  dust.frustumCulled = false
  scene.add(dust)
  function puff(n) {
    for (let i = 0; i < n; i++) {
      let a = Math.random() * 6.28
      bits.push({
        p: hero.position.clone().add(new V(Math.cos(a) * 0.13, 0.07, Math.sin(a) * 0.13)),
        v: new V(Math.cos(a), 0.22 + Math.random() * 0.5, Math.sin(a)),
        age: 0,
      })
    }
  }
  function draw(dt) {
    const p = hero.position,
      h = floor(p.x, p.z)
    decal.position.set(p.x - (p.y - h + 0.6) * 0.71, h + 0.04, p.z - (p.y - h + 0.6) * 0.34)
    decal.visible = hero.visible
    light.position.copy(p).add(offset)
    light.lookAt(p.x, p.y + 0.7, p.z)
    light.updateMatrixWorld()
    matrix.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    r.setRenderTarget(target)
    r.render(actor, light)
    r.setRenderTarget(null)
    while (bits.length > 24 || bits[0]?.age > 0.34) bits.shift()
    dust.count = bits.length
    bits.forEach((b, i) => {
      b.age += dt
      b.p.addScaledVector(b.v, dt)
      d.position.copy(b.p)
      d.scale.setScalar(Math.sin(Math.PI * Math.min(1, b.age / 0.34)) * 0.058)
      d.updateMatrix()
      dust.setMatrixAt(i, d.matrix)
    })
    if (bits.length) dust.instanceMatrix.needsUpdate = true
  }
  return { draw, puff }
}
