import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {defineConfig,normalizePath,type Plugin} from 'vite'
import {gameDir,linksFor,notices,readAreas} from './tools/areas.mjs'
import {version} from './package.json'

type Catalog=ReturnType<typeof readAreas>
type Area=Catalog['areas'][number]
const read=(name:string)=>readFileSync(resolve(gameDir,name),'utf8')

// The public URL and source path are distinct. Hand Vite the correct URL
// before it computes preload, CSS, asset and dynamic import paths.
function areaPages(catalog:Catalog):Plugin{
  const byEntry=new Map(catalog.areas.map(area=>[normalizePath(resolve(gameDir,area.entry)),area]))
  const byUrl=new Map(catalog.areas.map(area=>['/'+area.entry,area]))
  function render(area:Area){
    const html=read(area.source)
    const items=linksFor(area,catalog).map(({id,name,href,home})=>{
      const label=home?'返回'+name.replace(/校区$/,''):name
      return '<a data-destination="'+id+'" href="'+href+'">'+label+'</a>'
    })
    const links=items.length?'<nav data-areas aria-label="切换校区">'+items.join('')+'</nav>':''
    const early='<style>'+read('platform/boot.css')+'</style><script>'+read('platform/boot.js')+'</script>'
    return html.replace(/((?:src|href)=["'])\.\/(src|assets)\//g,'$1/'+area.dir+'/$2/')
      .replace('<html ','<html data-area="'+area.id+'" ')
      .replace(/<meta\s+charset=[^>]+>/i,tag=>tag+early)
      .replace('<!-- area-links -->',()=>links)
  }
  return {
    name:'campus-pages',
    enforce:'pre',
    resolveId(id){return byEntry.has(normalizePath(id))?normalizePath(id):null},
    load(id){
      const area=byEntry.get(normalizePath(id))
      if(!area)return
      this.addWatchFile(resolve(gameDir,area.source))
      return render(area)
    },
    configureServer(server){
      server.middlewares.use(async(req,res,next)=>{
        try{
          const url=new URL(req.url??'/','http://localhost')
          const path=decodeURIComponent(url.pathname)
          const dir=catalog.areas.find(a=>a.path===path+'/')
          if(dir&&path!==''){
            res.writeHead(302,{Location:dir.path+url.search})
            res.end()
            return
          }
          const source=/^\/areas\/([^/]+)\/(.*)/.exec(path)
          if(source&&(source[2]==='index.html'||!catalog.areas.some(a=>a.id===source[1]))){
            res.writeHead(404);res.end();return
          }
          const area=byUrl.get(path.endsWith('/')?path+'index.html':path)
          if(!area)return next()
          const body=await server.transformIndexHtml('/'+area.entry,render(area),req.url)
          res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'})
          res.end(body)
        }catch(error){next(error)}
      })
    },
  }
}

// Manual chunks must never combine two areas just because they both use art/.
function webChunk(id:string){
  if(id.includes('/node_modules/three/build/'))return 'three'
  // Keep GLB utilities below the character and flight chunks. Walker imports
  // jump physics and must not introduce a back edge from character to flight.
  if(id.includes('/node_modules/three/examples/jsm/')&&/\/(GLTFLoader|SkeletonUtils)\.js$/.test(id))return 'model-io'
  if(id.endsWith('/engine/avatar/walker.js'))return
  // The wardrobe and silhouette picker only need dimensions, not the GLB loader.
  if(/\/engine\/avatar\//.test(id)&&!id.endsWith('/wardrobe.js')&&!id.endsWith('/physique.ts'))return 'character'
  if(/\/(engine|gameplay|ui|platform)\/[^/]+\.[jt]s$/.test(id)&&!id.includes('/areas/'))return 'world'
  const match=/\/areas\/([^/]+)\/src\/(.+)/.exec(id)
  if(!match)return
  const [,area,name]=match
  if(name.startsWith('data/'))return area+'-map-data'
  if(/^(art|textures)\//.test(name)||name==='client/driverView.ts')return area+'-models'
  if(name==='audio/theatre.mp3'||/^(world|activities|simulation|navigation)\//.test(name)||
     /^(game|math|content|progress|save|state|format|environment)\.ts$/.test(name))return area+'-simulation'
  return undefined
}

export default defineConfig(({mode,command,isPreview})=>{
  const portable=mode==='portable'
  const preview=command==='serve'&&!isPreview?process.env.QIUSHI_PREVIEW_AREA:''
  const catalog=readAreas({offline:portable,preview})
  const input=Object.fromEntries(catalog.areas.map(a=>[a.id,resolve(gameDir,a.entry)]))
  return {
    root:gameDir,base:'./',appType:'mpa',publicDir:false,
    plugins:[areaPages(catalog)],
    server:{watch:{ignored:['**/.build-*','**/.build-*/**','**/dist/**','**/artifacts/**']}},
    define:{
      'import.meta.env.QIUSHI_VERSION':JSON.stringify(version),
      'import.meta.env.QIUSHI_NOTICE':JSON.stringify(notices(catalog)),
    },
    optimizeDeps:{entries:catalog.areas.map(a=>a.main)},
    build:{
      manifest:true,target:'es2022',assetsInlineLimit:2048,chunkSizeWarningLimit:1200,
      rollupOptions:{input,output:portable?{}:{manualChunks:webChunk,onlyExplicitManualChunks:true}},
    },
  }
})
