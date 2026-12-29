import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,symlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {byId,checkId,linksFor,readAreas,validateCatalog} from './areas.mjs'

const campus={id:'garden',name:'园区'}
const base={default:'garden',offline:'garden',published:[campus]}

test('catalog uses stable URL IDs and safe unique display names',()=>{
  validateCatalog(base)
  for(const id of ['','x'.repeat(33),'../home','area/a','Area','a.b','a b','a\\b','1','assets','api','healthz','con','lpt1']){
    assert.throws(()=>checkId(id),/区域 ID/)
  }
  for(const data of [null,[],{}, {...base,typo:true},{...base,published:[]},
    {...base,default:'none'},{...base,offline:'none'}])assert.throws(()=>validateCatalog(data))
  for(const area of [campus,{...campus,id:'east'},{...campus,name:'南门'},null,
    ...['',' 南门','<img>','a"b','%MODE%','a\nb'].map(name=>({id:'east',name}))]){
    assert.throws(()=>validateCatalog({...base,published:[campus,area]}))
  }
})

const html='<html lang="zh"><meta charset="utf-8">'+
  '<div data-boot><span data-boot-status></span><button data-boot-retry></button><!-- area-links --></div>'+
  '<script type="module" src="./src/main.js"></script></html>'

function fixture(t){
  const dir=mkdtempSync(join(tmpdir(),'qiushi-catalog-'))
  t.after(()=>{
    assert.equal(dirname(dir),tmpdir())
    rmSync(dir,{recursive:true,force:true,maxRetries:2})
  })
  const write=(name,data)=>writeFileSync(join(dir,name),data)
  write('areas.json',JSON.stringify({...base,published:[campus,{id:'east',name:'东区'}]}))
  for(const id of ['garden','east','west']){
    const folder='areas/'+id+'/'
    mkdirSync(join(dir,folder,'src'),{recursive:true})
    write(folder+'src/main.js','export {}')
    write(folder+'index.html',html)
    write(folder+'README.md',id)
    write(folder+'NOTICE.txt',id)
  }
  return {root:dir,write}
}

test('unlisted preview stays out of the default and portable editions',t=>{
  const {root}=fixture(t)
  const preview=readAreas({root,preview:'west'})
  const west=byId(preview,'west')
  assert.equal(west.path,'/west/')
  assert.deepEqual(linksFor(byId(preview,'east'),preview).map(a=>a.id),['garden'])
  const known=readAreas({root,preview:'east'})
  assert.deepEqual(linksFor(byId(known,'garden'),known).map(a=>a.id),['east'])
  assert.deepEqual(linksFor(west,preview).map(a=>a.href),['../index.html','../east/index.html'])
  const publicSite=readAreas({root})
  assert.throws(()=>byId(publicSite,'west'),/找不到/)
  assert.equal(linksFor(byId(publicSite,'garden'),publicSite)[0].href,'./east/index.html')
  const portable=readAreas({root,offline:true})
  assert.deepEqual(portable.areas.map(a=>a.entry),['index.html'])
  assert.deepEqual(linksFor(portable.areas[0],portable),[])
  assert.throws(()=>readAreas({root,preview:'nowhere'}),/路径不存在/)
})

test('海宁道路只在显式开发预览中启用，不进入正式入口、跨校链接或单文件版',()=>{
  const id='haining'
  const preview=readAreas({preview:id})
  assert.equal(byId(preview,id).path,'/haining/')
  for(const area of preview.areas)assert.ok(!linksFor(area,preview).some(link=>link.id===id))
  for(const catalog of [readAreas(),readAreas({offline:true,preview:id})]){
    assert.ok(!catalog.areas.some(area=>area.id===id))
    for(const area of catalog.areas)assert.ok(!linksFor(area,catalog).some(link=>link.id===id))
  }
})

test('a contributor needs working startup markup, source, notice and handoff',t=>{
  const {root,write}=fixture(t)
  const folder='areas/east/'
  for(const part of ['data-boot-status','data-boot-retry','<!-- area-links -->','type="module"','<meta charset']){
    write(folder+'index.html',html.replace(part,''))
    assert.throws(()=>readAreas({root}))
  }
  for(const target of ['Main.js','../src/main.js','not-found.js']){
    write(folder+'index.html',html.replace('main.js',target))
    assert.throws(()=>readAreas({root}))
  }
  write(folder+'index.html',html)
  for(const file of ['NOTICE.txt','README.md']){
    write(folder+file,'  ')
    assert.throws(()=>readAreas({root}),/请补全/)
    write(folder+file,'ok')
  }
  symlinkSync(join(root,'areas','east'),join(root,'areas','copy'),'junction')
  assert.throws(()=>readAreas({root,preview:'copy'}),/符号链接/)
})
