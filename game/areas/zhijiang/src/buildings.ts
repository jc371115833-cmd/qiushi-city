import * as T from 'three'
import {Art,painted,pi} from './art'
import {buildings,clock,gates,ground,lawnFigures,random,sentinels,serviceFloors,type Building} from './campus'
import {furniture} from './game'
import {diningFront,services} from './amenities'

import {cream,sand,wood,slate,facade,roof} from './facade'
import {gymFront,serviceEntrance,teachingCourt} from './fronts'
import {cottage} from './cottages'
import {earlyHall} from './early-halls'

const rand=random(965)
const tilt=(x:number,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,0,z))

function clockFace(){
  return painted(512,512,c=>{
    c.translate(256,256)
    const g=c.createRadialGradient(-60,-60,0,0,0,246)
    g.addColorStop(0,'#f3eacd');g.addColorStop(.83,'#a7c6c8');g.addColorStop(1,'#54727b')
    c.fillStyle=g;c.beginPath();c.arc(0,0,254,0,2*pi);c.fill()
    c.fillStyle=c.strokeStyle='#242c35'
    for(const r of [246,226,171,158,112]){
      c.lineWidth=r===246?16:r===158?6:3
      c.beginPath();c.arc(0,0,r,0,2*pi);c.stroke()
    }
    c.textAlign='center';c.textBaseline='middle';c.font='bold 42px Georgia,serif'
    const numbers=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
    for(let i=0;i<60;i++){
      c.fillRect(-2,-239,4,i%5===0?14:8)
      if(i%5===0)c.fillText(numbers[i/5],0,-197)
      c.rotate(pi/30)
    }
    c.beginPath();c.arc(0,0,16,0,2*pi);c.fill()
  })
}

function hands(a:Art,x:number,y:number,z:number,angle:number){
  const frame=new T.Group()
  frame.position.set(x,y,z);frame.rotation.y=angle
  const metal=new T.MeshLambertMaterial({color:'#181f22'})
  function hand(length:number,width:number,layer:number){
    const shape=new T.Shape()
    shape.moveTo(-width,-.23);shape.lineTo(-width,length-.15)
    shape.lineTo(-.085,length-.18);shape.lineTo(0,length)
    shape.lineTo(.085,length-.18);shape.lineTo(width,length-.15);shape.lineTo(width,-.23)
    const mesh=new T.Mesh(new T.ShapeGeometry(shape),metal)
    mesh.position.z=layer;frame.add(mesh)
    return mesh
  }
  const hour=hand(.88,.045,.02),minute=hand(1.12,.031,.04)
  a.scene.add(frame)
  return (mins:number)=>{
    hour.rotation.z=-mins*pi/360
    minute.rotation.z=-mins*pi/30
  }
}

