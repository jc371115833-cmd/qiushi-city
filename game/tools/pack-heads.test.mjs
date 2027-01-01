import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {packHeads} from './pack-heads.mjs'

const heads=readFileSync(new URL('../assets/character/heads.glb',import.meta.url))

// Recreate the exporter layout (one view per accessor) without retaining
// a second copy of the large binary or requiring external MakeHuman assets.
function unpack(source){
  const end=20+source.readUInt32LE(12),doc=JSON.parse(source.toString('utf8',20,end))
  const blocks=[],bin=source.subarray(end+8)
  let size=0
  doc.bufferViews=doc.accessors.map((a,i)=>{
    const view=doc.bufferViews[a.bufferView],start=view.byteOffset??0
    const bytes=bin.subarray(start,start+view.byteLength),pad=(-bytes.length)&3
    a.bufferView=i
    blocks.push(bytes,Buffer.alloc(pad))
    const out={...view,byteOffset:size}
    size+=bytes.length+pad
    return out
  })
  doc.buffers[0].byteLength=size
  const raw=Buffer.from(JSON.stringify(doc))
  const json=Buffer.concat([raw,Buffer.alloc((-raw.length)&3,32)])
  const words=(...a)=>Buffer.from(Uint32Array.from(a).buffer)
  return Buffer.concat([words(0x46546c67,2,28+json.length+size,json.length,0x4e4f534a),
    json,words(size,0x004e4942),...blocks])
}

test('all four portraits keep their exact vertices, indices, UVs and expression tracks',async()=>{
  const source=unpack(heads),packed=packHeads(source)
  assert.deepEqual(packed,heads)
  assert.deepEqual(packHeads(packed),packed)
  assert.ok(source.length-packed.length>1024*1024)
  const load=bytes=>new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
  const {parser:before}=await load(source),{parser:after}=await load(packed)
  for(const key of ['asset','scenes','nodes','materials','meshes']){
    assert.deepEqual(after.json[key],before.json[key])
  }
  assert.equal(after.json.meshes.length,16)
  const writable=new Set()
  for(const [i,a] of before.json.accessors.entries()){
    const {bufferView,...properties}=after.json.accessors[i]
    assert.deepEqual({...properties,bufferView:a.bufferView},a)
    const left=await before.getDependency('accessor',i),right=await after.getDependency('accessor',i)
    assert.deepEqual(right.array,left.array)
    if(a.type==='VEC3'){
      assert.ok(!writable.has(bufferView),'a pose or sculpt could modify another face')
      writable.add(bufferView)
    }
  }
})

test('incomplete portraits never produce output',()=>{
  assert.throws(()=>packHeads(heads.subarray(0,-1)))
})
