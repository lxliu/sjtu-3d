import { asset } from './assets.js'
import * as T from 'three'
// World-aligned UVs preserve physical texel density across merged architectural
// meshes, instanced paths and sloped walls. Poly Haven CC0 maps, packed ORM.
const manager = new T.LoadingManager()
const loader = new T.TextureLoader(manager)
export const surfacesReady = new Promise((resolve, reject) => {
  manager.onLoad = resolve
  manager.onError = (url) => reject(new Error('Texture failed: ' + url))
})
function load(name, color = false) {
  const t = loader.load(asset(`./public/surfaces/${name}.webp`))
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  if (color) t.colorSpace = T.SRGBColorSpace
  return t
}
const baked = load('ambient')
baked.flipY = false
export const materials = {}
for (const [name, size, strength] of [
  ['brick', 2.15, 0.58],
  ['stone', 3, 0.56],
  ['plaza', 3.2, 0.46],
  ['road', 5, 0.7],
  ['grass', 4.4, 0.8],
  ['bark', 1.85, 0.9],
  ['willow', 2.3, 0.9],
]) {
  const map = load(name, true),
    detail = load(name + '-n'),
    orm = load(name + '-arm')
  const mat = (materials[name] = new T.MeshStandardMaterial({ map, roughness: 0.96 }))
  mat.customProgramCacheKey = () => name
  mat.onBeforeCompile = (s) => {
    s.uniforms.baked = { value: baked }
    s.uniforms.detail = { value: detail }
    s.uniforms.orm = { value: orm }
    s.vertexShader =
      'varying vec3 wp;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `vec4 p=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;
 #endif
 wp=(modelMatrix*p).xyz;
 #include <project_vertex>`,
      )
    s.fragmentShader =
      'uniform sampler2D detail,orm,baked; varying vec3 wp;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
 vec3 gn=normalize(cross(dFdx(wp),dFdy(wp)));
 vec2 uvw=abs(gn.y)>.72?wp.xz:abs(gn.x)>.707?vec2(-wp.z*sign(gn.x),wp.y):vec2(wp.x*sign(gn.z),wp.y);
 uvw/=${size.toFixed(2)};
 vec3 al=texture2D(map,uvw).rgb,arm=texture2D(orm,uvw).rgb;
 float weather=.985+.028*sin(wp.x*.73+sin(wp.z*2.))*sin(wp.z*1.7+wp.y);
 ${name === 'brick' ? 'weather*=.68+.32*smoothstep(0.,1.24,wp.y);weather*=.95+.05*sin(floor(uvw.x*32.)*15.38+floor(uvw.y*8.));' : ''}
 ${name === 'grass' ? 'weather*=.84+.11*sin(wp.x*.24+sin(wp.z*.17))+.07*sin(wp.z*.54+sin(wp.x*.66));al=mix(al,texture2D(map,uvw.yx*.32).rgb,.39);' : ''}
 float cover=texture2D(baked,(wp.xz+vec2(110.,105.))/512.).r;
 weather*=mix(.26+.74*cover,1.,smoothstep(.18,5.4,wp.y));
 diffuseColor.rgb*=al*weather*mix(.36,1.,arm.r);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
 roughnessFactor=clamp(arm.g*.81+.13,.38,1.);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
 vec3 nd=texture2D(detail,uvw).xyz*2.-1.;nd.xy*=${strength.toFixed(2)};
 vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec2 du=dFdx(uvw),dv=dFdy(uvw);
 vec3 a=cross(dy,normal),b=cross(normal,dx),tu=a*du.x+b*dv.x,tv=a*du.y+b*dv.y;
 float k=inversesqrt(max(max(dot(tu,tu),dot(tv,tv)),1e-18));normal=normalize(normal*nd.z+(tu*nd.x+tv*nd.y)*k);`,
        )
  }
}
