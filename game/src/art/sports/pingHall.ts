import * as T from 'three'
import {base,frontX,frontZ,wallHeight,roofY,half,hallEnd,entryWidth,passWidth,depth,
  frontHeight,pingYaw,pingLocal,floorY,insidePing,rowD,nRows} from '../../world/sports/pingHall'
import {type Geo,Batch,flatMat,textPlate,type P3} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {cos,sin,rng} from '../../math'
import {pingInterior} from './pingInterior'
import {pingFinish,type PingFinish} from './pingSurface'
const bone='#f0f0ec',white='#f6f6f3'
const length=depth-hallEnd,centre=(depth+hallEnd)*.5

function eaves(g:Geo,r:Geo,steel:Geo){
  const rise=roofY-wallHeight,roof='#506f89'
  for(const s of [-1,1]){
    const side=half*s
    const q=(k:number,z:number,dy=0):P3=>[k*(side+s*.483),roofY-(rise+.057)*k+dy,z]
    const top=-hallEnd+.32,rear=-depth-.498
    steel.quad(q(0,top),q(1,top),q(1,rear),q(0,rear),roof)
    steel.quad(q(1,top),q(1,top,-.136),q(1,rear,-.136),q(1,rear),'#708697')
    for(const z of [top,rear]){
      steel.quad(q(0,z),q(1,z),q(1,z,-.175),q(0,z,-.175),'#e4e8ed')
      steel.tri([0,wallHeight,z],[side,wallHeight,z],[0,roofY-.029,z],'#b4c4ce')
    }
    for(let i=0;i<119;i++){
      const z=top-i*(top-rear)/118
      r.rod(q(0,z,.017),q(1,z,.018),.035,.035,'#67849b',4,false)
    }
    g.box(side,wallHeight-.14,-centre,.31,.438,length+.341,'#bbc6ce')
    g.box(side,wallHeight*.5,-centre,.124,wallHeight,length+.047,'#b6c2ca')
    g.box(side,1.212,-centre,.163,2.466,length+.058,'#b6c3c7')
    for(let j=0;j<nRows;j++){
      const z=-rowD(j)
      g.box(side+s*.081,3.789,z,.101,1.971,4.426,'#52708a')
      for(let i=0;i<4;i++){
        const a=z+(i-1.5)*1.077
        r.box(side+s*.146,3.771,a,.03,1.811,1.015,i%2?'#8aa0b3':'#9baeba')
        r.box(side+s*.199,3.687,a,.073,.075,1.078,'#eff1e8')
      }
      g.box(side+s*.106,2.769,z,.354,.12,4.606,bone)
      r.box(side+s*.145,4.789,z,.301,.123,4.496,'#dfe4e5')
      g.box(side+s*.029,2.802,z-2.694,.312,5.638,.374,white)
      if(j%3===0){
        r.pole(side+s*.333,-.051,z-2.694,.074,.074,5.86,'#ced3d6',8)
        r.box(side+s*.28,5.44,z-2.694,.54,.34,.392,'#a5b2b8')
      }
    }
    g.box(side,frontHeight*.5,-hallEnd*.5,.24,frontHeight,hallEnd+.119,'#dfdfd6')
    for(let j=0;j<3;j++){
      const z=-1.849-j*3.32
      r.box(side+s*.147,2.793,z,.079,1.543,2.879,'#58768d')
      for(const offset of [-1.471,-.5,.5,1.471])r.box(side+s*.19,2.793,z+offset,.116,1.624,.052,bone)
      for(const y of [1.946,3.121,3.628])r.box(side+s*.183,y,z,.112,.066,2.994,bone)
    }
  }
  g.box(0,roofY+.024,-centre,.346,.094,length+.82,'#93a4b4')
  g.box(0,2.881,-depth,half*2+.118,5.776,.213,'#d7dddb')
  for(let j=0;j<5;j++){
    const u=(j-2)*3.481
    g.box(u,3.979,-depth-.129,2.757,1.632,.061,'#688497')
    for(let k=-2;k<=2;k++)r.box(u+k*.666,3.974,-depth-.174,.046,1.68,.08,'#c8d6d9')
  }
  g.box(0,5.162,-hallEnd-.045,2*half,1.248,.264,'#d5dadb')
  g.box(0,4.649,-hallEnd*.5,19.799,.187,hallEnd+.359,'#dce5e6')
  for(let j=-15;j<=15;j++)r.box(j*.646,4.751,-hallEnd*.5,.041,.052,hallEnd+.369,'#aebdc5')
}
function entrance(root:T.Group,g:Geo,r:Geo,lit:Geo,pane:Geo){
  g.box(0,4.135,-.061,half*2+.261,1.168,.329,'#dce4e6')
  g.box(0,4.659,.061,half*2+.725,.185,.552,'#b0bec4')
  g.box(0,3.436,-.093,half*2+.12,.243,.437,'#677580')
  g.box(0,3.205,1.356,11.137,.17,3.107,'#9eacb4')
  g.box(0,3.184,2.903,11.198,.424,.193,'#606e78')
  g.box(0,3.417,2.896,5.912,.771,.216,'#39546b')
  r.box(0,3.808,2.898,6.084,.046,.266,'#afbdc9')
  g.box(0,2.907,-.074,5.913,.487,.394,'#8696a3')
  const name=textPlate('乒 乓 球 房',4.316,.779,{color:'#f6fcff',font:'KaiTi,serif',emissive:.61,width:640})
  name.position.set(0,3.412,3.018);root.add(name)
  const school=textPlate('浙江大学   玉泉校区',2.279,.331,{color:'#f3fbff',width:368})
  school.position.set(0,2.887,.153);root.add(school)
  for(let i=-4;i<=4;i++){
    const x=i*1.326
    r.box(x,3.061,1.418,.081,.166,2.955,'#536c80')
    if(i%2)lit.box(x,2.966,1.518,.114,.031,1.173,'#ffefd8')
  }
  for(const s of [-1,1]){
    const width=half-entryWidth,mid=(half+entryWidth)*s/2
    g.box(mid,.349,-.117,width,.714,.381,'#b8c2c4')
    g.box(mid,2.803,-.104,width,1.046,.382,'#ecede2')
    g.box(half*s,1.782,-.079,.617,3.624,.429,'#d9dfdc')
    g.box(s*3.732,1.641,-.081,2.711,3.391,.411,'#ebece7')
    g.box(s*entryWidth,1.547,-.081,.147,3.169,.362,'#355469')
    for(let j=0;j<=5;j++)r.box(s*(5.069+j*.854),1.563,-.057,.073,1.871,.217,'#e6ebed')
    pane.box(s*7.199,1.518,-.066,4.274,1.82,.053,'#7998a8')
    r.box(s*7.219,1.961,-.015,4.396,.063,.176,bone)
    pane.box(s*entryWidth,1.42,.738,.037,2.712,1.484,'#738fa3')
    g.box(s*entryWidth,1.42,1.505,.13,2.823,.083,'#425d73')
    for(const y of [.184,1.197,2.679])r.box(s*entryWidth,y,.687,.109,.073,1.632,'#516879')
    r.box(s*entryWidth,1.265,1.261,.226,.784,.041,'#c2c6be')
    for(const h of [1.284,1.659])g.box(s*3.639,h,.127,1.95,.059,.033,'#b6bbb4')
  }
  const board=textPlate('开放须知',1.889,1.287,{bg:'#235792',color:'#edf6f6',sub:'请穿运动鞋入场',width:384})
  board.position.set(-3.614,1.788,.151)
  const hours=textPlate('运动场馆',1.601,.792,{bg:'#faf8ed',color:'#175586',sub:'玉泉校区   /   乒乓球',width:320})
  hours.position.set(3.658,1.89,.158)
  root.add(board,hours)
}

