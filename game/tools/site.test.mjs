import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {readAreas,notices,linksFor} from './areas.mjs'
import {checksums,collectOutput,sums,verifySite} from './site.mjs'
import {attachWorkshop} from './workshop.mjs'
import {serveSite} from './serve-site.mjs'

const catalog=readAreas()
const modules=JSON.parse(readFileSync('gameplay/workshop/catalog.json','utf8'))
const asset='assets/map-Abc123_-.js'
function example(){
  const site={'YUQUAN.txt':Buffer.from(notices(catalog)),[asset]:Buffer.from('export {}')}
  for(const area of catalog.areas){
    const base=area.id===catalog.home?'./':'../'
    const links=linksFor(area,catalog).map(link=>'<a data-destination="'+link.id+'" href="'+link.href+'"></a>').join('')
    site[area.entry]=Buffer.from('<html data-area="'+area.id+'"><head></head>'+links+'<script src="'+base+asset+'"></script></html>')
    if(existsSync(area.dir+'/tools/database.ts'))site[area.id+'-osm-odbl.json']=Buffer.from('{}')
  }
  // Keep the production manifest writer but avoid loading every GLB for each case.
  const chunks=[...new Set(modules.map(m=>m.source))].map(source=>{
    const fileName='assets/module-'+source+'-12345678.js'
    site[fileName]=Buffer.from('export {}')
    return {type:'chunk',fileName,modules:{['/expansions/'+source+'/index.ts']:{}}}
  })
  attachWorkshop(site,chunks,catalog.areas,path=>Buffer.from(path))
  return site
}
function sign(files){return {...files,[sums]:Buffer.from(checksums(files))}}

test('site inventory detects missing files, alterations and additions',()=>{
  const site=sign(example())
  verifySite(site,catalog)
  assert.equal(checksums(site),checksums(Object.fromEntries(Object.entries(site).reverse())))
  for(const extra of [{[asset]:'changed'},{'other/index.html':'extra'},{[sums]:''}]){
    assert.throws(()=>verifySite({...site,...extra},catalog),/缺失/)
  }
  delete site[asset]
  assert.throws(()=>verifySite(site,catalog),/缺失/)
  assert.throws(()=>verifySite(sign(site),catalog),/链接文件/)
})

test('even a new checksum cannot register an extra area, stale notice or broken reference',()=>{
  for(const [file,content,pattern] of [
    ['extra/index.html','other',/意外/],['../assets/x.js','other',/意外/],
    ['YUQUAN.txt','different',/署名/],[asset,'import("./unknown-12345678.js")',/缺少资源/],
    ['index.html','<html>',/区域标记/]
  ])assert.throws(()=>verifySite(sign({...example(),[file]:Buffer.from(content)}),catalog),pattern)
})

test('recomputing the site inventory cannot hide missing or corrupt workshop downloads',()=>{
  const site=example()
  const file=Object.keys(site).find(name=>name.endsWith('.glb'))
  const nested=catalog.areas.find(area=>area.entry.includes('/')).entry
  const {['workshop-sw.js']:worker,[file]:model,...rest}=site
  assert.throws(()=>verifySite(sign({...rest,[file]:model}),catalog),/缺少文件 workshop-sw/)
  assert.throws(()=>verifySite(sign({...rest,'workshop-sw.js':worker}),catalog),/工坊文件缺失/)
  assert.throws(()=>verifySite(sign({...site,[file]:Buffer.alloc(model.length)}),catalog),/大小或摘要/)
  const replace=(name,from,to)=>sign({...site,[name]:Buffer.from(site[name].toString().replace(from,to))})
  assert.throws(()=>verifySite(replace(nested,'data-root="../"','data-root="./"'),catalog),/工坊根目录/)
  assert.throws(()=>verifySite(replace(nested,'qiushi-modules','other'),catalog),/工坊清单缺失/)
  assert.throws(()=>verifySite(replace(nested,'"size":','"size":1,"changed":'),catalog),/清单与其他校区/)
})

test('the gateway, container and local release preview agree on compressed model delivery',async()=>{
  for(const file of ['nginx.conf','gateway.conf.example']){
    const config=readFileSync('../deploy/'+file,'utf8')
    assert.match(config,/^\s*gzip_types\s+[^;]*\bmodel\/gltf-binary\b/m,file)
  }
  const model=Buffer.alloc(2048,42)
  const server=await serveSite({'assets/test-12345678.glb':model})
  try{
    for(const encoding of ['gzip','identity']){
      const response=await fetch(server.hosted+'assets/test-12345678.glb',{headers:{'Accept-Encoding':encoding}})
      assert.equal(response.headers.get('Content-Type'),'model/gltf-binary')
      assert.equal(response.headers.get('Content-Encoding'),encoding==='gzip'?'gzip':null)
      assert.deepEqual(Buffer.from(await response.arrayBuffer()),model)
    }
  }finally{server.close()}
})

test('entry closures include lazy dependencies but never sibling or unregistered code',()=>{
  const one={areas:[{entry:'index.html',id:'east'}]}
  const chunk=(fileName,id)=>({type:'chunk',fileName,code:'',modules:{['/game/areas/'+id+'/src/app.js']:{}}})
  const fileName='assets/lazy-12345678.js'
  const output=[{fileName:'index.html',source:asset},chunk(asset,'east'),chunk(fileName,'east'),
    {fileName:'.vite/manifest.json',source:JSON.stringify({
      'index.html':{isEntry:true,file:asset,dynamicImports:['lazy']},lazy:{file:fileName}
    })}]
  assert.equal(Object.keys(collectOutput(output,one)).length,3)
  const other=chunk(fileName,'west')
  assert.throws(()=>collectOutput(output.with(2,other),one),/未登记/)
  const two={areas:[...one.areas,{id:'west',entry:'west/index.html'}]}
  assert.throws(()=>collectOutput(output.with(2,other),two),/跨区域/)
  assert.throws(()=>collectOutput(output.filter((_,i)=>i!==2),one),/引用缺失/)
  assert.throws(()=>collectOutput([...output,chunk('assets/unused-12345678.js','east')],one),/未从入口/)
})

test('portable and web distributions retain each bundled font and QR license exactly once',()=>{
  for(const profile of [catalog,readAreas({offline:true})]){
    const notice=notices(profile)
    for(const file of ['brush-lic.txt','race-lic.txt']){
      const license=readFileSync('assets/fonts/'+file,'utf8').trim().replaceAll('\r\n','\n')
      assert.equal(notice.replaceAll('\r\n','\n').split(license).length,2,file)
    }
    const qrLicense=readFileSync(new URL('../LICENSE',import.meta.resolve('uqr')),'utf8').trim()
    assert.equal(notice.split(qrLicense).length-1,profile.areas.length>1?1:0,'uqr license')
    assert.match(notice,/sadlywo/)
  }
})
