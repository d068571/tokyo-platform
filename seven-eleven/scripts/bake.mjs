// Recompute the two probe fields. The work is split by Z slice across a few
// headless pages; this process stitches the parts and fills probes that lie
// inside solid geometry from their lit neighbours.
import { DataUtils } from 'three'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { launch, serve } from './browser.mjs'

const grids = {inner:[70,14,45],outer:[59,11,78]}
const pages = +(process.argv.find(a => a.startsWith('--pages='))?.slice(8) ?? 4)
const quality = +(process.argv.find(a => a.startsWith('--quality='))?.slice(10) ?? 1)
const server = await serve(5391)
const browser = await launch()
const parts = {inner:[],outer:[]}
try {
  await Promise.all(Array.from({length:pages},async (_,part) => {
    const page = await browser.newPage()
    page.on('console',m => console.log(m.text()))
    const finished = new Promise((resolve,reject) => {
      page.on('pageerror',reject)
      page.on('crash',() => reject(Error('Bake page crashed')))
      page.exposeFunction('deliver',(name,index,data) => {
        if (name === 'done') resolve()
        else parts[name][index] = new Float32Array(Uint8Array.from(Buffer.from(data,'base64')).buffer)
      })
    })
    await page.goto(`http://127.0.0.1:5391/scripts/bake.html?part=${part}&of=${pages}&quality=${quality}`)
    await finished
  }))
} finally {
  await browser.close()
  await server.close()
}

for (const [name,[cx,cy,cz]] of Object.entries(grids)) {
  const n = cx*cy*cz
  const lobes = new Float32Array(n*18), valid = new Uint8Array(n)
  const cursor = Array(pages).fill(0)
  for (let z = 0; z < cz; z++) for (let y = 0; y < cy; y++) for (let x = 0; x < cx; x++) {
    const src = parts[name][z%pages], at = cursor[z%pages]++*19, i = x+cx*(y+cy*z)
    lobes.set(src.subarray(at,at+18),i*18)
    valid[i] = src[at+18]
  }
  let holes = valid.reduce((a,v) => a+(v ? 0 : 1),0)
  console.log(name,n,'probes,',holes,'inside geometry')
  for (let pass = 0; pass < 6 && holes; pass++) {
    const filled = []
    for (let z = 0; z < cz; z++) for (let y = 0; y < cy; y++) for (let x = 0; x < cx; x++) {
      const i = x+cx*(y+cy*z)
      if (valid[i]) continue
      const sum = new Float32Array(18)
      let count = 0
      for (const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]) {
        const X = x+dx, Y = y+dy, Z = z+dz
        if (X < 0 || Y < 0 || Z < 0 || X >= cx || Y >= cy || Z >= cz) continue
        const j = X+cx*(Y+cy*Z)
        if (!valid[j]) continue
        for (let k = 0; k < 18; k++) sum[k] += lobes[j*18+k]
        count++
      }
      if (count) filled.push([i,sum.map(v => v/count)])
    }
    for (const [i,v] of filled) { lobes.set(v,i*18); valid[i] = 1 }
    holes -= filled.length
  }
  // Bounced light varies slowly inside one room. A small kernel removes the
  // remaining sampling grain there; outdoors it would leak through walls.
  if (name === 'inner') for (const [stride,size] of [[1,cx],[cx,cy],[cx*cy,cz]]) {
    const copy = lobes.slice()
    for (let i = 0; i < n; i++) {
      const at = Math.floor(i/stride)%size
      const lo = at ? i-stride : i, hi = at < size-1 ? i+stride : i
      for (let k = 0; k < 18; k++) lobes[i*18+k] = .25*copy[lo*18+k]+.5*copy[i*18+k]+.25*copy[hi*18+k]
    }
  }
  const data = new Uint16Array(n*24)
  for (let z = 0; z < cz; z++) for (let y = 0; y < cy; y++) for (let x = 0; x < cx; x++) {
    const i = x+cx*(y+cy*z)
    for (let lobe = 0; lobe < 6; lobe++) {
      const off = ((i-x)*6+cx*lobe+x)*4
      for (let j = 0; j < 3; j++) {
        const v = lobes[i*18+lobe*3+j]
        if (!Number.isFinite(v)) throw Error('Invalid irradiance in '+name)
        data[off+j] = DataUtils.toHalfFloat(Math.min(v,6e4))
      }
      data[off+3] = DataUtils.toHalfFloat(1)
    }
  }
  if (!data.some((v,i) => i%4 !== 3 && v > 0)) throw Error('All probes are black')
  await writeFile(fileURLToPath(new URL(`../public/${name}.bin`,import.meta.url)),data)
  console.log('wrote',name+'.bin',data.byteLength,'bytes')
}
