import * as T from 'three'
import { box, slab, rod, ball, paint, block, random, group, panel, ground, ring, steel, white, dark, type Rand } from './kit'
import { poleArt, poleSubArt, windowsArt, vendorArt, banner, plateArt, sign } from './art'
import { room } from './field'

const half = Math.PI/2
export const asphalt = new T.MeshStandardMaterial({color:0x4b4c50,roughness:.85})
asphalt.userData.finish = 'asphalt'
export const pavers = new T.MeshStandardMaterial({color:0xa9a59c,roughness:.8})
pavers.userData.finish = 'pavers'
const concrete = paint(0x9b9a94,.9,0)
const line = paint(0xe9e9e4,.7,0)

// Wet asphalt, a paved apron under the canopy, and the street beyond.
function surfaces(root: T.Group) {
  const o = room.x+room.wall
  ground(root,pavers,-o,0,o,1.6)
  ground(root,asphalt,-o,1.6,o,10)
  for (const s of [-1,1]) ground(root,asphalt,s > 0 ? o : -11.6,-9.9,s > 0 ? 11.6 : -o,10)
  ground(root,asphalt,-o,-9.9,o,room.back-room.wall)
  ground(root,pavers,-30,10,30,12.6)
  ground(root,asphalt,-30,12.6,30,19.6)
  ground(root,pavers,-30,19.6,30,21.6)
  for (const x of [-7.2,-4.6,-2,.6,5.8,8.4,11]) box(root,line,x,.003,4.4,.12,.006,5)
  for (const x of [-5.9,-3.3,-.7,7.1,9.7]) {
    for (const s of [-1,1]) slab(root,concrete,x+s*.62,.06,2.25,.6,.12,.14,.02)
    // Guard pipes keep a mistaken pedal away from the glass.
    if (x > 9) continue
    const y = .72, w = .55
    for (const s of [-1,1]) rod(root,steel,x+s*w,0,1.35,x+s*w,y,1.35,.03,10)
    rod(root,steel,x-w,y,1.35,x+w,y,1.35,.03,10)
    block(x,1.35,2*w+.06,.08)
  }
  // Kerb with a dropped section for the driveway, then the road markings.
  for (let x = -30; x < 30; x += 1.5) {
    if (Math.abs(x+.75-1) > 3.6) box(root,concrete,x+.75,.06,12.6,1.48,.12,.16)
    box(root,concrete,x+.75,.06,19.6,1.48,.12,.16)
  }
  box(root,concrete,0,.004,10,23.2,.008,.2)
  for (let x = -28; x < 30; x += 4) box(root,line,x,.003,16.1,2,.006,.12)
  for (const z of [13,19.2]) box(root,line,0,.003,z,60,.006,.1)
  const cover = paint(0x33302c,.6,.5)
  rod(root,cover,-2.2,0,15,-2.2,.006,15,.33,20)
  rod(root,cover,6.4,0,17.4,6.4,.006,17.4,.33,20)
}

function building(root: T.Group, mat: T.Material, x: number, z: number, w: number, d: number, h: number, faces: string) {
  box(root,paint(0x2a2b2e,.9,0),x,h/2,z,w,h,d)
  const u = 10, v = 12
  if (faces.includes('s')) panel(root,mat,x,h/2,z+d/2+.01,w,h,0,0,w/u,h/v)
  if (faces.includes('n')) panel(root,mat,x,h/2,z-d/2-.01,w,h,Math.PI,0,w/u,h/v)
  if (faces.includes('e')) panel(root,mat,x+w/2+.01,h/2,z,d,h,half,0,d/u,h/v)
  if (faces.includes('w')) panel(root,mat,x-w/2-.01,h/2,z,d,h,-half,0,d/u,h/v)
}

function neighbours(root: T.Group, rand: Rand) {
  const walls = ['#2c2b2a','#33302c','#25282a','#383531'].map((w,i) => windowsArt(40+i,w))
  building(root,walls[0],-17.5,-1,11,19,9.6,'es')
  building(root,walls[1],16.5,1,9,13,6.4,'ws')
  building(root,walls[2],0,-16,34,12,11.5,'sew')
  const fence = paint(0x8b8a84,.9,0)
  box(root,fence,-11.8,.6,0,.15,1.2,19.6)
  box(root,fence,11.8,.75,0,.12,1.5,19.6)
  box(root,fence,0,.9,-9.95,23.6,1.8,.12)
  let x = -30
  while (x < 30) {
    const w = 5+rand()*5, h = 6+rand()*13
    building(root,walls[rand()*4|0],x+w/2,26.6,w-.25,10,h,'new')
    if (rand() > .45) {
      const shop = sign(256,96,['#b3151b','#124a8c','#2d6b3a','#3b2314'][rand()*4|0],'#fff',
        ['居酒屋','クリーニング','薬局','ラーメン','不動産','美容室'][rand()*6|0],44,1.1)
      panel(root,shop,x+w/2,2.9,21.57,Math.min(3.2,w-1),.75,Math.PI)
      box(root,paint(0x16181b,.4,.1),x+w/2,1.3,21.59,w-1.2,2.4,.02)
    }
    x += w
  }
}

