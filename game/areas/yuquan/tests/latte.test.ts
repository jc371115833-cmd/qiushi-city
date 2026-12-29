import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {LatteArt,designs,freeArt,passMark,latteBonus,lattePrize} from '../src/activities/dining/latte'
import {TEA_TIME} from '../src/activities/delivery/errands'
import {coffee} from '../src/world/dining/dining'
import {Campus} from '../src/world/campus'
import {Game} from '../src/game'
import {GameViewport,resetDragOnTurn} from '../../../platform/viewport'

test('turning a phone ends the pour without spending foam on a stray final line',()=>{
  const view=new GameViewport(),canvas=new EventTarget(),cup=new LatteArt(freeArt)
  view.resize(390,844,true)
  resetDragOnTurn(canvas,()=>cup.lift(),view)
  canvas.addEventListener('pointermove',()=>cup.move({x:.1,y:0}))
  canvas.addEventListener('pointerup',()=>cup.move({x:-.7,y:.8}))
  assert.ok(cup.begin({x:0,y:0}))
  view.resize(390,806,true)
  canvas.dispatchEvent(new Event('pointermove'))
  assert.ok(cup.drawing)
  assert.equal(cup.strokes[0].length,2)
  const foam=cup.remaining
  view.resize(806,390,true)
  canvas.dispatchEvent(new Event('pointerup'))
  assert.equal(cup.drawing,false)
  assert.equal(cup.remaining,foam)
  assert.ok(cup.begin({x:0,y:.2}))
  canvas.dispatchEvent(new Event('pointermove'))
  assert.equal(cup.strokes[1].length,2)
})

function trace(id:number,jitter=0,reverse=false){
  const r=new LatteArt(id)
  let i=0
  for(const path of designs[id].lines){
    for(const [x,y] of reverse?[...path].reverse():path){
      const p={x:x+jitter*Math.sin(i*2),y:y+jitter*Math.cos(i*2)}
      if(r.drawing)r.move(p)
      else assert.ok(r.begin(p))
      i++
    }
    r.lift()
  }
  return r
}
test('each design accepts either direction and slight finger jitter, but dots and random swipes cannot pass',()=>{
  for(let i=0;i<designs.length;i++){
    assert.equal(trace(i).score(),100)
    assert.equal(trace(i,0,true).score(),100)
    assert.ok(trace(i,.072).score()>=passMark)
    const cup=new LatteArt(i)
    cup.begin({x:-.76,y:-.456})
    assert.ok(cup.score()<passMark)
    for(let t=0;t<36;t++)cup.move({x:Math.sin(t*3.46)*.62,y:Math.cos(t*.53)*.61})
    assert.ok(cup.score()<passMark&&!cup.drawing)
    assert.ok(cup.remaining<.001)
    assert.equal(cup.begin({x:.422,y:.157}),false)
    cup.undo()
    assert.equal(cup.remaining,1)
  }
})
test('leaving the rim ends a stroke, invalid coordinates never spend foam and undo restores the last shape',()=>{
  const cup=trace(0),left=cup.remaining
  assert.ok(!cup.begin({x:1.005,y:0})&&!cup.begin({x:NaN,y:0}))
  assert.equal(cup.remaining,left)
  assert.ok(cup.begin({x:0,y:0}))
  assert.ok(cup.move({x:2,y:2}))
  assert.ok(!cup.drawing&&!cup.move({x:.671,y:-.091}))
  cup.undo()
  assert.equal(cup.score(),100)
  assert.ok(Math.abs(left-cup.remaining)<1e-7)
  assert.throws(()=>new LatteArt(freeArt+1),RangeError)
})
test('only taking a drink at Life Space grants the bonus, each pattern pays once, stickers stay separate',()=>{
  const g=new Game(new Campus()),j=g.journal
  const plane=trace(0)
  assert.equal(g.shopAction(8,0,plane),false)
  assert.ok(g.travel(coffee,Math.PI/2))
  const start=j.score
  assert.equal(g.shopAction(7,0,plane),false)
  assert.equal(g.shopAction(8,0,new LatteArt(0)),false)
  assert.deepEqual(j.latte,[0,0,0])
  assert.ok(g.shopAction(8,1,plane))
  assert.equal(g.brew,4)
  assert.equal(g.teaSeconds,TEA_TIME+latteBonus)
  assert.equal(j.score,start+lattePrize)
  assert.ok(g.shopAction(8,0,trace(0,.074)))
  assert.equal(j.score,start+lattePrize)
  assert.equal(j.latte[0],100)
  const free=new LatteArt(freeArt)
  free.begin({x:.17,y:.235})
  assert.ok(g.shopAction(8,2,free))
  assert.equal(g.teaSeconds,TEA_TIME)
  assert.equal(g.brew,5)
  assert.deepEqual(j.latte,[100,0,0])
  for(const id of [1,2])assert.ok(g.shopAction(8,id,trace(id)))
  assert.ok(j.achievements.includes('杯中玉泉'))
  const end=j.score
  assert.ok(g.shopAction(8,1,trace(2)))
  assert.equal(j.score,end)
  assert.deepEqual(j.teas,[])
  assert.ok(g.shopAction(8,1))
  assert.equal(g.teaSeconds,TEA_TIME)
})
