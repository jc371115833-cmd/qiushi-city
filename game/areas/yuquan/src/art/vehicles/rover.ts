import * as T from 'three'
import {Geo,canvasMap,shadow,flatMat,type P3} from '../core/mesh'
import {abs,clamp,sin,cos,PI,TAU} from '../../math'
import type {Rover} from '../../activities/remote/rcPhysics'

const dark='#17232e',rubber='#20232a',trim='#37424a',silver='#c9ced0',blue='#15bfc8',paint='#ff6225',sun='#ffc235'
function wheel(){
  // Axle is X, local +Z points to the front of the chassis.
  const g=new Geo()
  const disk=(l:number,r:number,r0:number,r1:number,c:string)=>g.rod([l,0,0],[r,0,0],r0,r1,c,24)
  disk(-.039,.039,.088,.088,rubber)
  for(const s of [-1,1]){
    disk(s*.037,s*.045,.088,.077,rubber)
    disk(s*.045,s*.046,.069,.067,'#33383e')
    disk(s*.047,s*.051,.052,.052,silver)
    disk(s*.051,s*.053,.048,.048,dark)
    disk(s*.053,s*.058,.021,.019,paint)
    disk(s*.059,s*.063,.012,.011,silver)
    for(let j=0;j<6;j++){
      const an=TAU*j/6
      g.rod([s*.054,.048*sin(an),.048*cos(an)],[s*.054,0,0],.006,.009,paint,5)
    }
  }
  for(let i=0;i<28;i++){
    const a=TAU*i/28
    for(const side of [-1,1]){
      const b=a+side*.084
      g.rod([0,.088*sin(a),.088*cos(a)],[side*.039,.088*sin(b),.088*cos(b)],.009,.008,i%2?'#262b32':'#31373b',5)
    }
  }
  return g.geometry()
}
function shell(){
  const g=new Geo()
  g.box(0,.086,0,.233,.057,.501,dark)
  g.box(0,.113,0,.249,.041,.452,paint)
  for(const z of [-.315,.314]){
    g.box(0,.088,z,.275,.043,.042,dark)
    g.box(0,.115,z,.235,.012,.037,trim)
    g.box(0,.068,z,.167,.008,.041,silver)
    for(const s of [-1,1]){
      g.rod([s*.094,.092,z],[s*.073,.126,z*.625],.013,.013,dark,7)
      g.rod([s*.16,.102,z*.606],[s*.081,.205,z*.58],.014,.016,paint,7)
      g.box(s*.098,.079,z,.042,.013,.044,sun)
    }
  }
  // Polycarbonate panels lofted along sections, with a recessed black windscreen.
  const pts=[
    [-.293,.101,.145],[-.24,.108,.183],[-.171,.118,.194],[-.087,.114,.246],
    [.038,.104,.251],[.146,.118,.178],[.246,.091,.151],[.296,.075,.123]
  ]
  const panel=(i:number,s:number,top:boolean):P3=>[s*pts[i][1]*(top?.78:1),top?pts[i][2]:.113,pts[i][0]]
  for(let i=1;i<pts.length;i++){
    const window=i===3||i===5
    g.quad(panel(i-1,-1,true),panel(i,-1,true),panel(i,1,true),panel(i-1,1,true),window?'#295468':i===4?'#f8f2dc':paint)
    for(const s of [-1,1]){
      const l=panel(i-1,s,true),r=panel(i,s,true),a=panel(i-1,s,false),b=panel(i,s,false)
      g.quad(l,r,b,a,i===4?'#214152':i<4?paint:'#ffc520')
      g.rod(l,r,.005,.005,window?sun:'#d1511b',6)
      if(i===4){
        g.rod(l,b,.008,.006,sun,6)
        g.rod([s*.12,.145,l[2]],[s*.12,.145,r[2]],.013,.011,paint,6)
      }
    }
    if(i===1||i===7){
      const k=i===1?0:i
      g.quad(panel(k,-1,true),panel(k,1,true),panel(k,1,false),panel(k,-1,false),paint)
    }
  }
  for(const s of [-1,1]){
    g.rod([s*.087,.124,-.241],[s*.086,.242,-.293],.009,.007,dark,6)
    g.box(s*.142,.253,-.289,.011,.054,.103,paint)
    g.box(s*.106,.169,-.022,.026,.017,.202,'#f7e4b5')
    g.box(s*.11,.123,-.025,.029,.033,.202,blue)
    g.rod([s*.061,.151,.245],[s*.072,.182,.145],.008,.009,'#f5e6bd',6)
  }
  g.box(0,.244,-.284,.295,.011,.077,trim)
  g.box(0,.251,-.318,.277,.013,.014,sun)
  g.box(0,.249,-.252,.267,.008,.018,blue)
  // Twin LED buckets, front skid plate, bumper bracing and exposed tie rods.
  g.box(0,.114,.325,.218,.021,.015,trim)
  for(const s of [-1,1]){
    g.box(.086*s,.143,.283,.059,.039,.043,dark)
    g.box(.086*s,.148,.307,.046,.018,.009,'#e4e7e5')
    g.rod([s*.102,.186,-.089],[s*.04,.192,.142],.005,.005,dark,6)
    g.rod([s*.166,.104,.2],[s*.044,.121,.163],.004,.005,silver,6)
    g.rod([s*.041,.089,.288],[s*.101,.076,.331],.005,.005,silver,6)
    for(let i=0;i<4;i++)g.box(s*.089,.134+i*.012,.231-i*.028,.011,.006,.018,dark)
  }
  g.box(0,.132,.303,.084,.021,.021,dark)
  for(let i=-3;i<=3;i++)g.box(.011*i,.134,.314,.003,.014,.003,trim)
  g.box(0,.143,-.296,.197,.043,.017,dark)
  g.box(0,.144,-.307,.077,.026,.004,'#fff0c4')
  for(let j=-2;j<=2;j++)g.box(j*.025,.195,-.174,.011,.004,.024,trim)
  return g
}
function sticker(){
  const map=canvasMap(384,240,c=>{
    c.fillStyle='#fff4d6';c.fillRect(0,0,384,240)
    c.fillStyle='#132536';c.fillRect(0,0,63,240);c.fillRect(321,0,63,240)
    for(let i=0;i<8;i++)for(let j=0;j<2;j++)if((i+j)%2){
      c.fillStyle='#fff9df';c.fillRect(j*32,i*30,32,30);c.fillRect(321+j*32,i*30,32,30)
    }
    c.font='italic 1000 211px Arial';c.textAlign='center';c.fillStyle='#162738';c.fillText('10',184,190)
    c.fillStyle='#e45227';c.fillRect(84,207,213,13)
  })
  const o=new T.Mesh(new T.PlaneGeometry(.162,.117),new T.MeshLambertMaterial({map}))
  o.position.set(0,.252,-.024);o.rotation.order='YXZ';o.rotation.y=PI;o.rotation.x=-PI/2+.036
  return o
}
export function buggy(ghost=false){
  const root=new T.Group(),deck=new T.Group(),pivot=new T.Group()
  const mat=ghost?new T.MeshBasicMaterial({color:'#6af1ed',opacity:.269,depthWrite:false,transparent:true}):
    flatMat({side:T.DoubleSide})
  root.add(pivot);pivot.add(deck)
  const body=shell()
  deck.add(new T.Mesh(body.geometry(),mat))
  const tire=wheel(),axles:{joint:T.Group,spinner:T.Mesh,s:number,z:number}[]=[]
  for(const s of [-1,1])for(const z of [-.189,.199]){
    const spinner=new T.Mesh(tire,mat)
    const joint=new T.Group()
    joint.add(spinner);joint.position.set(s*.145,.098,z)
    pivot.add(joint)
    axles.push({joint,spinner,s,z})
  }
  const light=new Geo()
  for(const s of [-1,1]){
    light.box(s*.072,.144,-.307,.044,.023,.007,'#fe3821')
    light.box(s*.086,.148,.312,.043,.011,.004,'#fff7c1')
  }
  const lights=new T.MeshBasicMaterial({vertexColors:true}),lamp=light.mesh(lights)
  const aerial=new T.Group(),ant=new Geo()
  ant.rod([0,0,0],[0,.217,0],.003,.002,'#282c31',6)
  ant.rod([0,.196,0],[0,.22,0],.006,.006,blue,6)
  for(let i=0;i<3;i++)for(let j=0;j<5;j++)
    ant.box(0,.208-.017*i,-.009-.017*j,.003,.0172,.0174,(i+j)%2?'#fff9e2':dark)
  aerial.position.set(-.086,.186,-.172)
  aerial.add(new T.Mesh(ant.geometry(),mat))
  if(!ghost)deck.add(sticker(),lamp,aerial)
  const shade=shadow(.712,1.12)
  const update=(c:Rover,clock:number,ground:number)=>{
    root.position.set(c.x,c.y+.084,c.z)
    root.rotation.y=PI-c.yaw
    pivot.rotation.x=-c.tilt
    pivot.rotation.z=-c.bank
    const squash=c.suspension,shake=c.grounded?clamp(abs(c.speed)*.16)*.003:0
    deck.position.y=squash+sin(clock*39)*shake
    shade.position.set(c.x,ground+.109,c.z)
    shade.rotation.set(-PI/2-c.tilt,PI-c.yaw,-c.bank,'YZX')
    shade.visible=c.y-ground<1.74
    for(const {joint,spinner,s,z} of axles){
      joint.position.y=.098+s*c.bank*.041+shake*sin(clock*42+z*9+s)
      joint.rotation.y=z>0?-c.steer*.418:0
      spinner.rotation.x=c.wheel
    }
    aerial.rotation.z=.117*sin(clock*14)+c.turn*.121
    aerial.rotation.x=-.203-abs(c.speed)*.024+.063*cos(clock*16)
    lights.color.setScalar(c.drift?2.91:1.254)
  }
  return {root,shade,update}
}
