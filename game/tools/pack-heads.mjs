// Repack the self-contained portraits produced by bake-faces.mjs (see character/CREDITS.md).
// Keep every mesh, accessor, target and vertex in order. Only read-only UVs and
// triangle indices may share storage across faces. Expressions are edited at runtime.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {isDeepStrictEqual} from 'node:util'

export function packHeads(source){
  assert.equal(source.toString('ascii',0,4),'glTF')
  assert.equal(source.readUInt32LE(4),2)
  assert.equal(source.readUInt32LE(8),source.length)
  const end=20+source.readUInt32LE(12)
  assert.equal(source.toString('ascii',16,20),'JSON')
  assert.equal(source.toString('ascii',end+4,end+8),'BIN\0')
  const doc=JSON.parse(source.toString('utf8',20,end)),bin=source.subarray(end+8)
  // This exporter uses a single BIN chunk with references only from accessors.
  assert.equal(bin.length,source.readUInt32LE(end))
  assert.equal(doc.buffers.length,1)
  assert.equal(doc.buffers[0].byteLength,bin.length)
  assert.ok(!doc.buffers[0].uri&&!doc.images&&!doc.extensionsUsed)
  const shared=new Set()
  for(const mesh of doc.meshes)for(const p of mesh.primitives){
    shared.add(p.indices)
    shared.add(p.attributes.TEXCOORD_0)
  }
  const views=[],blocks=[],remap=new Map(),reusable=[]
  let size=0
  for(const [id,a] of doc.accessors.entries()){
    assert.ok(!a.sparse&&Number.isInteger(a.bufferView))
    const old=a.bufferView
    if(!remap.has(old)){
      const {byteOffset=0,...info}=doc.bufferViews[old]
      assert.equal(info.buffer,0)
      assert.ok(byteOffset>=0&&info.byteLength>0&&byteOffset+info.byteLength<=bin.length)
      const bytes=bin.subarray(byteOffset,byteOffset+info.byteLength)
      const share=shared.has(id)
      const match=share&&reusable.find(v=>isDeepStrictEqual(v.info,info)&&v.bytes.equals(bytes))
      if(match)remap.set(old,match.index)
      else{
        const index=views.length,pad=(-bytes.length)&3
        remap.set(old,index)
        if(share)reusable.push({index,bytes,info})
        views.push({...info,byteOffset:size})
        blocks.push(bytes,Buffer.alloc(pad))
        size+=bytes.length+pad
      }
    }
    a.bufferView=remap.get(old)
  }
  assert.equal(remap.size,doc.bufferViews.length,'Unexpected non-geometry buffer view')
  if(views.length===doc.bufferViews.length)return source
  doc.bufferViews=views
  doc.buffers[0].byteLength=size
  const raw=Buffer.from(JSON.stringify(doc))
  const json=Buffer.concat([raw,Buffer.alloc((-raw.length)&3,32)])
  const header=Buffer.from(source.subarray(0,20)),chunk=Buffer.from(source.subarray(end,end+8))
  header.writeUInt32LE(28+json.length+size,8)
  header.writeUInt32LE(json.length,12)
  chunk.writeUInt32LE(size,0)
  return Buffer.concat([header,json,chunk,...blocks])
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [,,input,output]=process.argv
  assert.ok(input&&output,'node tools/pack-heads.mjs <heads.glb> <new-output.glb>')
  const source=readFileSync(input),packed=packHeads(source)
  writeFileSync(output,packed,{flag:'wx'})
  console.log(`heads.glb: ${source.length} → ${packed.length} bytes`)
}
