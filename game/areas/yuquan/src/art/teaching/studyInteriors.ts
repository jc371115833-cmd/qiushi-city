import * as T from 'three'
import {PI,rng,type V3} from '../../math'
import {Geo,canvasMap} from '../core/mesh'
import type {Weather} from '../../environment'
import {studyHalls,studyLocal,type StudyHall} from '../../world/buildings/studyHalls'
import {studyCourses} from '../../world/buildings/studyDesks'
import {RoomKit,loc,pale,ink,teak,brass} from '../library/libraryKit'
import {furnishStudy} from './studyFurniture'
import {acousticCeiling,rearStudy,sideRooms} from './studyRooms'
import {opticsAtrium,signalHall} from './studyFoyers'

// The room geometry is floor-local. Project three banks of glazing across
// the furniture and the tiled aisle, even with the exterior culled upstairs.
function lighting(){
  const beam={value:new T.Vector3()}
  const glazing=frostedGlass()
  const surfaces=new Map<T.MeshLambertMaterial,T.MeshLambertMaterial>()
  function material(source:T.MeshLambertMaterial){
    const old=surfaces.get(source)
    if(old)return old
    const mat=source.clone()
    mat.onBeforeCompile=shader=>{
      shader.uniforms.studySun=beam
      const varying='varying vec3 studyPos; varying vec3 studyN;\n'
      shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        studyPos=position;
        studyN=normal;
      `)
      shader.fragmentShader=varying+'uniform vec3 studySun;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float u=studyPos.x, d=-studyPos.z, y=studyPos.y;
        float reach=max(0.,7.25-abs(u));
        float depth=d+reach*studySun.x-7.85;
        float frame=mod(depth+1.335,2.67)-1.335;
        float high=y+studySun.y*reach;
        float glass=min(min(1.079-abs(frame),abs(frame)-.033),min(1.01-abs(high-1.91),abs(high-2.34)-.036));
        float blur=.021+reach*.021;
        float sun=smoothstep(-blur,blur,glass)*step(abs(depth),3.98)*step(2.18,abs(u))*step(3.88,d)*step(d,11.82);
        float incidence=max(.0,dot(studyN,normalize(vec3(sign(u),studySun.y,-studySun.x))));
        float bounce=1.-smoothstep(.0,5.25,reach);
        // End windows of the smart classroom and the continuous corridor.
        if(d>14.55||abs(u)>7.45){
          bool rear=d>14.55;
          reach=rear?max(0.,32.74-d):max(0.,d-.76);
          float x=u+reach*studySun.x;
          float pitch=rear?13.51/3.:1.69;
          float t=mod(x+pitch*.5,pitch)-pitch*.5;
          high=y+studySun.y*reach;
          float mask=min(min(1.03-abs(high-1.94),abs(high-2.447)-.033),pitch*.5-.17-abs(t));
          mask=min(mask,abs(mod(t+pitch*.125,pitch*.25)-pitch*.125)-.03);
          blur=.024+.015*reach;
          sun=smoothstep(-blur,blur,mask)*(rear?step(abs(x),6.75):step(d,3.8));
          bounce=1.-smoothstep(.0,7.1,reach);
          incidence=max(0.,dot(studyN,normalize(vec3(studySun.x,studySun.y,rear?-1.:1.))));
        }
        vec3 direct=studySun.z*(vec3(1.38,1.05,.66)*sun*incidence+vec3(.23,.26,.32)*bounce);
        float ao=mix(.62,1.,smoothstep(.0,.43,y)+max(.0,studyN.y)*(1.-smoothstep(.0,.43,y)));
        vec3 lamp=vec3(.575,.51,.44)+studyN.y*.048+.06*cos((d-7.85)*2.35);
        if(d>14.55)lamp=vec3(.74,.76,.77)+studyN.y*.045;
        outgoingLight=.17*outgoingLight+diffuseColor.rgb*(lamp+direct)*ao;
        #include <opaque_fragment>
      `)
    }
    surfaces.set(source,mat)
    return mat
  }
  return {material,beam,glazing}
}

