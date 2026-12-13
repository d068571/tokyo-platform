import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { mirrorUniforms } from './light'

const vertexShader = `
  varying vec2 st;
  void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }
`
const downsample = /*glsl*/`
  varying vec2 st;
  uniform vec2 texel;
  uniform sampler2D frame;
  uniform float first;
  vec3 tap(vec2 offset){
    vec3 c=texture2D(frame,st+offset*texel).rgb;
    if(first>0.) c=max(min(c,vec3(12.))-vec3(1.05),vec3(0.));
    return c;
  }
  void main(){
    vec3 total=4.*tap(vec2(0.));
    for(int i=0;i<4;i++){
      vec2 d=vec2(i>=2?-1.:1.,i%2==0?-1.:1.);
      total+=2.*tap(d*.95)+tap(d*2.16);
    }
    gl_FragColor=vec4(total/16.,1.);
  }
`
// Lens, contact shading from depth, bloom, tone curve and grain in one pass.
const film = /*glsl*/`
  varying vec2 st;
  uniform highp sampler2D zBuffer;
  uniform sampler2D sceneHDR,blur0,blur1,blur2,blur3,blur4;
  uniform mat4 unproject;
  uniform vec2 px;
  uniform float time,exposure;
  float noise(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  vec3 point(vec2 uv){
    vec4 h=unproject*vec4(uv*2.-1.,textureLod(zBuffer,uv,0.).r*2.-1.,1.);
    return h.xyz/h.w;
  }
  float occlusion(vec2 uv,vec3 p){
    if(-p.z>30.)return 1.;
    vec3 a=point(uv+vec2(px.x,0.))-p, b=p-point(uv-vec2(px.x,0.));
    vec3 c=point(uv+vec2(0.,px.y))-p, d=p-point(uv-vec2(0.,px.y));
    vec3 normal=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
    float angle=6.283*noise(gl_FragCoord.xy);
    vec2 dir=vec2(cos(angle),sin(angle));
    float occ=0.;
    float r=min(110.,.3/(-p.z*px.y));
    mat2 turn=mat2(-.73737,.67549,-.67549,-.73737);
    for(int j=0;j<16;j++){
      float t=(float(j)+.5)/16.;
      vec3 v=point(uv+round(dir*(1.5+r*t*t))*px)-p;
      float dist=length(v);
      occ+=max(0.,dot(normal,v)/max(dist,.0001)-.08)*max(0.,1.-dist*dist*5.);
      dir=turn*dir;
    }
    return clamp(1.-occ*.15,.3,1.);
  }
  vec3 shoulder(vec3 x){
    x=max(x-vec3(.004),vec3(0.));
    float y=dot(x,vec3(.24,.68,.08));
    x=mix(x,vec3(y),.1*smoothstep(1.,4.,y));
    return clamp((x*(2.46*x+.04))/(x*(2.43*x+.76)+.147),0.,1.);
  }
  void main(){
    vec2 lens=st*2.-1.;
    float r2=dot(lens,lens);
    vec2 ca=lens*r2*.0005;
    vec3 pixel=vec3(texture2D(sceneHDR,st+ca).r,texture2D(sceneHDR,st).g,texture2D(sceneHDR,st-ca).b);
    float level=dot(pixel,vec3(.33));
    pixel*=mix(occlusion(st,point(st)),1.,smoothstep(1.3,2.6,level));
    vec3 glow=.3*texture2D(blur0,st).rgb+.26*texture2D(blur1,st).rgb+.22*texture2D(blur2,st).rgb+
              .26*texture2D(blur3,st).rgb+.32*texture2D(blur4,st).rgb;
    pixel+=.085*glow;
    pixel*=1.-.17*r2;
    vec3 c=shoulder(exposure*pixel);
    float luma=dot(c,vec3(.23,.69,.08));
    c=mix(vec3(luma),c,1.06);
    c+=vec3(.001,.004,.011)*(1.-smoothstep(0.,.3,luma));
    gl_FragColor=vec4(max(c,vec3(0.)),1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(noise(gl_FragCoord.xy+fract(time*13.)*243.)-.5)*(.02-.01*luma);
  }
`

export function optics(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera, grounds: T.Object3D[]) {
  const hdr = {type:T.HalfFloatType}
  const frame = new T.WebGLRenderTarget(1,1,{...hdr,samples:4})
  frame.depthTexture = new T.DepthTexture(1,1)
  // Mip levels of the mirror stand in for rougher, damp surfaces.
  const mirror = new T.WebGLRenderTarget(1,1,{...hdr,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const blur = Array.from({length:5},() => new T.WebGLRenderTarget(1,1,{...hdr,depthBuffer:false}))
  const px = new T.Vector2()
  const quad = (fragmentShader: string, uniforms: Record<string,T.IUniform>) =>
    new FullScreenQuad(new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false}))
  const down = {texel:{value:new T.Vector2()},frame:{value:frame.texture},first:{value:1}}
  const blurQuad = quad(downsample,down)
  const settings = {time:{value:0},exposure:{value:.92}}
  const filmQuad = quad(film,{
    ...settings,px:{value:px},sceneHDR:{value:frame.texture},zBuffer:{value:frame.depthTexture},
    unproject:{value:camera.projectionMatrixInverse},
    ...Object.fromEntries(blur.map((rt,i) => ['blur'+i,{value:rt.texture}]))
  })
  const below = new T.PerspectiveCamera()
  mirrorUniforms.mirror.value = mirror.texture
  mirrorUniforms.mirrorPx.value = px
  return {
    resize(w: number, h: number) {
      const scale = Math.min(1.6,window.devicePixelRatio,Math.sqrt(3200000/(w*h)))
      const width = Math.ceil(w*scale), height = Math.ceil(h*scale)
      renderer.setSize(width,height,false)
      px.set(1/width,1/height)
      frame.setSize(width,height)
      mirror.setSize(Math.ceil(width*.6),Math.ceil(height*.6))
      blur.forEach((rt,i) => rt.setSize(Math.max(1,width>>(i+1)),Math.max(1,height>>(i+1))))
    },
    draw(t: number) {
      settings.time.value = t
      // The same view from below the ground plane. Its image is upside down,
      // which the ground shader undoes when it looks the pixel up.
      below.copy(camera,false)
      const q = camera.quaternion
      below.quaternion.set(-q.x,q.y,-q.z,q.w)
      below.position.y = -camera.position.y
      for (const g of grounds) g.visible = false
      mirrorUniforms.mirrorOn.value = 0
      renderer.setRenderTarget(mirror)
      renderer.render(scene,below)
      for (const g of grounds) g.visible = true
      mirrorUniforms.mirrorOn.value = 1
      renderer.setRenderTarget(frame)
      renderer.render(scene,camera)
      let src = frame
      for (const rt of blur) {
        down.texel.value.set(1/src.width,1/src.height)
        down.frame.value = src.texture
        down.first.value = src === frame ? 1 : 0
        renderer.setRenderTarget(rt)
        blurQuad.render(renderer)
        src = rt
      }
      renderer.setRenderTarget(null)
      filmQuad.render(renderer)
    }
  }
}
