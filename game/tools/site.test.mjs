import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,utimesSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {readAreas,notices,linksFor} from './areas.mjs'
import {checksums,collectOutput,sums,verifyPublicCast,verifyPublicText,verifySite} from './site.mjs'
import {attachWorkshop,createDevWorkshop} from './workshop.mjs'
import {createLocalCast} from './local-cast.mjs'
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

test('dev pages refresh same-size model replacements and new registrations without restarting Vite',t=>{
  const root=mkdtempSync(join(tmpdir(),'qiushi-dev-workshop-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const first={id:'maple',source:'characters',resource:'maple.glb'}
  const registry=join(root,'gameplay','workshop','catalog.json')
  const asset=join(root,'expansions','maple','maple.glb')
  mkdirSync(join(root,'gameplay','workshop'),{recursive:true})
  mkdirSync(join(root,'expansions','maple'),{recursive:true})
  writeFileSync(registry,JSON.stringify([first]))
  writeFileSync(asset,'model-A')
  utimesSync(asset,1000000000,1000000000)
  const render=createDevWorkshop(root)
  const page=()=>JSON.parse(render('<head></head>','index.html').match(/<script[^>]*>(.*?)<\/script>/)[1])
  const original=page().maple.files[0]
  assert.deepEqual(page().maple.files[0],original)
  writeFileSync(asset,'model-B')
  assert.notEqual(page().maple.files[0].sha256,original.sha256)
  writeFileSync(registry,'[]')
  assert.deepEqual(page(),{})
  writeFileSync(registry,JSON.stringify([first]))
  assert.equal(page().maple.files[0].size,7)
})

test('private Vite data is complete, loopback only and never a release input',()=>{
  // A synthetic GLB envelope. No private installation or renderer is needed.
  function model(image={}){
    const json=JSON.stringify({asset:{version:'2.0',generator:'fixture'},buffers:[{byteLength:4}],
      bufferViews:[{buffer:0,byteLength:4}],images:[{bufferView:0,mimeType:'image/jpeg',...image}]})
    const chunk=Buffer.from(json.padEnd(Math.ceil(json.length/4)*4))
    const header=Buffer.alloc(20)
    header.write('glTF')
    header.writeUInt32LE(2,4)
    header.writeUInt32LE(chunk.length+32,8)
    header.writeUInt32LE(chunk.length,12)
    header.write('JSON',16)
    return Buffer.concat([header,chunk,Buffer.from('0400000042494e00ffd8ffd9','hex')])
  }
  const image=readFileSync('assets/character/guests/9.webp')
  const read=name=>name==='NOTICE.txt'?Buffer.from('local notice'):name.endsWith('.glb')?model():image
  assert.throws(()=>createLocalCast(name=>name==='claude.webp'?Buffer.alloc(0):read(name)))
  assert.throws(()=>createLocalCast(name=>name==='deepseek.glb'?model({uri:'outside.jpg'}):read(name)))
  const {cards,models,serve}=createLocalCast(read)
  assert.equal(models.size,6)
  assert.match(cards.deepseek.details.author,/上善无形/)
  assert.equal(cards['deepseek-mini'].details.license,'CC BY-NC-SA 4.0')
  assert.match(cards.chatgpt.details.author,/ZipZipPipe/)
  const page=createDevWorkshop(undefined,models)('<head></head>','xixi/index.html')
  for(const asset of models.values())assert.ok(page.includes(asset.url))
  assert.ok(!example()['index.html'].toString().includes('__local_cast/'))
  function status(url,headers={}){
    const req={url,method:'GET',socket:{localPort:8765},headers:{host:'127.0.0.1:8765',...headers}}
    let code
    serve(req,{writeHead:n=>{code=n},end(){}},()=>assert.fail('Unexpected fallback'))
    return code
  }
  const url='/'+models.get('claude').url
  assert.equal(status(url),200)
  assert.equal(status(cards.claude.image),200)
  assert.equal(status(url+'?raw'),404)
  assert.equal(status(url,{origin:'https://example.invalid'}),404)
  assert.equal(status(url,{host:'other.site'}),404)
})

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

test('the public cast includes only the six reviewed pairs, never private replacements',()=>{
  const files={}
  for(const [i,id] of ['deepseek','deepseek-mini','chatgpt','chatgpt-mini','claude','claude-mini'].entries()){
    files['assets/'+id+'-12345678.glb']=readFileSync('expansions/'+id+'/'+id+'.glb')
    files['assets/'+(9+i)+'-12345678.webp']=readFileSync('assets/character/guests/'+(9+i)+'.webp')
  }
  verifyPublicCast(files)
  for(const file of ['assets/deepseek-classic-12345678.glb','assets/unknown-12345678.glb','assets/15-12345678.webp']){
    assert.throws(()=>verifyPublicCast({...files,[file]:Buffer.from('private')}),/未经审核/)
  }
  for(const file of ['assets/student-12345678.glb','assets/0-12345678.webp']){
    assert.throws(()=>verifyPublicCast({...files,[file]:Buffer.from('private')}),/来源清单/)
  }
  for(const file of ['assets/9-12345678.webp','assets/claude-mini-12345678.glb']){
    assert.throws(()=>verifyPublicCast({...files,[file]:Buffer.from('local')}),/审核清单/)
  }
  for(const text of ['"__local_cast/mock.glb"','1.0.0-local','QiushiCity/private-cast']){
    assert.throws(()=>verifyPublicText(text,'index.html'),/本机角色/)
  }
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

test('static chunk cycles block release, while lazy back-references remain valid',()=>{
  const catalog={areas:[{id:'east',entry:'index.html'}]}
  const chunk=fileName=>({type:'chunk',fileName,code:'',modules:{}})
  const lazy='assets/guide-12345678.js'
  const build=key=>collectOutput([{fileName:'index.html',source:asset},chunk(asset),chunk(lazy),
    {fileName:'.vite/manifest.json',source:JSON.stringify({
      'index.html':{isEntry:true,file:asset,[key]:['guide']},guide:{file:lazy,imports:['index.html']}
    })}],catalog)
  assert.throws(()=>build('imports'),/构建分块循环.*guide/)
  assert.equal(Object.keys(build('dynamicImports')).length,3)
})

test('portable and web distributions retain each bundled font and QR license exactly once',()=>{
  for(const profile of [catalog,readAreas({offline:true})]){
    const notice=notices(profile)
    for(const file of ['brush-lic.txt','race-lic.txt']){
      const license=readFileSync('assets/fonts/'+file,'utf8').trim().replaceAll('\r\n','\n')
      assert.equal(notice.replaceAll('\r\n','\n').split(license).length,2,file)
    }
    const qrLicense=readFileSync(new URL('../LICENSE',import.meta.resolve('uqr')),'utf8').trim()
    assert.equal(notice.split(qrLicense).length-1,1,'uqr license')
    assert.match(notice,/sadlywo/)
  }
})