const colors=['#18645e','#335671','#8c522f','#485b47']
const floorLine='#716249',trim='#574637'

function boundary(k:RoomKit,hall:StudyHall,level:number,base:number,accent:string){
  for(const b of hall.slabs){
    if(b.level!==level)continue
    const y=b.base-base
    k.tiles.box(b.u,y+b.h/2,-b.d,b.w,b.h,b.l,b.kind==='ceiling'?'#fffbef':'#e5dfd0',0,2.55)
    k.box(b.u,y-.014,b.d,b.w,.027,b.l,'#f4efe4')
  }
  for(const b of hall.walls){
    if(b.level!==level)continue
    const {u,d,w,h,l}=b,y=b.base-base
    if(b.kind==='balcony')continue
    if(b.kind==='guard'){
      for(const t of [-.45,-.225,0,.225,.45])k.pole(u+w*t,0,d,.029,h,ink)
      for(const a of [.31,.63,h])k.box(u,a,d,w,.065,.123,a===h?teak:ink)
      k.print(u,.76,d+(d<7?-1:1)*.075,1.35,.34,'请走另一侧',pale,ink,d<7?0:PI)
      continue
    }
    // The front lining sits just behind the exterior, including its reveal.
    const front=d<.2,z=front?d+.025:d
    k.box(u,y+h/2,z,w,h,l,'#f4edda')
    if(b.kind==='lintel')continue
    const tint=['#b9ac94','#a4bbb0','#adb6b3','#abbac5'][hall.no-1]
    k.box(u,.497,z,w+.014,.99,l+.014,d>14.55?'#e4e8e7':tint)
    k.box(u,1.006,z,w+.033,.047,l+.034,accent)
    k.box(u,.088,z,w+.037,.176,l+.036,trim)
    k.box(u,h-.103,z,w+.061,.20,l+.064,'#dfd5c1')
  }
}

// The fronts of signs face approaching players on both landings.
function classroomDoor(k:RoomKit,hall:StudyHall,level:number,side:number,d:number,accent:string){
  const u=side*3.53,front=d<7,dir=front?-1:1
  const number=String(level)+((hall.no===4&&level===2?side>0:side<0)?'01':'02')
  const title=side<0?studyCourses[hall.no][level-1]:'自习室'
  for(const i of [-1,1]){
    k.box(u+i*.811,1.236,d,.083,2.471,.276,trim)
    k.box(u+i*.862,1.166,d,.021,2.332,.254,brass)
  }
  k.box(u,2.5,d,1.74,.113,.28,trim)
  k.box(u,2.799,d,2.07,.492,.238,accent)
  k.print(u,2.805,d+dir*.131,1.998,.437,number+'  '+title,pale,accent,front?0:PI)
  k.print(u,2.805,d-dir*.131,1.998,.437,front?'前厅  ·  楼梯':'后厅  ·  楼梯',pale,ink,front?PI:0)
  k.box(u,.008,d,1.545,.016,.216,floorLine)
  // Borrowed light over the wainscot along the front corridor.
  if(!front)return
  const x=side*5.81
  k.box(x,1.911,d-.092,2.223,1.385,.08,trim)
  for(const i of [-1,0,1]){
    k.box(x+i*.706,1.92,d-.141,.665,1.24,.021,'#69848a')
    k.box(x+i*.706,2.34,d-.16,.666,.046,.047,trim)
    for(let a=0;a<6;a++)k.box(x+i*.706,2.481-a*.081,d-.169,.644,.035,.049,'#d2c9ac')
  }
  k.box(x,1.202,d-.157,2.34,.083,.26,'#ae9471')
}

