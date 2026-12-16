import * as T from 'three'
// Screen-space obscurance and a restrained highlight halo. All lighting stays linear until the last pass.
export function finish(renderer, camera) {
  const depth = new T.DepthTexture(1, 1, T.UnsignedIntType),
    // Retain 4x MSAA on the scene. The output is just a full-screen quad.
    rt = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthTexture: depth, samples: 4 }),
    size = new T.Vector2(),
    stage = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const shader = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      source: { value: rt.texture },
      depthMap: { value: depth },
      size: { value: size },
      planes: { value: new T.Vector2(camera.near, camera.far) },
    },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 varying vec2 v;uniform sampler2D source,depthMap;uniform vec2 size,planes;
 float zAt(vec2 p){float d=texture2D(depthMap,p).x;return planes.x*planes.y/(planes.y-d*(planes.y-planes.x));}
 vec3 point(vec2 uv){return vec3((uv-.5)*size/size.y,-1.)*zAt(uv);}
 void main(){vec3 color=texture2D(source,v).rgb;vec3 center=point(v);float z=-center.z;
 vec2 px=1./size;vec3 a=point(v+vec2(px.x,0))-center,b=center-point(v-vec2(px.x,0)),c=point(v+vec2(0,px.y))-center,d=center-point(v-vec2(0,px.y));
 vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))*6.283;vec2 dir=vec2(cos(phase),sin(phase));float occ=0.;vec3 glow=vec3(0.);
 float rad=clamp(.043*z,.24,1.38);
 for(int i=0;i<16;i++){
 float f=(float(i)+.65)/16.;vec2 coord=v+dir*px*(2.+f*f*min(62.,size.y*rad/z));if(z<118.){vec3 delta=point(coord)-center;float len=length(delta);
 occ+=max(0.,dot(n,delta)/max(len,.001)-.098)*(1.-smoothstep(0.,rad,len));}
 glow+=max(texture2D(source,v+dir*px*f*11.).rgb-.71,vec3(0.));dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
 }
 color*=1.-clamp(occ*.142,0.,.52)*(1.-smoothstep(54.,118.,z));
 color+=glow*.014;color=mix(vec3(dot(color,vec3(.2126,.7152,.0722))),color,1.09);
 color*=1.08-.28*dot(v-.5,v-.5);color+=vec3(.004,.008,.014)*(1.-smoothstep(.0,.19,color.g));
 gl_FragColor=vec4(max(vec3(0.),color),1.);
 #include <colorspace_fragment>
 }`,
  })
  stage.add(new T.Mesh(new T.PlaneGeometry(2, 2), shader))
  return (scene) => {
    renderer.getDrawingBufferSize(size)
    rt.setSize(size.x, size.y)
    renderer.setRenderTarget(rt)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(stage, ortho)
  }
}
