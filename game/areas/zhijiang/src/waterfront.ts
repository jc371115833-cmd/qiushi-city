import * as T from 'three'
import {Art,painted,pi} from './art'
import {along,bridgeLength,coaches,coachRoof,crossing,heading,piers,ferryAt,spanLength,trainAt} from './river-route'
import {random,riverBank,riverside,roadside,type Point} from './campus'
import {landings} from './boatyard'
import {embankment,gangways,northSteps,southSteps} from './embankment'

// Shore traffic and model ferries stay outside the walking boundary.
// A road segment supplies its own normal to keep the traffic in its lane.
function transport(a:Art,boat:boolean,color:string){
  const group=new T.Group(),b=new Art(group,a.maps)
  if(boat){
    b.box(0,.35,0,22,1.74,5.3,'#264858')
    b.box(0,.73,0,22.6,.27,5.55,color)
    b.box(0,1.23,0,22.6,.21,5.37,'#ece8d2')
    b.box(-6,2.38,0,5.9,2.22,4.78,'#ededd6')
    b.box(-6,3.72,0,6.29,.38,5.1,'#193341')
    b.box(-6,2.84,0,6.01,1.14,4.91,'#36464e',a.lit)
    b.box(-7,4.48,0,.24,2.11,.21,'#695645')
    b.box(-5.73,5.31,0,2.6,.27,.21,'#6b5343')
    for(const s of [-1,1]){
      b.box(3,2.07,s*2.46,14,.074,.07,'#e7dcbd')
      for(let i=-4;i<=10;i++)b.box(i,1.73,s*2.46,.064,.77,.08,'#f4dfcd')
      for(let i=-10;i<=10;i+=3)b.part('orb',i,.65,s*2.82,.7,.89,.32,'#202e34')
    }
    b.box(2.5,1.79,0,11,.94,3.65,color)
    for(const s of [-1,1])b.box(11,.03,s*1.23,3.6,1.12,2.56,'#264858',undefined,s*pi*.15)
  }else{
    b.box(0,1.93,0,10.86,2.67,2.51,color)
    b.box(.91,3.35,0,4.31,.22,2.1,'#dbded5')
    b.box(0,2.35,0,10.92,1.4,2.55,'#1d414d',a.glass)
    b.box(0,1.2,0,10.87,.26,2.56,'#ecd188')
    for(const s of [-1,1]){
      for(let i=-5;i<=5;i++)b.box(i,2.35,s*1.28,.12,1.44,.04,'#d9d8ce')
      for(const x of [-3.35,3.35]){
        b.part('post',x,.57,s*1.22,1.14,.37,1.14,'#182326',undefined,
          new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),pi/2))
        b.part('orb',x,.57,s*1.39,.58,.58,.14,'#bcc1b9')
      }
      b.box(5.48,.96,s*.92,.12,.26,.52,'#fff4cc',a.lantern)
    }
  }
  b.flush()
  a.scene.add(group)
  return group
}


// The lower steel chords are just above the tops of the concrete piers.
// The repeating triangular web is visible between the road and the train.
// All 32 span numbers share one texture and one draw call.
function spanNumbers(a:Art){
  const texture=painted(768,512,c=>{
    c.textAlign='center';c.textBaseline='middle'
    c.font='bold 86px sans-serif'
    for(let n=0;n<crossing.spans;n++){
      const x=(n%4)*192,y=Math.floor(n/4)*128
      c.fillStyle='#194140';c.fillRect(x,y,192,128)
      c.fillStyle=c.strokeStyle='#ffecc4';c.lineWidth=5;c.strokeRect(x+9,y+9,174,110)
      c.fillText(String(n+1).padStart(2,'0'),x+96,y+65)
    }
  })
  const coords:number[]=[],uv:number[]=[]
  for(let i=0;i<crossing.spans;i++)for(const side of [-1,1]){
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      const p=along((i+.5)*spanLength+side*(u-.5)*1.62,side*2.51)
      coords.push(p.x,crossing.rail+(v-.5)*1.08,p.z)
      uv.push((i%4+u)/4,1-(Math.floor(i/4)+1-v)/4)
    }
  }
  const signs=new T.BufferGeometry()
  signs.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  signs.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  a.scene.add(new T.Mesh(signs,new T.MeshBasicMaterial({map:texture})))
}

