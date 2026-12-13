import { label, random, tiling } from './kit'

// Every printed surface in the shop is drawn here on a 2D canvas.
type Page = CanvasRenderingContext2D
export const ORANGE = '#f58220', GREEN = '#00854a', RED = '#e8232a'
const face = '"Yu Gothic","Hiragino Sans","Noto Sans JP","IPAGothic",sans-serif'

function txt(c: Page, s: string, x: number, y: number, size: number, color: string,
             align: CanvasTextAlign = 'center', weight = 800) {
  c.font = `${weight} ${size}px ${face}`
  c.fillStyle = color
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(s,x,y)
}
function round(c: Page, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath()
  c.roundRect(x,y,w,h,r)
}
function fill(c: Page, color: string, x: number, y: number, w: number, h: number, r = 0) {
  c.fillStyle = color
  if (r) { round(c,x,y,w,h,r); c.fill() } else c.fillRect(x,y,w,h)
}

// The numeral with an orange bar and a red stem, the name across the stem.
export function logo(c: Page, x: number, y: number, s: number) {
  c.save()
  c.translate(x,y)
  fill(c,'#fff',0,0,s,s,s*.1)
  c.lineWidth = s*.04
  c.strokeStyle = GREEN
  round(c,s*.035,s*.035,s*.93,s*.93,s*.08)
  c.stroke()
  fill(c,ORANGE,s*.15,s*.14,s*.7,s*.2)
  c.fillStyle = RED
  c.beginPath()
  c.moveTo(s*.5,s*.36); c.lineTo(s*.85,s*.36); c.lineTo(s*.63,s*.87); c.lineTo(s*.38,s*.87)
  c.fill()
  fill(c,'#fff',s*.09,s*.5,s*.82,s*.17)
  c.font = `900 ${s*.165}px Arial, sans-serif`
  c.fillStyle = GREEN
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('ELEVEn',s*.5,s*.595,s*.76)
  c.restore()
}
function stripes(c: Page, x: number, y: number, w: number, h: number) {
  fill(c,ORANGE,x,y,w,h/3)
  fill(c,GREEN,x,y+h/3,w,h/3)
  fill(c,RED,x,y+h*2/3,w,h/3+1)
}

export const fasciaArt = () => label(4096,256,c => {
  fill(c,'#fbfbf7',0,0,4096,256)
  stripes(c,0,74,4096,108)
  fill(c,'#fbfbf7',1900,0,296,256)
  logo(c,1936,16,224)
},1.35)
export const stripeArt = () => tiling(label(256,256,c => {
  fill(c,'#fbfbf7',0,0,256,256)
  stripes(c,0,74,256,108)
},1.35))
export const poleArt = () => label(512,512,c => {
  fill(c,'#fbfbf7',0,0,512,512)
  logo(c,46,22,420)
  stripes(c,0,458,512,54)
},1.5)
export const poleSubArt = () => label(512,160,c => {
  fill(c,'#0d5c3a',0,0,512,160)
  txt(c,'ATM',110,84,74,'#fff')
  txt(c,'酒・たばこ',340,84,58,'#fff')
},1.6)

export function sign(w: number, h: number, bg: string, fg: string, words: string, size: number, glow = 0, sub = '') {
  return label(w,h,c => {
    fill(c,bg,0,0,w,h)
    txt(c,words,w/2,sub?h*.42:h/2,size,fg)
    if (sub) txt(c,sub,w/2,h*.8,size*.36,fg,'center',600)
  },glow)
}

// Exterior porcelain tile in running bond, 1.224 m to the texture.
export const tileWall = () => tiling(label(512,512,c => {
  const r = random(51)
  fill(c,'#6f5e50',0,0,512,512)
  const rows = 18, h = 512/rows, w = 512/5
  for (let j = 0; j < rows; j++) for (let i = -1; i < 5; i++) {
    const v = r()
    c.fillStyle = `rgb(${172+v*34|0},${140+v*30|0},${106+v*26|0})`
    c.fillRect(i*w+(j%2?w/2:0)+2,j*h+2,w-4,h-4)
  }
}))

