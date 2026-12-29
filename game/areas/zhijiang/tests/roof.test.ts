import test from 'node:test'
import assert from 'node:assert/strict'
import {hipRoof} from '../src/roof'

test('图书馆与山地楼群的屋脊短于檐口，四个坡面都向上，瓦片沿坡面等距排列',()=>{
  for(const [width,depth,rise] of [[36.96,18.66,3.48],[43,15,2.85],[21,45,2.83],[8.1,9,1.52]]){
    const {geometry,turned,w,d,ridge}=hipRoof(width,depth,rise)
    assert.equal(turned,width<depth)
    assert.ok(ridge>0&&ridge<w)
    const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal'),uv=geometry.getAttribute('uv')
    assert.equal(p.count,18)
    assert.equal(uv.count,p.count)
    const faces=new Set<string>()
    for(let i=0;i<p.count;i++){
      assert.ok(n.getY(i)>0&&n.getY(i)<1)
      const end=Math.abs(n.getX(i))>.001
      const distance=Math.hypot(rise,end?w-ridge:d)
      assert.ok(Math.abs(uv.getY(i)*3-(p.getY(i)>0?distance:0))<1e-5)
      assert.ok(Math.abs(uv.getX(i)*3.6-(end?p.getZ(i):p.getX(i)))<1e-5)
      faces.add([Math.sign(n.getX(i)),Math.sign(n.getZ(i))].join(','))
    }
    assert.equal(faces.size,4)
    geometry.dispose()
  }
})