function tower(a:Art){
  const {x,z}=clock,y=ground(x,z)
  const wall=(u:number,v:number,p:number,w:number,h:number,d:number,tint='#fff4ec')=>
    a.box(x+u,y+v,z+p,w,h,d,tint,a.brick)
  for(const s of [-1,1]){
    wall(s*5.55,8.5,0,5.1,17,12)
    wall(s*17.8,2.8,0,19.4,5.6,10)
    a.box(x+s*17.8,y+.43,z,19.4,.86,10.2,sand,a.stone)
    a.box(x+s*17.8,y+5.65,z,19.6,.22,10.4,'#6b4a3d')
    for(let j=0;j<6;j++)wall(s*(8.3+j*3.8),3,0,.44,6,10.6)
  }
  wall(0,11.05,0,6,11.9,12)
  // The opening is real on both sides. Span the gap above a shallow arch.
  for(let i=0;i<40;i++){
    const u=(i+.5)/40*6-3,lower=3.32+1.7*Math.sqrt(1-(u/3)**2)
    wall(u,(lower+5.11)/2,0,.151,5.11-lower,12)
  }
  for(const s of [1,-1]){
    const angle=s>0?0:pi
    const f=facade(a,x,y,z+s*6,angle)
    for(const u of [-7.8,-2.85,2.85,7.8]){
      f.box(u,8.7,.12,.56,17.4,.54,'#ffe2cd',a.brick)
      f.box(u,16,.18,.85,2.1,.72,'#f6d0b8',a.brick)
      f.box(u,.49,.22,.86,.98,.7,sand,a.stone)
    }
    for(const t of [-1,1]){
      f.box(t*5.55,.42,.1,5.1,.85,.4,sand,a.stone)
      for(const [v,h] of [[2.66,2.5],[7.92,2.72],[13.2,3.5]])f.window(t*5.35,v,1.72,h,true)
    }
    f.window(0,7.92,1.62,2.72,true)
    f.box(0,13,.11,1.49,3.97,.31,'#ae917c')
    a.label(x,y+13,z+6.28*s,1.26,3.68,s<0?'经济学馆':'同怀堂',angle)
    for(let i=0;i<20;i++){
      const t=(i+.5)*pi/20
      a.box(x+3.13*Math.cos(t),y+3.32+1.84*Math.sin(t),z+s*6.15,
        .36,.55,.43,i===9||i===10?'#edd3aa':'#8c4830',a.stone,tilt(0,Math.atan2(3.13*Math.sin(t),1.84*Math.cos(t))))
    }
    for(const side of [-1,1])for(let j=0;j<5;j++)
      facade(a,x,y,z+5*s,angle).window(side*(10.1+j*3.82),2.75,1.55,2.55,true)
    const end=facade(a,x+s*8.1,y,z,s*pi/2)
    for(const u of [-3.5,0,3.5])for(const v of [8,13])end.window(u,v,1.5,2.6,true)
    a.box(x+s*2.96,y+1.67,z,.12,3.34,12.2,wood)
  }
  wall(0,17.45,0,6.2,1.5,6.5)
  wall(0,20.1,0,5.2,4.6,5.2)
  wall(0,23.8,0,3.05,2.8,3.05)
  for(const [v,w] of [[17.92,6.15],[18.35,5.6],[21.96,5.54],[22.31,5.45],[25.24,3.45]]){
    a.box(x,y+v,z,w,.18,w,'#633a2e')
  }
  const dial=clockFace()
  const faces:ReturnType<typeof hands>[]=[]
  for(let j=0;j<4;j++){
    const angle=j*pi/2,s=Math.sin(angle),c=Math.cos(angle)
    for(const [radius,offset,tint] of [[1.72,2.61,'#773c28'],[1.57,2.73,'#d6bb90'],[1.46,2.81,'#3f2e24']] as const){
      const rim=new T.Mesh(new T.CylinderGeometry(radius,radius,.18,48),new T.MeshLambertMaterial({color:tint}))
      rim.position.set(x+s*offset,y+20.14,z+c*offset)
      rim.rotation.set(pi/2,angle,0,'YXZ')
      a.scene.add(rim)
    }
    const m=a.panel(x+s*2.915,y+20.14,z+c*2.915,2.87,2.87,dial,angle)
    m.emissiveMap=dial;m.emissive.setScalar(.24)
    faces.push(hands(a,x+s*2.915,y+20.14,z+c*2.915,angle))
    const cap=facade(a,x+s*1.54,y,z+c*1.54,angle)
    cap.box(0,23.8,0,.82,1.8,.11,'#251c17')
    for(let k=0;k<9;k++)cap.box(0,23.08+.17*k,.08,.78,.06,.09,'#776251')
  }
  for(const s of [-1,1])for(const t of [-1,1]){
    a.rod([x+s*2.3,y+22,z+t*2.3],[x+s*2.3,y+24.7,z+t*2.3],.07,'#433733')
  }
  a.rod([x,y+25,z],[x,y+28,z],.065,'#342f2e')
  // Creepers at the brick piers and small beds flank the path. The centre
  // remains open for the view from the lawn through the vaulted gateway.
  for(const s of [-1,1]){
    for(const u of [7.8,12.1,19.7,23.5]){
      const h=u===7.8?6.9:4.8
      for(let j=0;j<150;j++){
        const v=rand()*h,w=(1-v/h)*1.46+.12
        a.part('rock',x+s*u+Math.sin(v*1.6)*.24+(rand()-.5)*w,y+v,z-(u===7.8?6.52:5.4),
          .17+rand()*.32,.18+rand()*.24,.19,['#365933','#608335','#75913a','#96a43c'][j%4])
      }
    }
    for(let j=0;j<58;j++){
      const u=x+s*(4.2+j*.39)
      a.part('rock',u,y+.46,z-6.85-rand()*.58,1.35,.74+rand()*.77,1.45,
        ['#345520','#476a37','#687a2b'][j%3])
      for(let k=0;k<6;k++){
        const p=rand()*1.1
        a.part('orb',u+rand()*.38,y+.44+rand()*.39,z-7.7-p,.18,.17,.16,
          ['#db3e20','#ffa625','#fe7561','#fff3bd'][j%4])
      }
    }
  }
  return (mins:number)=>{for(const rotate of faces)rotate(mins)}
}

function pediment(a:Art,x:number,y:number,z:number,w:number,rise:number,depth:number,color:string){
  const triangle=new T.Shape()
  triangle.moveTo(-w/2,0);triangle.lineTo(0,rise);triangle.lineTo(w/2,0)
  const mesh=new T.Mesh(new T.ExtrudeGeometry(triangle,{depth,bevelEnabled:false}),
    new T.MeshLambertMaterial({color}))
  mesh.position.set(x,y,z);mesh.receiveShadow=mesh.castShadow=true
  a.scene.add(mesh)
}

