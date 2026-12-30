import {spawnSync} from 'node:child_process'
import {availableParallelism} from 'node:os'
import {readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {byId,gameDir,localPath,readAreas} from './areas.mjs'

const args=process.argv.slice(2)
assert.ok(!args.length||args.length===2&&args[0]==='--area'&&args[1],'用法 npm run test:area -- <区域 ID>')
const id=args[1]
const catalog=readAreas({preview:id})
function run(dir){
  const files=readdirSync(localPath(gameDir,dir,true),{recursive:true})
    .filter(file=>/\.test\.[jt]s$/.test(file)).sort()
    .map(file=>dir+'/'+file.replaceAll('\\','/'))
  assert.ok(files.length,dir+' 未发现测试')
  for(const file of files)localPath(gameDir,file)
  console.log('▶',dir,files.length,'files')
  // Several suites load an entire city and a TS compiler per worker. A
  // many-core laptop can exhaust memory before the browser checks start.
  const concurrency=Math.min(4,availableParallelism())
  const result=spawnSync(process.execPath,['--import','tsx','--test','--test-concurrency='+concurrency,...files],{cwd:gameDir,stdio:'inherit'})
  if(result.error)throw result.error
  if(result.status!==0)process.exit(result.status??1)
}
if(!id){run('tests');run('expansions')}
for(const area of id?[byId(catalog,id)]:catalog.areas)run(area.dir+'/tests')
