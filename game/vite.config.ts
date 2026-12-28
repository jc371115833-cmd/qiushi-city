import {defineConfig} from 'vite'

// Keep the renderer library, the map, simulation and models independently
// cacheable on the web. The file:// edition inlines the same graph instead.
function webChunk(id:string){
  if(id.includes('/node_modules/three/'))return 'three'
  const name=id.split('/src/').at(-1)
  if(!name||!id.includes('/src/'))return
  if(name.startsWith('data/'))return 'map-data'
  if(name.startsWith('art/')||name.startsWith('textures/')||name==='client/driverView.ts'||name==='client/drawing.ts')return 'models'
  if(name==='audio/theatre.mp3'||/^(world|activities|simulation|navigation)\//.test(name)||
    /^(game|math|content|progress|save|state|format|environment)\.ts$/.test(name))return 'simulation'
  return undefined
}

export default defineConfig(({mode})=>({
  base:'./',
  build:{
    manifest:true,
    target:'es2022',
    assetsInlineLimit:2048,
    chunkSizeWarningLimit:1200,
    rollupOptions:mode==='portable'?{}:{output:{manualChunks:webChunk,onlyExplicitManualChunks:true}}
  }
}))