// Lit and dark windows for the surrounding blocks. Only the panes glow.
export const windowsArt = (seed: number, wall: string) => tiling(label(512,512,c => {
  const r = random(seed)
  fill(c,wall,0,0,512,512)
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = i*128+22, y = j*128+30
    const lit = r()
    fill(c,'#06080b',x-4,y-4,92,76)
    const pane = lit > .62 ? (r() > .4 ? '#ffd9a1' : '#d6e6ff') : lit > .5 ? '#3a3020' : '#0b0f15'
    fill(c,pane,x,y,40,68)
    fill(c,pane,x+44,y,40,68)
    if (lit > .62 && r() > .5) fill(c,'#00000055',x,y,84*r(),68)
    fill(c,'#101216',x-8,y+74,100,7)
  }
},.6))

const brands = ['ポテト','のり塩','コンソメ','えびせん','チーズ','バター','ピリ辛','うす塩',
  'しょうゆ','みそ','とんこつ','カレー','やきそば','うどん','そば','シーフード',
  'チョコ','グミ','クッキー','キャラメル','ミント','ビスケット','あめ','ガム',
  '緑茶','麦茶','コーヒー','カフェオレ','ソーダ','レモン','天然水','オレンジ',
  'ツナマヨ','紅しゃけ','梅','昆布','幕の内','からあげ','たまご','ハムサンド',
  '週刊ナナ','コミック','スタイル','旅と街','グルメ','ニュース','パズル','釣り',
  '洗剤','ティッシュ','電池','マスク','歯みがき','シャンプー','ばんそうこう','ノート',
  '食パン','メロンパン','あんぱん','カレーパン','七星','凪','翠','金']
const hues = [
  ['#e4002b','#f7a600','#1c9a48','#7b2d8e','#ef6c00','#0072bc','#d81b60','#ffd400'],
  ['#d8232a','#f2f0e6','#f5b800','#b3151b','#f08300','#2a2a2a','#1d7a3e','#1565a8'],
  ['#5a2d1a','#f48fb1','#c9a227','#7a4a2b','#2bb3a3','#e8d7b0','#ef5350','#8bc34a'],
  ['#2e7d32','#a1663a','#3b2314','#c8a27a','#29b6f6','#fdd835','#e3f2fd','#fb8c00'],
  ['#1e8e5a','#d9534f','#b5446e','#2f6f3e','#8d5524','#c62828','#f9a825','#ad1457'],
  ['#c2185b','#1a237e','#f57f17','#00695c','#bf360c','#263238','#6a1b9a','#1565c0'],
  ['#1976d2','#26a69a','#455a64','#90caf9','#00acc1','#7e57c2','#ef9a9a','#fbc02d'],
  ['#c62828','#f9a825','#8d6e63','#ef6c00','#f5f5f0','#1a2a5a','#1b7a55','#b08d2f']
]

