import * as T from 'three'
import { buildShell } from './shell'
import { buildFixtures } from './fixtures'
import { buildLot } from './lot'
import { yieldPage } from '../../src/startup'

// The same call builds the scene for the page and for the light bake.
export async function buildStore() {
  const raw = new T.Group()
  buildShell(raw)
  await yieldPage()
  buildFixtures(raw)
  await yieldPage()
  buildLot(raw)
  return raw
}
