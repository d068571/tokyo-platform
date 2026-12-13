import { defineConfig } from 'vite'

// The shop is a second site in the same repository. It shares the root
// package and imports the station's building blocks from ../src.
const root = decodeURIComponent(new URL('.',import.meta.url).pathname)
export default defineConfig({
  root,
  base: './',
  build: { outDir: '../dist/seven-eleven', emptyOutDir: true }
})