function pack(c: Page, row: number, col: number, r: () => number) {
  const s = 256, hue = hues[row][col], word = brands[row*8+col]
  fill(c,hue,0,0,s,s)
  const light = ['#f2f0e6','#e8d7b0','#e3f2fd','#f5f5f0','#fdd835','#ffd400','#90caf9','#c8a27a'].includes(hue)
  const ink = light ? '#1d1d1f' : '#fff'
  if (row === 0) {
    c.fillStyle = '#ffffff30'
    for (let i = 0; i < 12; i++) {
      c.beginPath(); c.moveTo(128,120)
      c.arc(128,120,240,i*.5236,i*.5236+.26); c.fill()
    }
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(128,112,104,58,-.12,0,7); c.fill()
    txt(c,word,128,114,word.length > 3 ? 44 : 56,hue === '#ffd400' ? '#c62828' : hue)
    fill(c,'#00000040',0,196,s,60)
    txt(c,'パーティーサイズ',128,226,20,'#fff','center',600)
    c.fillStyle = '#ffeb3b'; c.beginPath(); c.arc(214,40,28,0,7); c.fill()
    txt(c,'NEW',214,41,18,'#c62828')
  } else if (row === 1) {
    fill(c,light ? '#c62828' : '#ffffff20',0,24,s,34)
    fill(c,light ? '#c62828' : '#ffffff20',0,200,s,34)
    c.lineWidth = 9; c.strokeStyle = light ? '#fff' : '#00000070'; c.font = `900 62px ${face}`
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText(word,128,122,236)
    txt(c,word,128,122,62,light ? '#c62828' : '#fff')
    txt(c,'カップめん',128,216,20,'#fff','center',600)
  } else if (row === 2) {
    fill(c,'#ffffff26',18,18,220,220,22)
    txt(c,word,128,96,word.length > 4 ? 40 : 52,ink)
    for (let i = 0; i < 5; i++) { c.fillStyle = i%2 ? '#ffffffa0' : '#00000050'; c.beginPath(); c.arc(52+i*38,180+8*Math.sin(i*2),16,0,7); c.fill() }
  } else if (row === 3) {
    fill(c,'#ffffff30',0,0,s,46)
    fill(c,light ? '#ffffffa0' : '#00000038',0,70,s,116)
    txt(c,word,128,128,word.length > 4 ? 44 : 60,ink)
    txt(c,'500ml',128,214,22,ink,'center',600)
  } else if (row === 4) {
    fill(c,'#f6f4ee',0,0,s,s)
    fill(c,hue,0,0,s,74)
    txt(c,word,128,38,word.length > 4 ? 34 : 42,'#fff')
    if (col < 4) {
      c.fillStyle = '#16201a'; c.beginPath(); c.moveTo(128,92); c.lineTo(226,240); c.lineTo(30,240); c.fill()
      c.fillStyle = '#f2efe6'; c.beginPath(); c.moveTo(128,108); c.lineTo(168,170); c.lineTo(88,170); c.fill()
    } else {
      const food = ['#c98b4a','#e8c66a','#6fa04a','#d9534f','#f3ead6','#8d5a2b']
      for (let i = 0; i < 9; i++) { c.fillStyle = food[r()*6|0]; c.beginPath(); c.ellipse(46+(i%3)*82,118+(i/3|0)*46,34,19,r(),0,7); c.fill() }
    }
    fill(c,'#fff',170,208,76,38,4); txt(c,'¥'+(120+(r()*40|0)*10),208,228,22,'#c62828')
  } else if (row === 5) {
    fill(c,'#ffffff18',0,84,s,172)
    txt(c,word,128,44,word.length > 4 ? 40 : 54,ink)
    c.fillStyle = '#f1c9a5'; c.beginPath(); c.arc(92,150,44,0,7); c.fill()
    c.fillStyle = '#2b1d16'; c.beginPath(); c.arc(92,134,46,3.3,6.1); c.fill()
    for (let i = 0; i < 5; i++) fill(c,i%2 ? '#ffeb3b' : '#fff',158,104+i*24,70+r()*24,12)
    fill(c,'#fff',14,218,58,26); for (let i = 0; i < 12; i++) fill(c,'#111',18+i*4.4,221,1+r()*2.4,20)
  } else if (row === 6) {
    fill(c,'#fbfbf8',0,0,s,s)
    c.fillStyle = hue; c.beginPath(); c.moveTo(0,170)
    c.bezierCurveTo(80,130,170,210,256,160); c.lineTo(256,256); c.lineTo(0,256); c.fill()
    txt(c,word,128,92,word.length > 5 ? 34 : 46,hue === '#90caf9' ? '#1565c0' : hue)
    txt(c,'お徳用',128,218,22,'#fff','center',600)
  } else if (col < 4) {
    fill(c,'#ead9b4',0,0,s,s)
    c.fillStyle = ['#c98b4a','#d9b36a','#9a5a2a','#b9772f'][col]
    c.beginPath(); c.ellipse(128,150,104,66,0,0,7); c.fill()
    fill(c,RED,0,0,s,62); txt(c,word,128,32,38,'#fff')
  } else {
    fill(c,'#ffffff22',0,0,s,54)
    c.strokeStyle = light ? '#333' : '#e8d9a8'; c.lineWidth = 5; c.beginPath(); c.arc(128,112,36,0,7); c.stroke()
    txt(c,word,128,113,38,light ? '#333' : '#e8d9a8')
    fill(c,'#f4f1e6',0,196,s,60); txt(c,'喫煙は20歳から',128,226,17,'#222','center',600)
  }
}
export const packAtlas = () => label(2048,2048,c => {
  const r = random(7711)
  for (let i = 0; i < 64; i++) {
    c.save()
    c.translate((i%8)*256,(i>>3)*256)
    c.beginPath(); c.rect(0,0,256,256); c.clip()
    pack(c,i>>3,i%8,r)
    c.restore()
  }
})

