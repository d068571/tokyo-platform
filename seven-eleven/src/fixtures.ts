import * as T from 'three'
import { box, slab, rod, ball, paint, block, random, group, panel, glass, steel, white, black, dark, type Rand } from './kit'
import { priceRail, sign, screens, binArt, doorArt, stripeArt } from './art'
import { stock, item } from './goods'
import { room } from './field'

const half = Math.PI/2
const led = paint(0xfffaf0,.5,0,7)
const warm = paint(0xffb262,.5,0,5)
let rail: T.MeshStandardMaterial
const header = (words: string, bg = '#0d5c3a') => sign(512,64,bg,'#fff',words,38)

// One face of shelving in local space: back panel at z = 0, customer at +z.
function shelving(g: T.Object3D, L: number, levels: number[], depth: number, top: number,
                  lines: string[], rand: Rand) {
  rail ??= priceRail()
  box(g,white,0,top/2,.012,L,top,.024)
  box(g,dark,0,.07,.24,L,.14,.44)
  const bays = Math.max(1,Math.round(L/.9)), bay = L/bays
  for (let i = 0; i <= bays; i++) box(g,white,-L/2+i*bay,top/2,.035,.03,top,.05)
  levels.forEach((y,k) => {
    const d = k ? depth : depth+.04
    box(g,white,0,y-.012,.03+d/2,L,.024,d)
    panel(g,rail,0,y-.02,.032+d,L,.036,0,0,L/1.6,1)
    const clear = (levels[k+1] ?? top)-y-.03
    for (let b = 0; b < bays; b++)
      stock(g,lines[b%lines.length],-L/2+b*bay+.025,-L/2+(b+1)*bay-.02,y,.02+d,d-.03,clear,rand)
  })
}

function gondola(root: T.Group, x: number, z0: number, z1: number, lines: string[][], caps: string[], rand: Rand) {
  const L = z1-z0, zc = (z0+z1)/2, levels = [.15,.43,.69,.93,1.15], top = 1.36
  shelving(group(root,x,0,zc,half),L,levels,.4,top,lines[0],rand)
  shelving(group(root,x,0,zc,-half),L,levels,.4,top,lines[1],rand)
  box(root,white,x,top+.01,zc,.12,.02,L)
  ;[[z1,0],[z0,Math.PI]].forEach(([z,ry],i) => {
    const g = group(root,x,0,z,ry)
    shelving(g,.9,[.15,.47,.79,1.08],.3,top,[caps[i]],rand)
    panel(g,sign(256,64,i ? '#c62828' : '#f58220','#fff',i ? 'おすすめ' : '新商品',40),0,top+.07,.03,.86,.2)
    box(g,white,0,top+.07,.014,.9,.22,.02)
  })
  block(x,zc,.94,L+.74)
}

// Open multi-deck case along the left wall: rice balls, lunches, desserts.
function chiller(root: T.Group, rand: Rand) {
  const z0 = -8.35, z1 = -1.6, L = z1-z0
  const g = group(root,-room.x,0,(z0+z1)/2,half)
  rail ??= priceRail()
  box(g,white,0,1,.03,L,2,.06)
  box(g,dark,0,.16,.46,L,.32,.8)
  box(g,white,0,.335,.46,L,.03,.8)
  box(g,white,0,1.92,.36,L,.16,.6)
  box(g,led,0,1.834,.6,L-.1,.012,.05)
  for (const s of [-1,1]) box(g,white,s*L/2,1,.43,.04,2,.86)
  const sections = ['onigiri','bento','sandwich','dessert','carton'], w = L/sections.length
  const decks: [number,number][] = [[.35,.72],[.7,.56],[.99,.5],[1.27,.44],[1.53,.4]]
  decks.forEach(([y,d],k) => {
    if (k) {
      box(g,white,0,y-.012,.06+d/2,L,.024,d)
      box(g,led,0,y-.03,.04+d,L-.1,.008,.03)
    }
    panel(g,rail,0,y-.02,.062+d,L,.036,0,0,L/1.6,1)
    const clear = (decks[k+1]?.[0] ?? 1.82)-y-.04
    sections.forEach((line,i) => {
      const pick = k === 0 ? (i < 3 ? 'carton' : 'pet') : k === 4 && i < 2 ? 'sandwich' : line
      stock(g,pick,-L/2+i*w+.04,-L/2+(i+1)*w-.03,y,.05+d,d-.04,clear,rand,.86)
    })
  })
  ;['おにぎり・寿司','お弁当','サンドイッチ・パン','デザート','チルド飲料'].forEach((words,i) =>
    panel(g,header(words,i%2 ? '#c8611a' : '#0d5c3a'),-L/2+(i+.5)*w,1.92,.662,w-.06,.12))
  block(-room.x+.45,(z0+z1)/2,.9,L)
}

