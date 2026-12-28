import {defineConfig} from 'vite'

// Share the renderer, but let Rollup load Three.js add-ons only where used.
// The Yuquan map, simulation and models stay independently cacheable.
function webChunk(id:string){
  if(id.includes('/node_modules/three/build/'))return 'three'
  if(id.includes('/zhoushan/src/'))return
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
    // The single-file edition only includes the original Yuquan entry.
    rollupOptions:mode==='portable'?{}:{
      input:{index:'index.html',zhoushan:'zhoushan/index.html'},
      output:{manualChunks:webChunk,onlyExplicitManualChunks:true}
    }
  }
}))