function railBridge(a:Art){
  spanNumbers(a)
  const {spans,rail,deck,pierDepth,pierWidth,capWidth,capDepth,column,columnWidth}=crossing
  const steel='#254c50',light='#b4b9aa'
  const box=(u:number,h:number,v:number,w:number,height:number,depth:number,tint:string,mat?:T.Material)=>{
    const p=along(u,v)
    a.box(p.x,h,p.z,w,height,depth,tint,mat,heading)
  }
  const point=(u:number,h:number,v:number)=>{
    const p=along(u,v)
    return [p.x,h,p.z]
  }
  for(const p of piers){
    a.box(p.x,1.32,p.z,pierWidth,10.38,pierDepth,'#cdc4b6',a.stone,heading)
    a.box(p.x,6.54,p.z,capWidth,.67,capDepth,light,undefined,heading)
    a.box(p.x,-1.213,p.z,2.93,1.43,capDepth,'#546165',undefined,heading)
  }
  for(let j=0;j<spans;j++){
    const u=j*spanLength,mid=u+spanLength/2
    box(mid,rail-.28,0,spanLength,.62,4.14,steel)
    // The bottom chords and diagonal bracing are visible from the boat.
    for(const side of [-1,1]){
      box(mid,rail-.71,side*1.81,spanLength,.21,.29,steel)
      for(let k=0;k<4;k++){
        const p=u+spanLength*k/4
        a.rod(point(p,rail-.73,side*1.78),point(p+spanLength/4,rail-.73,-side*1.78),.129,'#477276')
        if(side>0)box(p,rail-.69,0,.26,.25,4.36,steel)
      }
    }
    box(mid,deck-.37,0,spanLength,.74,6.59,'#687475')
    for(const s of [-1,1]){
      box(mid,rail-.12,s*2.19,spanLength-.11,.748,.452,steel)
      box(mid,deck-.43,s*2.19,spanLength-.12,.86,.653,steel)
      box(mid,deck+.27,s*3.02,spanLength,.571,.281,light)
      box(mid,deck+.743,s*3.029,spanLength,.125,.135,steel)
      for(let k=0;k<8;k++){
        const start=u+spanLength*k/8,end=start+spanLength/8
        const lo=rail,hi=deck-.75
        a.rod(point(start,k%2?hi:lo,s*2.19),point(end,k%2?lo:hi,s*2.19),.316,steel)
        box(start,deck+.64,s*3.029,.093,.487,.164,steel)
        if(k%2===0)box(start,rail+2.13,s*2.19,.251,4.26,.277,steel)
      }
      box(u+.2,deck+1.69,s*2.88,.124,3.38,.139,'#455657')
      box(u+.18,deck+3.337,s*2.681,.33,.24,.68,'#ffe7ad',a.lantern)
    }
  }
  // Approach decks disappear into the wooded banks. Keep the moving
  // carriages on a common axis even as the two ends cross the approach.
  for(const side of [-1,1]){
    const start=side===1?bridgeLength:0
    box(start+side*20,deck-.422,0,40.12,.84,6.74,'#878880')
    box(start+side*20,rail-.392,0,40.12,.776,4.25,steel)
    for(let k=0;k<4;k++){
      const u=start+side*k*12
      box(u,rail/2-1,0,3.07,rail+1.32,6.16,light)
      for(const s of [-1,1])box(u,(deck+rail)/2-.36,s*column,1.43,deck-rail,columnWidth,light)
    }
    // A pale portal around the train line and a dark recess beyond.
    const arch=start+side*12
    box(arch,deck-.91,0,1.72,1.05,6.43,light)
    box(arch+side*2,rail+1.78,0,.15,3.65,4.47,'#192b24')
    for(let k=0;k<32;k++){
      const p=along(start+side*(23+k*.61),Math.sin(k)*7)
      a.part('rock',p.x,2.62,p.z,17,26+(k%6)*1.23,20,k%2?'#3d663f':'#2d573d')
    }
  }
  const carriage=new T.Group(),parts=new Art(carriage,a.maps)
  parts.box(0,1.197,0,9.479,1.87,2.815,'#285640')
  parts.box(0,1.486,0,8.83,.818,2.912,'#b7d6bd',a.lit)
  parts.box(0,.856,0,9.47,.186,2.969,'#dba948')
  parts.box(0,coachRoof.y,0,coachRoof.length,coachRoof.height,coachRoof.width,'#acc0ba')
  for(let j=-4;j<=4;j++)parts.box(j,1.4,0,.166,.931,2.941,'#335644')
  for(const s of [-1,1])parts.box(3.2*s,.245,0,1.99,.47,2.36,'#1b2733')
  parts.flush()
  carriage.rotation.y=heading
  const train=Array.from({length:coaches},(_,i)=>i?carriage.clone():carriage)
  a.scene.add(...train)
  const cars=['#ffe4ac','#377494','#ac3026','#92adbc','#d68139','#e1dcc7'].map(tint=>{
    const body=new T.Group(),b=new Art(body,a.maps)
    b.box(0,.642,0,3.466,.88,1.531,tint)
    b.box(0,1.147,0,2.037,.578,1.328,'#364343')
    b.box(0,1.47,0,2.1,.141,1.36,tint)
    for(const s of [-1,1]){
      b.box(1.74,.69,s*.47,.15,.215,.299,'#ffffcb',a.lantern)
      b.box(s*1.07,.31,0,.531,.612,1.563,'#1c2a32')
    }
    b.flush();a.scene.add(body)
    return body
  })
  return (time:number)=>{
    const run=bridgeLength+80
    train.forEach((coach,i)=>{
      const p=trainAt(time,i)
      coach.visible=p.visible
      coach.position.set(p.x,rail,p.z)
    })
    cars.forEach((car,i)=>{
      const direction=i%2?-1:1
      const metres=((time*8.55+i*run/6)%run)-40
      const p=along(direction>0?metres:bridgeLength-metres,direction*1.197)
      car.position.set(p.x,deck,p.z)
      car.rotation.y=heading+(direction===1?0:pi)
    })
  }
}

