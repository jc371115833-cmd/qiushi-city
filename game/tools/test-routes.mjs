import {existsSync} from 'node:fs'
import {readAreas} from './areas.mjs'

for(const area of readAreas().areas){
  const url=new URL('../'+area.dir+'/tools/route-audit.ts',import.meta.url)
  if(existsSync(url)){
    console.log('▶',area.id)
    await import(url.href)
  }
}
