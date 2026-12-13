import * as T from 'three'
import { box, slab, rod, ball, paint, label, block, random, obstacles } from '../../src/parts'

// The station's building blocks, plus the few shapes a shop needs.
export { box, slab, rod, ball, paint, label, block, random, obstacles }
export type Rand = () => number
export const tau = Math.PI*2

export function group(parent: T.Object3D, x = 0, y = 0, z = 0, ry = 0) {
  const g = new T.Group()
  g.position.set(x,y,z)
  g.rotation.y = ry
  parent.add(g)
  return g
}

// A print facing local +Z. The repeat counts tile a wrapped texture in metres.
export function panel(parent: T.Object3D, mat: T.Material, x: number, y: number, z: number,
                      w: number, h: number, ry = 0, rx = 0, ru = 1, rv = 1) {
  const g = new T.PlaneGeometry(w,h)
  if (ru !== 1 || rv !== 1) {
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i)*ru, uv.getY(i)*rv)
  }
  const m = new T.Mesh(g,mat)
  m.position.set(x,y,z)
  m.rotation.set(rx,ry,0,'YXZ')
  parent.add(m)
  return m
}

// Everything walkable lies exactly on y = 0, the single mirror plane.
export function ground(parent: T.Object3D, mat: T.Material, x0: number, z0: number, x1: number, z1: number) {
  const m = new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0),mat)
  m.rotation.x = -Math.PI/2
  m.position.set((x0+x1)/2,0,(z0+z1)/2)
  parent.add(m)
  return m
}

const rings = new Map<string,T.TorusGeometry>()
export function ring(parent: T.Object3D, mat: T.Material, x: number, y: number, z: number,
                     radius: number, tube: number, ry = 0, rx = 0) {
  const key = radius+'/'+tube
  if (!rings.has(key)) rings.set(key, new T.TorusGeometry(radius,tube,6,20))
  const m = new T.Mesh(rings.get(key)!,mat)
  m.position.set(x,y,z)
  m.rotation.set(rx,ry,0,'YXZ')
  parent.add(m)
  return m
}

export function tiling<M extends T.MeshStandardMaterial>(mat: M) {
  mat.map!.wrapS = mat.map!.wrapT = T.RepeatWrapping
  return mat
}

// Clear float glass. The bake ignores it, so light passes through unchanged.
export const glass = new T.MeshStandardMaterial({
  color: 0x0c1814, transparent: true, opacity: .2, roughness: .03, metalness: 0, depthWrite: false
})
export const alu = paint(0xb4b8bb,.34,.82)
export const steel = paint(0x8f9497,.3,.85)
export const white = paint(0xf1efe8,.62,0)
export const black = paint(0x1b1c1d,.6,.1)
export const dark = paint(0x34373a,.7,.1)
