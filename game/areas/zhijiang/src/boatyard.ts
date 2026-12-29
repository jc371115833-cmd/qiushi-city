import * as T from 'three'
import {Art,painted,pi} from './art'
import {basin,berth,buoy,obstruction,slip,wharves,type Voyage} from './voyage'
import {clamp,random} from './campus'
import {waterY} from './river-surface'

const white='#ffedcf',hull='#164d57',red='#c14a31',brass='#daa755',black='#1d3032'
const cross=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),pi/2)

// The landing stages share their planks and piles with the navigation model.
// Decorative lighting and the scale boat belong to the club activity.
export function landings(a:Art){
  for(const {x,z,w,d} of wharves){
    a.box(x,waterY+.41,z,w,.57,d,'#493b2a')
    const width=w>d?1:0,count=Math.ceil(Math.max(w,d)/.44)
    for(let i=0;i<count;i++){
      const f=(i+.5)/count-.5
      a.box(x+f*w*width,waterY+.73,z+f*d*(1-width),
        width?w/count-.013:w,.13,width?d:d/count-.013,i%3?'#aa7143':'#926140')
    }
    for(const s of [-1,1])for(const r of [-1,1]){
      const u=x+s*(w/2-.35),v=z+r*(d/2-.35)
      a.part('post',u,waterY+.07,v,.48,3.6,.48,black)
      for(const h of [1.04,1.35])a.part('post',u,waterY+h,v,.51,.132,.51,white)
      a.part('post',u,waterY+1.73,v,.52,.28,.52,'#ffc869',a.lantern)
      a.part('stem',u,waterY+1.97,v,.6,.29,.6,hull)
    }
    if(width)continue
    const side=Math.sign(berth.x-x)
    for(let j=-7;j<=7;j+=2){
      const u=x+side*.927
      a.part('post',u,waterY+.34,z+j,.91,.24,.91,black,undefined,cross)
      a.part('post',u+side*.039,waterY+.34,z+j,.5,.25,.5,'#596369',undefined,cross)
      a.rod([u,waterY+.66,z+j],[u-side*.55,waterY+.85,z+j],.066,'#d8c299')
    }
  }
  for(const [u,v,dir,text] of [[slip.x-8,basin.top+6,0,'月轮 · 北埠'],[berth.x,basin.bottom-3,pi,'南岸 · 靠泊']] as const){
    for(const s of [-1,1]){
      a.box(u+s*3.1,waterY+2.17,v,.33,3.57,.33,hull)
      a.box(u+s*3.1,waterY+3.98,v,.4,.14,.4,brass)
    }
    a.box(u,waterY+3.33,v,6.22,1.09,.29,hull)
    a.label(u,waterY+3.33,v+Math.cos(dir)*.157,6.15,1.06,text,dir,true)
    a.box(u,waterY+4.17,v,7.41,.29,1.94,hull)
    a.box(u,waterY+4.04,v,7.55,.12,2.01,brass)
    a.box(u,waterY+3.94,v+Math.cos(dir)*.62,4.53,.078,.19,white,a.lantern)
  }
  // Staff gauge with contrasting one-tenth divisions.
  a.part('post',buoy.x,waterY+.24,buoy.z,2.38,.86,2.38,hull)
  a.part('post',buoy.x,waterY+.57,buoy.z,2.46,.25,2.46,red)
  a.box(buoy.x,waterY+2.6,buoy.z,.75,4.1,.28,white)
  for(let i=0;i<40;i++)for(const s of [-1,1]){
    const width=i%5===0?.73:i%2===0?.5:.27
    a.box(buoy.x+s*(.367-width/2),waterY+.76+.096*i,buoy.z+s*.147,width,.056,.025,i<20?red:hull)
  }
  a.part('post',buoy.x,waterY+4.69,buoy.z,.9,.24,.9,red)
  a.part('orb',buoy.x,waterY+5.08,buoy.z,.77,.77,.77,'#ffd157',a.lantern)
  for(const x of [basin.left,basin.right])for(let z=basin.top+11;z<basin.bottom;z+=17){
    a.part('orb',x,waterY+.05,z,1.72,1.31,1.72,red)
    a.part('post',x,waterY+.83,z,.22,.78,.22,white)
    a.part('post',x,waterY+1.25,z,.38,.24,.38,'#ffd375',a.lantern)
  }
}