function poleSign(root: T.Group) {
  const g = group(root,9.7,0,8.9)
  box(g,white,0,2.35,0,.24,4.7,.24)
  box(g,dark,0,.1,0,.6,.2,.6)
  box(g,white,0,5.6,0,1.84,1.84,.34)
  box(g,white,0,4.38,0,1.84,.54,.3)
  const main = poleArt(), sub = poleSubArt()
  for (const [z,ry] of [[.172,0],[-.172,Math.PI]]) {
    panel(g,main,0,5.6,z,1.8,1.8,ry)
    panel(g,sub,0,4.38,z*.89,1.8,.5,ry)
  }
  block(9.7,8.9,.5,.5)
}

function streetFurniture(root: T.Group) {
  // Lamp over the pavement on the left, utility poles carrying the lines.
  const post = paint(0x6f7375,.6,.4)
  rod(root,post,-6,0,12.1,-6,5.4,12.1,.07,10)
  rod(root,post,-6,5.4,12.1,-6,5.75,11.2,.045,8)
  box(root,post,-6,5.76,11,.24,.08,.56)
  box(root,paint(0xfff1d6,.5,0,60),-6,5.715,11,.18,.01,.44)
  block(-6,12.1,.2,.2)
  const pole = paint(0x8f8d86,.95,0), wire = paint(0x121314,.6,.2)
  const posts = [-10.5,8.2]
  for (const x of posts) {
    rod(root,pole,x,0,12.25,x,9.4,12.25,.15,12)
    box(root,post,x,8.6,12.25,.1,.1,1.9)
    box(root,post,x,7.7,12.25,.1,.1,1.4)
    rod(root,paint(0x9aa0a3,.5,.5),x+.34,6.9,12.25,x+.34,7.55,12.25,.21,12)
    box(root,post,x+.17,7.2,12.25,.3,.06,.06)
    block(x,12.25,.34,.34)
  }
  const spans = [-34,...posts,34]
  for (let i = 0; i < 3; i++) for (const [y,z] of [[8.66,11.4],[8.66,13.1],[7.76,11.65],[7.76,12.85],[6.5,12.25]]) {
    const a = spans[i], b = spans[i+1]
    for (let k = 0; k < 6; k++) {
      const s = (u: number) => y-.55*4*u*(1-u)*(b-a)/22
      rod(root,wire,a+(b-a)*k/6,s(k/6),z,a+(b-a)*(k+1)/6,s((k+1)/6),z,.012,5)
    }
  }
  // Service drop to the shop, and a mirror for the blind driveway.
  rod(root,wire,8.2,6.5,12.25,7.3,3.7,-.5,.012,5)
  const orange = paint(0xe9701a,.6,.2)
  rod(root,orange,3.9,0,12.35,3.9,2.5,12.35,.04,8)
  ball(root,paint(0xd9e0e4,.04,1),3.9,2.35,12.28,.3,.3,.06)
  ring(root,orange,3.9,2.35,12.3,.3,.03)

  const a = vendorArt('#f4f4f0',9), b = vendorArt('#c4161c',23)
  ;[[a,3.9],[b,5.05]].forEach(([art,z]) => {
    const g = group(root,-11.3,0,z as number,half)
    box(g,paint(0xdcdcd6,.5,.1),0,.915,0,1,1.83,.68)
    panel(g,art as T.Material,0,.915,.342,1,1.83)
    box(g,dark,0,.03,0,1.02,.06,.7)
  })
  block(-11.3,4.48,.74,2.3)

  const flags = [banner('おでん','#c62828','#fff'),banner('コーヒー','#3b2314','#f3e2c4'),banner('中華まん','#f58220','#fff')]
  flags.forEach((flag,i) => {
    const x = -10.2+i*1.5, z = 9.5
    box(root,concrete,x,.05,z,.36,.1,.36)
    rod(root,white,x,.1,z,x,3,z,.014,6)
    rod(root,white,x,2.96,z,x+.6,2.96,z,.01,6)
    panel(root,flag,x+.31,2.06,z,.58,1.74,.12*(i-1))
  })
}