// One translucent-looking sheet per window bank. Broad silhouettes behind
// the frosted glass give depth without a second render of the neighbourhood.
function frostedGlass(){
  const random=rng(4831)
  const map=canvasMap(768,256,c=>{
    const sky=c.createLinearGradient(0,0,0,256)
    sky.addColorStop(0,'#a9d2eb');sky.addColorStop(.57,'#fffde9');sky.addColorStop(1,'#cadbc8')
    c.fillStyle=sky;c.fillRect(0,0,768,256)
    c.filter='blur(6px)'
    for(let i=0;i<12;i++){
      const x=random()*768,y=117+random()*106
      c.fillStyle='#78978466'
      c.fillRect(x,195,9,79)
      for(let a=0;a<44;a++){
        c.fillStyle=random()>.5?'#72947658':'#abc07f6e'
        c.beginPath();c.arc(x+random()*126-63,y+random()*109-48,7+random()*25,0,2*PI);c.fill()
      }
    }
    c.filter='none'
    c.fillStyle='#e9f8fb48';c.fillRect(0,0,768,256)
    for(let x=0;x<768;x+=128){
      const fade=c.createLinearGradient(x,0,x+128,0)
      fade.addColorStop(0,'#52644b33');fade.addColorStop(.11,'#e9f9ff18')
      fade.addColorStop(.89,'#fffdeb29');fade.addColorStop(1,'#48554232')
      c.fillStyle=fade;c.fillRect(x,0,128,256)
    }
  })
  return new T.MeshBasicMaterial({map,side:T.DoubleSide})
}

function windows(k:RoomKit,side:number,panes:Geo,modern:boolean){
  const x=side*7.28
  for(const d of [5.18,7.85,10.52]){
    k.box(x,1.902,d,.131,2.143,2.246,modern?'#215049':'#665348')
    for(const dir of [-1,1]){
      const z=d+dir*.542
      const a=x-side*.092,j=Math.round((d-5.18)/2.67)*2+(dir>0?1:0)
      panes.quad(loc(a,.921,z-.519),loc(a,.921,z+.519),loc(a,2.885,z+.519),loc(a,2.885,z-.519),'#ffffff',[j/6,0,(j+1)/6,1])
      k.box(x-side*.119,2.34,z,.09,.069,1.05,modern?'#215049':'#967558')
      for(let j=0;j<5;j++)k.box(x-side*.151,2.827-.087*j,z,.097,.036,1.032,'#ece9dc')
    }
    k.box(x-side*.107,1.891,d,.123,2.064,.076,modern?'#215049':trim)
    if(modern){
      k.box(x,.432,d,.112,.664,2.163,'#947659')
      for(let i=0;i<9;i++)k.box(x-side*.075,.151+.069*i,d,.08,.042,2.102,'#e5c698')
    }
    k.box(x-side*.081,.842,d,.404,.112,2.4,'#cbbca6')
    k.box(x-side*.092,3.031,d,.269,.098,2.368,'#a89173')
    k.glowPatch(side*6.61,.012,d,1.45,2.22,'#fff6dd')
  }
}

function flight(k:RoomKit,hall:StudyHall,level:number,ceiling:number,accent:string){
  const up=hall.flights.find(v=>v.bottom===level)
  if(up){
    const {u,from,to,w,count}=up
    const run=(to-from)/count,rise=(hall.levels[level]-hall.levels[level-1])/count
    for(let i=0;i<count;i++){
      const h=rise*(i+1),at=from+run*i
      k.tiles.box(u,h-.112,-at-run*.5,w,.224,Math.abs(run)+.006,'#d1c7b3',0,2.61)
      k.box(u,h-.016,at,w,.036,.039,'#b3905f')
      k.box(u,h+.004,at+run*.247,w-.057,.009,.035,'#605c4f')
      if(i%4===0){
        k.light(u-.687,h-.097,at-.016*Math.sign(run),.231,.039,.021,'#ffdb9c')
        k.light(u+.687,h-.097,at-.016*Math.sign(run),.231,.039,.021,'#ffdb9c')
      }
    }
    for(const side of [-1,1]){
      const x=u+side*(w/2-.078)
      for(let i=0;i<count;i+=3)k.pole(x,rise*(i+.66),from+run*(i+.5),.025,.927,ink)
      for(const h of [.517,1.013])k.bar(loc(x,h,from),loc(x,h+rise*count,to),h<1?.023:.049,h<1?ink:teak)
    }
  }
  for(const dir of [-1,1]){
    const front=dir<0,d=front?3.742:11.956
    const stair=hall.flights.find(f=>f.bottom===level&&(f.from<7)===front)
    const down=hall.flights.find(f=>f.top===level&&(f.to<7)===front)
    const panel=(u:number,label:string,bg:string)=>{
      const y=Math.min(ceiling-.39,2.947)
      k.box(u,y,d,1.835,.434,.096,bg)
      k.print(u,y,d+dir*.054,1.774,.395,label,pale,bg,front?0:PI)
      for(const s of [-1,1])k.pole(u+s*.644,y+.211,d,.017,ceiling-y-.204,brass)
    }
    if(stair)panel(stair.u,'↑  上楼  '+stair.top+'F',accent)
    if(down)panel(down.u,'↓  下楼  '+down.bottom+'F',ink)
    // At a blank landing, both classrooms lead to the other flight.
    if(!down&&!stair)panel(0,level+'F  ·  对侧楼梯',accent)
    k.box(0,1.699,d-dir*.095,.702,1.12,.116,accent)
    k.print(0,1.703,d,.663,.779,level+'F',pale,accent,front?0:PI)
    k.box(0,1.246,d,.557,.025,.059,brass)
  }
}

