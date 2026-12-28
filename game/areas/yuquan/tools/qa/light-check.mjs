import {strict as assert} from 'node:assert'
import {startSession} from '../live.mjs'
const {browser,base,close}=await startSession()
const all=process.argv.includes('all')
try{
  const page=await browser.newPage({viewport:{width:960,height:550}})
  const errors=[]
  page.on('console',m=>{if(m.type()==='error'||/INVALID_|Shader Error|program not valid|GL_INVALID/.test(m.text()))errors.push(m.text().slice(0,1080))})
  page.on('pageerror',e=>errors.push(e.stack))
  await page.goto(base+'areas/yuquan/tests/scenery.html?people=1')
  await page.waitForFunction(()=>window.city!==undefined,null,{timeout:90000})
  const data=await page.evaluate(async all=>{
    const {PLACES}=await import('/areas/yuquan/src/world/places.ts')
    const {renderer,camera,draw,windowGround,light,sky}=city
    const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    const ref=new Uint8Array(w*h*4),current=new Uint8Array(w*h*4)
    const capture=dst=>gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,dst)
    const summary={count:0,normal:0,visible:0,maxDelta:0,concerns:[],states:[],gl:0}
    const views=[
      [3.2,1.79,20.1,1.21,4.1,.64,20.23,54,false,'high'],
      [25.64,1.741,-150.34,22.174,3.24,-172,19.806,55,false,'high','rain'],
      [-16.24,3.971,-611.47,-7.121,6.37,-554.661,11.708,48,false,'auto'],
      [36,152,87,0,0,-239,10.1,48,false,'high'],
      [-251.48,1.85,-410.73,-254,6.65,-435.18,10.631,50,false,'high'],
      [-53.61,4.36,-647.42,24.19,1.716,-570.534,10.2,50,false,'balanced'],
      [427,1.667,-383,591,2,-389,13.77,41,false,'light'],
      [-351,1.83,-279,-353,2.11,-412,16.845,47,false,'auto'],
      [2,132,-614,1.5,0,-329,16,42,false,'high'],
      [24.62,1.67,-128,25.31,1.83,-283,14.72,19,false,'high']
    ]
    for(const i of all?PLACES.keys():[0,1,4,27,28,31,58,64,69,71,137]){
      const {x,z,yaw=0}=PLACES[i]
      views.push([x,1.76,z,x+Math.sin(yaw)*18,2.73,z-Math.cos(yaw)*18,10,61,false,'auto'])
    }
    for(const [i,view] of views.entries()){
      windowGround.enabled=false
      const normal=window.show(...view)
      if(i<10)summary.states.push(light.active)
      capture(ref)
      windowGround.enabled=true
      draw()
      capture(current)
      let different=0,largest=0,brightness=0
      for(let j=0;j<ref.length;j+=4){
        const d=Math.max(Math.abs(ref[j]-current[j]),Math.abs(ref[j+1]-current[j+1]),Math.abs(ref[j+2]-current[j+2]))
        if(d>20)different++
        if(d>largest)largest=d
        brightness+=current[j+1]
      }
      if(brightness/(w*h)<10)throw new Error('dark frame '+i)
      if(different>128)summary.concerns.push([i,different,largest])
      summary.maxDelta=Math.max(summary.maxDelta,different)
      summary.count++
      summary.normal+=normal.tri
      summary.visible+=renderer.info.render.triangles
    }
    // Auto quality should fade the shading out and back in without
    // changing the colour-space variant of every campus material.
    const programs=renderer.info.programs.length
    for(let i=0;i<13;i++)draw('light')
    if(light.active)throw new Error('failed to relieve GPU load')
    if(renderer.info.programs.length!==programs)throw new Error('shader recompile during play')
    if(summary.states[summary.states.length-1]){
      for(let i=0;i<212;i++)draw('auto')
      if(!light.active)throw new Error('failed to restore detail')
    }
    // Hold the sun still, step diagonally on the slope, and project the
    // same world point. Its shadow UV must change in integral texels.
    const fixed=()=>camera.position.clone().set(24,5,-167).applyMatrix4(sky.sun.shadow.matrix)
    sky.update(camera.position,11.173,0);draw()
    const a=fixed()
    camera.position.x+=.189;camera.position.z+=.233;camera.position.y+=.087
    sky.update(camera.position,11.173,0);draw()
    const uv=fixed().sub(a).multiplyScalar(sky.sun.shadow.mapSize.x)
    summary.drift=Math.max(Math.abs(uv.x-Math.round(uv.x)),Math.abs(uv.y-Math.round(uv.y)))
    summary.gl=gl.getError()
    return summary
  },all)
  console.log(data)
  assert.deepEqual(errors,[])
  assert.ok(data.drift<.001)
  assert.equal(data.gl,0)
  assert.equal(data.states[5],false)
  assert.equal(data.states[6],false)
  assert.ok(data.visible<data.normal*.956)
  assert.deepEqual(data.concerns,[])
  await page.close()
}finally{
  await close()
}