// Walk-in cooler across the back wall, glazed doors over gravity-fed racks.
function walkIn(root: T.Group, rand: Rand) {
  const n = 12, w = .78, L = n*w, x0 = -6.16
  const g = group(root,x0+L/2,0,room.back)
  box(g,white,0,2.43,.3,L,.74,.6)
  box(g,dark,0,.06,.3,L,.12,.6)
  box(g,black,0,1.09,.02,L,1.94,.04)
  box(g,white,L/2+.02,1.4,.3,.04,2.8,.6)
  box(g,black,0,2.045,.585,L,.05,.05)
  box(g,black,0,.145,.585,L,.05,.05)
  const lines = ['pet','pet','pet','pet','can','pet','carton','pet','can','can','can','pet']
  for (let i = 0; i <= n; i++) {
    const x = -L/2+i*w
    box(g,black,x,1.09,.585,.04,1.94,.05)
    box(g,led,x,1.09,.545,.018,1.8,.018)
    if (i === n) break
    box(g,glass,x+w/2,1.095,.59,w-.04,1.85,.01)
    box(g,steel,x+w-.09,1.1,.612,.02,.42,.022)
    ;[.16,.52,.88,1.24,1.6].forEach(y => {
      box(g,white,x+w/2,y-.01,.3,w-.04,.02,.46)
      stock(g,lines[i],x+.04,x+w-.04,y,.52,.45,.33,rand,.9)
    })
  }
  ;[['お茶・水',-L/2+1.6,'#0d5c3a'],['ソフトドリンク',-L/2+4.3,'#1565c0'],['お酒',-L/2+7.4,'#7a1f1f']].forEach(([words,x,bg]) =>
    panel(g,sign(512,96,bg as string,'#fff',words as string,54),x as number,2.42,.602,2,.36))
  block(x0+L/2,room.back+.3,L+.1,.62)
}

function magazines(root: T.Group, rand: Rand) {
  const x0 = -4.5, x1 = 2.6, L = x1-x0
  const g = group(root,(x0+x1)/2,0,-.08,Math.PI)
  box(g,white,0,.68,.02,L,1.36,.03)
  box(g,dark,0,.1,.22,L,.2,.42)
  ;[.22,.55,.86,1.13].forEach((y,k) => {
    const z = .39-.095*k
    box(g,white,0,y-.01,z-.04,L,.02,.11)
    box(g,white,0,y+.02,z+.012,L,.05,.008)
    for (let x = -L/2+.12; x < L/2-.1; x += .226) {
      if (rand() > .93) continue
      item(g,'box',40+(rand()*8|0),x,y+.14,z-.05,.21,.28,.012+.01*(rand()*3|0),-.22)
    }
  })
  panel(g,header('雑誌・コミック'),0,1.43,.03,1.6,.12)
  // Seen from the forecourt through the glass: the back of the rack.
  panel(g,stripeArt(),0,1.2,-.001,L,.12,Math.PI,0,L/.12,1)
  block((x0+x1)/2,-.3,L,.5)
}

function atm(root: T.Group) {
  const g = group(root,-5.35,0,-.44,Math.PI)
  slab(g,white,0,.72,0,.6,1.44,.6,.03)
  box(g,paint(0x0d5c3a,.5,.1),0,1.52,0,.6,.16,.6)
  panel(g,sign(256,64,'#0d5c3a','#fff','ATM',46,.5,'セブン銀行'),0,1.52,.302,.56,.14)
  box(g,dark,0,1.1,.292,.5,.56,.02)
  panel(g,screens.atm(),0,1.17,.31,.34,.255,0,-.28)
  box(g,black,0,.9,.33,.3,.02,.12,.4)
  box(g,black,-.15,.74,.302,.2,.012,.01)
  box(g,black,.15,.74,.302,.14,.03,.01)
  block(-5.35,-.44,.66,.66)
}

