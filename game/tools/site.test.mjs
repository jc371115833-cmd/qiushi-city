import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {readAreas,notices,linksFor} from './areas.mjs'
import {checksums,collectOutput,sums,verifySite} from './site.mjs'

const catalog=readAreas()
const asset='assets/map-Abc123_-.js'
function example(){
  const site={'YUQUAN.txt':Buffer.from(notices(catalog)),[asset]:Buffer.from('export {}')}
  for(const area of catalog.areas){
    const base=area.id===catalog.home?'./':'../'
    const links=linksFor(area,catalog).map(link=>'<a data-destination="'+link.id+'" href="'+link.href+'"></a>').join('')
    site[area.entry]=Buffer.from('<html data-area="'+area.id+'">'+links+'<script src="'+base+asset+'"></script></html>')
    if(existsSync(area.dir+'/tools/database.ts'))site[area.id+'-osm-odbl.json']=Buffer.from('{}')
  }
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