function auditorium(a:Art,b:Building,y:number){
  const {x,z}=b
  const wall='#a39480'
  a.box(x+13,y+7.1,z+8,8,14.2,9,wall,a.stone)
  a.box(x+13,y+14.28,z+8,8.7,.45,9.7,slate)
  a.box(x+13,y+14.64,z+8,7.6,.38,8.6,slate)
  roof(a,{...b,x:x+13,z:z+8,w:8.1,d:9},y+14.71,1.52,slate)
  for(const s of [-1,1]){
    a.box(x+s*4.65,y+10.65,z,11.35,.48,31,slate,undefined,tilt(0,-s*.54))
    a.box(x+13+s*3.84,y+7.1,z+12.42,.64,14.3,.75,'#837362',a.stone)
    for(const side of [-1,1]){
      const f=facade(a,x+13,y,z+8+4.5*side,side>0?0:pi)
      f.window(s*1.33,10.35,1.2,3.78,true,slate)
    }
  }
  pediment(a,x,y+8,z-b.d/2,18,5.4,b.d,wall)
  const map=painted(512,512,c=>{
    c.beginPath();c.moveTo(6,510);c.lineTo(6,304)
    c.ellipse(256,304,250,297,0,pi,2*pi)
    c.lineTo(506,510);c.closePath();c.clip()
    c.fillStyle='#345260';c.fillRect(0,0,512,512)
    c.fillStyle='#43352e'
    for(let i=0;i<=6;i++)c.fillRect(i*84,0,9,512)
    for(let j=0;j<6;j++)c.fillRect(0,79+j*84,512,8)
    c.fillStyle='#c0ab8c'
    for(let j=0;j<=3;j++)c.fillRect(j*166,0,15,512)
    c.fillRect(0,498,512,14)
  })
  a.panel(x,y+8.45,z+14.82,4.6,4.8,map)
  const front=facade(a,x,y,z+14.5,0)
  front.arch(0,3.88,2.44,1.85,'#9b8966',.45)
  front.arch(0,7.96,2.37,2.87,'#af987c',.27)
  for(const s of [-1,1]){
    front.box(s*2.4,1.93,.3,.48,3.93,.68,'#9d8b72')
    front.box(s*2.37,6.94,.28,.28,2.12,.38,'#af987c')
    front.box(s*8.6,4,.37,.93,8,.95,'#9b886d')
    front.box(s*8.6,1.05,.52,1.29,2.1,1.32,'#a79576')
    const tower=facade(a,x+13,y,z+12.5,0)
    tower.arch(s*1.33,12.25,.74,.66,'#c4b293')
    tower.box(0,7.73,.17,8,.32,.44,'#a9987e')
  }
}

