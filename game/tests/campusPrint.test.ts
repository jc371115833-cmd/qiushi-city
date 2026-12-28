import test from 'node:test'
import assert from 'node:assert/strict'
import {CampusPrint,printPieces,fewestMoves} from '../src/activities/study/campusPrint'
import {fresh} from '../src/save'

function solve(r:CampusPrint){
  for(let n=0;n<printPieces&&!r.finished;n++){
    const i=r.pieces.findIndex((x,j)=>x!==j),target=r.pieces[i]
    r.pick(i)
    assert.deepEqual(r.pick(target),[i,target])
    assert.equal(r.pieces[target],target)
    r.pick(target)
    assert.equal(r.selected,-1)
  }
  assert.ok(r.finished)
}

test('every print is a single cycle, solved in seven swaps with no spare piece',()=>{
  const seen=new Set<string>()
  for(let seed=0;seed<1000;seed++){
    const r=new CampusPrint(seed)
    assert.equal(r.correct,0)
    assert.equal(new Set(r.pieces).size,printPieces)
    seen.add(r.pieces.join(''))
    solve(r)
    assert.equal(r.moves,fewestMoves)
    assert.equal(r.moves,7)
  }
  assert.ok(seen.size>600)
})
test('print selection can be cancelled, wrong taps do not consume moves and a reward is paid once',()=>{
  const journal=fresh()
  const r=new CampusPrint(1962)
  assert.equal(r.record(journal),undefined)
  assert.equal(journal.score,0)
  r.pick(4)
  for(const v of [-1,8,NaN,1.5])r.pick(v)
  assert.equal(r.selected,4)
  r.pick(4)
  assert.equal(r.selected,-1)
  assert.equal(r.moves,0)
  const i=r.pieces.findIndex((v,index)=>index!==0&&v!==0&&r.pieces[0]!==index)
  for(let k=0;k<2;k++){r.pick(0);r.pick(i)}
  solve(r)
  assert.equal(r.moves,9)
  assert.deepEqual(r.record(journal),{prize:120,improved:false})
  assert.equal(r.record(journal),undefined)
  assert.equal(journal.printBest,9)
  for(const improved of [true,false]){
    const again=new CampusPrint(1978)
    solve(again)
    assert.deepEqual(again.record(journal),{prize:0,improved})
    assert.equal(journal.printBest,7)
    assert.equal(journal.score,120)
  }
})
