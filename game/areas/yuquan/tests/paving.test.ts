import test from 'node:test'
import assert from 'node:assert/strict'
import {groundStrip} from '../src/art/landscape/slopes'
import {Geo} from '../src/art/core/mesh'
import {distance,type Point} from '../src/math'
import {drape} from '../src/world/relief'

test('diagonal cuts retain the original road area without zero-area triangles',()=>{
  function check(a:Point,b:Point,w:number){
    const g=new Geo()
    groundStrip(g,a,b,w,.033,'#ffffff',3.4)
    let sum=0
    for(let j=0;j<g.idx.length;j+=3){
      const i=g.idx[j]*3,k=g.idx[j+1]*3,l=g.idx[j+2]*3,p=g.pos
      const area=((p[l]-p[i])*(p[k+2]-p[i+2])-(p[k]-p[i])*(p[l+2]-p[i+2]))/2
      assert.ok(area>1e-9)
      sum+=area
      const x=(p[i]+p[k]+p[l])/3,y=(p[i+1]+p[k+1]+p[l+1])/3,z=(p[i+2]+p[k+2]+p[l+2])/3
      assert.ok(Math.abs(y-drape(x,z)-.033)<.00001,[x,y,z].join(' '))
    }
    assert.ok(Math.abs(sum-distance(a,b)*w)<.0001)
    return g.idx.length/3
  }
  check([445.1,-374.4],[447,-285.5],8.4)
  check([300,-306],[555,-51],11.28)
  check([127.743,-405.48],[197.6,-79.344],4.69)
  check([88.98,-705.46],[98.19,-680.9],2.63)
  assert.ok(check([24,-459],[24,-66],12)<=1048)
})
