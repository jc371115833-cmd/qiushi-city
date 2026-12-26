import * as T from 'three'
import {Batch,Geo,flatMat,canvasMap,textPlate,type P3} from './mesh'
import {Front} from './front'
import type {Surfaces} from './surfaces'
import {dinePoint,dxy,tables,LEVEL,HALL,DEPTH,HEIGHT,stair,inDiner} from '../dining'
import {clamp,lerp,PI,TAU,cos,sin,rng,sample} from '../math'

const white='#f7eddf',slate='#3b4044',sash='#38393a',silver='#a3a2a0',brick='#b64d38',oak='#b17b4f',dark='#533633',coal='#443430'
// The first-floor counter and the upper refectory are connected by an open stairwell.
// The truss and pendant pattern is based on the university's photographs after renovation.
export function canteen(s:Surfaces){
  const root=new T.Group(),inside=new T.Group(),tiny=new T.Group(),rand=rng(757)
  root.name='玉泉二食堂 · 生活空间'
  const f=new Front(dinePoint(0,0),dinePoint(HALL,0)),back=new Front(dinePoint(HALL,DEPTH),dinePoint(0,DEPTH))
  const left=new Front(dinePoint(0,DEPTH),dinePoint(0,0)),right=new Front(dinePoint(HALL,0),dinePoint(HALL,DEPTH))
  const outer=new Batch(),decor=new Batch(),small=new Batch()
  const grey=outer.get(s.masonry),red=outer.get(s.brick),p=outer.get(s.plain),black=outer.get(s.metal)
  const lit=decor.get(s.lit),w=outer.get(s.windowLight),gloss=outer.get(s.glass)
  const glazing=flatMat({transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide})
  const glass=outer.get(glazing)
  const room=flatMat({side:T.DoubleSide})
  room.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*vec3(.382,.265,.162);
      #include <opaque_fragment>`)
  }
  const inner=decor.get(room),fine=small.get(room),food=small.get(s.plain)
  const diffuse=canvasMap(128,128,c=>{
    const grad=c.createRadialGradient(64,64,0,64,64,64)
    grad.addColorStop(0,'rgba(24,8,2,.92)');grad.addColorStop(.48,'rgba(32,10,6,.52)');grad.addColorStop(1,'rgba(41,30,14,0)')
    c.fillStyle=grad;c.fillRect(0,0,128,128)
  })
  const darken=small.get(new T.MeshBasicMaterial({map:diffuse,transparent:true,depthWrite:false,opacity:.81}))
  const glow=small.get(new T.MeshBasicMaterial({map:canvasMap(128,128,c=>{
    const grad=c.createRadialGradient(64,64,0,64,64,64)
    grad.addColorStop(0,'#ffe79e6a');grad.addColorStop(.52,'#ffb03a45');grad.addColorStop(1,'#ffbb6400')
    c.fillStyle=grad;c.fillRect(0,0,128,128)
  }),transparent:true,opacity:.78,blending:T.AdditiveBlending,depthWrite:false}))
  const shadowSpot=(g:Geo,u:number,y:number,d:number,width:number,depth:number)=>{
    const [x,z]=dinePoint(u,d)
    g.flat(x,y,z,width,depth,'#ffffff',f.yaw)
  }
  for(let i=0;i<10;i++){
    shadowSpot(glow,3+i*5.13,.084,5.53,6.13,9.22)
    shadowSpot(glow,3+i*5.13,LEVEL+.062,8.64,7.46,11.8)
  }
  shadowSpot(darken,24.9,.077,12.5,19.55,4.8)
  shadowSpot(glow,25.29,.08,9.24,13.92,8.26)
  const length=HALL,mid=DEPTH*.5
  // Front elevation. A projecting glazed central entrance divides the two brick wings.
  for(const side of [f,back]){
    const main=side===f
    for(let i=0;i<14;i++){
      const u=(i+.5)*length/14,unit=length/14
      if(main&&i>=5&&i<=7)continue
      for(const y of [0,LEVEL]){
        const mat=y===0?grey:red
        const base=y===0?1.05:.56
        side.box(mat,u,y+base/2,-.115,unit+.01,base,.49,y===0?'#a29e96':'#a2654f',2.56)
        side.box(mat,u-unit*.5+.427,y+2.22,-.16,.923,4.43,.48,y===0?'#b3b3ad':'#b47454',2.67)
        side.box(mat,u,y+3.971,-.166,unit+.02,1.073,.482,y===0?'#928e88':'#af6b52',2.67)
        const cx=u+.414,h=3.44-base,sz=unit-.959
        side.box(black,cx,y+1.98,-.133,.087,3,.111,sash)
        side.box(black,cx,y+2.74,-.132,sz,.09,.121,sash)
        side.box(p,cx,y+base,-.064,sz,.114,.28,slate)
        for(const a of [-1,1])side.box(black,cx+sz*.475*a,y+1.966,-.19,.077,3,.09,sash)
        side.face(main?glass:gloss,cx,y+base+h/2,-.223,sz+.084,h,main?'#75a6b7':'#527182')
        if(!main&&y===LEVEL&&i%3)side.face(w,cx,6.8,-.171,sz*.84,2.35,'#b18954')
      }
    }
    side.box(p,length*.5,4.392,.06,length+.3,.42,.317,slate)
    side.box(p,length*.5,4.585,.09,length+.41,.077,.41,'#777575')
    side.box(black,length*.5,9.11,.3,length+.58,.29,1.04,slate)
    for(const u of [.16,length-.194])side.box(grey,u,4.45,-.11,.561,8.96,.62,'#8e857d',2.36)
  }
  for(const face of [left,right]){
    face.box(grey,mid,4.43,-.183,DEPTH,8.92,.52,'#a8a39c',4.68)
    face.box(red,mid,6.55,.09,DEPTH-.41,4.9,.13,'#a4674c',2.46)
    face.box(black,mid,4.42,.24,DEPTH+.38,.33,.62,slate)
    for(let j=0;j<60;j++){
      const d=(j+.5)*DEPTH/60,dh=2.89*(1-Math.abs(d-mid)/mid)
      face.face(red,d,9+dh*.5,.027,.313,dh+.22,'#ab6246',2.33)
    }
    for(const side of [-1,1]){
      face.line(black,[mid,11.97,.33],[mid+(mid+.94)*side,8.856,.33],.192,slate,7)
      for(let i=0;i<8;i++){
        const d=mid+side*(i*.97+.54)
        face.box(p,d,9.1,.22,.15,.45,.31,coal)
      }
    }
  }
  const roof=outer.get(s.trim)
  for(const side of [-1,1]){
    const a=mid+(mid+.94)*side
    const pt=(u:number,y:number,d:number)=>f.at(u,y,-d)
    roof.quad(pt(-.45,11.93,mid),pt(length+.45,11.93,mid),pt(length+.45,8.873,a),pt(-.45,8.873,a),'#4f5454')
    for(let j=0;j<93;j++){
      const u=-.37+j*.602
      f.line(black,[u,11.98,-mid],[u,8.894,-a],.061,'#44474a',5)
    }
    for(let j=0;j<9;j++){
      const d=lerp(mid,a,j/9)
      f.box(inner,length*.5,11.823-3.056*j/9,-d,length,.124,.17,'#807368')
    }
  }
  f.box(p,length*.5,11.992,-mid,length+.95,.18,.416,slate)
  const entry=25.69
  for(const [u,width] of [[20.61,2.62],[30.37,1.77]]){
    f.box(red,u,4.65,.093,width,9.33,.773,'#a9503a',2.43)
  }
  f.box(red,entry,6.92,.131,8.01,4.63,.69,'#ac553f',2.48)
  for(const u of [19.44,31.16]){
    f.box(black,u,4.92,1.669,.39,9.899,.466,slate)
    f.box(glass,u,5,.888,.14,9.9,1.775,'#98bfd5')
  }
  f.box(p,25.33,9.95,1.032,12.2,.41,2.32,slate)
  f.box(glass,25.35,6.97,1.73,11.56,5.92,.079,'#7daabd')
  f.box(black,25.33,3.85,1.32,12.42,.35,3.53,slate)
  for(const y of [5.9,7.9])f.box(black,25.3,y,1.821,11.61,.134,.145,slate)
  for(let i=0;i<7;i++){
    const u=19.4+i*1.95
    f.box(black,u,6.84,1.87,.101,5.83,.131,slate)
    if(i===0||i===6)f.box(black,u,1.97,1.92,.287,4.08,.314,slate)
  }
  f.box(p,entry,3.5,.126,8.08,.55,1.17,dark)
  for(const side of [-1,1]){
    f.box(glass,entry+side*3.36,1.66,.246,.982,3.25,.072,'#7fadc6')
    f.box(black,entry+side*2.867,1.66,.299,.106,3.31,.129,slate)
    f.box(black,entry+side*3.26,1.143,.284,.89,.081,.129,silver)
    f.box(black,entry+side*3.12,1.2,.366,.068,.61,.11,silver)
  }
  f.box(p,25.25,5.32,2.023,10.186,1.284,.31,'#a03626')
  f.panel(root,25.25,5.321,2.201,8.93,1.241,'玉泉二食堂',{color:'#fff2d9',sub:'YUQUAN     /     CANTEEN  02',width:768})
  for(const [u,name,sub] of [[8.6,'生活空间','STUDY  &  COFFEE'],[43.1,'麦思威餐厅','CAMPUS   DINING']] as const){
    f.panel(root,u,4.024,.221,6.01,.739,name,{color:'#ffe5c1',bg:'#4c3832',sub,width:512})
  }
  f.box(p,entry,.03,1.51,13,.101,4.9,'#a3a09b')
  for(let i=0;i<16;i++)f.box(p,entry+(.5+i-8)*.73,.087,1.72,.049,.014,4.27,'#c1b7ad')
  for(const u of [18.14,32.6]){
    const [x,z]=dinePoint(u,-2.45)
    p.pole(x,.048,z,.53,.608,.725,'#695447',11)
    for(let i=0;i<15;i++){
      const a=i*2.41
      const pos:P3=[x+cos(a)*.457,.83+rand()*.38,z+sin(a)*.466]
      outer.get(s.bushes).ellipsoid(...pos,.451,.407,.428,'#91a955',7,4)
    }
  }
  // Floors, step treads and two hand rails. Use the identical opening in diningCollision.
  const a=stair
  f.box(inner,length*.5,.012,-mid,length-.24,.115,DEPTH-.24,'#c2b6a5')
  for(let i=0;i<54;i++)f.box(fine,i+.3,.072,-mid,.018,.005,DEPTH-.6,'#9e8c7e')
  for(let i=1;i<18;i++)f.box(fine,length*.5,.073,-i,length-.91,.005,.016,'#9e8c7e')
  for(const [u,v,d,e] of [[0,length,0,a.edge],[0,a.start,a.edge,DEPTH],[a.lip,length,a.edge,DEPTH],[a.start,a.lip,a.wall,DEPTH]]){
    f.box(inner,(u+v)/2,LEVEL-.146,-(d+e)/2,v-u,.39,e-d,'#c6ab83')
    f.box(inner,(u+v)/2,LEVEL-.376,-(d+e)/2,v-u,.079,e-d,'#ece4d7')
    for(let j=d+.27;j<e;j+=.285)f.box(fine,(u+v)/2,LEVEL+.05,-j,v-u,.008,.014,'#876445')
  }
  for(let i=0;i<28;i++){
    const u=lerp(a.start,a.end,(i+.5)/28),h=(i+1)*LEVEL/28
    f.box(inner,u,h*.5,-15.53,.379,h,3.38,'#ae8b67')
    f.box(inner,u,h+.026,-15.53,.395,.053,3.39,'#e0c4a0')
  }
  f.box(inner,(a.end+a.lip)*.5,LEVEL/2,-15.53,a.lip-a.end,LEVEL,3.38,oak)
  for(const d of [13.83,17.22]){
    f.line(inner,[32,1,-d],[a.end,LEVEL+1,-d],.071,dark)
    f.line(inner,[32,LEVEL+1,-d],[a.lip,LEVEL+1,-d],.069,dark)
    for(let i=0;i<=14;i++){
      const u=lerp(a.start,a.lip,i/14)
      f.box(inner,u,2.926,-d,.066,5.761,.071,slate)
    }
  }
  f.box(inner,a.start,LEVEL+.61,-15.53,.13,1.141,3.45,dark)
  f.panel(inside,29.764,2.91,-11.66,2.004,.671,'上楼自习 →',{bg:'#3d574d',color:'#fff7e3',width:384})
  const board=new Front(dinePoint(.2,1.26),dinePoint(.2,16.44))
  // Cafe booth, trestle table and chair variations.
  for(const t of tables){
    const {u,d,y}=t
    shadowSpot(darken,u,y+(y?.069:.085),d,6.15,4.01)
    const top=sample(rand,['#bb8557','#aa7650','#ad754d'])
    f.box(inner,u,y+.796,-d,.914,.093,t.l-.144,top)
    f.box(inner,u,y+.415,-d,.16,.751,1.09,slate)
    f.box(inner,u,y+.12,-d,.713,.109,1.38,slate)
    for(const side of [-1,1]){
      const x=u+side*.94
      if(t.booth){
        f.box(inner,x,y+.371,-d,.711,.612,1.968,coal)
        f.box(inner,x,y+.611,-d,.676,.128,1.93,'#886449')
        f.box(inner,x+side*.356,y+.841,-d,.198,.881,1.969,'#754835')
        for(let k=-4;k<=4;k++)f.box(fine,x+side*.247,y+.916,-d+k*.196,.043,.675,.019,'#493532')
      }else for(const n of [-1,1]){
        const z=-d+n*.485
        f.box(inner,x,y+.544,z,.568,.123,.578,dark)
        f.box(inner,x+side*.254,y+.781,z,.081,.574,.577,dark)
        f.box(fine,x+side*.199,y+.81,z,.042,.396,.522,'#cfb088')
        for(const leg of [-1,1])f.box(fine,x+leg*.197,y+.28,z,.065,.489,.417,slate)
      }
    }
    if(rand()<.54){
      const [x,z]=dinePoint(u,d)
      fine.pole(x,y+.842,z,.073,.095,.148,'#d9ceba',8)
      for(let j=0;j<7;j++)food.ellipsoid(x+.067*cos(2.4*j),y+1.014+rand()*.071,z+.061*sin(2.4*j),.059,.077,.069,'#7fa156',5,3)
    }
    if(rand()<.37){
      const [x,z]=dinePoint(u+.134,d+.57)
      fine.pole(x,.852+y,z,.143,.176,.114,white,10)
      food.pole(x,.952+y,z,.163,.156,.024,'#ca7345',10)
      f.box(fine,u+.006,y+.867,-d-.67,.332,.023,.024,dark)
      f.box(fine,u+.006,y+.868,-d-.71,.332,.023,.024,dark)
    }
  }
  // Warm service counters on both levels, with small queue screens and condiment trays.
  function counter(face:Front,mid:number,width:number,bottom:number,d:number){
    face.box(inner,mid,bottom+.602,d-.687,width,1.202,1.24,oak)
    face.box(inner,mid,bottom+.55,d+.15,width,.936,.49,'#a26c42')
    face.box(inner,mid,bottom+1.066,d+.17,width+.124,.132,.847,'#ece3cd')
    face.box(inner,mid,bottom+2.44,d,width,.22,1.34,coal)
    for(let i=0;i<=6;i++)face.box(inner,mid+width*(i/6-.5),bottom+1.76,d+.491,.076,1.417,.073,sash)
    for(let i=0;i<6;i++){
      const x=mid+width*((i+.5)/6-.5)
      face.box(lit,x,bottom+2.299,d+.285,1.19,.034,.406,'#fff1c7')
      face.box(inner,x,bottom+.61,d+.41,width/6-.14,.668,.037,'#c99562')
      if(i!==2){
        for(let j=0;j<3;j++){
          const u=x+(j-1)*.534
          face.box(fine,u,bottom+1.142,d+.28,.509,.061,.461,'#c5caca')
          face.box(fine,u,bottom+1.182,d+.28,.459,.04,.392,sample(rand,['#bf6141','#93a74d','#d8b250','#a25437','#e1cfa6']))
        }
      }
      face.box(fine,x,bottom+1.417,d+.599,.352,.286,.088,slate)
      face.face(fine,x,bottom+1.44,d+.661,.316,.209,'#448b99')
    }
  }
  counter(f,25,11.71,0,-12.43)
  f.box(inner,25,2.056,-16.85,11.836,4,.821,'#b59169')
  f.box(inner,25,3.28,-12.58,11.81,1.37,1.43,'#79543a')
  f.panel(inside,24.32,3.311,-11.845,8.238,1.166,'今日供应 · 随机加餐',{color:'#ffeece',bg:'#5e3928',sub:'CAFÉ   /   YUQUAN   02',width:624})
  counter(board,7.59,14.01,LEVEL,1.67)
  board.box(inner,7.59,LEVEL+2.67,.462,16.941,5.41,1.62,'#b47a4e')
  board.panel(inside,7.59,LEVEL+3.31,1.313,9.56,1.23,'玉泉二食堂',{bg:'#8f5336',color:'#ffeacd',sub:'YUQUAN    DINING',width:592})
  // Exposed trusses, festoons and constellation bulbs.
  for(let i=0;i<11;i++){
    const u=1.423+i*5.14
    f.box(inner,u,8.917,-mid,.245,.261,17.523,sash)
    for(const side of [-1,1]){
      f.line(inner,[u,11.821,-mid],[u,8.912,-mid+8.56*side],.147,sash,6)
      for(let j=0;j<3;j++){
        const d=-mid+2.816*side*j
        f.line(inner,[u,8.987,d],[u,11.698-2.806*j/3,d],.098,slate)
        f.line(inner,[u,11.698-2.806*j/3,d],[u,8.97,d+side*2.816],.094,slate)
      }
    }
  }
  for(let i=0;i<9;i++){
    const d=1.46+i*1.824
    f.box(inner,length*.5,8.79,-d,length-.566,.072,.079,slate)
    if(i%2===0)f.box(inner,length*.5,4.36,-d,length-.566,.261,.228,oak)
    for(let j=0;j<22;j++){
      const u=2.41+2.314*j+rand()*.531,y=7.523+rand()*1.023
      f.line(fine,[u,y,-d],[u,8.781,-d],.014,slate,4)
      const [x,z]=dinePoint(u,d)
      lit.ellipsoid(x,y,z,.113,.124,.113,rand()<.65?'#fff4c9':'#ffe28f',6,4)
      if(i%2===0&&j%2===0){
        const t=3.626+rand()*.35
        inner.pole(x,t,z,.293,.14,.18,slate,10)
        inner.pole(x,t+.178,z,.015,.015,4.38-t,slate,5)
        lit.pole(x,t-.082,z,.206,.24,.093,'#fff1ca',9)
      }
    }
  }
  outer.finish(root)
  decor.finish(inside)
  small.finish(tiny,false,true)
  root.add(inside,tiny)
  return {root,update(x:number,z:number){
    inside.visible=(x-505)**2+(z+244)**2<118**2
    tiny.visible=inside.visible&&inDiner(x,z,17)
  }}
}