function inside(a:Art,b:Building,y:number,h:number){
  const {x,z,w,d}=b
  const chapel=b.room==='chapel',library=b.room==='library',dining=b.room==='dining'
  a.box(x,y+.06,z,w,.12,d,dining?'#d4d9ca':chapel?'#875134':'#a87149')
  a.box(x,y+h-.1,z,w,.18,d,chapel?'#9c6444':'#d5c9b5')
  for(const s of [-1,1]){
    for(const v of [.54,1])a.box(x+s*(w/2-.38),y+v,z,.19,v===1?.11:.88,d-.6,wood)
    a.box(x,y+.57,z+s*(d/2-.38),w-.6,.9,.14,wood)
  }
  const f=facade(a,x,y,z-d/2+.34,0)
  if(library){
    a.label(x,y+3.12,z-d/2+.912,4.28,.59,'光华法学院图书馆 · 中文馆',0,true)
    for(let i=1;i<6;i++){
      const u=w*(i-3)/6
      f.box(u,1.55,.24,5,3,.6,wood)
      f.box(u,3.1,.31,5.25,.18,.86,'#926046')
      f.box(u,.22,.28,5.25,.24,.9,'#75422a')
      for(let row=0;row<5;row++){
        f.box(u,.29+row*.55,.55,4.92,.047,.5,'#a66e4d')
        for(let j=0;j<30;j++){
          const p=u-2.31+.159*j,v=.32+row*.55,l=.32+rand()*.17
          f.box(p,v+l/2,.63,.146,l,.24,['#285065','#8e4336','#bd985d','#49634c'][Math.floor(rand()*4)])
          if(j%3)f.box(p,v+.083,.755,.13,.028,.014,'#e3bf6b')
        }
      }
      a.label(x+u,y+3.38,z-d/2+1,1.88,.42,['文史','法学','地方志','建筑','期刊'][i-1],0,true)
    }
  }else if(dining){
    for(const [i,text] of ['面食','风味小炒','家常菜','点心','汤粥'].entries()){
      const u=(i-2)*5.3
      f.box(u,1.4,.46,5.3,2.7,.48,'#467368')
      f.box(u,2,.78,4.68,1.56,.14,'#253b3a')
      f.box(u,.66,1.08,5.27,1.12,1.15,'#71a38d')
      f.box(u,1.21,1.12,5.32,.15,1.2,'#e5e4d0')
      f.box(u,3.1,.56,5.28,.91,1.09,'#e8c889')
      a.label(x+u,y+3.1,z-d/2+1.46,3.22,.71,'0'+(i+1)+'   '+text,0,true)
      for(let j=-2;j<=2;j++){
        f.box(u+j*.82,1.32,1.25,.77,.1,.51,'#adb6a7')
        f.box(u+j*.82,1.385,1.25,.68,.06,.44,['#eaad42','#91ae56','#b75835'][Math.abs(i+j)%3])
      }
      f.box(u,2.58,1.2,4.09,.09,.37,'#ffdeac',a.lantern)
    }
  }else if(chapel){
    f.box(0,.28,.95,14,.31,2.23,'#85563e')
    f.box(0,.9,1.2,1.24,1.04,.73,'#81432c')
    f.box(0,1.49,1.2,1.43,.16,.85,'#b8784b')
    for(const s of [-1,1])for(let i=0;i<9;i++){
      f.box(s*(4+i*.47),3.81,.53+Math.cos(i*2.3)*.12,.53,7,.43,i%2?'#76281f':'#913124')
    }
    f.box(0,6.94,.61,15.5,.45,.51,wood)
    a.label(x,y+5.73,z-d/2+1.04,4.5,1.21,'都克堂',0,true)
  }else{
    f.box(0,2.21,.25,19,2.61,.25,'#254841')
    for(const u of [-9.5,-3.2,3.2,9.5])f.box(u,2.21,.43,.12,2.72,.14,'#96693a')
    for(const v of [.85,3.55])f.box(0,v,.49,19.12,.13,.37,'#a77948')
    for(let i=0;i<6;i++)f.box(-4+i*.32,.96,.57,.19,.059,.065,i%2?'#f8e79f':'#ffffff')
    a.label(x,y+2.32,z-d/2+.76,5.4,1.21,'求是创新',0,true)
    f.box(0,.69,1.15,2.44,1.1,.8,'#75432b')
    f.box(0,1.25,1.15,2.67,.14,1,'#c58e56')
    for(let i=0;i<4;i++)f.box(.53,1.35+.073*i,1.21,.56,.071,.47,i%2?'#a5452a':'#dab466')
  }
  const back=facade(a,x,y,z+d/2-.34,pi)
  back.box(0,1.75,.07,3.5,3.53,.23,wood)
  for(const s of [-1,1]){
    back.box(s*.81,1.91,.21,1.4,2.44,.08,'#274045',a.glass)
    back.box(s*.16,1.3,.29,.09,.57,.11,'#dcad58')
  }
  for(const t of furniture(b)){
    if(chapel){
      a.box(t.x,y+.61,t.z,t.w,.14,.65,'#9a5331')
      a.box(t.x,y+.96,t.z+.29,t.w,.84,.13,wood)
      a.box(t.x,y+1.38,t.z+.29,t.w,.07,.18,'#aa6b3e')
    }else{
      const tone=dining?'#508877':'#8b4c30'
      a.box(t.x,y+.92,t.z,t.w,.12,1.26,dining?'#fff2d0':'#b57445')
      for(const s of [-1,1]){
        const u=t.x+s*.72
        a.box(u,y+.54,t.z+.74,.82,.106,.48,tone)
        a.box(u,y+.87,t.z+.94,.82,.39,.093,tone)
        for(const tSide of [-1,1]){
          a.box(u+tSide*.33,y+.58,t.z+.94,.064,.91,.068,wood)
          a.box(u+tSide*.33,y+.32,t.z+.53,.063,.42,.065,wood)
        }
        if(dining){
          a.box(u,y+1,t.z,.74,.044,.44,'#abafa0')
          a.part('post',u-.16,y+1.06,t.z,.26,.09,.26,'#fcf4dc')
          a.part('orb',u-.16,y+1.13,t.z,.23,.14,.23,'#fffaed')
          a.part('post',u+.15,y+1.06,t.z,.26,.078,.26,rand()<.5?'#a9b844':'#d79348')
          for(const p of [.145,.18])a.box(u,y+1.062,t.z+p,.54,.019,.019,wood)
        }else if(rand()<.52){
          a.box(u,y+1.01,t.z,.48,.077,.33,rand()>.5?'#32565c':'#933a29')
          a.box(u,y+1.056,t.z,.24,.02,.072,'#ead4aa')
        }else{
          for(const p of [-1,1])a.box(u+.155*p,y+1.017,t.z,.3,.06,.34,'#fff1d2',undefined,tilt(0,-p*.13))
        }
      }
      if(library){
        a.part('post',t.x,y+1.01,t.z-.22,.28,.06,.28,'#996927')
        a.part('post',t.x,y+1.3,t.z-.22,.051,.53,.051,'#cd9c48')
        a.part('orb',t.x,y+1.55,t.z-.16,.56,.25,.33,'#186955')
        a.box(t.x,y+1.47,t.z-.15,.43,.056,.24,'#ffda78',a.lantern)
      }
    }
    for(const s of [-1,1])a.box(t.x+s*(t.w/2-.22),y+(chapel?.35:.5),t.z,.15,chapel?.44:.77,.58,wood)
    if(chapel&&t.x>b.x){
      a.box(x,y+6.3,t.z,w,.33,.32,wood)
      for(const s of [-1,1]){
        a.rod([x+s*8.7,y+4.3,t.z],[x+s*5.54,y+6.32,t.z],.27,wood)
        a.box(x+s*3,y+5.86,t.z,.07,.86,.08,wood)
        a.part('orb',x+s*3,y+5.33,t.z,.67,.76,.67,'#fff1ad',a.lantern)
      }
    }else if(!chapel){
      a.box(t.x,y+h-.46,t.z,.061,.59,.064,'#a28059')
      a.box(t.x,y+h-.67,t.z,2.45,.14,.61,'#775a42')
      a.box(t.x,y+h-.77,t.z,2.3,.12,.57,'#fff7dd',a.lantern)
    }
  }
}

