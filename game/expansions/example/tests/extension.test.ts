import assert from 'node:assert/strict'
import test from 'node:test'
import {definitions,accepts,options,validateCatalog,mayEnable,type Definition} from '../../../gameplay/workshop/rules'
import {onModulesChanged,publishModules,moduleSettings,type ActiveModule} from '../../../platform/workshop/access'
import {validBytes} from '../../../platform/workshop/storage'
import {guestFiles} from '../../../platform/identity'

// A runnable contract example, never included in the published catalogue.
const sample:Definition={id:'camera-grid',name:'取景线',en:'Viewfinder',
  description:'拍照时显示取景线',descriptionEn:'Grid in photo mode',category:'graphics',
  author:'Qiushi City contributors',license:'MIT',version:'1.0.0',game:'>=4.4.0 <5.0.0',
  capabilities:['camera'],source:'camera-grid',resource:'grid.png',dependencies:[],conflicts:[],defaults:{visible:true}}

test('a host attaches a feature once and disposes it on disable',()=>{
  validateCatalog([...definitions,sample])
  let attached=false,count=0
  const update=()=>{
    const enabled=Object.hasOwn(moduleSettings(sample.id),'visible')
    if(attached===enabled)return
    attached=enabled
    count+=enabled?1:-1
  }
  const unsubscribe=onModulesChanged(update)
  const selection=new Map<string,ActiveModule>([[sample.id,{settings:options(sample),assets:{}}]])
  try{
    publishModules(selection)
    publishModules(selection)
    assert.equal(count,1)
    publishModules(new Map())
    assert.equal(count,0)
  }finally{unsubscribe();publishModules(new Map())}
})

test('reviewed catalogue, compatibility, dependencies and symmetric conflicts',()=>{
  assert.deepEqual(new Set(definitions.map(m=>m.id)),new Set(['lingxiao','hazumi',...guestFiles]))
  validateCatalog(definitions)
  assert.ok(accepts('4.10.1',sample.game))
  for(const v of ['4.3.9','5.0.0','14.4.0'])assert.equal(accepts(v,sample.game),false)
  const required={...sample,dependencies:['lingxiao']}
  assert.equal(mayEnable(required,new Set()),false)
  assert.equal(mayEnable(required,new Set(['lingxiao'])),true)
  const other={...sample,id:'lens',conflicts:[sample.id]}
  assert.equal(mayEnable(sample,new Set(['lens']),[sample,other]),false)
  assert.throws(()=>validateCatalog([required]),/missing/)
  assert.throws(()=>validateCatalog([sample,sample]),/duplicate/)
  assert.throws(()=>validateCatalog([{...sample,dependencies:['lens']},{...other,dependencies:[sample.id]}]),/cycle/)
  const suit=definitions.find(m=>m.id==='lingxiao')!
  assert.deepEqual(options(suit,{volume:101,hotkey:'K',bad:'field'}),options(suit))
  assert.equal(options(suit,{volume:0,animation:false}).volume,0)
})

test('reject damaged files even at the same length',async()=>{
  const file={url:'sample',size:3,sha256:'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'}
  assert.equal(await validBytes(file,new Blob(['abc'])),true)
  for(const data of ['xyz','a'])assert.equal(await validBytes(file,new Blob([data])),false)
})