function copier(root: T.Group) {
  const g = group(root,-6.62,0,-.88,half)
  const shell = paint(0xdfe2e3,.55,.05)
  box(g,shell,0,.48,0,.62,.96,.6)
  slab(g,shell,0,1.01,-.02,.64,.1,.56,.02)
  for (const y of [.2,.42,.64]) box(g,dark,0,y,.302,.52,.012,.01)
  box(g,dark,.2,1.12,.2,.24,.02,.18,-.5)
  panel(g,screens.copier(),.2,1.132,.205,.2,.125,0,-half+.5)
  box(g,black,-.12,.86,.305,.3,.06,.02)
  block(-6.62,-.88,.66,.7)
}

function freezer(root: T.Group, rand: Rand) {
  const g = group(root,4.2,0,-8.6), L = 1.7
  slab(g,white,0,.42,0,L,.84,.76,.04)
  box(g,dark,0,.845,0,L-.06,.02,.7)
  box(g,paint(0x9fd4ee,.6,0),0,.58,0,L-.12,.02,.62)
  for (const x of [-.4,.4]) box(g,glass,x,.87,0,.84,.012,.7)
  box(g,steel,0,.88,0,.03,.02,.72)
  stock(g,'ice',-L/2+.1,L/2-.1,.59,.28,.56,.24,rand,.9)
  panel(g,stripeArt(),0,.7,.381,L-.08,.1,0,0,6,1)
  panel(g,header('アイスクリーム','#1565c0'),0,.5,.381,1,.12)
  block(4.2,-8.6,L+.06,.8)
}

function coffee(root: T.Group) {
  const g = group(root,room.x,0,-7.5,-half), L = 1.6
  const wood = paint(0x6b4a33,.6,0)
  box(g,wood,0,.45,.33,L,.9,.64)
  slab(g,dark,0,.915,.33,L+.04,.03,.68,.01)
  for (const x of [-.44,.14]) {
    slab(g,black,x,1.25,.3,.34,.64,.46,.02)
    panel(g,screens.coffee(),x,1.4,.532,.22,.22)
    box(g,steel,x,1.12,.54,.1,.05,.06)
    box(g,dark,x,.94,.5,.28,.02,.2)
    rod(g,paint(0x2a1a10,.4,0),x,.95,.5,x,1.04,.5,.04,12)
  }
  for (const [x,h] of [[.52,.2],[.62,.26],[.72,.16]]) rod(g,white,x,.93,.42,x,.93+h,.42,.042,12)
  box(g,steel,.62,.96,.2,.32,.06,.18)
  panel(g,sign(512,128,'#3b2314','#f3e2c4','SEVEN CAFÉ',62,.6,'挽きたてコーヒー'),0,2.02,.012,1.4,.35)
  block(room.x-.34,-7.5,.68,L+.1)
}

function register(root: T.Group, z: number, n: number) {
  const g = group(root,5.55,.93,z,-half)
  box(g,dark,0,.06,-.02,.36,.12,.4)
  box(g,black,0,.36,-.14,.32,.24,.02)
  panel(g,screens.till(),0,.36,-.151,.29,.21,Math.PI)
  rod(g,dark,0,.12,.12,0,.34,.12,.012)
  box(g,black,0,.39,.12,.2,.1,.02)
  panel(g,screens.pos(),0,.39,.131,.18,.085)
  box(g,dark,-.27,.1,.04,.07,.2,.07)
  slab(g,paint(0x2c6fb7,.5,0),.31,.012,.2,.2,.012,.14,.004)
  box(g,black,-.3,.05,.24,.09,.02,.15,.5)
  // The lane number hangs from the ceiling, readable from both aisles.
  for (const s of [-1,1]) rod(g,steel,s*.2,room.ceiling-.93,0,s*.2,1.52,0,.006)
  box(g,white,0,1.42,0,.5,.2,.02)
  const lane = sign(256,96,'#0d5c3a','#fff','レジ '+n,60)
  panel(g,lane,0,1.42,.011,.48,.18)
  panel(g,lane,0,1.42,-.011,.48,.18,Math.PI)
}

