import * as T from 'three'
import { MeshBVH, SAH } from 'three-mesh-bvh'
import { buildStore } from '../src/model'
import { batchScene } from '../../src/batch'
import { fields, room, type Field } from '../src/field'

// Offline diffuse transport for the fixed night. The only light sources are
// emissive surfaces: ceiling strips, signs, case lighting, the street lamp.
// Each probe gathers bounced light along fixed directions and samples the
// emitters explicitly, which keeps small bright fittings free of noise.
declare global { interface Window { deliver(name: string, part: number, data: string): Promise<void> } }
const query = new URLSearchParams(location.search)
const part = +(query.get('part') ?? 0), of = +(query.get('of') ?? 1), quality = +(query.get('quality') ?? 1)

const tints = new Map<T.Texture,T.Color>()
const toLinear = (v: number) => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4
function average(map: T.Texture) {
  let c = tints.get(map)
  if (!c) {
    const ctx = Object.assign(document.createElement('canvas'),{width:32,height:32}).getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(map.image as CanvasImageSource,0,0,32,32)
    const px = ctx.getImageData(0,0,32,32).data
    c = new T.Color(0,0,0)
    for (let i = 0; i < px.length; i += 4) { c.r += toLinear(px[i]/255); c.g += toLinear(px[i+1]/255); c.b += toLinear(px[i+2]/255) }
    c.multiplyScalar(1/1024)
    tints.set(map,c)
  }
  return c
}

function flatten(model: T.Object3D) {
  const position: number[] = [], albedo: number[] = [], glow: number[] = []
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3()
  const tint = new T.Color(), paint = new T.Color(), shine = new T.Color()
  model.traverse(mesh => {
    if (!(mesh instanceof T.Mesh)) return
    const mat = mesh.material as T.MeshStandardMaterial
    if (mat.transparent || mat.alphaTest) return
    tint.copy(mat.color)
    if (mat.map) tint.multiply(average(mat.map))
    tint.multiplyScalar(1-.5*(mat.metalness || 0))
    shine.setRGB(0,0,0)
    if (mat.emissiveIntensity && mat.emissive.getHex()) {
      shine.copy(mat.emissive).multiplyScalar(mat.emissiveIntensity)
      if (mat.emissiveMap) shine.multiply(average(mat.emissiveMap))
    }
    const g = mesh.geometry, pos = g.attributes.position, col = g.attributes.color, ix = g.index
    const n = ix?.count ?? pos.count
    for (let k = 0; k < n; k += 3) {
      const j = ix?.getX(k) ?? k
      a.fromBufferAttribute(pos,j)
      b.fromBufferAttribute(pos,ix?.getX(k+1) ?? k+1)
      c.fromBufferAttribute(pos,ix?.getX(k+2) ?? k+2)
      if (e1.subVectors(b,a).cross(e2.subVectors(c,a)).lengthSq() < 1e-12) continue
      paint.copy(tint)
      if (col) paint.multiply(new T.Color().fromBufferAttribute(col,j))
      position.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)
      albedo.push(paint.r,paint.g,paint.b)
      glow.push(shine.r,shine.g,shine.b)
    }
  })
  return {position:new Float32Array(position),albedo,glow}
}