function stoneFigures(a:Art){
  const light='#d1cdbe',shade='#969484'
  for(const {x,z,w,d,side} of sentinels){
    const y=ground(x,z)
    const carve=(u:number,h:number,v:number,b:number,t:number,r:number,tone=light)=>{
      a.part('orb',x+u*side,y+h,z+v,b,t,r,tone,a.stone)
    }
    for(const end of [0,.51])a.box(x,y+.067+end,z,w,.143,d,light,a.stone)
    a.box(x,y+.317,z,w-.14,.39,d-.14,'#b6b3a5',a.stone)
    a.box(x,y+.33,z+.633,.59,.237,.045,shade,a.stone)
    carve(0,1.02,-.17,.76,.91,.85)
    carve(0,1.31,.04,.79,.9,.71)
    carve(0,1.66,.17,.765,.73,.66)
    carve(0,1.5,.45,.48,.21,.24,shade)
    carve(0,1.605,.445,.53,.211,.248)
    carve(0,1.65,.55,.223,.125,.114,shade)
    for(const s of [-1,1]){
      carve(s*.256,1.866,.282,.214,.243,.144)
      carve(s*.255,.86,-.257,.4,.47,.491,'#bab7ab')
      carve(s*.21,1.071,.259,.23,.816,.238)
      carve(s*.205,.73,.35,.294,.21,.435)
      carve(s*.135,1.757,.431,.094,.078,.079,'#605f54')
      carve(s*.167,1.819,.43,.219,.084,.105)
      for(let toe=-1;toe<=1;toe++)carve(.21*s+toe*.081,.703,.522,.083,.129,.123)
    }
    for(let j=0;j<17;j++){
      const theta=j*pi*2/17,u=Math.cos(theta),v=Math.sin(theta)
      carve(.41*u,1.64+.406*v,.022,.231,.223,.247,'#aaa799')
      carve(.41*u,1.64+.406*v,.096,.183,.173,.22)
    }
    carve(-.267,.78,.504,.31,.306,.298,shade)
  }
  for(const {x,z,w,d,side} of lawnFigures){
    const y=ground(x,z)
    a.box(x,y+.074,z,w,.172,d,'#87836d',a.stone)
    a.part('rock',x,y+.445,z,.844,.69,1.703,'#938d73',a.stone)
    a.part('orb',x-.061*side,y+.794,z+.474,.66,.73,.75,'#a6a08a',a.stone)
    a.part('rock',x-.069*side,y+.703,z+.748,.44,.313,.43,'#8c816d',a.stone)
    for(const s of [-1,1]){
      a.part('rock',x+s*.209,y+.971,z+.4,.182,.259,.203,'#817f6b',a.stone)
      a.part('orb',x+s*.24,y+.279,z+.461,.31,.233,.699,'#aaa18c',a.stone)
    }
  }
}