function floor(hall:StudyHall,level:number,light:ReturnType<typeof lighting>){
  const k=new RoomKit(),base=hall.levels[level-1],ceiling=(hall.levels[level]??hall.top)-base-.2
  const accent=colors[level-1]
  const panes=new Geo()
  boundary(k,hall,level,base,accent)
  flight(k,hall,level,ceiling,accent)
  if(hall.no===1&&level===1)signalHall(k,ceiling)
  if(hall.no===3)opticsAtrium(k,level,ceiling)
  for(const side of [-1,1]){
    for(const d of [3.8,11.9])classroomDoor(k,hall,level,side,d,accent)
    const modern=hall.no===4
    windows(k,side,panes,modern)
    if(modern){
      k.box(side*4.79,.002,7.85,5.077,.009,7.928,'#8ca5b6')
      acousticCeiling(k,side*4.79,7.85,5.077,7.928,ceiling)
    }
    for(const d of [1.94,5.2,7.85,10.3,13.183]){
      for(const u of [3.6,6.1]){
        const strip=modern&&d>3.8&&d<11.9
        k.box(side*u,ceiling-.097,d,strip?.154:1.458,.101,strip?2.175:.358,'#a8a295')
        k.light(side*u,ceiling-.157,d,strip?.111:1.355,.034,strip?2.088:.28,modern?'#f6ffff':'#fff9df')
        k.glowPatch(side*u,.013,d,1.933,.67,'#fff1d9')
      }
    }
    for(const d of [1.927,13.08]){
      k.box(side*4.79,.007,d,5.078,.014,.074,accent)
      k.box(side*4.79,.007,d+.116,5.078,.014,.028,brass)
    }
    // Paneled timber leaves folded against the entrance reveal.
    if(level===1){
      const u=side*1.235
      k.oak.box(u,2.147,-.817,.077,3.316,1.294,'#9f6952',0,1.97)
      k.box(u-side*.051,2.33,.817,.03,2.413,1.058,trim)
      k.box(u-side*.074,2.33,.817,.02,2.282,.963,'#617977')
      k.pole(u-side*.126,1.401,1.32,.034,.682,brass)
    }
    const name='第'+'一二三四'[hall.no-1]+'教学楼'
    k.print(side*4.824,1.995,14.448,3.64,.839,hall.no>=3?(side<0?'智慧自习室  →':'←  智慧自习室'):name+'   '+level+'F',pale,accent)
    if(side<0?hall.left< -7.45:hall.right>7.45){
      const wing=(hall.no%2?side>0:side<0)?'东翼长廊':'西翼长廊'
      const text=side<0?'←  '+wing:wing+'  →'
      k.print(side*5.807,1.903,3.601,2.078,.388,text,pale,ink)
    }
    if(!(hall.no===1&&level===1||hall.no===3&&level===2&&side<0))
      k.print(side*4.824,1.995,.201,3.64,.839,level===1?'↓  出口  ·  求是'+(hall.no%2?'北':'南')+'路':name+'   '+level+'F',pale,accent,PI)
  }
  if(level===1){
    k.box(0,3.671,-.351,2.738,.381,.136,ink)
    k.print(0,3.671,-.429,2.63,.355,'教室 · 自习室 1–4F',pale,ink)
    k.light(0,3.485,-.429,2.574,.025,.06,'#ffe2a5')
    if(hall.no%2===0){
      k.box(0,.012,1.072,2.31,.024,1.852,accent)
      k.box(0,.026,1.793,2.207,.014,.039,brass)
    }
  }
  furnishStudy(k,hall.no,level,0)
  const root=k.finish(light.material)
  root.add(panes.mesh(light.glazing,false,false))
  root.position.y=base
  return root
}

