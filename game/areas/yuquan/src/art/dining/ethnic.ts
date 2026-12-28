import * as T from 'three'
import {Batch,type Geo,tint} from '../core/mesh'
import {rng} from '../../math'
import type {Surfaces} from '../core/surfaces'
import {ethnic as f,startBay,bay,door,opening,hallFloor,deck,hallTop,facing,localSeats} from '../../world/dining/ethnic'
import {ethnicArcade} from './ethnicArcade'
import {ethnicRoom} from './ethnicDining'
import {glazing} from './yishan'
import {furniture} from './mealSeats'

const white='#f8f5e9',sill='#e7decb',green='#155355',grey='#b9b9ae'
const depth=26.574
function facade(g:Geo,r:Geo,pane:Geo){
  const w=f.w
  const window=(x:number,y:number,width:number,h:number,up:boolean)=>{
    const z=up?-.173:-.127
    if(up)g.box(x,y,z-.054,width,h,.058,'#2a4141')
    pane.box(x,y,z,width,h,.023,up?'#596e74':'#8eafb1')
    for(const side of [-1,1]){
      r.box(x+side*(width/2-.029),y,z+.035,.058,h,.079,green)
      r.box(x,y+side*(h/2-.027),z+.035,width,.055,.073,green)
      r.box(x,y+side*(h/2+.001),-.019,width+.162,.087,.112,sill)
      r.box(x+side*(width/2+.021),y,-.058,.088,h,.194,sill)
    }
    const cross=y+(up?.527:-.448)
    r.box(x,cross,z+.041,width,.061,.075,green)
    r.box(x,up?y:y+.279,z+.037,.046,up?h:h-.534,.075,green)
    r.box(x,y-h/2,-.051,width+.193,.038,.32,'#c1bcb1')
  }
  // The logistics photograph shows recessed green sliders and a
  // narrower line of windows over the white ornamental string course.
  const l=startBay
  g.box(l/2,deck/2,-.183,l,deck,.364,'#e5e4da')
  g.box(w/2,5.713,-.533,w,3.841,.551,white)
  g.box(w/2,7.336,-.111,w,.614,.397,'#efece4')
  g.box(w/2,4.216,-.154,w,.924,.288,'#ebe9e1')
  g.box(w/2,3.201,-.152,w,1.128,.31,white)
  g.box(w/2,4.916,-.131,w,.612,.299,white)
  for(let j=0;j<8;j++){
    const x=j<3?(j+.5)*l/3:l+(j-2.5)*bay
    const span=j<3?l/3:bay,width=j<3?1.113:1.481
    for(const s of [-1,1])g.box(x+s*(span+width)/4,6.111,-.135,(span-width)/2,1.847,.307,white)
    window(x,6.11,width,1.81,true)
    if(j<3){
      g.box(x,2.211,.012,1.161,1.43,.112,'#c5c9c4')
      g.box(x,2.211,.064,1.075,1.313,.064,'#4e605e')
      for(const h of [1.944,2.571])r.box(x,h,.119,1.108,.056,.074,'#bcc3c2')
      r.box(x-.464,2.195,.113,.044,1.32,.046,grey)
      r.box(x+.09,2.195,.113,.044,1.32,.046,grey)
    }else{
      const portal=j===5,a=portal?opening*2:1.927
      for(const s of [-1,1]){
        const u=x+s*(bay+a)/4
        g.box(u,1.308,-.132,(bay-a)/2,2.691,.281,white)
        g.box(u,.104,.026,(bay-a)/2,.263,.052,'#dbb78d')
      }
      if(portal)continue
      g.box(x,.366,-.146,a,.772,.303,white)
      g.box(x,.104,.026,a,.263,.052,'#dbb78d')
      window(x,1.699,a,1.886,false)
    }
  }
  g.box(w-.092,3.64,-.123,.202,7.471,.352,white)
  g.box(l+.057,3.684,-.124,.197,7.49,.389,white)
  g.box(l/2,.127,.019,l,.277,.049,'#cbc5aa')
  g.box(l/2,4.096,.033,l,.18,.176,'#c6c5c0')
  const random=rng(643)
  for(let j=0;j<78;j++){
    const u=.117+random()*(w-.234),height=.034+.389*random()**3
    r.box(u,7.651-height/2,.096,.009+.017*random(),height,.013,tint('#baad9a',.79+random()*.641))
  }
  // Small drop in grade from the doorway to the lane. Stone returns
  // protect the bottom of the stucco from splashes.
  g.box(w/2,-.042,.786,w+.134,.162,1.746,'#868570')
  for(const u of [9.252,17.127,21.103]){
    const v=u===9.252?1:-1
    r.box(u,.054,4.106,.067,.007,2.921,'#d0af66')
    r.box(u+v*.528,.055,2.679,1.112,.007,.069,'#d0af66')
  }
  for(let i=0;i<117;i++){
    const x=w*random(),d=random()*1.537
    if(Math.abs(x-door)>1.614)r.disk(x,.041+random()*.002,d,.063+.17*random(),'#83846b',7,1,.035+.087*random())
  }
}
function serviceWalls(g:Geo,r:Geo){
  const w=f.w
  // Follow the slight skew of the four surveyed corners in the alley.
  const p=f.p.map(([x,z])=>f.toLocal(x,z)),z=p[0].d,u=p[0].u
  const ends:[[number,number],[number,number]][]=[
    [[w,0],[u,z]],[[u,z],[p[3].u,p[3].d]],[[p[3].u,p[3].d],[0,0]]
  ]
  for(const [i,[a,b]] of ends.entries()){
    g.wall(a,b,.228,hallTop/2,hallTop,i===1?'#e2e0d4':'#e9e8dc')
    g.wall(a,b,.364,hallTop-.046,.183,'#bdbcb1')
    g.wall(a,b,.313,.148,.301,'#b7b09e')
  }
  g.floor(p.map(q=>[q.u,q.d]),hallTop-.106,'#aaa9a1')
  // L-shaped setback visible from the campus model and aerial view.
  for(const [x,z,w,l] of [[22.795,-8.632,3.912,15.075],[16.721,-14.171,8.288,4.002]]){
    g.box(x,hallTop+.581,z,w,1.361,l,'#e4ddce')
    g.box(x,hallTop+1.264,z,w+.151,.152,l+.116,'#e9e1cb')
    g.box(x,hallTop+1.349,z,w-.167,.073,l-.152,'#d2c5a6')
    for(let j=-1;j<=1;j++){
      r.box(x-w/2-.023,hallTop+.549,z+j*l*.261,.063,.729,1.089,'#657475')
      r.box(x-w/2-.045,hallTop+.549,z+j*l*.261,.072,.723,.053,'#cdc8b8')
    }
  }
  // Duct grilles and the kitchen extract housings on the utility side.
  const angle=Math.atan2(-z,u-w)
  for(const t of [.118,.39,.672,.865]){
    const x=w+(u-w)*t,z0=z*t
    for(const y of [2.48,5.972]){
      g.box(x+.131,y,z0,1.522,1.335,.102,'#3b5056',angle)
      for(const k of [-.713,0,.713])r.box(x+.198,y,z0+k,.054,1.352,.047,grey)
      r.box(x+.188,y-.036,z0,.116,.046,1.476,grey)
      r.box(x+.193,y-.671,z0,.289,.086,1.718,'#babbae')
    }
  }
  for(let j=0;j<7;j++){
    const x=2.32+j*3.524
    for(const y of [2.047,5.883]){
      g.box(x,y,-depth-.128,1.264,1.729,.117,'#54615f')
      r.box(x,y,-depth-.209,.071,1.754,.051,'#c6c8c2')
    }
    if(j<3){
      r.box(x,4.838,-depth-.497,1.967,.192,.856,'#7d7872')
      r.box(x,5.193,-depth-.881,1.965,.686,.109,'#afaaa2')
      for(let n=-6;n<=6;n++)r.box(x+n*.147,5.282,-depth-.947,.043,.509,.035,'#737474')
      r.box(x,5.615,-depth-.549,1.833,.108,.924,'#89857a')
    }else if(j>4){
      g.box(x,3.237,-depth-.346,1.026,.679,.495,'#d5d7d0')
      r.rod([x+.152,3.238,-depth-.591],[x+.152,3.238,-depth-.623],.251,.255,'#59625c',12)
      for(let j=-3;j<=3;j++)r.box(x+.152,3.227+j*.061,-depth-.631,.423,.018,.011,grey)
    }
  }
  for(const u of [1.724,16.531,22.176])r.pole(u,.024,-depth-.195,.065,.065,hallTop,'#b3b6ab',8)
  g.box(startBay*.5,deck*.5,-7.774,startBay,deck,15.487,'#efe8d7')
}
export function ethnicHall(s:Surfaces){
  const root=new T.Group(),near=new T.Group(),b=new Batch(),small=new Batch(),glass=glazing()
  root.name='民族餐厅 · 怡膳堂西侧'
  root.rotation.y=-facing;root.position.set(f.a[0],hallFloor,f.a[1]);root.userData.surveyed=true
  // Sash glass is noticeably darker than the narrow swing doors.
  const windows=glazing()
  windows.color.set('#408082')
  facade(b.get(s.trim),small.get(s.plain),b.get(windows))
  serviceWalls(b.get(s.trim),small.get(s.metal))
  ethnicArcade(near,b,small,s,glass)
  b.finish(root);small.finish(near,true);root.add(near)
  const room=new T.Group()
  const finish=ethnicRoom(room),show=furniture(room,finish,localSeats,[0])
  root.add(room)
  return {root,update(x:number,z:number,night:number){
    const r=f.toLocal(x,z)
    const d=(r.u-door)**2+(r.d+4.264)**2
    root.visible=d<418**2
    windows.opacity=.186+.527*Math.min(1,Math.max(0,r.d+1))*(1-night*.77)
    near.visible=d<110**2
    room.visible=d<62**2
    if(room.visible){finish.night.value=night;show(d,false,0,0)}
  }}
}