function hall(a:Art,b:Building){
  const {x,z,w,d,levels,room}=b,y=ground(x,z)
  if(earlyHall(a,b,y)||cottage(a,b,y))return
  if(b.name==='曾宪梓教学楼')return teachingCourt(a,b,y)
  const gym=b.name==='健身房'
  const chapel=room==='chapel',library=room==='library',main=room==='main'
  const floor=chapel?8:library?5.9:4.1,h=levels*floor
  const isVilla=['上红房','下红房'].includes(b.name)
  const wall=chapel?a.stone:a.brick
  const tint=chapel?'#f1ebd8':room?'#fff5e9':isVilla?'#e4a398':'#f9dace'
  const service=room&&serviceFloors[room],dining=room==='dining'
  if(service){
    for(const side of [-1,1]){
      a.box(x+side*(w/2-.1),y-2.06,z,.25,4.12,d,'#c4baa7',a.stone)
      a.box(x,y-2.06,z+side*(d/2-.1),w,4.12,.25,'#c4baa7',a.stone)
    }
  }else a.box(x,y-2.06,z,w+.12,4.12,d+.12,'#c4baa7',a.stone)
  if(room){
    for(const s of [-1,1])a.box(x+s*(w/2-.16),y+h/2,z,.32,h,d,tint,wall)
    for(const s of [-1,1])a.box(x,y+h/2,z+s*(d/2-.16),w,h,.32,tint,wall)
    if(service)services(a,b,y)
    else inside(a,b,y,floor)
    a.box(x,y+floor,z,w,.15,d,sand)
  }else a.box(x,y+h/2,z,w,h,d,tint,wall)

  for(let side=0;side<4;side++){
    if((dining||gym)&&side===0)continue
    const angle=side*pi/2
    const span=side%2?d:w,depth=side%2?w:d
    const f=facade(a,x+Math.sin(angle)*depth/2,y,z+Math.cos(angle)*depth/2,angle)
    const count=Math.max(3,Math.round(span/(library?6:3.8))|1)
    f.box(0,.32,.1,span,.62,.26,'#ab9e89',a.stone)
    f.box(0,h-.28,.11,span,.29,.39,chapel?slate:sand)
    for(let row=0;row<levels;row++){
      if(row>0)f.box(0,row*floor,.1,span,.19,.28,'#c3987d',a.stone)
      for(let j=0;j<count;j++){
        if(service&&side===0&&row===0)continue
        const u=(j-(count-1)/2)*span/count
        if(side===0&&Math.abs(u)<1&&(row===0||chapel||main||library))continue
        const wide=library&&row===1
        f.window(u,floor*(row+.52),wide?4.25:chapel?1.62:1.85,wide?4.45:chapel?4:2.36,!!room,chapel?slate:wood)
        if(main&&side===0&&row===2)f.arch(u,11.62,1.09,.49,'#bc7851',.18)
        if(chapel)f.arch(u,6.18,.92,.78,'#bea17e',.21)
        if(levels>3&&side===0){
          f.box(u,row*floor+.89,.5,2.63,.18,1.33,'#c0b7a4')
          f.box(u,row*floor+1.9,1.04,2.63,.1,.12,slate)
          for(let i=-3;i<=3;i++)f.box(u+i*.41,row*floor+1.37,1.04,.055,1,.08,slate)
        }
        if(room&&!service&&row===0&&side!==0){
          const back=facade(a,x+Math.sin(angle)*(depth/2-.33),y,z+Math.cos(angle)*(depth/2-.33),angle+pi)
          back.window(-u,floor*.52,1.82,chapel?4:2.45,true,sand)
        }
      }
    }
    if(room)for(let j=0;j<=count;j++){
      const u=span*(j/count-.5)
      f.box(u,h/2,.12,.43,h,.35,tint,wall)
    }
  }
  const front=z+d/2
  const f=facade(a,x,y,front,0)
  if(dining)diningFront(a,b,y)
  else if(service)serviceEntrance(a,b,y)
  else if(gym)gymFront(a,b,y)
  else{
    f.box(0,1.7,.23,3.5,3.45,.4,wood)
    for(const s of [-1,1]){
      f.box(s*.81,1.96,.44,1.41,2.22,.08,'#32494b',a.lit)
      f.box(s*.16,1.29,.5,.08,.45,.1,'#b99558')
      f.box(s*1.95,1.87,.28,.37,3.74,.6,sand,a.stone)
    }
  }
  if(room&&!service)a.label(x,y+2.33,front-.65,2.38,.64,'出口',pi,true)
  if(chapel)auditorium(a,b,y)
  else if(library){
    f.window(0,8.15,5.86,4.53,true)
    // Stepped fret around the doorway and below the balcony rail.
    const fret=(u:number,v:number,count:number,vertical=false)=>{
      for(let i=0;i<count;i++){
        const unit=.184
        for(const [p,q,w,h] of [[0,0,.176,.023],[.078,-.072,.022,.16],[0,-.14,.176,.023],[-.078,-.099,.022,.1],[.003,-.065,.119,.023]]){
          f.box(u+(vertical?-q:p+i*unit),v+(vertical?p+i*unit:q),.96,vertical?h:w,vertical?w:h,.043,'#6b553c')
        }
      }
    }
    f.box(0,3.847,.87,3.943,.342,.153,sand,a.stone)
    fret(-1.84,3.922,21)
    for(const s of [-1,1])fret(s*1.887-.073,.226,19,true)
    f.arch(0,10.52,3.05,1.74,sand,.31)
    for(const s of [-1,1]){
      f.box(s*3.27,7.4,.23,.34,6.61,.49,sand)
      f.box(s*2.02,2.53,.54,.73,5.06,.64,sand)
      f.box(s*2.02,2.53,.88,.41,4.19,.04,'#e0dcd0')
      f.box(s*1.7,8.12,.37,.08,4.6,.13,wood)
    }
    for(let i=-22;i<=22;i++)f.box(i*.84,h-.55,.23,.36,.33,.48,sand)
    f.box(0,5.73,1,8,.38,2.4,sand,a.stone)
    f.box(0,6.9,2.07,7.95,.1,.13,wood)
    for(let i=-16;i<=16;i++){
      f.box(i*.24,6.33,2.07,.046,1.12,.046,wood)
      f.box(i*.24+.054,6.781,2.07,.117,.03,.047,wood)
      f.box(i*.24+.107,6.721,2.07,.025,.127,.047,wood)
    }
    for(const s of [-1,1]){
      f.box(s*3.91,6.35,1.12,.08,.98,.095,wood)
      f.box(s*3.91,6.89,1.19,.081,.09,1.851,wood)
      for(let j=1;j<=7;j++)f.box(s*3.91,6.33,.21+j*.222,.05,1.14,.054,wood)
      for(let j=0;j<3;j++)f.box(s*3.09,5.45-j*.188,.62, .5-j*.053,.208,1.027-j*.16,cream,a.stone)
    }
    f.box(0,h+.24,.1,12,.48,.89,sand)
    pediment(a,x,y+h+.27,front-.45,12,2.17,.63,'#ad6548')
    // The stepped entry gable projects in front of the library's hip roof.
    roof(a,{...b,w:w-1.04,d:d-1.34},y+h,3.48,'#843f30')
    for(const s of [-1,1]){
      a.box(x+3*s,y+h+1.34,front,6.64,.51,.85,sand,a.stone,tilt(0,-s*.35))
      a.part('orb',x+5.7*s,y+2.25,front+1,.72,.72,.72,cream,a.lantern)
      a.box(x+5.7*s,y+1,front+1,.64,2,.64,sand,a.stone)
    }
  }else roof(a,b,y+h,isVilla?4.5:2.85,room?'#8c3d2a':isVilla?'#554139':'#843b2b')
  if(main){
    a.box(x,y+4.62,z+9.16,14,.62,4.88,cream)
    for(const u of [-5.5,-2,2,5.5]){
      a.part('post',x+u,y+2.22,42,.71,4.4,.71,'#fff7df')
      for(const v of [.29,4.1])a.box(x+u,y+v,42,1.03,.43,1.03,cream)
      for(const v of [.62,3.81,4.2])a.part('post',x+u,y+v,42,.96,.13,.96,sand)
      for(const side of [-1,1]){
        const center=x+u+side*.393
        a.part('post',center,y+4.052,42.428,.337,.216,.337,cream,a.stone,tilt(pi/2))
        // Ionic spiral in relief under the abacus.
        for(let j=0;j<23;j++){
          const edge=(k:number)=>{
            const r=.149-.0053*k,t=k*.398
            return [center+side*r*Math.cos(t),y+4.052+r*Math.sin(t),42.546]
          }
          a.rod(edge(j),edge(j+1),.024,'#857c68')
        }
      }
    }
    a.box(x,y+5.98,43.1,14,.22,.53,cream)
    for(let i=-16;i<=16;i++){
      a.part('post',x+i*.42,y+5.42,43.1,i%4?.14:.35,1,i%4?.14:.35,cream)
      a.part('orb',x+i*.42,y+5.32,43.1,.24,.53,.24,cream)
    }
    f.window(0,7.73,5.12,4.97,true)
    f.arch(0,10.24,2.92,1.57,'#d49d73',.27)
    for(const s of [-1,1]){
      f.box(s*2.92,7.42,.19,.28,5.8,.48,sand)
      f.box(s*.81,7.8,.31,.17,5.17,.16,wood)
      f.box(s*6.39,6.18,.22,.72,12.51,.58,cream)
    }
    a.panel(x,y+4.61,z+11.62,9.1,.56,painted(1024,64,c=>{
      c.font='bold 56px Georgia,serif';c.textAlign='center';c.fillStyle='#423d36'
      c.fillText('S E V E R A N C E    H A L L',512,52)
    }))
    a.label(x,y+3.88,front+.61,2.4,.58,'慎思堂',0,true)
  }else if(!dining&&!service&&!gym){
    a.label(x,y+(library?4.4:chapel?4.41:3.65),front+.64,library?4:3.1,.85,
      library?'館 書 圖':b.name,0,!!room&&!library)
  }
  if(isVilla){
    const pale='#e0b69b'
    const arcade=b.name==='上红房'
    const pillarTint='#ffd0b1'
    const pillarMaterial=a.brick
    f.box(0,-.33,1.14,w*.73,.72,2.88,'#af9783',a.stone)
    f.box(0,-.28,2.81,3.57,.1,.48,sand,a.stone)
    f.box(0,-.13,2.58,3.57,.2,.39,sand,a.stone)
    f.box(0,4.51,1.1,w*.7,.35,2.81,'#af9176',a.stone)
    f.box(0,5.4,2.38,w*.7,.13,.13,wood)
    f.box(0,5.26,2.38,w*.7,.06,.09,wood)
    f.box(0,4.8,2.38,w*.7,.06,.09,wood)
    for(let i=-24;i<=24;i++)f.box(i*w*.0138,5,2.38,.056,.83,.075,'#793e28')
    for(let i=-6;i<=6;i++){
      const u=i*w*.055
      if(Math.abs(i)%4===2){
        f.box(u,2.18,2.16,.68,4.43,.66,pillarTint,pillarMaterial)
        f.box(u,6.4,2.16,.59,3.66,.64,pillarTint,pillarMaterial)
        for(const v of [.21,arcade?2.31:4.11,4.84,7.93]){
          f.box(u,v,2.16,.83,.15,.87,'#bb936d',a.stone)
          f.box(u,v+.14,2.16,.94,.14,.92,pale)
        }
      }
    }
    if(arcade){
      const edge=facade(a,x,y,front+2.39,0)
      const r=w*.11-.34
      for(const u of [-w*.22,0,w*.22]){
        for(let j=0;j<32;j++){
          const t=(j+.5)/16-1,base=2.54+1.49*Math.sqrt(1-t*t)
          f.box(u+t*r,(base+4.44)/2,2.16,r/16+.006,4.44-base,.62,pillarTint,a.brick)
        }
        edge.arch(u,2.54,r,1.49,'#d59a70',.24)
        edge.arch(u,2.56,r+.17,1.69,'#9b5236',.105)
        edge.box(u,4.14,.3,.27,.44,.34,pale)
      }
      for(const s of [-1,1])for(let i=0;i<180;i++){
        const v=rand()*8.25
        a.part('rock',x+s*(w*.33+Math.sin(v)*.29+rand()*.77),y+v,front+2.55,
          .28,.32,.22,i%2?'#41642c':'#6f9237')
      }
    }
    f.box(0,8.19,1.18,w*.73,.31,2.78,slate)
    for(const s of [-1,1]){
      const u=s*4.25
      // Dormers penetrate the front slope. The ridge behind them covers
      // their rear wall even when viewed from the higher path.
      f.box(u,9.78,-2.22,3,3.48,4,'#be8464',a.brick)
      facade(a,x+u,y,front-.22,0).window(0,10.55,1.49,1.27,true)
      pediment(a,x+u,y+11.5,front-4.22,3,.83,4,'#914931')
      for(const sign of [-1,1])a.box(x+u+sign*.81,y+11.94,front-2.2,1.96,.18,4.6,
        slate,undefined,tilt(0,-sign*.5))
      f.box(s*(w*.5-.88),2.3,.59,2.41,3.39,1.38,pale)
      facade(a,x+s*(w*.5-.88),y,front+1.3,0).window(0,2.41,2,2.36,true)
    }
    f.box(5.1,10.3,-5,1.22,5,1.15,'#c98c76',a.brick)
    f.box(5.1,12.78,-5,1.4,.22,1.36,slate)
  }
}

