import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    // The shared folder can retain older hashed bundles when files are in use.
    // Only the current build manifest is distributed by tools/pack.mjs.
    manifest: true,
    emptyOutDir: false,
    target: 'es2022',
    assetsInlineLimit: 2048,
    chunkSizeWarningLimit: 1200
  }
})
