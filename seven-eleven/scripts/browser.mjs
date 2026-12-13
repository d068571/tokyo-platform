import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'

export const config = fileURLToPath(new URL('../vite.config.ts',import.meta.url))

// Installed Chrome with a GPU by default. Set CHROMIUM_PATH to use another
// build with software rendering, e.g. on a machine without a display.
export function launch() {
  const path = process.env.CHROMIUM_PATH
  return chromium.launch(path
    ? {executablePath:path,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}
    : {channel:'chrome',headless:true,args:['--enable-gpu']})
}

export async function serve(port, plugins = []) {
  const server = await createServer({configFile:config,plugins,server:{host:'127.0.0.1',port,strictPort:true,watch:null,hmr:false}})
  await server.listen()
  return server
}