// As in the 2019 entrance photograph the inscription belongs on a stone
// wall on the left. Keep an open approach with a folded gate on each side.
function mainGate(a:Art,x:number,z:number){
  const stone='#bebba7',metal='#e1e5d7',leaf=['#355438','#597f37','#4e6b31','#2d5834']
  for(const side of [-1,1]){
    const px=x+side*7,h=side<0?3.54:1.08
    a.box(px,h/2,z+6,1.2,h,12,'#929886',a.stone)
    a.box(px,h,z+6,1.35,.23,12.2,'#9d9b7f',a.stone)
    for(let j=0;j<110;j++){
      const u=px+(rand()-.5)*1.37,v=z+rand()*11.5+.42
      a.part('rock',u,h+.1+rand()*.4,v,.67,.51+rand()*.54,.78,leaf[j%4])
    }
    a.part('post',px,.22,z,1.68,.44,1.68,'#787665',a.stone)
    a.part('post',px,.52,z,1.33,.26,1.33,'#91917b',a.stone)
    a.part('post',px,3.06,z,1.1,5.2,1.1,stone,a.stone)
    for(let i=0;i<5;i++)a.part('post',px,1.12+i*1.03,z,1.12,.022,1.12,'#746b58')
    a.part('stem',px,6.14,z,2.1,1.58,2.1,'#c6c4ab',a.stone,tilt(pi))
    a.part('post',px,6.99,z,2.43,.22,2.43,'#696759')
    a.part('post',px,7.19,z,1.3,.22,1.3,'#b7b49b')
    for(let i=0;i<6;i++){
      const angle=i*pi/3
      const fin=facade(a,px,0,z,angle)
      for(let j=0;j<6;j++)fin.box(0,5.59+j*.215,.67+j*.088,.18+j*.125,.17,.2,cream)
      fin.box(0,6.19,.73,.17,1.49,.22,cream)
    }
    for(let j=0;j<7;j++){
      const u=x+side*(4.78+j*.235)
      a.box(u,.79,z-.88,.063,1.5,.13,metal)
      for(const t of [-1,1])a.rod([u,.17,z-.92],[u+.34*side,1.44,z-.92+.1*t],.043,metal)
      a.box(u,1.56,z-.88,.236,.17,.25,'#b92416')
    }
  }
  const sign=painted(1024,512,c=>{
    c.fillStyle='#c7b79f';c.fillRect(0,0,1024,512)
    for(let j=0;j<8000;j++){
      c.fillStyle=j%2?'#795d393f':'#fcf9dd60'
      c.fillRect(rand()*1024,rand()*512,rand()*4,rand()*3)
    }
    c.strokeStyle='#937954';c.lineWidth=2;c.strokeRect(2,2,1020,508)
    c.textAlign='center';c.textBaseline='middle'
    c.shadowOffsetX=3;c.shadowOffsetY=5;c.shadowBlur=4;c.shadowColor='#f8dfb1'
    c.fillStyle='#2d372c'
    for(let j=0;j<4;j++){
      c.font='bold 92px STKaiti,KaiTi,serif';c.fillText('浙江大学'[j],228+j*191,126)
      c.font='bold 143px STKaiti,KaiTi,serif';c.fillText('之江学院'[j],170+j*228,328)
    }
  })
  a.panel(x-6.37,2.02,z+4.81,5.58,2.68,sign,pi/2)
  for(const u of [-12.1,-10.4,9.5,11.6]){
    const px=x+u,pz=z+5.5
    a.part('stem',px,5,pz,.9,10,.9,'#dccbaa',a.bark)
    for(let i=0;i<8;i++){
      const t=i*pi/4,s=Math.cos(t),c=Math.sin(t)
      a.rod([px,5,pz],[px+s*3.36,9.4,pz+3.36*c],.35,'#af9279',a.bark,true)
    }
  }
}

export function architecture(a:Art){
  const setTime=tower(a)
  stoneFigures(a)
  for(const b of buildings)hall(a,b)
  for(const {x,z} of gates){
    if(x===gates[0].x){mainGate(a,x,z);continue}
    for(const s of [-1,1]){
      a.box(x+s*7,2.5,z,1.8,5,2,'#f7e1d8',a.brick)
      a.box(x+s*7,5,z,2.32,.45,2.38,slate)
      a.part('orb',x+s*7,5.63,z,.93,.93,.93,cream,a.lantern)
    }
    a.box(x,4.36,z,14,1.25,1.2,'#fff2dd',a.brick)
    a.box(x,5.02,z,14,.26,1.66,slate)
    for(const s of [-1,1])a.label(x,4.35,z+s*.61,6.5,1.02,'浙江大学 · 之江校区',s===1?0:pi,true)
  }
  return setTime
}