// Keep detailed wings out of the street view and out of unrelated storeys.
function extension(hall:StudyHall,level:number,light:ReturnType<typeof lighting>,rear:boolean){
  const base=hall.levels[level-1],ceiling=(hall.levels[level]??hall.top)-base-.2
  const kit=new RoomKit(),panes=new Geo()
  if(rear)rearStudy(kit,panes,level,ceiling,hall.no)
  else sideRooms(kit,panes,hall.no,level,ceiling)
  const group=kit.finish(light.material)
  group.add(panes.mesh(light.glazing,false,false))
  group.position.y=base
  return group
}

export function studyInteriors(){
  const root=new T.Group(),light=lighting(),entries=new Map<StudyHall,T.Sphere>()
  const rooms=studyHalls.map(hall=>{
    const building=new T.Group(),built=new Map<number,T.Group>()
    building.name='教'+hall.no+' · 教室和自习室'
    building.position.set(hall.x,hall.datum,hall.z)
    building.rotation.y=hall.yaw
    root.add(building)
    entries.set(hall,new T.Sphere(new T.Vector3(hall.x,hall.datum+2.152,hall.z),2.27))
    return {hall,building,built}
  })
  return {root,entries,update(p:V3,night:number,hour:number,weather:Weather){
    light.glazing.color.setRGB(1-.942*night,1-.914*night,1-.862*night)
    const angle=(hour-6)*PI/12
    light.beam.value.set(.45*Math.cos(angle),.337+.431*Math.max(0,Math.sin(angle)),
      (1-night)*(weather==='rain'?.13:weather==='mist'?.34:1))
    for(const {building,built,hall} of rooms){
      const {u,d}=studyLocal(hall,p),y=p.y-hall.datum
      const inside=Math.abs(u)<7.55?d>-.25&&d<hall.rear+.3:
        d>.25&&d<14.85&&u>hall.left-.3&&u<hall.right+.3
      building.visible=(inside||d>=-69&&d<19&&Math.abs(u)<41)&&y<hall.top+5
      if(!building.visible)continue
      for(let level=1;level<=4;level++){
        // The ceiling of each flight belongs to the floor two levels up.
        // Keep it visible from the street through the open door as well.
        const seen=level<=3&&d<0&&Math.abs(u)<31||(inside||d> -6&&Math.abs(u)<11)&&
          y>=hall.levels[level-1]-8.55&&y<(hall.levels[level]??hall.top)+4.25
        let group=built.get(level)
        if(!group&&seen){
          group=floor(hall,level,light)
          built.set(level,group)
          building.add(group)
        }
        if(group)group.visible=seen
        const here=inside&&y>=hall.levels[level-1]&&y<(hall.levels[level]??hall.top)
        for(const rear of [false,true]){
          const needed=here&&(rear?hall.no>=3&&d>5&&Math.abs(u)<7.6:d<8||Math.abs(u)>7.26)
          const key=level+(rear?8:4)
          let detail=built.get(key)
          if(!detail&&needed){
            detail=extension(hall,level,light,rear)
            built.set(key,detail)
            building.add(detail)
          }
          if(detail)detail.visible=needed
        }
      }
    }
  }}
}