function hotCase(root: T.Group, rand: Rand) {
  const g = group(root,5.5,.93,-3.3,-half), L = .9
  box(g,steel,0,.03,0,L,.06,.46)
  box(g,steel,0,.47,0,L,.06,.46)
  for (const x of [-1,1]) for (const z of [-1,1]) box(g,steel,x*(L/2-.012),.25,z*.218,.024,.4,.024)
  box(g,glass,0,.25,.224,L-.04,.38,.008)
  for (const s of [-1,1]) box(g,glass,s*(L/2-.006),.25,0,.008,.38,.42)
  box(g,warm,0,.437,0,L-.1,.008,.12)
  const fry = [0xb9722d,0xc98a3c,0x9a5a22,0xd9a04e].map(c => paint(c,.85,0))
  for (const y of [.065,.25]) {
    box(g,steel,0,y,0,L-.06,.008,.4)
    for (let x = -L/2+.08; x < L/2-.06; x += .075+rand()*.03) for (const z of [-.1,.02,.13]) {
      if (rand() > .8) continue
      const m = fry[rand()*4|0]
      if (rand() > .5) slab(g,m,x,y+.022,z,.065,.034,.085,.014,0,rand()-.5)
      else ball(g,m,x,y+.024,z,.034,.02,.04)
    }
    for (let i = 0; i < 4; i++) box(g,white,-.3+i*.2,y+.03,.2,.07,.045,.004)
  }
  panel(g,sign(512,64,'#c62828','#fff','揚げたてホットスナック',36),0,.47,.232,L-.04,.055)
}

function steamer(root: T.Group, rand: Rand) {
  const g = group(root,5.5,.93,-5.6,-half)
  box(g,steel,0,.04,0,.42,.08,.4)
  box(g,steel,0,.52,0,.42,.08,.4)
  for (const x of [-1,1]) for (const z of [-1,1]) box(g,steel,x*.198,.28,z*.188,.024,.4,.024)
  box(g,glass,0,.28,.194,.38,.4,.008)
  for (const s of [-1,1]) box(g,glass,s*.204,.28,0,.008,.4,.36)
  box(g,warm,0,.475,0,.3,.008,.1)
  const bun = paint(0xf4efe2,.9,0)
  for (const y of [.1,.23,.36]) {
    box(g,steel,0,y-.012,0,.37,.006,.34)
    for (const x of [-.12,0,.12]) for (const z of [-.09,.07]) if (rand() > .25) ball(g,bun,x,y+.022,z,.048,.034,.048)
  }
  panel(g,sign(256,64,'#f58220','#fff','中華まん',40),0,.52,.202,.4,.07)
}

function counter(root: T.Group, rand: Rand) {
  const front = paint(0xf3f1ea,.5,0), top = paint(0x3c3f42,.35,.1)
  const z0 = -6.4, z1 = -.9, zc = (z0+z1)/2, L = z1-z0
  box(root,front,5.55,.46,zc,.7,.9,L)
  box(root,dark,5.55,.05,zc,.71,.1,L+.01)
  slab(root,top,5.55,.915,zc,.78,.03,L+.06,.01)
  panel(root,stripeArt(),5.199,.8,zc,L,.07,-half,0,L/.07,1)
  register(root,-2,1)
  register(root,-4.6,2)
  hotCase(root,rand)
  steamer(root,rand)
  const tray = group(root,5.36,.93,-1.3,-half)
  for (const [y,z] of [[0,.1],[.09,.02]]) {
    box(tray,white,0,y+.004,z,.5,.008,.11)
    stock(tray,'gum',-.24,.24,y+.008,z+.05,.1,.085,rand)
  }
  slab(root,paint(0xe9e2c8,.6,0),5.42,.99,-1.02,.1,.12,.1,.01)

  // Cabinets, microwaves and the numbered tobacco wall behind the staff.
  box(root,white,6.76,.45,-3.2,.48,.9,4.4)
  slab(root,top,6.75,.915,-3.2,.5,.03,4.42,.01)
  for (const z of [-4.5,-5.05]) {
    const m = group(root,6.76,.93,z,-half)
    box(m,black,0,.15,0,.48,.3,.38)
    box(m,paint(0x0a0c0d,.1,.2),-.06,.15,.191,.32,.22,.004)
    box(m,steel,.19,.15,.2,.014,.22,.02)
  }
  for (let i = 0; i < 5; i++) slab(root,paint(0xf7f4ea,.8,0),6.72,.95+.006*i,-1.5,.3,.012,.36,.004)
  const wall = group(root,room.x,0,-2.7,-half), W = 2.9
  box(wall,white,0,1.78,.015,W,1.1,.03)
  for (let k = 0; k < 6; k++) {
    const y = 1.27+k*.165
    box(wall,white,0,y-.006,.05,W,.012,.07)
    stock(wall,'tobacco',-W/2+.03,W/2-.03,y,.082,.03,.14,rand,1)
    panel(wall,rail,0,y-.02,.088,W,.022,0,0,W/1.6,1)
  }
  panel(wall,sign(1024,96,'#3c3f42','#fff','たばこ・お酒は20歳になってから',50),0,2.42,.016,W,.2)
  panel(root,doorArt(),5.75,1.05,room.back+.012,.9,2.1)
  block(6.1,-3.65,1.8,5.7)
}

