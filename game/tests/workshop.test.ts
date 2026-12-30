import assert from 'node:assert/strict'
import test from 'node:test'
import {definitions} from '../gameplay/workshop/rules'
import {parseBundles,usable,validBundle} from '../gameplay/workshop/bundles'
import type {Bundle} from '../platform/workshop/storage'

const file=(url:string)=>({url,size:42,sha256:'a'.repeat(64)})
const sample=definitions.find(m=>m.id==='lingxiao')!
const entry='assets/module-lingxiao-0ABC-1xy.js'
const model={...file('assets/suit-12345678.mp3'),asset:'suit.mp3'}
const bundle={entry,files:[file(entry),model]}

test('workshop: damaged local records and other modules cannot replace a valid install',()=>{
  assert.ok(validBundle(bundle,sample))
  for(const broken of [null,{},[null],[model],[file(entry),null],[file(entry),model,model],
    [file(entry),{...model,size:0}],[file(entry),{...model,url:'../other.mp3'}],
    [file(entry),{...model,asset:'hazumi.glb'}]]){
    assert.equal(validBundle({entry,files:broken} as Bundle,sample),false)
  }
  assert.ok(validBundle(bundle,sample))
})

test('workshop: missing or invalid embedded catalogues leave the base game available',()=>{
  const data=Object.fromEntries(definitions.map(m=>[m.id,{
    entry:'expansions/'+m.source+'/index.ts',
    files:[{...file('expansions/'+m.id+'/'+m.resource),asset:m.resource}]
  }]))
  assert.deepEqual(parseBundles(JSON.stringify(data)),data)
  for(const raw of ['','null','[]','{','{"lingxiao":{"files":{}}}',JSON.stringify({...data,lingxiao:{entry,files:[null]}})]){
    assert.deepEqual(parseBundles(raw),{})
  }
})

test('workshop: a failed artwork update can keep its old data but cannot execute old code',()=>{
  const changed={...model,url:'assets/suit-22222222.mp3',sha256:'b'.repeat(64)}
  assert.ok(usable(bundle,{entry,files:[file(entry),changed]}))
  assert.equal(usable(bundle,{entry,files:[{...file(entry),sha256:'c'.repeat(64)},changed]}),false)
  assert.equal(usable(bundle,{entry,files:[file(entry),file('assets/hud-22222222.css'),changed]}),false)
})
