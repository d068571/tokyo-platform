import * as T from 'three'
import { batchScene } from '../../src/batch'
import { yieldPage, gpuReady } from '../../src/startup'
import { buildStore } from './model'
import { buildDoor, entrance } from './shell'
import { inner, outer, loadField, room } from './field'
import { lightMaterials, nightSky } from './light'
import { optics } from './optics'
import { walker } from './walk'
import { Soundscape } from './audio'

const loading = document.getElementById('loading')!
const line = loading.querySelector<HTMLElement>('.line')!
const progress = (percent: number) => line.style.setProperty('--progress',String(percent/100))

async function boot() {
  const canvas = document.querySelector('canvas')!
  const renderer = new T.WebGLRenderer({canvas,powerPreference:'high-performance'})
  if (!renderer.extensions.has('EXT_color_buffer_float')) throw Error('This scene needs a GPU with HDR render targets.')
  renderer.debug.onShaderError = (gl,program,vs,fs) => {
    throw Error('Shader error: '+[gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join('\n'))
  }
  progress(4)
  const [near,far] = await Promise.all([loadField(inner),loadField(outer)])
  progress(14)
  await yieldPage()
  const raw = await buildStore()
  progress(46)
  await yieldPage()
  const model = await batchScene(raw)
  progress(62)
  await yieldPage()
  const {door,update:slide} = buildDoor()
  const scene = new T.Scene()
  scene.add(model,door,nightSky())
  scene.fog = new T.FogExp2(0x0b0e16,.011)
  lightMaterials(scene,near,far)
  const grounds = model.children.filter(o => o instanceof T.Mesh &&
    ['tile','asphalt','pavers'].includes(o.material.userData.finish))

  // Glass, steel and wrappers reflect the lit shop itself, captured once.
  const filter = new T.PMREMGenerator(renderer)
  scene.environment = filter.fromScene(scene,0,.1,120,{position:new T.Vector3(3.3,1.5,-2.8)}).texture
  scene.environmentIntensity = .8
  filter.dispose()
  progress(74)
  await gpuReady(renderer)

  const camera = new T.PerspectiveCamera(62,innerWidth/innerHeight,.05,300)
  const film = optics(renderer,scene,camera,grounds)
  const audio = new Soundscape()
  const walk = walker(canvas,camera,{
    begin: () => audio.start(),
    step: (speed,side) => audio.step(speed,indoors(),side),
    key: code => code === 'KeyM' ? (audio.toggle(),true) : false
  })
  const indoors = () => walk.pos.y < 0 && Math.abs(walk.pos.x) < room.x
  function layout() {
    camera.aspect = innerWidth/innerHeight
    camera.fov = T.MathUtils.clamp(68-(camera.aspect-1)*9,52,67)
    camera.updateProjectionMatrix()
    film.resize(innerWidth,innerHeight)
  }
  layout()
  window.addEventListener('resize',layout)
  walk.update(0,0)
  await renderer.compileAsync(scene,camera)
  progress(90)
  film.draw(0)
  await gpuReady(renderer)

  let prev = performance.now(), elapsed = 0, welcomed = false
  function frame(now: number) {
    const dt = Math.max(0,Math.min((now-prev)*.001,.072))
    prev = now
    requestAnimationFrame(frame)
    if (document.hidden) return
    elapsed += dt
    walk.update(dt,elapsed)
    const close = Math.hypot(walk.pos.x-entrance.centre,walk.pos.y) < 2.4
    slide(dt,close)
    if (close && !welcomed) audio.chime()
    welcomed = close
    audio.place(indoors() ? 1 : 0)
    film.draw(elapsed)
  }
  requestAnimationFrame(frame)
  progress(100)
  document.body.classList.add('ready')
}
boot().catch(error => {
  console.error(error)
  loading.classList.add('failed')
  document.getElementById('status')!.textContent = error instanceof Error ? error.message : String(error)
})