function hall(root:T.Group,m:PingFinish){
  const models=new Batch(),g=models.get(m.room),light=models.get(m.lit)
  models.get(m.floor).box(0,floorY-.116,-hallEnd/2,2*half,.232,hallEnd+.072,'#deddd4',0,1.578)
  g.box(0,3.929,-hallEnd/2,half*2,.144,hallEnd+.051,white)
  for(let i=0;i<7;i++){
    const u=(i-3)*2.715
    for(let j=0;j<3;j++){
      const z=-1.684-3.329*j
      g.box(u,3.821,z,.68,.081,1.896,'#b9bdc2')
      light.box(u,3.768,z,.594,.031,1.79,'#fffbed')
    }
  }
  for(const s of [-1,1]){
    const x=s*half
    g.box(x,2.192,-hallEnd*.5,.284,4.441,hallEnd+.026,'#d8e2e8')
    g.box(x-s*.242,1.464,-5.721,.249,1.573,6.151,'#acc2d3')
    for(let j=0;j<4;j++){
      const z=-3.364-j*1.559
      g.box(x-s*.393,1.468,z,.074,1.35,1.421,j%2?'#265b96':'#fdfdfa')
      for(let k=0;k<9;k++)g.box(x-s*.441,1.897-k*.106,z,.03,.027,1.069-.241*cos(j*k),j%2?bone:'#295281')
    }
    const w=half-passWidth
    g.box(s*(half+passWidth)*.5,2,-hallEnd,w,4.011,.312,'#e1e2d9')
    for(let j=0;j<7;j++){
      const u=s*(4.621+j*.664)
      g.box(u,1.186,.424-hallEnd,.674,2.227,.65,frameColor)
      for(let k=0;k<3;k++){
        const y=.471+.717*k
        g.box(u,y,.761-hallEnd,.634,.69,.05,k%2?'#a3c0da':'#759ac0')
        g.box(u+.21,y,.813-hallEnd,.051,.136,.073,'#344f60')
        for(const i of [-1,0,1])g.box(u,y+.187+i*.042,.794-hallEnd,.251,.014,.015,frameColor)
      }
    }
    g.box(s*passWidth,1.406,.195-hallEnd,.082,2.779,.136,frameColor)
    for(const d of [1.17,8.774,depth-1.177])palm(g,s*7.861,d)
  }
  g.box(0,3.451,-hallEnd,passWidth*2+.161,1.284,.394,'#d8e2e8')
  g.box(0,2.803,.19-hallEnd,passWidth*2+.164,.113,.112,frameColor)
  const rooms=textPlate('场地    01 — 26',2.748,.613,{color:'#ffffff',bg:'#305c86',emissive:.81,width:384})
  rooms.position.set(0,3.341,.231-hallEnd);root.add(rooms)
  g.box(-5.546,.604,-5.175,3.861,1.085,.913,frameColor)
  g.box(-5.536,1.171,-5.165,3.969,.107,1.092,'#e4ded0')
  g.box(-5.563,.636,-4.704,3.747,.889,.045,'#2d5b87')
  const loan=textPlate('器材借用',1.645,.458,{color:'#e1edf8',width:320,emissive:.889})
  loan.position.set(-5.566,.667,-4.665);root.add(loan)
  g.box(-6.472,1.291,-5.154,.421,.106,.318,'#373f40')
  g.box(-6.472,1.529,-5.111,.56,.382,.048,'#343940')
  g.box(-6.472,1.516,-5.078,.531,.339,.018,'#497587')
  for(let i=0;i<3;i++)g.box(5.651,.562,-4.036+i*.162,3.944,.065,.151,'#bd895b')
  for(const x of [3.932,5.585,7.379])g.box(x,.327,-4.032,.077,.481,.455,'#575d63')
  for(let i=0;i<2;i++){
    const x=-4.298-.457*i
    g.ellipsoid(x,1.253,-5.114,.114,.017,.113,i?'#252a31':'#bc3434',16,5)
    g.box(x,1.248,-4.958,.041,.038,.157,'#ba9366')
    g.ellipsoid(x+.154,1.244,-4.981,.021,.021,.021,'#eee49f',8,5)
  }
  models.finish(root,false,false)
}
const frameColor='#445a71'
function palm(g:Geo,x:number,d:number){
  const r=rng(Math.floor(d*1138))
  g.pole(x,.09,-d,.209,.307,.463,'#9e7768',11)
  g.pole(x,.536,-d,.306,.301,.048,'#5c4b39',11)
  for(let k=0;k<19;k++){
    const a=k*2.413,h=1.054+r()*.878
    const pt=(t:number,s:number):P3=>[x+t*.481*cos(a)-s*sin(a),.47+(h-.47)*Math.sin(t*2.027),-d+t*.481*sin(a)+s*cos(a)]
    g.quad(pt(0,0),pt(.69,.104),pt(1,0),pt(.69,-.104),k%2?'#3f7749':'#649053')
  }
}
export function pingHall(s:Surfaces){
  const root=new T.Group(),details=new T.Group(),shell=new Batch(),near=new Batch()
  root.position.set(frontX,base,frontZ);root.rotation.y=-pingYaw
  root.name='玉泉校区 · 乒乓球房';root.userData.surveyed=true
  const walls=shell.get(s.trim),r=near.get(s.trim)
  const pane=shell.get(flatMat({side:T.DoubleSide,transparent:true,opacity:.364,depthWrite:false}))
  eaves(walls,r,shell.get(flatMat({side:T.DoubleSide})))
  entrance(details,walls,r,near.get(s.lit),pane)
  shell.finish(root);near.finish(details)
  const mat=pingFinish()
  hall(details,mat)
  const room=pingInterior(details,mat)
  root.add(details)
  return {root,update(p:T.Vector3,night:number){
    const local=pingLocal(p),u=Math.abs(local.u),d=local.d
    root.visible=u<488&&d>=-436&&d<=depth+442
    mat.night.value=night
    details.visible=u<122&&d> -117&&d<depth+96
    room.visible=insidePing(p,2.75)||u<31&&d> -52&&d<hallEnd
  }}
}
