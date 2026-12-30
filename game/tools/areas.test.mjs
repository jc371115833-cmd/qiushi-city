import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,symlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {byId,checkId,linksFor,readAreas,validateCatalog} from './areas.mjs'

const campus={
  id:'garden',name:'园区',city:'杭州',dispatch:false,vehicles:['bike'],
  anchors:[{id:'gate',index:0,name:'南门'}],
}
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

test('reject invalid anchors, duplicated fleet entries and unsafe registry fields',()=>{
  const gate=campus.anchors[0]
  const area=patch=>({...base,published:[{...campus,...patch}]})
  const second={id:'hall',name:'礼堂',index:1}
  validateCatalog(area({anchors:[gate,second],unlocks:[{id:'patrol',job:'race'}]}))
  // The array order is public. The numeric index belongs to the local map.
  validateCatalog(area({anchors:[{...gate,index:1},{...second,index:0}],shortName:'之江'}))
  for(const anchors of [[],[second],[gate,gate],[gate,{...second,index:0}],
    [gate,{...second,id:'constructor'}],[gate,{...second,name:'南门'}],
    [gate,{...second,index:-1}],[gate,{...second,index:1.5}],[gate,{...second,ab:2}]]){
    assert.throws(()=>validateCatalog(area({anchors})))
  }
  for(const patch of [{shortName:1},{shortName:''},{shortName:'<img>'},{city:'<img>'},{city:''},{vehicles:['bike','bike']},
    {vehicles:[{}]},{vehicles:['/bad']},{dispatch:'true'},{unlocks:null},
    {unlocks:[{id:'bike',job:'race'}]},{unlocks:[{id:'bus',job:''}]}]){
    assert.throws(()=>validateCatalog(area(patch)))
  }
})

function fixture(t){
  const dir=mkdtempSync(join(tmpdir(),'qiushi-catalog-'))
  t.after(()=>{
    assert.equal(dirname(dir),tmpdir())
    rmSync(dir,{recursive:true,force:true,maxRetries:2})
  })
  const write=(name,data)=>writeFileSync(join(dir,name),data)
  write('areas.json',JSON.stringify({...base,published:[campus,{...campus,id:'east',name:'东区',shortName:'东'}]}))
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
  assert.equal(byId(publicSite,'east').shortName,'东')
  assert.equal(byId(publicSite,'east').name,'东区')
  assert.equal(byId(publicSite,'garden').shortName,undefined)
  assert.throws(()=>byId(publicSite,'west'),/找不到/)
  assert.equal(linksFor(byId(publicSite,'garden'),publicSite)[0].href,'./east/index.html')
  const portable=readAreas({root,offline:true})
  assert.deepEqual(portable.areas.map(a=>a.entry),['index.html'])
  assert.deepEqual(linksFor(portable.areas[0],portable),[])
  assert.throws(()=>readAreas({root,preview:'nowhere'}),/路径不存在/)
})

test('海宁在网页版与各校双向连通，离线版仍只保留玉泉',()=>{
  const id='haining'
  for(const web of [readAreas(),readAreas({preview:id})]){
    const lake=byId(web,id)
    assert.equal(lake.path,'/haining/')
    const outbound=linksFor(lake,web).map(link=>link.id)
    for(const area of web.areas){
      assert.equal(linksFor(area,web).filter(link=>link.id===id).length,area.id===id?0:1)
      assert.equal(outbound.includes(area.id),area.id!==id)
    }
  }
  const portable=readAreas({offline:true,preview:id})
  assert.deepEqual(portable.areas.map(area=>area.id),['yuquan'])
  assert.deepEqual(linksFor(portable.areas[0],portable),[])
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
