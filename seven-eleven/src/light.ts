import * as T from 'three'
import { inner, outer, room, type Field } from './field'
import { random } from './kit'

// There is no realtime light source in this scene. Every surface reads the
// baked probe fields; the floor and the wet ground add a planar mirror.
const v3 = (v: T.Vector3) => `vec3(${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)})`
const lookup = (f: Field, name: string) => `fieldAt(${name},${v3(f.origin)},${v3(f.cells)},${f.pitch.toFixed(3)},p,n)`
const fieldGLSL = /*glsl*/`
  varying vec3 atWorld;
  uniform highp sampler3D innerField,outerField;
  vec3 fieldAt(highp sampler3D f,vec3 o,vec3 cells,float pitch,vec3 p,vec3 n){
    vec3 q=(p+.5*pitch*n-o)/pitch;
    vec3 uv=(clamp(q,vec3(0.),cells-1.)+.5)/cells;
    float s=uv.x/6.;
    vec3 x=texture(f,vec3(s+(n.x>=0.?0.:1.)/6.,uv.yz)).rgb;
    vec3 y=texture(f,vec3(s+(n.y>=0.?2.:3.)/6.,uv.yz)).rgb;
    vec3 z=texture(f,vec3(s+(n.z>=0.?4.:5.)/6.,uv.yz)).rgb;
    return x*n.x*n.x+y*n.y*n.y+z*n.z*n.z;
  }
  vec3 storeLight(vec3 p,vec3 n){
    vec3 t=p+.02*n;
    vec3 street=${lookup(outer,'outerField')};
    // The two grids meet at the glass, where both are valid.
    if(abs(t.x)<${room.x.toFixed(2)} && t.z>${room.back.toFixed(2)} && t.z<0. && t.y<${room.ceiling.toFixed(2)})
      return mix(${lookup(inner,'innerField')},street,smoothstep(-.4,0.,t.z));
    return street;
  }
`