function ceiling(root: T.Group) {
  const lamp = paint(0xfdfaf2,.5,0,14), y = room.ceiling
  for (let i = 0; i <= 10; i++) {
    box(root,lamp,-6+i*1.2,y-.014,-4.25,.13,.028,7.9)
    box(root,white,-6+i*1.2,y-.004,-4.25,.2,.012,8)
  }
  const grille = paint(0xe6e4dc,.7,0)
  for (const [x,z] of [[-3,-3],[2.1,-5.4],[-3,-6.6]]) {
    slab(root,grille,x,y-.02,z,.9,.04,.9,.015)
    for (const s of [-1,1]) {
      box(root,dark,x+s*.34,y-.041,z,.05,.004,.6)
      box(root,dark,x,y-.041,z+s*.34,.6,.004,.05)
    }
    box(root,dark,x,y-.041,z,.4,.004,.4)
  }
  const dome = paint(0x16181a,.15,.3)
  for (const [x,z] of [[4.2,-1.2],[-5.6,-7.6],[0,-4.2],[4.4,-7.4]]) {
    rod(root,white,x,y,z,x,y-.03,z,.06,12)
    ball(root,dome,x,y-.03,z,.05,.05,.05)
  }
  const exit = sign(256,96,'#0a8f4d','#fff','非常口 →',44,1.4)
  panel(root,exit,4,2.48,-.24,.42,.16,Math.PI)
  box(root,white,4,2.48,-.22,.44,.18,.03)
  // Convex mirrors watch the two back corners.
  for (const s of [-1,1]) {
    const m = group(root,s*5.9+(s > 0 ? .7 : 0),2.45,-8.25,s*-.7)
    ball(m,paint(0xcfd6da,.05,1),0,0,0,.22,.22,.05)
    rod(m,steel,0,.2,-.02,0,.35,-.02,.008)
  }
}

function bins(root: T.Group) {
  const body = paint(0xd9dcdd,.5,.2)
  ;[['もえるゴミ','#c62828'],['ペットボトル','#1565c0'],['カン・ビン','#2e7d32']].forEach(([words,color],i) => {
    const x = 5.72+i*.5
    box(root,body,x,.475,.4,.47,.95,.42)
    box(root,dark,x,.96,.4,.48,.02,.43)
    panel(root,binArt(words,color),x,.475,.612,.45,.93)
  })
  block(6.22,.4,1.5,.48)
}

export function buildFixtures(root: T.Group) {
  const rand = random(711)
  const plan: [number,string[][],string[]][] = [
    [-4.2,[['daily'],['noodle','noodle','daily']],['daily','noodle']],
    [-1.9,[['noodle','snack'],['snack']],['snack','snack']],
    [.4,[['sweets','snack'],['sweets']],['sweets','sweets']],
    [2.7,[['bread','sweets'],['bread','can']],['bread','snack']]
  ]
  for (const [x,lines,caps] of plan) gondola(root,x,-6.9,-1.9,lines,caps,rand)
  chiller(root,rand)
  walkIn(root,rand)
  magazines(root,rand)
  atm(root)
  copier(root)
  freezer(root,rand)
  coffee(root)
  counter(root,rand)
  ceiling(root)
  bins(root)
}