export const priceRail = () => tiling(label(2048,64,c => {
  const r = random(18)
  fill(c,'#e9e9e4',0,0,2048,64)
  for (let i = 0; i < 16; i++) {
    const sale = r() > .8
    fill(c,sale ? '#fff3c4' : '#fff',i*128+6,5,116,54,3)
    txt(c,'¥'+(98+(r()*30|0)*10),i*128+72,36,30,sale ? '#c62828' : '#111')
    fill(c,sale ? '#c62828' : '#3c7',i*128+10,9,22,10)
    for (let k = 0; k < 6; k++) fill(c,'#333',i*128+12+k*4,44,2,10)
  }
}))

export const posters = () => {
  const offer = (title: string, body: string, price: string, bg: string, accent: string) => label(512,720,c => {
    fill(c,bg,0,0,512,720)
    fill(c,accent,0,0,512,150)
    txt(c,title,256,78,title.length > 6 ? 60 : 84,'#fff')
    c.fillStyle = '#fff'; c.beginPath(); c.arc(256,372,170,0,7); c.fill()
    txt(c,body,256,340,body.length > 5 ? 50 : 70,accent)
    txt(c,price,256,430,72,'#c62828')
    txt(c,'お近くのセブン-イレブンで',256,640,28,'#fff','center',600)
  })
  return [
    offer('おにぎり','全品','100円',ORANGE,'#b3151b'),
    offer('挽きたて','コーヒー','¥120','#3b2314','#8d5524'),
    offer('新発売','スイーツ','¥198','#f8bbd0','#ad1457'),
    offer('24時間','ATM','手数料0円','#0d5c3a','#0d5c3a'),
    offer('宅配便','受付中','','#1565c0','#0d47a1'),
    offer('お弁当','あたためます','','#f9a825','#c62828')
  ]
}

export const screens = {
  atm: () => label(256,192,c => {
    const g = c.createLinearGradient(0,0,0,192); g.addColorStop(0,'#1976d2'); g.addColorStop(1,'#0d3c7a')
    c.fillStyle = g; c.fillRect(0,0,256,192)
    txt(c,'いらっしゃいませ',128,34,22,'#fff')
    for (let i = 0; i < 6; i++) fill(c,i === 1 ? '#ffb300' : '#e3f2fd',16+(i%3)*78,66+(i/3|0)*58,68,46,6)
  },1.5),
  pos: () => label(256,128,c => {
    fill(c,'#07110c',0,0,256,128)
    txt(c,'合計',40,36,24,'#7dffb0','left',600)
    txt(c,'¥648',240,84,58,'#7dffb0','right')
  },1.7),
  till: () => label(256,192,c => {
    fill(c,'#e9eef2',0,0,256,192)
    fill(c,'#0d5c3a',0,0,256,30)
    for (let i = 0; i < 12; i++) fill(c,['#ffcc80','#a5d6a7','#90caf9','#ef9a9a'][i%4],10+(i%4)*61,40+(i/4|0)*50,54,42,4)
  },1.3),
  coffee: () => label(256,256,c => {
    fill(c,'#141414',0,0,256,256)
    txt(c,'HOT',70,40,26,'#ff7043'); txt(c,'ICE',186,40,26,'#4fc3f7')
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i%2 ? '#4fc3f7' : '#ff7043'; c.beginPath(); c.arc(70+(i%2)*116,110+(i>>1)*84,32,0,7); c.fill()
      txt(c,i < 2 ? 'R' : 'L',70+(i%2)*116,112+(i>>1)*84,34,'#fff')
    }
  },1.2),
  copier: () => label(256,160,c => {
    fill(c,'#f4f6f8',0,0,256,160)
    fill(c,'#00897b',0,0,256,34); txt(c,'マルチコピー',128,18,20,'#fff')
    for (let i = 0; i < 6; i++) fill(c,['#ef6c00','#1e88e5','#43a047'][i%3],12+(i%3)*80,46+(i/3|0)*56,72,46,6)
  },1.3)
}

