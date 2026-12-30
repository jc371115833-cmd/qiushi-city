import assert from 'node:assert/strict'
import {test} from 'node:test'
import {BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,FogExp2} from 'three'
import {hazumiTemplate,hazumiExpressions,hazumiMorphs,animeTemplate,preset,template,templates,buildNames,displayName,decodeProfile,sculptPoint,measurements,shapeGroups,heads,type Measure} from '../platform/identity'
import {fitPart} from '../platform/faceFit'
import {pixelBudget} from '../platform/graphics'
import {weatherFog} from '../engine/scene/weather.js'

test('羽澄的表情编号与强度可回读，不接受旧角色的发型或换装参数',()=>{
  const saved={...hazumiTemplate(),expression:27,intensity:43,name:'纸鹤'}
  const load=(fields:Record<string,unknown>)=>decodeProfile(JSON.stringify({...saved,...fields}))
  assert.equal(hazumiMorphs.length,28)
  assert.equal(hazumiExpressions.length,hazumiMorphs.length)
  assert.deepEqual(load({hair:2,build:5,uniform:true,glasses:true}),saved)
  assert.deepEqual(load({expression:-4,intensity:250}),{...saved,expression:0,intensity:100})
  assert.equal(load({intensity:0})?.intensity,0)
  assert.equal(load({expression:2.5})?.expression,0)
  assert.equal(load({base:0})?.hazumi,undefined)
  assert.equal(load({anime:false})?.hazumi,undefined)
  assert.equal(load({template:2})?.hazumi,undefined)
})

test('明远与书宁保留各自的基础头模，旧档仍可回读',()=>{
  for(const id of [0,1]){
    const saved={...animeTemplate(id),glasses:true,uniform:true,build:3,chin:73}
    for(const expression of hazumiMorphs.keys()){
      const face={...saved,expression,intensity:42}
      assert.deepEqual(decodeProfile(JSON.stringify(face)),face)
    }
    assert.deepEqual(decodeProfile(JSON.stringify({...saved,expression:28,intensity:-1})),{...saved,intensity:0})
    assert.deepEqual(decodeProfile(JSON.stringify(saved)),saved)
    assert.deepEqual(decodeProfile(JSON.stringify({...saved,realistic:true})),saved)
    assert.equal(decodeProfile(JSON.stringify({...saved,base:1}))?.anime,undefined)
  }
  for(const id of [2,3,4,5]){
    assert.deepEqual(animeTemplate(id),animeTemplate(0))
    const old={...template(id),realistic:true}
    assert.deepEqual(decodeProfile(JSON.stringify({...old,anime:true})),old)
  }
})

test('角色档案校验类型、索引与极限值，不把姓名作为页面标签',()=>{
  for(const raw of [undefined,null,'','{','[]','{"base":-1}','{"base":"0"}','{"base":4}'])assert.equal(decodeProfile(raw),null)
  const p=preset(2)
  assert.deepEqual(decodeProfile(JSON.stringify(p)),p)
  const result=decodeProfile(JSON.stringify({...p,name:'    <阿>禾  ',hair:10,dye:'4',chin:-345,nose:342.1,eyes:24.7,glasses:'false'}))
  assert.deepEqual(result,{...p,name:'阿禾',chin:-100,nose:100,eyes:25,glasses:false})
  assert.equal(displayName('新'.repeat(30)),'新'.repeat(12))
})

test('六套标准脸型可分别编辑，切换或恢复身形不会改变五官，坏索引回退到原来的底模',()=>{
  assert.deepEqual(templates.map(p=>p.country+p.gender),['中国男','中国女','日本男','日本女','韩国男','韩国女'])
  const profiles=templates.map((_,i)=>template(i))
  const noses=new Set<string>()
  for(const [i,p] of profiles.entries()){
    assert.equal(p.template,i)
    assert.equal(p.build,undefined)
    assert.deepEqual(decodeProfile(JSON.stringify(p)),p)
    const uniform={...p,uniform:true}
    const natural={...p,realistic:true,uniform:true}
    assert.deepEqual(decodeProfile(JSON.stringify(natural)),natural)
    assert.deepEqual(decodeProfile(JSON.stringify({...p,realistic:1})),p)
    assert.deepEqual(decodeProfile(JSON.stringify({...preset(p.base),realistic:true})),preset(p.base))
    assert.deepEqual(decodeProfile(JSON.stringify(uniform)),uniform)
    assert.deepEqual(decodeProfile(JSON.stringify({...p,uniform:'true'})),p)
    assert.deepEqual(decodeProfile(JSON.stringify({...preset(p.base),uniform:true})),preset(p.base))
    const n=sculptPoint(0,-31,112,p)
    noses.add(n.join('/'))
    for(const build of buildNames.keys()){
      const next={...p,build,name:'同学',chin:31,eyes:11}
      assert.deepEqual(decodeProfile(JSON.stringify(next)),next)
      const body={...p,build}
      assert.deepEqual(sculptPoint(0,-31,112,body),n)
    }
    const invalid=decodeProfile(JSON.stringify({...p,build:99,template:i^1}))!
    assert.equal(invalid.base,p.base)
    assert.equal(invalid.template,undefined)
    assert.equal(invalid.build,undefined)
    p.nose=100
    assert.notEqual(template(i).nose,p.nose)
  }
  assert.equal(noses.size,6)
})