// Stations are measured along the keel. Each transverse section tapers
// below the waterline and narrows independently towards the bow.
function launch(a:Art,group:T.Group){
  const stations=[[-2,.017,.745],[-1.68,.52,.62],[-1.1,.81,.51],[-.4,.87,.49],[1.29,.82,.49],[1.65,.71,.53]]
  const profile=stations.map(([z,w,h])=>[
    [-w*.51,-.3,z],[-w,.21,z],[-w,h-.084,z],[-w,h,z],[w,h,z],[w,h-.084,z],[w,.21,z],[w*.51,-.3,z]
  ])
  const positions:number[]=[],colors:number[]=[]
  const quad=(v:number[],w:number[],x:number[],y:number[],tint:string)=>{
    const color=new T.Color(tint)
    for(const p of [v,w,x,x,y,v]){
      positions.push(...p)
      colors.push(color.r,color.g,color.b)
    }
  }
  for(let i=1;i<profile.length;i++){
    const prev=profile[i-1],next=profile[i]
    for(let j=0;j<8;j++){
      const k=(j+1)%8
      quad(prev[j],next[j],next[k],prev[k],[red,hull,white,'#dbac6b',white,hull,red,hull][j])
    }
  }
  for(const p of [profile[0],profile.at(-1)!])for(let i=0;i<3;i++)quad(p[i],p[i+1],p[6-i],p[7-i],i===0?red:hull)
  const skin=new T.BufferGeometry()
  skin.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  skin.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  skin.computeVertexNormals()
  const mesh=new T.Mesh(skin,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
  mesh.castShadow=mesh.receiveShadow=true
  group.add(mesh)

  const b=new Art(group,a.maps)
  b.box(0,.672,.28,1.37,.37,1.81,white)
  b.box(0,.877,.28,1.415,.091,1.84,red)
  b.box(0,1.139,.293,1.31,.474,1.555,'#356d7a',a.glass)
  b.box(0,1.395,.298,1.55,.124,1.785,white)
  b.box(0,1.466,.26,1.41,.052,1.63,hull)
  b.box(0,1.5,.165,1.246,.028,1.16,'#263d56')
  for(let i=-2;i<=2;i++){
    b.box(i*.218,1.52,.165,.012,.008,1.16,'#95b2bf')
    b.box(0,1.521,.165+i*.208,1.23,.007,.014,'#95b2bf')
  }
  for(const s of [-1,1]){
    for(const z of [-.473,.12,1.074])b.box(s*.646,1.146,z,.063,.51,.075,white)
    b.box(0,1.15,s<0?-.49:1.083,.06,.47,.05,white)
    b.box(s*.735,1.452,.62,.14,.082,.24,s>0?'#2ada8a':'#ff4a32',a.lantern)
    b.box(s*.65,.57,1.67,.22,.082,.055,red,a.lantern)
    b.rod([s*.741,.771,-.627],[s*.504,.84,-1.52],.036,white)
    b.rod([s*.504,.84,-1.52],[0,.94,-1.86],.036,white)
    for(const [x,z] of [[.741,-.627],[.504,-1.52]])b.rod([s*x,.48,z],[s*x,.83,z],.029,white)
    for(const z of [-.75,.78])b.part('orb',s*.836,.39,z,.18,.42,.22,black)
    b.box(s*.31,.344,1.76,.321,.644,.35,black)
    b.box(s*.31,.46,1.764,.324,.084,.36,brass)
  }
  b.part('post',0,1.86,.965,.061,.91,.061,white)
  b.part('post',0,2.17,.965,.34,.106,.34,white)
  b.part('post',0,2.299,.965,.19,.18,.19,'#ffc14d',a.lantern)
  b.label(0,.69,1.191,1.14,.25,'月 轮  01',0,true)
  b.flush()
}

// Lay foam on past hull positions. The wake follows real turns, persists
// briefly after braking and freezes exactly where the photo was framed.
function foam(scene:T.Scene){
  const count=64,stride=6
  const geom=new T.BufferGeometry()
  function attribute(size:number){
    return new T.BufferAttribute(new Float32Array(count*stride*size),size).setUsage(T.DynamicDrawUsage)
  }
  const pos=attribute(3),uv=attribute(2),color=attribute(4)
  const index:number[]=[]
  for(let i=1;i<count;i++)for(const k of [0,2,4]){
    const u=(i-1)*stride+k
    index.push(u,u+1,u+stride,u+1,u+stride+1,u+stride)
  }
  geom.setIndex(index);geom.setAttribute('position',pos)
  geom.setAttribute('uv',uv);geom.setAttribute('color',color)
  // A repeatable strip of small bright crests, broken bubbles and spray.
  // The middle strip reuses the pattern at a different length and offset.
  const map=painted(128,512,ctx=>{
    const rand=random(631)
    for(let n=0;n<190;n++){
      const mid=64+42*(rand()+rand()-1),start=rand()*512,span=5+rand()*26
      for(let i=0;i<35;i++){
        const d=rand()-.5,x=mid+d*span+(rand()-.5)*20,y=start+d*d*27+(rand()-.5)*23
        const r=.35+rand()**3*3.1,fade=Math.max(0,1-((x-64)/58)**2)
        ctx.fillStyle='rgba(236,255,250,'+((.17+rand()*.82)*fade)+')'
        for(const v of [y,y-512,y+512]){
          if(v< -5||v>517)continue
          ctx.beginPath();ctx.ellipse(x,v,r,r*.78,d,0,pi*2);ctx.fill()
        }
      }
    }
  })
  map.wrapT=T.RepeatWrapping
  const ribbons=new T.Mesh(geom,new T.MeshBasicMaterial({
    map,vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true
  }))
  ribbons.frustumCulled=false
  scene.add(ribbons)
  const history:{x:number,z:number,yaw:number,speed:number,t:number,metres:number}[]=[]
  return (v?:Voyage)=>{
    if(!v||v.elapsed<(history[0]?.t??0))history.length=0
    if(v&&v.elapsed-(history[0]?.t??-1)>=.039){
      history.unshift({x:v.x,z:v.z,yaw:v.yaw,speed:v.speed,t:v.elapsed,metres:v.metres})
      if(history.length>count)history.pop()
    }
    ribbons.visible=history.length>1&&history.some(p=>Math.abs(p.speed)>.15)
    if(!v||!ribbons.visible)return
    history.forEach(({x,z,yaw,speed,t,metres},i)=>{
      const age=clamp((v.elapsed-t)/2.45,0,1),s=Math.sin(yaw),c=Math.cos(yaw)
      const force=clamp(Math.abs(speed)/10,0,1)
      const edge=.64+age*force*6.4+.071*Math.sin(metres*2.56)
      const spread=.36+Math.sqrt(age)*1.28
      const alpha=force*(1-age)**1.48
      for(let k=0;k<stride;k++){
        const wash=k>=4,u=k%2,j=i*stride+k
        const d=wash?(u*2-1)*(.76+age*1.83):(k<2?-1:1)*(edge+(u*2-1)*spread)
        const back=(wash?1.65:-.93)*(speed>=0?1:-1)
        pos.setXYZ(j,x-s*back+c*d,waterY+.028,z+c*back+s*d)
        uv.setXY(j,u,wash?metres/5.3+.43:metres/8+(k<2?.173:0))
        color.setXYZW(j,1,1,1,wash?alpha*.71*(1-age):alpha*.94)
      }
    })
    geom.setDrawRange(0,(history.length-1)*18)
    pos.needsUpdate=uv.needsUpdate=color.needsUpdate=true
  }
}

export function modelBoat(scene:T.Scene,a:Art){
  const boat=new T.Group()
  launch(a,boat)
  const wake=foam(scene)
  const marker=new T.Group()
  const gold=new T.MeshBasicMaterial({color:'#ffcd50',transparent:true,opacity:.85,side:T.DoubleSide})
  const ring=new T.Mesh(new T.RingGeometry(.924,1,64),gold)
  ring.rotation.x=-pi/2
  const arrow=new T.Mesh(new T.ConeGeometry(1,1.35,4),gold)
  arrow.rotation.x=pi
  marker.add(ring,arrow)
  scene.add(boat,marker)
  return (v:Voyage|undefined,camera:T.PerspectiveCamera,clean:boolean)=>{
    boat.visible=!!v
    marker.visible=!!v&&!clean&&!v.paused
    wake(v)
    if(!v)return
    const {x,z,yaw,speed,turn,elapsed:t}=v
    const s=Math.sin(yaw+v.pan),c=Math.cos(yaw+v.pan)
    boat.position.set(x,waterY+.039*Math.sin(t*2.51),z)
    boat.rotation.set(.017*Math.cos(t*2.41)+speed*.002,-yaw,.021*Math.sin(t*1.89)-turn*speed*.008,'YXZ')
    const goal=v.goal
    marker.position.set(goal.x,waterY+.08,goal.z)
    ring.scale.setScalar(v.stage===0?8:v.stage===1?5:v.goal===berth?4:7)
    arrow.position.y=3.24+.16*Math.sin(t*3.6)
    arrow.rotation.y=t*.8
    const bow=v.bow&&!v.paused
    camera.fov=bow?72:camera.aspect<.93?73:57
    // Keep the chase camera below the rail deck. Pull it in before the
    // line of sight cuts through a pier, ferry, water gauge or landing.
    let back=bow?-.54:0
    if(!bow)for(let d=.25;d<=(camera.aspect<.93?9.75:10.5);d+=.25){
      if(obstruction(x-s*d,z+c*d,v.traffic,.34))break
      back=d
    }
    const front=!v.paused&&back<3.7
    const high=v.paused?Math.max(4.1-back*.6,5.04+v.lift):front?1.76:2.46+back*.24
    if(front)back=-.54
    if(v.paused)back=Math.max(.2,back)
    const ahead=v.paused?0:front?9:Math.min(5.7,back*.61)
    camera.position.set(x-s*back,waterY+high,z+c*back)
    camera.lookAt(x+s*ahead,waterY+(front?.4:.89),z-c*ahead)
  }
}
