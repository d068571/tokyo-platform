import * as T from 'three'

// Two probe grids share one layout: six cosine lobes per probe, packed as
// adjacent slabs on X. The fine grid covers the sales floor, the coarse one
// the whole block. Wall faces sit exactly midway between probe planes, so a
// lookup offset by half a cell along the normal never reads through a wall.
export type Field = { name: string, origin: T.Vector3, cells: T.Vector3, pitch: number }
export const inner: Field = { name:'inner', origin:new T.Vector3(-6.9,.1,-8.9), cells:new T.Vector3(70,14,45), pitch:.2 }
export const outer: Field = { name:'outer', origin:new T.Vector3(-11.6,.2,-10.4), cells:new T.Vector3(59,11,78), pitch:.4 }
export const fields = [inner,outer]

// Interior faces of the shell, shared by the builders, the bake and the shader.
export const room = { x:7, back:-9, ceiling:2.8, wall:.4 }

export async function loadField(field: Field) {
  const response = await fetch(import.meta.env.BASE_URL+field.name+'.bin')
  const data = new Uint16Array(await response.arrayBuffer())
  const {x,y,z} = field.cells
  if (!response.ok || data.length !== x*y*z*24) throw Error('Missing light field '+field.name)
  const map = new T.Data3DTexture(data,x*6,y,z)
  map.format = T.RGBAFormat
  map.type = T.HalfFloatType
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