test('旧版的八个参数和四组预设保持原值，新参数默认中性，存档往返不丢失',()=>{
  const keys=shapeGroups.flatMap(g=>g.keys)
  assert.deepEqual(shapeGroups.map(g=>g.name),['脸型','眉眼','鼻子','唇部'])
  assert.deepEqual(keys,Object.keys(measurements))
  assert.equal(new Set(keys).size,36)
  const legacy=['cheek','jaw','chin','eyes','spacing','brow','nose','mouth'] as const
  const original=[[0,0,0,0,0,0,0,0],[10,38,18,-12,-8,12,23,14],[-16,-18,8,20,-6,8,4,-12],[19,6,-18,28,8,-10,-12,0]]
  for(const [base,values] of original.entries()){
    assert.deepEqual(legacy.map(k=>preset(base)[k]),values)
    const old={base,name:'阿禾',...Object.fromEntries(legacy.map((k,i)=>[k,12-i*9]))}
    const loaded=decodeProfile(JSON.stringify(old))!
    assert.deepEqual(loaded,{...preset(base),...old})
    for(const k of keys)if(!(k in old))assert.equal(loaded[k],0)
    const edited={...loaded,...Object.fromEntries(keys.map((k,i)=>[k,i*5-93]))}
    assert.deepEqual(decodeProfile(JSON.stringify(edited)),edited)
    assert.deepEqual(decodeProfile(JSON.stringify({...edited,eyeTilt:1000,lipPeak:-900,alarHeight:'x'})),
      {...edited,eyeTilt:100,lipPeak:-100,alarHeight:0})
  }
})

test('每个滑块能双向调整对应部位，左右对称，后脑、发际与衣领保持不动',()=>{
  const probes:Record<Measure,[number,number,number]>={
    eyes:[37,4,88],spacing:[32,0,88],brow:[32,18,85],cheek:[56,-21,70],
    nose:[0,-31,105],mouth:[18,-66,89],chin:[0,-113,72],jaw:[46,-74,53],
    temple:[66,9,48],cheekbone:[50,-23,77],cheekDepth:[41,-34,87],jawAngle:[53,-61,55],
    chinWidth:[20,-97,79],chinDepth:[0,-99,86],eyeHeight:[30,0,91],eyeWidth:[44,1,90],
    eyeOpen:[30,5,89],eyeTilt:[44,2,89],eyeDepth:[30,0,87],browArch:[38,13,92],
    browSpacing:[18,12,97],browTilt:[47,11,89],bridgeWidth:[8,-19,103],noseRoot:[0,0,100],
    tipDepth:[0,-34,115],tipHeight:[0,-34,115],tipWidth:[7,-34,111],alarWidth:[13,-38,103],
    alarHeight:[14,-38,101],mouthHeight:[0,-65,99],lipDepth:[4,-63,101],
    upperLip:[3,-59,105],lowerLip:[3,-71,102],lipPeak:[6,-58,106],
    smile:[23,-65,91],cornerDepth:[22,-64,90],
  }
  for(const k of Object.keys(measurements) as Measure[]){
    const p=preset()
    const probe=probes[k]
    assert.deepEqual(sculptPoint(...probe,p),probe)
    p[k]=100
    const [x,y,z]=sculptPoint(...probe,p)
    assert.ok(Math.hypot(x-probe[0],y-probe[1],z-probe[2])>.5,k)
    const [left,up,depth]=sculptPoint(-probe[0],probe[1],probe[2],p)
    assert.ok(left===-x&&up===y&&depth===z,k)
    p[k]=-100
    const [u,v,w]=sculptPoint(...probe,p)
    assert.ok((x-probe[0])*(u-probe[0])+(y-probe[1])*(v-probe[1])+(z-probe[2])*(w-probe[2])<0,k)
    assert.deepEqual(sculptPoint(0,18,-60,p),[0,18,-60])
    assert.deepEqual(sculptPoint(30,53,90,p),[30,53,90])
    assert.deepEqual(sculptPoint(17,-187,22,p),[17,-187,22])
  }
})

