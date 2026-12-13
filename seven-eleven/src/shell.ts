import * as T from 'three'
import { box, paint, block, group, panel, ground, glass, alu, white, black, dark } from './kit'
import { fasciaArt, stripeArt, tileWall, posters, autoDoorArt, sign } from './art'
import { room } from './field'

const half = Math.PI/2
export const tileFloor = new T.MeshStandardMaterial({color:0xd9d6cd,roughness:.3})
tileFloor.userData.finish = 'tile'

// Glazing bars from the left corner to the right, with the entrance between
// the seventh and eighth. The same numbers place the posters and the leaves.
const bars = [-7,-5.16,-3.32,-1.48,.36,2.2,3.1,4.9,5.8,7]
export const entrance = { x0:3.1, x1:4.9, centre:4 }

export function buildShell(root: T.Group) {
  const {x,back,ceiling,wall} = room, top = 3.6, depth = -back
  const outer = x+wall, mid = back/2+.15-wall/2, run = depth+wall+.3
  ground(root,tileFloor,-x,back,x,0)
  for (const s of [-1,1]) box(root,white,s*(x+wall/2),top/2,mid,wall,top,run)
  box(root,white,0,top/2,back-wall/2,2*outer,top,wall)
  box(root,white,0,(top+ceiling)/2,back/2,2*x,top-ceiling,depth)
  box(root,white,0,3.1,.05,2*outer,1,.5)
  box(root,dark,0,top+.03,mid,2*outer+.1,.06,run+.1)

  // Tile cladding on three sides, the illuminated band over the glass.
  const clad = tileWall(), band = stripeArt(), u = 1.224
  for (const s of [-1,1]) {
    panel(root,clad,s*(outer+.002),1.3,mid,run,2.6,s*half,0,run/u,2.6/u)
    panel(root,clad,s*(outer+.002),3.1,mid-1.5,run-3,1,s*half,0,(run-3)/u,1/u)
    panel(root,band,s*(outer+.002),3.1,-1.2,3,.92,s*half,0,3/.92,1)
    panel(root,clad,s*(x+wall/2),1.3,.302,wall,2.6,0,0,wall/u,2.6/u)
  }
  panel(root,clad,0,1.8,back-wall-.002,2*outer,top,Math.PI,0,2*outer/u,top/u)
  panel(root,fasciaArt(),0,3.1,.302,2*outer,.92)
  const spot = paint(0xfff4e0,.5,0,26)
  for (let i = -3; i <= 3; i++) box(root,spot,i*2.1,2.597,.19,.1,.006,.1)

  // Aluminium storefront. The fixed lights flank a 1.8 m opening.
  const sill = paint(0x8c7462,.7,0)
  for (let i = 0; i < bars.length; i++) {
    box(root,alu,bars[i],1.3,0,.06,2.6,.09)
    if (i === bars.length-1 || bars[i] === entrance.x0) continue
    const a = bars[i], b = bars[i+1], c = (a+b)/2
    box(root,sill,c,.125,0,b-a,.25,.14)
    box(root,alu,c,.265,0,b-a,.03,.1)
    box(root,glass,c,1.415,0,b-a-.06,2.27,.012)
  }
  box(root,alu,0,2.57,0,2*x,.06,.09)
  box(root,alu,entrance.centre,2.2,0,1.8,.07,.12)
  box(root,glass,entrance.centre,2.39,0,1.74,.3,.012)
  box(root,black,entrance.centre,2.29,.09,.16,.05,.06)
  box(root,dark,entrance.centre,.004,-.75,1.7,.008,1.2)
  block((-x+entrance.x0)/2,0,entrance.x0+x,.14)
  block((entrance.x1+x)/2,0,x-entrance.x1,.14)
  for (const s of [-1,1]) block(s*(x+wall/2),mid,wall,run)
  block(0,back-wall/2,2*outer,wall)

  const art = posters(), blank = paint(0xf4f2ec,.8,0)
  const stick = (m: T.Material, px: number, py: number, w: number, h: number) => {
    panel(root,m,px,py,.012,w,h)
    panel(root,blank,px,py,-.012,w,h,Math.PI)
  }
  ;[-6.08,-4.24,-.56,1.28].forEach((px,i) => stick(art[i],px+(i%2 ? .4 : -.35),1.92,.5,.7))
  stick(art[4],6.12,1.5,.5,.7)
  stick(art[5],6.7,1.5,.5,.7)
  stick(sign(256,256,'#fbfbf7','#00854a','24',150,0,'年中無休'),2.65,1.6,.34,.34)
  stick(sign(256,128,'#1565c0','#fff','Wi-Fi',70),5.35,1.75,.3,.15)
}

// The sliding leaves stay out of the merged mesh and out of the bake.
export function buildDoor() {
  const door = new T.Group()
  const strip = autoDoorArt()
  const leaves = [-1,1].map(s => {
    const leaf = group(door,entrance.centre+s*.45,0,-.055)
    for (const e of [-1,1]) box(leaf,alu,e*.425,1.08,0,.05,2.16,.04)
    box(leaf,alu,0,2.135,0,.9,.05,.04)
    box(leaf,alu,0,.05,0,.9,.1,.04)
    box(leaf,glass,0,1.1,0,.8,2,.01)
    panel(leaf,strip,0,1.1,.008,.8,.15)
    panel(leaf,strip,0,1.1,-.008,.8,.15,Math.PI)
    return {leaf,s}
  })
  let open = 0
  return {
    door,
    update(dt: number, near: boolean) {
      open = T.MathUtils.clamp(open+(near ? 1 : -1)*dt/.9,0,1)
      const slide = .86*T.MathUtils.smootherstep(open,0,1)
      for (const {leaf,s} of leaves) leaf.position.x = entrance.centre+s*(.45+slide)
      return open
    }
  }
}
