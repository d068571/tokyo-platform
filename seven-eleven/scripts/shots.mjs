// Fixed views of the shop for checking a change. A plugin, active only in
// this server, hands the camera and the frame to the script.
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { launch, serve } from './browser.mjs'

const out = fileURLToPath(new URL('../../.cache/store/',import.meta.url))
const plugin = {name:'bench',enforce:'pre',transform(src,id) {
  if (id.endsWith('/seven-eleven/src/main.ts')) return src.replaceAll('requestAnimationFrame(frame)','void 0')
    .replace("document.body.classList.add('ready')","window.bench={camera,film,slide,renderer};document.body.classList.add('ready')")
}}
// name, x, z, yaw, pitch, door open
const views = [
  ['street',1.3,8.7,-.12,.035,0],['forecourt',-6.5,7.4,-.75,.02,0],['entrance',4.6,3.2,.12,-.02,1],
  ['aisle',-3.05,-1.3,.02,-.1,0],['counter',3.9,-1.4,-.75,-.12,1],['chilled',-5.4,-2.2,.55,-.05,0],
  ['coolers',1.55,-6.4,.55,-.03,0],['window',-1.2,-1.1,2.75,-.12,0],['puddle',6.5,6.5,.75,-.2,0],['road',-9,17.5,-.75,.08,0]
]
const only = process.argv.slice(2).filter(a => !a.startsWith('-'))
const size = process.argv.includes('--small') ? {width:960,height:540} : {width:1600,height:900}
const server = await serve(5392,[plugin])
const browser = await launch()
try {
  await mkdir(out,{recursive:true})
  const page = await browser.newPage({viewport:size})
  const errors = []
  page.on('pageerror',e => { errors.push(e.message); console.error(e.message.slice(0,1500)) })
  page.on('console',m => { if (m.type() === 'error') console.error(m.text().slice(0,1500)) })
  const began = Date.now()
  await page.goto('http://127.0.0.1:5392/')
  await page.locator('body.ready,#loading.failed').first().waitFor({timeout:240000})
  if (errors.length || !await page.evaluate(() => !!window.bench)) throw Error('Scene did not start: '+await page.locator('#status').textContent())
  console.log('ready in',Date.now()-began,'ms')
  for (const [name,x,z,yaw,pitch,open] of views) {
    if (only.length && !only.includes(name)) continue
    const data = await page.evaluate(([x,z,yaw,pitch,open]) => {
      const {camera,film,slide,renderer} = window.bench
      camera.position.set(x,1.56,z)
      camera.rotation.set(pitch,yaw,0,'YXZ')
      camera.updateMatrixWorld()
      slide(2,!!open)
      film.draw(1)
      film.draw(1)
      if (renderer.getContext().getError()) throw Error('WebGL error')
      return renderer.domElement.toDataURL('image/png')
    },[x,z,yaw,pitch,open])
    await writeFile(out+name+'.png',Buffer.from(data.split(',')[1],'base64'))
    console.log('saved',name)
  }
  if (errors.length) throw Error(errors.join(' | '))
} finally {
  await browser.close()
  await server.close()
}
