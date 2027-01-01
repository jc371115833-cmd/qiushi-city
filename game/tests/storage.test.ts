import test from 'node:test'
import assert from 'node:assert/strict'
import {openSlot,readLocal,writeLocal} from '../platform/storage'

test('independent slots reject stale tabs, including create and delete races',()=>{
  const data=new Map<string,string>()
  const open=(name:string)=>openSlot(name,k=>data.get(k)??null,(k,v)=>!!data.set(k,v))
  const first=open('a'),old=open('a'),other=open('b')
  assert.equal(first.initial,null)
  assert.equal(first.save({n:1}),'ok')
  assert.equal(old.save({n:0}),'changed')
  assert.equal(other.save({n:2}),'ok')
  assert.equal(first.status(),'ok')
  data.delete('a')
  assert.equal(first.save({n:2}),'changed')
  assert.equal(data.get('b'),'{"n":2}')
})

test('整理本校档案时另一页先保存，原页和后续重试都不能覆盖它',()=>{
  let raw='{"count":1}'
  const open=()=>openSlot('journal',()=>raw,(_,next)=>{raw=next;return true})
  const first=open(),other=open()
  const replay={toJSON(){
    assert.equal(other.save({count:42}),'ok')
    return {count:2}
  }}
  assert.equal(first.save(replay),'changed')
  assert.equal(first.retry({count:3}),'changed')
  assert.equal(raw,'{"count":42}')
})

test('denied storage and invalid JSON are recoverable without writing a different key',()=>{
  assert.equal(readLocal('unavailable'),undefined)
  assert.equal(writeLocal('unavailable','v'),false)
  const blocked=openSlot('test',()=>undefined,()=>{throw Error('unexpected write')})
  assert.equal(blocked.save({}),'blocked')
  let available=false
  let stored:string|null=null
  const slot=openSlot('a',()=>stored,(_,v)=>{if(available)stored=v;return available})
  assert.equal(slot.save({x:1}),'blocked')
  assert.equal(slot.status(),'blocked')
  available=true
  assert.equal(slot.save(BigInt(1)),'blocked')
  assert.equal(slot.save({x:1}),'ok')
})

test('首读受限后只允许在确认空键时补存，已有内容留给原页面',()=>{
  for(const prior of [null,'','{"other":4}']){
    let raw:string|null|undefined, writes=0
    const record=openSlot('test',()=>raw,(_,next)=>{raw=next;writes++;return true})
    assert.equal(record.initial,undefined)
    assert.equal(record.save({n:1}),'blocked')
    raw=prior
    assert.equal(record.retry({n:2}),prior===null?'ok':'changed')
    assert.equal(raw,prior??'{"n":2}')
    assert.equal(writes,prior===null?1:0)
    raw='{"peer":3}'
    assert.equal(record.save({n:4}),'changed')
    assert.equal(raw,'{"peer":3}')
  }
})

test('a write must survive readback before a traveller may leave',()=>{
  let current:string|null=null
  const lost=openSlot('a',()=>current,()=>true)
  assert.equal(lost.save({n:1}),'blocked')
  assert.equal(lost.status(),'blocked')
  const raced=openSlot('a',()=>current,()=>{current='{"n":2}';return true})
  assert.equal(raced.save({n:1}),'changed')
  assert.equal(raced.status(),'changed')
  assert.equal(raced.save({n:3}),'changed')
  assert.equal(current,'{"n":2}')
})

test('a denied comparison keeps the pending save blocked after reads recover',()=>{
  let readable=true
  let raw='{"n":1}'
  const slot=openSlot('a',()=>readable?raw:undefined,(_,value)=>{raw=value;return true})
  readable=false
  assert.equal(slot.save({n:2}),'blocked')
  readable=true
  assert.equal(slot.status(),'blocked')
  assert.equal(raw,'{"n":1}')
  assert.equal(slot.save({n:2}),'ok')
  assert.equal(slot.status(),'ok')
  assert.equal(raw,'{"n":2}')
  readable=false
  assert.equal(slot.save({n:3}),'blocked')
  raw='{"n":4}'
  readable=true
  assert.equal(slot.status(),'changed')
  assert.equal(slot.save({n:3}),'changed')
  assert.equal(raw,'{"n":4}')
})

test('检查未编辑的记录时，暂时读失败不能创建空档或清掉旧字段',()=>{
  for(const previous of [null,'{"legacy":123}']){
    let readable=true,writes=0
    const slot=openSlot('a',()=>readable?previous:undefined,()=>{writes++;return true})
    readable=false
    assert.equal(slot.checkpoint({}),'blocked')
    readable=true
    assert.equal(slot.checkpoint({}),'ok')
    assert.equal(writes,0)
  }
})

test('回读暂时失败后核对原写入，恢复时只补存未落盘的更改',()=>{
  let raw='{"n":0}',writes=0,readable=true
  const slot=openSlot('a',()=>readable?raw:undefined,(_,next)=>{
    raw=next
    readable=false
    writes++
    return true
  })
  assert.equal(slot.save({n:1}),'blocked')
  readable=true
  assert.equal(slot.checkpoint({n:1}),'ok')
  assert.equal(writes,1)
  assert.equal(slot.checkpoint({n:2}),'ok')
  assert.equal(writes,1,'检查不另存没有提交的草稿')
  assert.equal(slot.save({n:2}),'blocked')
  readable=true
  raw='{"n":9}'
  assert.equal(slot.checkpoint({n:2}),'changed')
  assert.equal(raw,'{"n":9}')
  assert.equal(writes,2)
})