test('四套头型的眼睑与眼球同向移动，单侧唇厚不拉开唇线',()=>{
  for(const [base,h] of heads.entries()){
    const draft={...preset(),base,spacing:100,eyeHeight:-100,eyeDepth:100}
    const out:[number,number,number]=[0,0,0]
    assert.equal(sculptPoint(h.eye,0,86,draft,out),out)
    assert.ok(out[0]>h.eye&&out[1]<0&&out[2]>86)
    assert.deepEqual(sculptPoint(h.eye,5,90,draft),[out[0],out[1]+5,out[2]+4])
    for(const direction of [-1,1]){
      const shape={...preset(),base,[direction>0?'upperLip':'lowerLip']:100}
      const opposite=h.seam-5*direction
      assert.deepEqual(sculptPoint(3,h.seam,100,shape),[3,h.seam,100])
      assert.deepEqual(sculptPoint(3,opposite,100,shape),[3,opposite,100])
      assert.ok(Math.abs(sculptPoint(3,h.seam+5*direction,100,shape)[1]-h.seam)>5)
    }
  }
})

test('反向叠加极限参数后，眼角、鼻翼和嘴角处的相邻顶点保持朝向',()=>{
  // Tiny triangles at transition zones with overlapping falloffs.
  const probes:[number,number,Measure[]][]=[
    [50,9,['temple','brow','browTilt','browSpacing','browArch']],
    [7.5,-42.5,['tipHeight','alarHeight','alarWidth','tipWidth']],
    [17.5,-67.5,['jaw','chin','jawAngle','mouthHeight','smile','mouth']],
  ]
  for(const [x,y,invert] of probes){
    for(let base=0;base<=4;base++){
      const s=preset(base%4)
      for(const k of Object.keys(measurements) as Measure[])s[k]=invert.includes(k)?-100:100
      const point=(a:number,b:number)=>sculptPoint(a,b,90,s,undefined,base===4)
      const [u,v]=point(x,y),[ux,vx]=point(x+.1,y),[uy,vy]=point(x,y+.1)
      assert.ok((ux-u)*(vy-v)>(uy-u)*(vx-v))
    }
  }
})

test('GLB 角色单独捏脸，公共网格、材质与表情动画不被覆盖',()=>{
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute([0,16,98,32,47,87,18,-19,91],3))
  const blink=new Float32BufferAttribute([0,0,0,0,-1,0,0,0,0],3)
  blink.name='blink'
  geometry.morphAttributes.position=[blink]
  geometry.morphTargetsRelative=true
  const part={name:'Skin',geometry,material:new MeshStandardMaterial()}
  const custom=fitPart(part,{...preset(),nose:60},'#ddb996')
  assert.notEqual(custom.geometry,part.geometry)
  assert.notEqual(custom.material,part.material)
  assert.equal(part.geometry.getAttribute('position').getZ(0),98)
  assert.ok(custom.geometry.getAttribute('position').getZ(0)>100)
  assert.equal(custom.geometry.morphAttributes.position![0].name,'blink')
  assert.equal(fitPart(part,null,'#ddb996'),part)
})

test('标准、高画质分别限制绘制像素数，窄屏与桌面均可用',()=>{
  for(const mobile of [false,true]){
    for(const [w,h,scale] of [[360,800,3],[1920,1080,1],[3840,2160,2]]){
      const std=pixelBudget(w,h,scale,mobile,false)
      const high=pixelBudget(w,h,scale,mobile,true)
      assert.ok(std>0&&high>std)
      assert.ok(w*h*high*high<=(mobile?2350001:4100001))
    }
  }
})

test('日夜切换后雨雾仍生效，航拍高处衰减，晴天保持校区原有雾浓度',()=>{
  const fog=new FogExp2(0xc3d8e5)
  for(const clear of [.00146,.00185,.0021]){
    fog.density=clear
    weatherFog(fog,'sun',15)
    assert.equal(fog.density,clear)
    weatherFog(fog,'rain',1.8)
    assert.equal(fog.density,.0031)
    fog.density=clear
    weatherFog(fog,'mist',1.8)
    assert.equal(fog.density,.0074)
    weatherFog(fog,'mist',600)
    assert.equal(fog.density,.0037)
  }
})