// A continuous shore hides the far edge of the water. The ridgelines
// are decorative silhouettes, not an elevation model of Binjiang.
function oppositeBank(a:Art){
  const rand=random(132)
  for(let row=0;row<2;row++){
    const ridge=new T.PlaneGeometry(2000,1,265,1)
    const position=ridge.attributes.position
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),v=x+row*229
      const y=43+19*Math.sin(v*.018)+13*Math.cos(v*.037)+5*Math.sin(v*.062)
      position.setXYZ(i,x,position.getY(i)>0?y*(.73+row*.63)+rand()*4:-5,582+row*72+17*Math.sin(v*.017))
    }
    ridge.computeVertexNormals()
    a.scene.add(new T.Mesh(ridge,new T.MeshLambertMaterial({
      color:row?'#355967':'#375748',side:T.DoubleSide
    })))
  }
  // The south abutment stands on this wall, not in front of the last pier.
  for(let i=-48;i<48;i++){
    const x=i*20
    const bank=crossing.south.z
    a.box(x,-.471,bank+8,20,5.11,16,i%3?'#b7afa3':'#beb6ac',a.stone)
    a.box(x,.847,bank+58,20,2.6,111,'#506740')
    a.box(x,-1.48,bank-.09,20,1.39,.26,'#58645b',a.stone)
    a.box(x,2.14,bank+.15,20,.322,.81,'#ddc49f',a.stone)
    a.box(x-9.86,.61,bank-.053,.148,2.83,.131,'#746d62')
    if(x>=200&&x<=650){
      for(let k=-8;k<=8;k+=2){
        if(Math.abs(x+k-southSteps)<1.5)continue
        a.box(x+k,1.41,bank-.112,.302,.234,.127,'#434a49')
      }
    }
    for(let j=0;j<5;j++){
      const h=4+rand()*11
      const back=x>=200&&x<=650
      a.part('rock',x+j*4-8,h*(back?.21:.29)+2,(back?488:476)+rand()*6,h*1.16,h,h*.87,
        ['#29513a','#5a743b','#316748','#345a43'][j%4])
    }
  }
  for(const [start,count,base] of [[-573,6,31],[-339,4,18],[-160,5,40],[35,4,23],[234,5,28],[422,7,36],[687,4,24]]){
    for(let i=0;i<count;i++){
      const x=start+i*21,z=495+(i%2)*22+rand()*7,h=base+rand()*21
      const w=12+rand()*6,d=12+rand()*6
      const color=['#bac2bf','#d4c5b1','#98a9b0','#adc0c3'][i%4]
      a.box(x,h/2+1,z,w,h,d,color)
      a.box(x,h+1,z,w+.86,.85,d+.54,'#d6d1bc')
      a.box(x-1,h+2.55,z,w*.6,3.16,d*.73,'#9eaaa9')
      a.box(x+w*.46,h*.5,z-d/2,1.85,h,1.51,'#596a73')
      for(let j=7;j<h-1;j+=3.45){
        a.box(x-.7,j,z-d/2-.19,w-3,1.98,.45,'#2b4b58',rand()<.19?a.lit:a.glass)
        if(i%2)a.box(x-w/2,j,z,1.17,2,d*.84,'#425b64')
      }
      for(const k of [-1,0,1])a.box(x+k*w*.21,h*.5,z-d/2-.49,.55,h,.28,color)
    }
  }
}

