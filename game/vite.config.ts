import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {defineConfig,normalizePath,type Plugin} from 'vite'
import {gameDir,linksFor,notices,readAreas} from './tools/areas.mjs'
import {createDevWorkshop,devWorkshop} from './tools/workshop.mjs'
import {readLocalCast} from './tools/local-cast.mjs'
import {version} from './package.json'

type Catalog=ReturnType<typeof readAreas>
type Area=Catalog['areas'][number]
const read=(name:string)=>readFileSync(resolve(gameDir,name),'utf8')

// The public URL and source path are distinct. Hand Vite the correct URL
// before it computes preload, CSS, asset and dynamic import paths.
function areaPages(catalog:Catalog,localMode:boolean):Plugin{
  let local:ReturnType<typeof readLocalCast>,workshop=devWorkshop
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
    config(config){
      if(!localMode||config.server?.host!=='127.0.0.1')return
      local=readLocalCast()
      if(!local)return
      workshop=createDevWorkshop(gameDir,local.models)
      return {server:{cors:false},define:{
        'import.meta.env.QIUSHI_LOCAL_CAST':JSON.stringify(local.cards),
        'import.meta.env.QIUSHI_NOTICE':JSON.stringify(notices(catalog)+'\n\n'+local.notice),
        'import.meta.env.VITE_WORKSHOP_CDN':'""',
        'import.meta.env.VITE_ANALYTICS':'"0"',
      }}
    },
    resolveId(id){return byEntry.has(normalizePath(id))?normalizePath(id):null},
    load(id){
      // Vite and the Node-based checks read the same file. The portable
      // build embeds only its own public stops, not the full online list.
      if(normalizePath(id)===normalizePath(resolve(gameDir,'areas.json'))){
        this.addWatchFile(id)
        const data=JSON.parse(read('areas.json'))
        const included=new Set(catalog.areas.map(area=>area.id))
        const published=data.published.filter((area:{id:string})=>included.has(area.id))
        return JSON.stringify({default:catalog.home,offline:catalog.offline,published})
      }
      const area=byEntry.get(normalizePath(id))
      if(!area)return
      this.addWatchFile(resolve(gameDir,area.source))
      return render(area)
    },
    configureServer(server){
      if(local)server.middlewares.use(local.serve)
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
          const body=await server.transformIndexHtml('/'+area.entry,workshop(render(area),area.entry),req.url)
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
  if(id.includes('/node_modules/three/examples/jsm/')&&/\/(GLTFLoader|SkeletonUtils)\.js$/.test(id))return 'model-io'
  const expansion=/\/expansions\/(lingxiao|hazumi|characters)\//.exec(id)
  if(expansion)return 'module-'+expansion[1]
  if(id.includes('/engine/flight/')||/\/ui\/roaming\/flight(?:Hud)?\.[jt]s$/.test(id))return 'module-lingxiao'
  if(/\/(ui|platform|gameplay)\/workshop\/[^/]+\.ts$/.test(id))return 'world'
  // The wardrobe, editor and gesture timing feed the shared menu and simulation.
  // Keep these out of the renderer chunk so neither chunk imports itself via the other.
  if(/\/ui\/avatar\/(studio|expressions|outfits|wardrobeDraft)\.ts$/.test(id)||
     /\/engine\/avatar\/(wardrobe\.js|gestures\.js|physique\.ts|selection\.ts)$/.test(id))return 'world'
  if(/\/engine\/avatar\/[^/]+$/.test(id))return 'character'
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
    // Running the public browser tests must not invalidate an open local
    // wardrobe's optimized imports (Vite 504 "Outdated Optimize Dep").
    cacheDir:mode==='private-cast'?'node_modules/.vite-local-cast':'node_modules/.vite',
    plugins:[areaPages(catalog,command==='serve'&&!isPreview&&mode==='private-cast')],
    server:{
      // Also keep local recordings and intermediate model files out of the
      // HTTP file server. Watch exclusions alone don't stop direct requests.
      fs:{deny:[
        '.env','.env.*','*.{crt,pem}','**/.git/**','**/artifacts/**','**/reference/**','**/private-cast/**',
        '**/{deepseek,chatgpt,claude}-{classic,short,chibi}.{glb,webp}',
      ]},
      watch:{ignored:['**/.build-*','**/.build-*/**','**/dist/**','**/artifacts/**']},
    },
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
