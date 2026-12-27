import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Campus} from '../src/world/campus'
import {groundY} from '../src/world/relief'
import {lampData,lampCoverage} from '../src/art/core/lanterns'
import {TerrainView} from '../src/art/landscape/terrainView'

test('each road lamp can be located from its actual tile, including slopes and distant roads',()=>{
  const world=new Campus()
  const data=lampData(world),{width,height,unit,left,top}=lampCoverage
  assert.equal(data.length,width*height*8)
  assert.ok(world.lamps.length>700)
  for(const l of world.lamps){
    const a=Math.floor((l.x-left)/unit),b=Math.floor((l.z-top)/unit)
    assert.ok(a>=0&&b>=0&&a<width&&b<height)
    const lamp=[b,b+height].some(row=>{
      const idx=4*(row*width+a)
      const x=left+(a+.5)*unit+(data[idx]-128)/8
      const z=top+(b+.5)*unit+(data[idx+2]-128)/8
      const y=(data[idx+1]-16)*.5
      return data[idx+3]===96&&Math.abs(x-l.x)<=.06251&&Math.abs(z-l.z)<=.06251&&Math.abs(y-groundY(l.x,l.z)-6.33)<=.25001
    })
    assert.ok(lamp,'missing lamp '+l.x+', '+l.z)
  }
})

test('opposite cameras can reuse original pavement and keep an entire triangle crossing the view',()=>{
  const root=new T.Group()
  const geo=new T.BufferGeometry(),indices:number[]=[]
  const point=new T.Float32BufferAttribute([
    -2,0,-125, 2,0,-124, 0,0,-128,
    -2,0,125, 2,0,124, 0,0,128,
    120,0,-60, 124,0,-60, 1,0,-60
  ],3)
  geo.setAttribute('position',point)
  for(let i=0;i<1500;i++)indices.push(0,1,2,3,4,5,6,7,8)
  geo.setIndex(indices)
  const surface=new T.Mesh(geo,new T.MeshBasicMaterial())
  surface.userData.pavement=true;root.add(surface)
  const view=new TerrainView(root,[])
  const compressed=root.children[1] as T.Mesh
  assert.equal(compressed.geometry.attributes.position,point)
  const eye=new T.PerspectiveCamera(54,1.6,.2,650)
  eye.position.set(0,3,0)
  for(const sign of [-1,1,-1]){
    eye.lookAt(0,3,sign*150)
    view.begin(eye)
    assert.ok(!surface.visible&&compressed.visible)
    const visible=compressed.geometry.drawRange.count
    const draw=compressed.geometry.index!.array.slice(0,visible)
    assert.ok(draw.includes(sign<0?0:3))
    assert.ok(!draw.includes(sign<0?3:0))
    if(sign<0)assert.ok(draw.includes(8))
    view.end()
    assert.ok(surface.visible&&!compressed.visible)
    assert.equal(geo.index!.count,indices.length)
  }
})