// A tall kei car, nose in toward the glass.
function car(root: T.Group) {
  const g = group(root,-3.3,0,4.5)
  const body = paint(0xbcd9cf,.32,.35), tyre = paint(0x141414,.9,0), trim = paint(0x1a1b1c,.5,.2)
  const pane = paint(0x0b1013,.06,.4), lamp = paint(0xa5121a,.25,.2)
  slab(g,body,0,.63,0,1.47,.72,3.36,.12)
  slab(g,body,0,1.3,.14,1.4,.76,2.86,.16)
  for (const s of [-1,1]) {
    for (const z of [-1.18,1.16]) {
      rod(g,tyre,s*.58,.28,z,s*.74,.28,z,.28,18)
      rod(g,steel,s*.741,.28,z,s*.75,.28,z,.17,12)
    }
    box(g,pane,s*.701,1.36,.2,.012,.4,2.3)
    box(g,body,s*.704,1.36,-.2,.014,.42,.07)
    box(g,body,s*.704,1.36,.72,.014,.42,.07)
    box(g,lamp,s*.6,1.02,1.682,.13,.4,.02)
    box(g,paint(0xe9edf0,.2,.3),s*.52,.78,-1.682,.3,.14,.02)
    box(g,trim,s*.78,1.08,-.92,.1,.1,.16)
    box(g,trim,s*.735,.98,.3,.01,.03,.14)
  }
  box(g,pane,0,1.4,1.572,1.16,.4,.012)
  box(g,pane,0,1.38,-1.292,1.2,.44,.012,.12)
  box(g,trim,0,.36,1.66,1.4,.2,.06)
  box(g,trim,0,.36,-1.66,1.4,.2,.06)
  panel(g,plateArt(),0,.66,1.684,.33,.165)
  box(g,trim,.2,1.25,1.59,.34,.02,.02)
  block(-3.3,4.5,1.56,3.5)
}

function bicycle(root: T.Group) {
  const g = group(root,1.25,0,.78)
  g.rotation.z = -.09
  const frame = paint(0x2c6e8f,.4,.5), tyre = paint(0x161616,.9,0), chrome = paint(0xc6cacc,.25,.9)
  for (const x of [-.53,.53]) {
    ring(g,tyre,x,.34,0,.32,.022)
    ring(g,chrome,x,.34,0,.295,.008)
    for (let i = 0; i < 6; i++) {
      const a = i*Math.PI/6
      rod(g,chrome,x-.29*Math.cos(a),.34-.29*Math.sin(a),0,x+.29*Math.cos(a),.34+.29*Math.sin(a),0,.003,4)
    }
  }
  rod(g,frame,-.53,.34,0,-.12,.36,0,.016)
  rod(g,frame,-.12,.36,0,-.2,.86,0,.018)
  rod(g,frame,-.12,.36,0,.4,.74,0,.02)
  rod(g,frame,-.53,.34,0,-.19,.8,0,.012)
  rod(g,frame,.53,.34,0,.38,.98,0,.016)
  rod(g,chrome,.38,.98,-.26,.38,.98,.26,.012)
  slab(g,paint(0x1c1c1c,.7,0),-.22,.9,0,.26,.06,.17,.025)
  const basket = paint(0x2a2c2e,.8,.3)
  box(g,basket,.62,.82,0,.3,.01,.34)
  for (const s of [-1,1]) box(g,basket,.62,.93,s*.17,.3,.22,.008)
  box(g,basket,.77,.93,0,.008,.22,.34)
  box(g,basket,.47,.93,0,.008,.22,.34)
  rod(g,chrome,-.3,.34,.06,-.42,.02,.16,.008)
  block(1.25,.78,1.8,.5)
}

function umbrellas(root: T.Group, rand: Rand) {
  const g = group(root,2.72,0,.36)
  for (const y of [.28,.55]) for (const s of [-1,1]) {
    rod(g,steel,-.28,y,s*.14,.28,y,s*.14,.008)
    rod(g,steel,s*.28,y,-.14,s*.28,y,.14,.008)
  }
  for (const x of [-.28,.28]) for (const z of [-.14,.14]) rod(g,steel,x,0,z,x,.55,z,.008)
  for (let i = 0; i < 5; i++) {
    const x = -.2+i*.1, z = (rand()-.5)*.14, lean = (rand()-.5)*.08
    const cloth = paint([0xe8eef0,0x1d2a4a,0xe8eef0,0x7a1f2b,0xcfe6ee][i],.5,0)
    rod(g,cloth,x,.06,z,x+lean,.72,z,.022,7)
    rod(g,dark,x+lean,.72,z,x+lean*1.3,.9,z,.008,5)
  }
  block(2.72,.36,.62,.34)
}

export function buildLot(root: T.Group) {
  const rand = random(2311)
  surfaces(root)
  neighbours(root,rand)
  poleSign(root)
  streetFurniture(root)
  car(root)
  bicycle(root)
  umbrellas(root,rand)
}