export function waterfront(a:Art,canopy:T.MeshLambertMaterial){
  const cross=railBridge(a)
  landings(a);gangways(a)
  const rand=random(42)
  const curb='#b3a997'
  for(let i=1;i<riverside.length;i++){
    const [x,z]=riverside[i-1],[u,v]=riverside[i],length=Math.hypot(u-x,v-z)
    const yaw=Math.atan2(z-v,u-x),c=Math.cos(yaw),s=Math.sin(yaw)
    for(const side of [-1,1]){
      const q=side*8.2
      a.box((x+u)/2+q*s,.12,(z+v)/2+q*c,length+.35,.24,.31,curb,a.stone,yaw)
      for(let j=1.6;j<length-1.5;j+=7){
        a.box(x+c*j+s*4*side,.025,z-s*j+c*4*side,3,.04,.17,'#f5eacf',undefined,yaw)
      }
    }
    a.box((x+u)/2,.36,(z+v)/2,length,.67,.65,'#45622c',undefined,yaw)
  }
  for(let x=-580;x<=535;x+=28){
    const {z}=roadside(x)
    a.box(x,3.94,z+8.6,.17,7.88,.17,'#464f51')
    a.rod([x,7.6,z+8.6],[x,8.2,z+6],.14,'#696d6a')
    a.box(x,8.1,z+5.87,.6,.21,1.31,'#fee4a2',a.lantern)
  }
  for(let i=0;i<150;i++){
    const x=-600+i*8
    a.box(x,-1.82,riverBank,8,4,.9,curb,a.stone)
    a.box(x,.25,riverBank,8,.25,1.12,'#cebfa7',a.stone)
    if(x===northSteps){
      for(const s of [-1,1])a.box(x+s*2.52,1.12,riverBank,2.96,.16,.21,'#a69985')
    }else a.box(x,1.12,riverBank,8,.16,.21,'#a69985')
    for(let j=-4;j<4;j+=2)if(x+j!==northSteps)a.box(x+j,.74,riverBank,.19,1.02,.19,curb)
    if(rand()<.75){
      const {z}=roadside(x)
      const v=z+11+rand()*(riverBank-z-12)
      for(let j=0;j<4;j++)a.part('rock',x+j,.45,v,2.17,1.53+rand(),1.92,j%2?'#688531':'#526c2b')
    }
  }
  oppositeBank(a)
  const season=embankment(a,canopy)
  const ferries=[transport(a,true,'#b04028'),transport(a,true,'#33718e')]
  const buses=['#c43221','#279493','#edeadd','#d68d29'].map(c=>transport(a,false,c))
  return (t:number,climate:string,traffic?:Point[])=>{
    season(climate);cross(t)
    buses.forEach((bus,i)=>{
      const side=i%2?1:-1
      const x=side*(((t*11+i*271)%1090)-545)
      const {z,yaw}=roadside(x)
      bus.position.set(x,0,z+side*5.5);bus.rotation.y=yaw+(side===1?0:pi)
    })
    ferries.forEach((ferry,i)=>{
      const side=i?1:-1
      const {x,z}=traffic?.[i]??ferryAt(t,i)
      ferry.position.set(x,-1.93+.07*Math.sin(t*1.34+i),z)
      ferry.rotation.set(.025*Math.sin(t+i),side===1?0:pi,.018*Math.cos(t*1.3))
    })
  }
}