async function bake() {
  const model = await batchScene(await buildStore())
  const {position,albedo,glow} = flatten(model)
  const count = position.length/9
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(position,3))
  const bvh = new MeshBVH(geometry,{strategy:SAH})
  const order = geometry.index!
  const normals = new Float32Array(count*3), areas = new Float32Array(count)
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  for (let i = 0; i < count; i++) {
    a.fromArray(position,i*9); b.fromArray(position,i*9+3); c.fromArray(position,i*9+6)
    b.sub(a).cross(c.sub(a))
    areas[i] = b.length()/2
    b.normalize().toArray(normals,i*3)
  }
  console.log(part+'/'+of,'triangles',count)

  // Two tables of emitters, chosen by where the receiving point stands.
  const indoor = (x: number, y: number, z: number) => Math.abs(x) < room.x && z < 0 && z > room.back && y < room.ceiling
  const sets = [0,1].map(() => ({tri:[] as number[],cdf:[] as number[],total:0}))
  for (let i = 0; i < count; i++) {
    const power = (glow[i*3]+glow[i*3+1]+glow[i*3+2])*areas[i]
    if (power <= 0) continue
    const set = sets[indoor((position[i*9]+position[i*9+3]+position[i*9+6])/3,
      (position[i*9+1]+position[i*9+4]+position[i*9+7])/3,(position[i*9+2]+position[i*9+5]+position[i*9+8])/3) ? 0 : 1]
    set.total += power
    set.tri.push(i)
    set.cdf.push(set.total)
  }

  const ray = new T.Ray()
  const cast = (o: T.Vector3, d: T.Vector3, far = Infinity) => {
    ray.origin.copy(o)
    ray.direction.copy(d)
    return bvh.raycastFirst(ray,T.DoubleSide,0,far)
  }
  const triangle = (face: number) => Math.floor(order.getX(face*3)/3)
  const toLight = new T.Vector3(), radiance = new T.Vector3()
  // Fixed sample points on the emitters, drawn in proportion to power. Using
  // the same points for every probe turns sampling noise into a smooth,
  // repeatable error instead of blotches between neighbouring probes.
  let seed = 20261213
  const rnd = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const lamps = sets.map((set,j) => {
    const k = set.tri.length ? (j ? 384 : 1024) : 0, data = new Float32Array(k*9)
    for (let s = 0; s < k; s++) {
      const want = (s+rnd())/k*set.total
      let lo = 0, hi = set.cdf.length-1
      while (lo < hi) { const mid = (lo+hi)>>1; if (set.cdf[mid] < want) lo = mid+1; else hi = mid }
      const i = set.tri[lo]
      let u = rnd(), v = rnd()
      if (u+v > 1) { u = 1-u; v = 1-v }
      const scale = set.total/(glow[i*3]+glow[i*3+1]+glow[i*3+2])
      for (let c = 0; c < 3; c++) {
        data[s*9+c] = position[i*9+c]*(1-u-v)+position[i*9+3+c]*u+position[i*9+6+c]*v
        data[s*9+3+c] = normals[i*3+c]
        data[s*9+6+c] = glow[i*3+c]*scale
      }
    }
    return {k,data}
  })
  // Light arriving at x from one sample point: direction in toLight, radiance
  // times solid angle in radiance. Zero when hidden or facing away.
  function lampLight(x: T.Vector3, j: number, s: number, gain: number) {
    const d = lamps[j].data, o = s*9
    radiance.set(0,0,0)
    toLight.set(d[o]-x.x,d[o+1]-x.y,d[o+2]-x.z)
    const r2 = toLight.lengthSq(), r = Math.sqrt(r2)
    toLight.multiplyScalar(1/r)
    const facing = -(toLight.x*d[o+3]+toLight.y*d[o+4]+toLight.z*d[o+5])
    if (facing <= 0 || cast(x,toLight,r-.002)) return
    radiance.set(d[o+6],d[o+7],d[o+8]).multiplyScalar(gain*facing/Math.max(r2,.0225))
  }
  function sampleLight(x: T.Vector3) {
    const chance = !lamps[1].k ? 1 : indoor(x.x,x.y,x.z) ? .88 : .45
    const j = Math.random() < chance ? 0 : 1
    lampLight(x,j,Math.random()*lamps[j].k|0,1/(j ? 1-chance : chance))
  }

  const sky = (d: T.Vector3, out: T.Vector3) => {
    const t = T.MathUtils.smoothstep(d.y,-.02,.42)
    return d.y < -.02 ? out.set(.01,.01,.012) : out.set(.105+(.011-.105)*t,.078+(.017-.078)*t,.066+(.04-.066)*t)
  }
  const x = new T.Vector3(), n = new T.Vector3(), dir = new T.Vector3(), through = new T.Vector3(), tone = new T.Vector3()
  // Light leaving the surface struck by a ray, not counting its own glow.
  function gather(hit: NonNullable<ReturnType<typeof cast>>, incoming: T.Vector3, out: T.Vector3) {
    out.set(0,0,0)
    through.set(1,1,1)
    dir.copy(incoming)
    for (let bounce = 0; bounce < 3; bounce++) {
      const i = triangle(hit.faceIndex!)
      n.fromArray(normals,i*3)
      if (n.dot(dir) > 0) n.negate()
      x.copy(hit.point).addScaledVector(n,.002)
      through.multiply(tone.set(Math.min(albedo[i*3],.85),Math.min(albedo[i*3+1],.85),Math.min(albedo[i*3+2],.85)))
      const tries = bounce ? 1 : 4
      for (let s = 0; s < tries; s++) {
        sampleLight(x)
        const cosine = Math.max(0,n.dot(toLight))/(Math.PI*tries)
        out.x += through.x*radiance.x*cosine
        out.y += through.y*radiance.y*cosine
        out.z += through.z*radiance.z*cosine
      }
      if (bounce === 2) break
      const y = Math.random()*2-1, phi = Math.random()*6.2831853, s = Math.sqrt(1-y*y)
      dir.set(n.x+Math.cos(phi)*s,n.y+y,n.z+Math.sin(phi)*s).normalize()
      const next = cast(x,dir)
      if (!next) {
        sky(dir,tone)
        out.x += through.x*tone.x; out.y += through.y*tone.y; out.z += through.z*tone.z
        break
      }
      hit = next
    }
  }

  const origin = new T.Vector3(), light = new T.Vector3()
  async function field(f: Field, rays: number) {
    const directions: T.Vector3[] = []
    for (let i = 0; i < rays; i++) {
      const y = 1-(i+.5)*2/rays, r = Math.sqrt(1-y*y), az = i*2.39996323
      directions.push(new T.Vector3(Math.cos(az)*r,y,Math.sin(az)*r))
    }
    const {x:cx,y:cy,z:cz} = f.cells
    const slices = Array.from({length:cz},(_,z) => z).filter(z => z%of === part)
    const out = new Float32Array(slices.length*cx*cy*19)
    const sum = new Float64Array(24)
    let at = 0, began = performance.now()
    for (const z of slices) {
      for (let y = 0; y < cy; y++) for (let ix = 0; ix < cx; ix++, at += 19) {
        origin.set(ix,y,z).multiplyScalar(f.pitch).add(f.origin)
        sum.fill(0)
        let valid = 0
        for (const d of directions) {
          const hit = cast(origin,d)
          if (hit) {
            // Inside a wall or a cabinet: the ray leaves through a back face.
            const i = triangle(hit.faceIndex!)
            if (hit.distance < f.pitch*.8 && d.x*normals[i*3]+d.y*normals[i*3+1]+d.z*normals[i*3+2] > 0) continue
            gather(hit,d,light)
          } else sky(d,light)
          valid++
          for (let axis = 0; axis < 3; axis++) {
            const v = d.getComponent(axis), w = Math.abs(v), k = (axis*2+(v < 0 ? 1 : 0))*4
            sum[k] += w*light.x; sum[k+1] += w*light.y; sum[k+2] += w*light.z; sum[k+3] += w
          }
        }
        if (valid < rays*.55) continue
        for (let lobe = 0; lobe < 6; lobe++) for (let j = 0; j < 3; j++)
          out[at+lobe*3+j] = sum[lobe*4+3] > 0 ? sum[lobe*4+j]/sum[lobe*4+3] : 0
        const inside = indoor(origin.x,origin.y,origin.z)
        for (let j = 0; j < 2; j++) {
          const stride = j ? (inside ? 6 : 1) : (inside ? 1 : 4), used = Math.ceil(lamps[j].k/stride)
          for (let s = 0; s < lamps[j].k; s += stride) {
            lampLight(origin,j,s,1/(Math.PI*used))
            if (!radiance.x && !radiance.y && !radiance.z) continue
            for (let axis = 0; axis < 3; axis++) {
              const v = toLight.getComponent(axis), k = (axis*2+(v < 0 ? 1 : 0))*3, w = Math.abs(v)
              out[at+k] += w*radiance.x; out[at+k+1] += w*radiance.y; out[at+k+2] += w*radiance.z
            }
          }
        }
        out[at+18] = 1
      }
      if (performance.now()-began > 4000) {
        console.log(part+'/'+of,f.name,'slice',z,'of',cz)
        began = performance.now()
        await new Promise(r => setTimeout(r,0))
      }
    }
    const bytes = new Uint8Array(out.buffer)
    let text = ''
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i,i+32768))
    await window.deliver(f.name,part,btoa(text))
  }
  await field(fields[0],Math.round(160*quality))
  await field(fields[1],Math.round(96*quality))
}
bake().then(() => window.deliver('done',part,''),e => { console.error(e); throw e })