// Tiling noise: R and B are broad fields for puddles and wear, G is grit.
function grainMap() {
  const n = 256, rng = random(9113), data = new Uint8Array(n*n*4)
  const channel = (first: number, octaves: number, offset: number) => {
    const sum = new Float32Array(n*n)
    for (let j = 0; j < octaves; j++) {
      const k = first<<j, step = n/k, w = Math.pow(.55,j)
      const cell = Float32Array.from({length:k*k},() => rng()-.5)
      for (let y = 0; y < n; y++) {
        const y0 = Math.floor(y/step), y1 = (y0+1)%k, v = T.MathUtils.smoothstep(y/step-y0,0,1)
        for (let x = 0; x < n; x++) {
          const x0 = Math.floor(x/step), x1 = (x0+1)%k, u = T.MathUtils.smoothstep(x/step-x0,0,1)
          sum[y*n+x] += w*T.MathUtils.lerp(T.MathUtils.lerp(cell[y0*k+x0],cell[y0*k+x1],u),
            T.MathUtils.lerp(cell[y1*k+x0],cell[y1*k+x1],u),v)
        }
      }
    }
    let lo = Infinity, hi = -Infinity
    for (const s of sum) { lo = Math.min(lo,s); hi = Math.max(hi,s) }
    for (let i = 0; i < sum.length; i++) data[i*4+offset] = 255*(sum[i]-lo)/(hi-lo)
  }
  channel(2,6,0)
  channel(64,2,1)
  channel(4,5,2)
  for (let i = 3; i < data.length; i += 4) data[i] = 255
  const map = new T.DataTexture(data,n,n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

const groundSurface = /*glsl*/`
  vec2 gp=atWorld.xz;
  float gloss=0.,blur=3.,f0=.03;
  #if defined(TILE)
    // 600 mm polished tiles. The mop leaves the walked lanes a little duller.
    vec2 cell=gp/.6;
    vec2 edge=.5-abs(fract(cell)-.5);
    vec2 wide=min(fwidth(cell),vec2(.3));
    vec2 joint=1.-smoothstep(vec2(.004)-wide*.5,vec2(.009)+wide*.5,edge);
    float groove=max(joint.x,joint.y)/(1.+8.*max(wide.x,wide.y));
    float id=fract(52.98*fract(dot(floor(cell),vec2(.0671,.5306))));
    float wear=texture2D(grain,gp*.09).r;
    float speck=texture2D(grain,gp*2.1).g;
    diffuseColor.rgb*=(.97+.05*id)*(.95+.1*speck)*(1.-.4*groove);
    roughnessFactor=.3;
    gloss=(1.-groove)*(.7+.3*wear);
    blur=1.1+1.7*(1.-wear);
    f0=.05;
  #elif defined(ASPHALT)
    // An hour after rain: standing water in the low spots, damp elsewhere.
    float low=texture2D(grain,gp*.043).r*.72+texture2D(grain,gp*.17).b*.28;
    float puddle=smoothstep(.46,.55,low);
    float grit=texture2D(grain,gp*1.9).g;
    diffuseColor.rgb*=(.62+.8*grit)*mix(1.,.5,puddle);
    roughnessFactor=mix(.86,.1,puddle);
    gloss=mix(.72,1.,puddle);
    blur=mix(3.3,.3,puddle);
    f0=.022;
  #else
    vec2 cell=vec2(gp.x/.3+.5*floor(gp.y/.15),gp.y/.15);
    vec2 edge=.5-abs(fract(cell)-.5);
    vec2 wide=min(fwidth(cell),vec2(.3));
    vec2 joint=1.-smoothstep(vec2(.01)-wide*.5,vec2(.03)+wide*.5,edge);
    float groove=max(joint.x,joint.y)/(1.+6.*max(wide.x,wide.y));
    float id=fract(52.98*fract(dot(floor(cell),vec2(.0671,.5306))));
    float damp=texture2D(grain,gp*.07).b;
    diffuseColor.rgb*=(.86+.2*id)*(.8+.3*texture2D(grain,gp*1.4).g)*(1.-.5*groove)*mix(1.,.72,damp);
    roughnessFactor=.8;
    gloss=.25+.45*damp;
    blur=4.6-1.6*damp;
  #endif
`
const groundMirror = /*glsl*/`
  {
    float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    float fresnel=f0+(1.-f0)*pow(1.-facing,5.);
    vec2 at=gl_FragCoord.xy*mirrorPx;
    at.y=1.-at.y;
    // A few taps stretched down the screen, as wet ground smears a light.
    float turn=6.283*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
    vec2 reach=exp2(blur)*mirrorPx*vec2(.6,2.2);
    vec3 image=vec3(0.);
    for(int i=0;i<9;i++){
      float a=turn+float(i)*2.4;
      image+=textureLod(mirror,at+vec2(cos(a),sin(a))*sqrt((float(i)+.5)/9.)*reach,max(0.,blur-.9)).rgb;
    }
    image/=9.;
    outgoingLight+=mirrorOn*(image*fresnel*gloss-reflectedLight.indirectSpecular);
  }
`

export const mirrorUniforms = {
  mirror: {value: null as T.Texture|null},
  mirrorPx: {value: new T.Vector2(1,1)},
  mirrorOn: {value: 0}
}

export function lightMaterials(root: T.Object3D, innerField: T.Data3DTexture, outerField: T.Data3DTexture) {
  const uniforms = {innerField:{value:innerField},outerField:{value:outerField},grain:{value:grainMap()},...mirrorUniforms}
  const seen = new Set<T.Material>()
  root.traverse(o => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return
    const m = o.material
    if (seen.has(m)) return
    seen.add(m)
    const finish: string = m.userData.finish ?? ''
    const flat = finish === 'tile' || finish === 'asphalt' || finish === 'pavers'
    m.customProgramCacheKey = () => 'store-'+finish
    m.onBeforeCompile = shader => {
      Object.assign(shader.uniforms,uniforms)
      // batchScene() packs roughness and metalness of plain paint into the UVs.
      if (finish === 'paint') {
        shader.vertexShader = 'flat varying vec2 paintBRDF;\n'+shader.vertexShader
          .replace('#include <uv_vertex>','#include <uv_vertex>\n paintBRDF=uv*.1;')
        shader.fragmentShader = 'flat varying vec2 paintBRDF;\n'+shader.fragmentShader
          .replace('#include <roughnessmap_fragment>','float roughnessFactor=paintBRDF.x;')
          .replace('#include <metalnessmap_fragment>','float metalnessFactor=paintBRDF.y;')
      }
      shader.vertexShader = 'varying vec3 atWorld;\n'+shader.vertexShader.replace(
        '#include <worldpos_vertex>','#include <worldpos_vertex>\n atWorld=(modelMatrix*vec4(transformed,1.)).xyz;')
      shader.fragmentShader = fieldGLSL+
        (flat ? `#define ${finish.toUpperCase()}\nuniform sampler2D grain,mirror;\nuniform vec2 mirrorPx;\nuniform float mirrorOn;\n` : '')+
        shader.fragmentShader
          .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(flat ? groundSurface : ''))
          .replace('#include <lights_fragment_maps>',`
            #include <lights_fragment_maps>
            iblIrradiance=3.14159265*storeLight(atWorld,transformNormalByInverseViewMatrix(geometryNormal,viewMatrix));
          `)
          .replace('#include <opaque_fragment>',(flat ? groundMirror : '')+'\n#include <opaque_fragment>')
    }
  })
}

export function nightSky() {
  const sky = new T.Mesh(new T.SphereGeometry(1,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,fog:false,
    vertexShader:`
      varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
    fragmentShader:/*glsl*/`
      varying vec3 dir;
      void main(){
        vec3 d=normalize(dir);
        // Sodium haze over the city, clearing to deep blue overhead.
        vec3 c=mix(vec3(.105,.078,.066),vec3(.011,.017,.04),smoothstep(-.02,.42,d.y));
        vec3 q=floor(d*190.);
        float star=fract(sin(dot(q,vec3(12.99,78.23,37.72)))*43758.55);
        c+=step(.9988,star)*smoothstep(.2,.6,d.y)*vec3(.5,.55,.7);
        gl_FragColor=vec4(c,1.);
      }`
  }))
  sky.frustumCulled = false
  sky.renderOrder = -1000
  return sky
}
