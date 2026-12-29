import test from 'node:test'
import assert from 'node:assert/strict'
import { atExhibit, coordinates, connection, destinations, eventClock, spherePoint, yiwu } from '../src/cities.js'
import land from '../src/land.json' with { type: 'json' }

test('城市经纬线与地球 UV 同向，城市连线落在球面，海岸线不越界',()=>{
  assert.equal(land.length,127)
  for(const path of land){
    assert.match(path,/^(M[0-9 ]+Z)+$/)
    const numbers=path.match(/\d+/g).map(Number)
    assert.equal(numbers.length%2,0)
    assert.ok(numbers.every((n,i)=>n<= (i%2 ? 1800 : 3600)))
  }
  for(const p of [yiwu,...destinations]){
    const v=spherePoint(p)
    assert.ok(v[2]<0)
    const c=coordinates(v)
    assert.ok(Math.abs(c.lon-p.lon)+Math.abs(c.lat-p.lat)<1e-10)
    for(let i=0;i<=40;i++){
      const vertex=connection(p,i/40)
      assert.ok(Math.abs(Math.hypot(...vertex)-1)<1e-10)
      if(!i||i===40){
        const target=spherePoint(i===0?yiwu:p)
        assert.ok(vertex.every((x,k)=>Math.abs(target[k]-x)<1e-9))
      }
    }
  }
  assert.ok(atExhibit({x:344,z:-58.5}))
  assert.ok(!atExhibit({x:339,z:-69}))
})

test('四城全部整点和跨日提示与 IANA 时区冬夏两季一致',()=>{
  const ids=['Asia/Shanghai','Africa/Nairobi','Asia/Tashkent','Asia/Bangkok']
  for(const [i,p] of [yiwu,...destinations].entries()){
    const f=new Intl.DateTimeFormat('en-GB',{hourCycle:'h23',day:'numeric',hour:'numeric',timeZone:ids[i]})
    for(const month of [0,6])for(let h=0;h<24;h++){
      const t=eventClock(p,h)
      const parts=f.formatToParts(Date.UTC(2026,month,15,h-8))
      assert.equal(t.hour,Number(parts.find(x=>x.type==='hour').value))
      assert.equal(t.day,Number(parts.find(x=>x.type==='day').value)-15)
    }
  }
  assert.deepEqual(destinations.map(p=>eventClock(p,0).hour),[19,21,23])
})
