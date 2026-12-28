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

test('denied storage and invalid JSON are recoverable without writing a different key',()=>{
  assert.equal(readLocal('unavailable'),undefined)
  assert.equal(writeLocal('unavailable','v'),false)
  const blocked=openSlot('test',()=>undefined,()=>{throw Error('unexpected write')})
  assert.equal(blocked.save({}),'blocked')
  let available=false
  const slot=openSlot('a',()=>null,()=>available)
  assert.equal(slot.save({x:1}),'blocked')
  assert.equal(slot.status(),'blocked')
  available=true
  assert.equal(slot.save(BigInt(1)),'blocked')
  assert.equal(slot.save({x:1}),'ok')
})
