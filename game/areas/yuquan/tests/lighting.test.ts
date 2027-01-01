import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Campus} from '../src/world/campus'
import {padY} from '../src/world/grades'
import {groundY} from '../src/world/relief'
import {lampData,lampCoverage} from '../src/art/core/lanterns'
import {TerrainView} from '../src/art/landscape/terrainView'
import {ContactLight} from '../src/art/core/contactLight'

test('entrance shaders warm on the first scene target, without changing the quality policy',()=>{
  const scene=new T.Scene(),eye=new T.PerspectiveCamera()
  for(const [quality,samples,width,height,offscreen] of [
    ['auto',[4,2],1440,850,true],
    ['high',[2],844,390,true],
    ['balanced',[4],1440,850,false],
    ['light',[4],844,390,false],
    ['auto',[],1440,850,false],
    ['high',[4],3000,1700,false],
  ] as const){
    let current:T.WebGLRenderTarget|null=null,flushes=0
    const targets:(T.WebGLRenderTarget|null)[]=[]
    const renderer={
      info:{autoReset:true},
      getContext:()=>({getInternalformatParameter:()=>samples,flush(){flushes++}}),
      getDrawingBufferSize:(size:T.Vector2)=>size.set(width,height),
      getRenderTarget:()=>current,
      setRenderTarget:(value:T.WebGLRenderTarget|null)=>{current=value},
      compile:()=>targets.push(current),
      render:(object:T.Object3D)=>{if(object===scene)targets.push(current)},
    }
    const light=new ContactLight(renderer as unknown as T.WebGLRenderer)
    light.compile(scene,eye,quality)
    assert.equal(current,null)
    assert.equal(flushes,Number(offscreen))
    light.render(scene,eye,quality,quality,0)
    assert.equal(current,null)
    assert.equal(targets.length,2)
    assert.equal(!!targets[0],offscreen)
    assert.equal(targets[0],targets[1])
    assert.equal(light.active,offscreen)
    if(offscreen){
      renderer.compile=()=>{throw Error('shader compilation error')}
      assert.throws(()=>light.compile(scene,eye,quality),/shader compilation error/)
      assert.equal(current,null)
    }
  }
})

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

test('only static distant meshes fully hidden by an opaque wall are filtered in the main view',()=>{
  const world=new Campus(),ground=new T.Group(),district=new T.Group()
  const start=world.blocks.length
  world.solid([[-12,-42],[12,-42],[12,-38],[-12,-38]],18,'楼宇')
  const y=padY(0,0)+1.67
  const box=(x:number,z:number,h=6)=>{
    const geo=new T.BoxGeometry(8,h,8).translate(x,y+h/2,z)
    // Geo batches have no material groups in the scene.
    geo.clearGroups()
    const b=new T.Mesh(geo,new T.MeshBasicMaterial())
    district.add(b);return b
  }
  const blocked=box(0,-220),wide=box(66,-220),tall=box(0,-220,150)
  const near=box(0,-79),caster=box(0,-126),moving=box(0,-236),invisible=box(0,-210)
  const local=box(0,-234),glass=box(0,-215)
  caster.castShadow=true;invisible.visible=false
  local.position.x=133;glass.material.transparent=true
  const view=new TerrainView(ground,world.blocks.slice(start),district)
  const eye=new T.PerspectiveCamera(63,1.67,.2,900)
  eye.position.set(0,y,0)
  moving.geometry.attributes.position.needsUpdate=true
  for(const dx of [0,.51,1.26]){
    eye.position.x=dx
    view.begin(eye)
    assert.equal(blocked.visible,false)
    for(const b of [wide,tall,near,caster,moving,local,glass])assert.ok(b.visible)
    view.end()
    assert.ok(blocked.visible)
    assert.equal(invisible.visible,false)
  }
  // The following mirror pass sees the original scene, and a glider can
  // look back over the roof without carrying the pedestrian's mask along.
  eye.position.y+=82
  view.begin(eye)
  assert.ok(blocked.visible)
  view.end()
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
