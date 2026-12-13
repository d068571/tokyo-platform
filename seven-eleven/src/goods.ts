import * as T from 'three'
import { packAtlas } from './art'
import type { Rand } from './kit'

// All merchandise shares one printed atlas and one draw call. A product is a
// unit box or cylinder whose UVs were moved onto one of the 64 package tiles.
let atlas: T.MeshStandardMaterial
const shapes = new Map<string,T.BufferGeometry>()
function shape(kind: 'box'|'cyl', tile: number) {
  const key = kind+tile
  let g = shapes.get(key)
  if (!g) {
    g = kind === 'box' ? new T.BoxGeometry() : new T.CylinderGeometry(.5,.5,1,10)
    const uv = g.attributes.uv, col = tile%8, row = tile>>3
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i,(col+.04+.92*uv.getX(i))/8,1-(row+.04+.92*(1-uv.getY(i)))/8)
    shapes.set(key,g)
  }
  return g
}

export function item(parent: T.Object3D, kind: 'box'|'cyl', tile: number, x: number, y: number, z: number,
                     w: number, h: number, d: number, tilt = 0) {
  atlas ??= packAtlas()
  const m = new T.Mesh(shape(kind,tile),atlas)
  m.position.set(x,y,z)
  m.scale.set(w,h,kind === 'cyl' ? w : d)
  m.rotation.x = tilt
  parent.add(m)
  return m
}

type Spec = { tiles: [number,number], w: [number,number], h: [number,number], d: number,
              kind?: 'cyl', tilt?: number, rows?: number, stack?: number }
const row = (r: number, from = 0, to = 8): [number,number] => [r*8+from,r*8+to]
const lines: Record<string,Spec[]> = {
  snack: [{tiles:row(0),w:[.15,.19],h:[.2,.24],d:.07,tilt:-.1},{tiles:row(0),w:[.075,.075],h:[.2,.22],d:.075,kind:'cyl'}],
  noodle: [{tiles:row(1),w:[.1,.108],h:[.105,.115],d:.1,kind:'cyl',stack:2},{tiles:row(1),w:[.14,.15],h:[.07,.075],d:.14,stack:3}],
  sweets: [{tiles:row(2),w:[.07,.16],h:[.045,.12],d:.04,rows:3,stack:2}],
  pet: [{tiles:row(3),w:[.066,.068],h:[.205,.215],d:.066,kind:'cyl',rows:3}],
  can: [{tiles:row(3),w:[.066,.066],h:[.122,.122],d:.066,kind:'cyl',rows:3,stack:2},{tiles:row(3),w:[.053,.053],h:[.105,.105],d:.053,kind:'cyl',rows:3,stack:2}],
  carton: [{tiles:row(3),w:[.07,.072],h:[.19,.235],d:.07,rows:2},{tiles:row(2),w:[.085,.09],h:[.1,.11],d:.085,kind:'cyl',rows:2}],
  onigiri: [{tiles:row(4,0,4),w:[.085,.09],h:[.075,.08],d:.04,tilt:-.3,rows:3}],
  bento: [{tiles:row(4,4,8),w:[.2,.25],h:[.045,.05],d:.16,stack:2,rows:1}],
  sandwich: [{tiles:row(4,4,8),w:[.1,.105],h:[.11,.115],d:.075,rows:2},{tiles:row(7,0,4),w:[.13,.15],h:[.06,.07],d:.1,rows:2}],
  dessert: [{tiles:row(2),w:[.09,.1],h:[.06,.075],d:.09,kind:'cyl',rows:2},{tiles:row(2),w:[.11,.13],h:[.05,.06],d:.09,rows:2}],
  daily: [{tiles:row(6),w:[.06,.15],h:[.08,.2],d:.06,rows:2}],
  bread: [{tiles:row(7,0,4),w:[.13,.17],h:[.06,.085],d:.11,rows:2,stack:2}],
  tobacco: [{tiles:row(7,4,8),w:[.056,.056],h:[.088,.088],d:.023,rows:1}],
  gum: [{tiles:row(2),w:[.07,.075],h:[.02,.022],d:.045,rows:2,stack:3}],
  ice: [{tiles:row(2),w:[.12,.17],h:[.035,.05],d:.09,rows:4,stack:2}]
}

// Fill a run of shelf with facings. Local +Z looks at the customer.
export function stock(g: T.Object3D, line: string, x0: number, x1: number, y: number, front: number,
                      depth: number, clear: number, rand: Rand, full = .94) {
  const specs = lines[line]
  let x = x0
  for (let guard = 0; guard < 200 && x < x1-.04; guard++) {
    const spec = specs[rand()*specs.length|0]
    const tile = spec.tiles[0]+(rand()*(spec.tiles[1]-spec.tiles[0])|0)
    const w = spec.w[0]+rand()*(spec.w[1]-spec.w[0])
    const h = Math.min(spec.h[0]+rand()*(spec.h[1]-spec.h[0]),clear-.015)
    const d = spec.kind ? w : spec.d
    const kind = spec.kind ?? 'box'
    const facings = 1+(rand()*3|0)
    for (let f = 0; f < facings && x+w <= x1; f++) {
      const rows = Math.min(spec.rows ?? 2,Math.floor(depth/(d+.004)))
      const sold = rand() > full ? 1+(rand()*2|0) : 0
      const stack = spec.stack && h*spec.stack < clear ? 1+(rand()*spec.stack|0) : 1
      for (let r = sold; r < rows; r++) for (let s = 0; s < stack; s++)
        item(g,kind,tile,x+w/2,y+h/2+s*h+.001,front-d/2-r*(d+.004),w,h,d,spec.tilt ?? 0)
      x += w+.006
    }
    if (x+spec.w[0] > x1) break
  }
}
