import * as T from 'three'
import { obstacles } from './kit'

const {damp,clamp} = T.MathUtils
const start = {x:1.3,z:8.7,yaw:-.12,pitch:.035}
const radius = .25

// Push a circle out of every registered footprint. Thin walls can swallow
// the centre in one frame, so that case exits along the shallower axis.
function constrain(p: T.Vector2) {
  p.x = clamp(p.x,-11.45,11.45)
  p.y = clamp(p.y,-9.65,19.3)
  for (const {x,z,w,d} of obstacles) {
    const dx = p.x-clamp(p.x,x-w,x+w), dz = p.y-clamp(p.y,z-d,z+d)
    const dist = dx*dx+dz*dz
    if (dist >= radius*radius) continue
    if (dist === 0) {
      const px = w+radius-Math.abs(p.x-x), pz = d+radius-Math.abs(p.y-z)
      if (px < pz) p.x += Math.sign(p.x-x || 1)*px
      else p.y += Math.sign(p.y-z || 1)*pz
      continue
    }
    const push = radius/Math.sqrt(dist)-1
    p.x += dx*push
    p.y += dz*push
  }
}

export function walker(canvas: HTMLCanvasElement, camera: T.PerspectiveCamera,
                       on: {begin(): void, step(speed: number, side: number): void, key(code: string): boolean}) {
  const pos = new T.Vector2(start.x,start.z), velocity = new T.Vector2(), target = new T.Vector2(), last = new T.Vector2()
  const keys = new Set<string>()
  let yaw = start.yaw, pitch = start.pitch, aim = yaw, tilt = pitch
  let height = 1.56, roll = 0, cycle = 0, weight = 0, crouch = 0, dragging = false
  const locked = () => document.pointerLockElement === canvas
  const help = (show: boolean) => document.body.classList.toggle('help',show)
  const clear = () => { keys.clear(); dragging = false; velocity.set(0,0) }
  document.addEventListener('pointerlockchange',() => { clear(); help(!locked()) })
  window.addEventListener('blur',clear)
  canvas.addEventListener('pointerdown',e => {
    if (e.button !== 0 || !document.body.classList.contains('ready')) return
    dragging = true
    on.begin()
    help(false)
    canvas.focus()
    if (!locked()) try { void canvas.requestPointerLock?.()?.catch(() => {}) } catch { /* drag to look */ }
  })
  window.addEventListener('pointerup',() => { dragging = false })
  window.addEventListener('mousemove',e => {
    if (!locked() && !dragging) return
    aim -= clamp(e.movementX,-350,350)*.00192
    tilt = clamp(tilt-clamp(e.movementY,-350,350)*.00192,-1.4,1.4)
  })
  window.addEventListener('keydown',e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || !document.body.classList.contains('ready')) return
    if (e.code === 'KeyH') { document.body.classList.toggle('help'); return }
    if (e.code === 'Escape') { clear(); help(true); return }
    if (e.code === 'KeyR') {
      pos.set(start.x,start.z)
      aim = yaw = start.yaw
      tilt = pitch = start.pitch
      clear()
      return
    }
    if (on.key(e.code)) return
    if (!/^(Key[WASDC]|ShiftLeft|ShiftRight|Arrow(Up|Down|Left|Right))$/.test(e.code)) return
    e.preventDefault()
    keys.add(e.code)
    on.begin()
  })
  window.addEventListener('keyup',e => keys.delete(e.code))
  const down = (code: string) => Number(keys.has(code))
  return {
    pos,
    update(dt: number, t: number) {
      aim -= 1.65*dt*(down('ArrowRight')-down('ArrowLeft'))
      tilt = clamp(tilt-1.2*dt*(down('ArrowDown')-down('ArrowUp')),-1.4,1.4)
      const strafe = down('KeyD')-down('KeyA'), forward = down('KeyW')-down('KeyS')
      yaw = damp(yaw,aim,26,dt)
      pitch = damp(pitch,tilt,25,dt)
      crouch = damp(crouch,down('KeyC'),10,dt)
      const pace = (down('ShiftLeft') || down('ShiftRight') ? 3.1 : 1.7)*(1-crouch*.58)
      const sin = Math.sin(yaw), cos = Math.cos(yaw)
      target.set(strafe*cos-forward*sin,-forward*cos-strafe*sin).normalize().multiplyScalar(pace)
      velocity.lerp(target,1-Math.exp(-dt*(target.lengthSq() ? 10 : 14)))
      last.copy(pos)
      const n = Math.max(1,Math.ceil(velocity.length()*dt/.08))
      for (let i = 0; i < n; i++) {
        pos.addScaledVector(velocity,dt/n)
        constrain(pos)
      }
      const traveled = pos.distanceTo(last), speed = traveled/Math.max(.0001,dt)
      const old = Math.floor(cycle/Math.PI)
      cycle += traveled*Math.PI/(.63+.086*speed)
      if (Math.floor(cycle/Math.PI) !== old) on.step(speed,old%2 ? 1 : -1)
      weight = damp(weight,clamp(speed/1.67,0,1.39),12,dt)
      const shift = Math.sin(cycle), bob = -Math.cos(cycle*2)
      const sway = weight*.035*shift, breath = .0035*Math.sin(t*1.74)
      height = damp(height,1.56-.6*crouch+weight*bob*.024+breath,39,dt)
      roll = damp(roll,clamp((yaw-aim)*.08,-.045,.045)-.012*strafe-.012*weight*shift,12,dt)
      camera.rotation.set(pitch+weight*bob*.005+breath*.4,yaw+.006*shift*weight,roll,'YXZ')
      camera.position.set(pos.x+cos*sway,height,pos.y-sin*sway)
    }
  }
}
