import {parseArgs} from 'node:util'
import {createServer} from 'vite'
import {readAreas,byId} from './areas.mjs'
import {hasLocalCast} from './local-cast.mjs'

const {values}=parseArgs({options:{
  area:{type:'string'},host:{type:'string',default:'127.0.0.1'},
  port:{type:'string'},strictPort:{type:'boolean'},open:{type:'boolean'},
}})
const catalog=readAreas({preview:values.area})
const area=byId(catalog,values.area??catalog.home)
process.env.QIUSHI_PREVIEW_AREA=area.id
const mode=values.host==='127.0.0.1'&&hasLocalCast()?'private-cast':'development'
const server=await createServer({mode,server:{
  host:values.host,port:values.port?Number(values.port):undefined,
  strictPort:values.strictPort,open:values.open?area.path:false,
}})
await server.listen()
server.printUrls()
const base=server.resolvedUrls.local[0]??server.resolvedUrls.network[0]
if(base)console.log(area.name+'  '+new URL(area.path,base).href)
server.bindCLIShortcuts({print:true})