export const vendorArt = (body: string, seed: number) => label(512,940,c => {
  const r = random(seed)
  fill(c,body,0,0,512,940)
  fill(c,'#f4f8fb',26,40,460,420,8)
  const drink = ['#2e7d32','#c62828','#f9a825','#1565c0','#6d4c41','#fb8c00','#ece8dc','#00838f']
  for (let j = 0; j < 3; j++) {
    fill(c,'#cfd8dc',26,166+j*140,460,14)
    for (let i = 0; i < 9; i++) {
      const col = drink[r()*8|0]
      fill(c,col,46+i*48,66+j*140,34,100,8)
      fill(c,'#ffffffb0',46+i*48,96+j*140,34,30)
      fill(c,i%4 ? '#1565c0' : '#c62828',52+i*48,184+j*140,22,10,4)
    }
  }
  fill(c,'#00000030',26,490,460,150,6)
  fill(c,'#111',350,510,110,60,6); fill(c,'#7dffb0',362,522,86,20)
  fill(c,'#222',60,520,200,22,8)
  fill(c,'#00000050',60,720,392,150,10)
  txt(c,'つめた〜い',140,676,30,'#fff')
  txt(c,'あったか〜い',372,676,30,'#ffd180')
},1.15)

export const banner = (words: string, bg: string, fg: string) => {
  const m = label(192,576,c => {
    fill(c,bg,0,0,192,576)
    fill(c,fg,0,0,192,26); fill(c,fg,0,550,192,26)
    c.font = `900 118px ${face}`; c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'
    ;[...words].forEach((ch,i) => c.fillText(ch,96,104+i*(440/Math.max(words.length-1,1))*.98))
  })
  m.side = 2
  m.roughness = .9
  return m
}

export const plateArt = () => label(256,128,c => {
  fill(c,'#f2c716',0,0,256,128,10)
  txt(c,'杉並 580',128,32,30,'#111')
  txt(c,'な',34,86,30,'#111'); txt(c,'7-11',148,84,58,'#111')
})

export const binArt = (words: string, color: string) => label(256,512,c => {
  fill(c,'#d9dcdd',0,0,256,512)
  fill(c,color,0,0,256,96); txt(c,words,128,50,words.length > 4 ? 34 : 44,'#fff')
  c.fillStyle = '#0d0d0d'; c.beginPath(); c.ellipse(128,196,74,46,0,0,7); c.fill()
})

export const doorArt = () => label(256,560,c => {
  fill(c,'#c9ccce',0,0,256,560)
  c.strokeStyle = '#9a9ea1'; c.lineWidth = 4; c.strokeRect(8,8,240,544)
  fill(c,'#fff',58,150,140,70,4)
  txt(c,'STAFF ONLY',128,174,19,'#c62828'); txt(c,'関係者以外立入禁止',128,200,13,'#333','center',600)
  fill(c,'#6d7275',204,290,26,60,6)
})

export const autoDoorArt = () => label(512,96,c => {
  fill(c,'#fbfbf7',0,0,512,96)
  stripes(c,0,0,512,18); stripes(c,0,78,512,18)
  txt(c,'自動ドア',256,48,40,GREEN)
})
