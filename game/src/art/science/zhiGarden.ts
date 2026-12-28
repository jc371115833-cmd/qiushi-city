import {Geo} from '../core/mesh'
import type {Visitor} from '../core/doorStrips'
import type {ShopKit,Zone} from '../retail/shopfront'
import {Front} from '../core/front'
import {fenceDepth as d,redHouse,redFences,eastCamphor,redCamphor,redPiers,gatePosts,gateLantern} from '../../world/buildings/zhiquan'
import {cos,sin,rng,ease,smooth} from '../../math'

const red='#a36d57',metal='#4a4741'

// Use approach distance as well as elapsed time. A quick arrival, a fast
// vehicle or a camera cut must never leave the arm through the visitor.
export function gateLift(x:number,z:number){
  const dist=Math.hypot(x-221.386,z+400.038)
  return smooth((16.5-dist)/8.25)
}

export function boomArms(kit:ShopKit){
  const arms=gatePosts.map(({x,z,side})=>{
    const g=new Geo()
    g.box(2.252*side,0,0,4.511,.125,.078,'#f5f1e2')
    for(let i=0;i<8;i++)g.box((.357+i*.544)*side,0,0,.255,.128,.082,'#c83e2d')
    g.box(.142*side,0,0,.367,.179,.102,'#67655f')
    const mesh=g.mesh(kit.s.plain)
    mesh.position.set(x,1.067,z+.377)
    kit.root.add(mesh)
    return {mesh,side}
  })
  let lift=0
  return (x:number,z:number,dt:number,p?:Visitor)=>{
    const target=gateLift(p?.x??x,p?.z??z)
    lift=Math.max(target,ease(lift,target,3.82,dt))
    for(const {mesh,side} of arms){
      mesh.visible=(x-221.4)**2+(z+400)**2<135**2
      mesh.rotation.z=side*lift*1.516
    }
  }
}
function cycad(f:Front,k:Zone,u:number,z:number){
  const [x,,v]=f.at(u,0,z)
  k.green.pole(x,.018,v,.225,.142,.652,'#655236',7)
  for(let j=0;j<17;j++){
    const a=j*2.396,l=.468+.423*sin(3.523*j)**2,dy=.376+.76*cos(j*2.173)**2
    const x1=cos(a)*l,z1=sin(a)*l,w=.137
    const p=f.at(u,.571,z),q=f.at(u+x1,dy+.36,z+z1)
    const t=f.at(u+x1*.547-z1*w,dy+.554,z+z1*.547+x1*w)
    const b=f.at(u+x1*.547+z1*w,dy+.554,z+z1*.547-x1*w)
    k.green.quad(p,t,q,b,j%3?'#4e7231':'#749544')
  }
}

export function zhiGarden(k:Zone,f:Front){
  const r=rng(6849)
  for(const [a,b,brick] of redFences){
    const m=(a+b)*.5
    if(brick){
      f.box(k.brick,m,.587,d,b-a,1.526,.293,red,1.91)
      f.box(k.g,m,1.351,d,b-a+.031,.061,.314,'#825340')
    }else{
      for(const y of [.224,1.276])f.box(k.steel,m,y,d,b-a,.053,.059,metal)
      const n=Math.round((b-a)/.194)
      for(let j=0;j<n;j++)f.box(k.finish,a+(b-a)*(j+.5)/n,.768,d,.032,1.224,.036,metal)
    }
    for(const u of [a,b])f.box(k.brick,u,.616,d,.32,1.56,.366,red,1.74)
  }
  for(const [u,z] of [[-1.575,.12],[56.488,7.511]]){
    f.box(k.brick,u,.581,(d+z)*.5,.313,1.493,d-z,red,2.226)
    f.box(k.g,u,1.346,(d+z)*.5,.384,.078,d-z,'#855946')
  }
  for(const [a,b] of [[-1.548,23.823],[29.143,56.411]]){
    f.box(k.stone,(a+b)*.5,.121,20.691,b-a,.319,.295,'#c8b7a1',1.632)
    for(let u=a+.1;u<b-.2;u+=1.38){
      f.box(k.finish,u,.14,20.844,.016,.271,.021,'#897d70')
      k.green.ellipsoid(...f.at(u,.3+r()*.13,17.426+r()),1.022,.381+.235*r(),.832,r()>.68?'#709045':'#587533',7,4)
    }
    for(const u of [a+.093,b-.105])f.box(k.stone,u,.111,18.421,.263,.341,4.663,'#c7b69d',1.52)
  }
  for(const [a,b] of [[2.13,22.36],[30.53,49.614]]){
    for(let u=a;u<b;u+=1.283)
      k.green.ellipsoid(...f.at(u,.212,5.946+r()*.425),.824,r()*.322+.33,.717,'#577431',7,4)
  }
  for(const u of [redPiers[0]-1.5,redPiers.at(-1)!+1.5])cycad(f,k,u,1.587)
  for(const u of [6.163,45.781]){
    f.line(k.metal,[u,.086,4.865],[u,3.124,4.865],.054,'#859095')
    for(const side of [-1,1]){
      f.line(k.metal,[u,3.111,4.864],[u+.53*side,3.176,4.863],.032,'#626c78')
      f.box(k.metal,u+.582*side,3.36,4.853,.594,.394,.186,'#526061')
      f.box(k.bright,u+.582*side,3.36,4.75,.51,.318,.033,'#fbf1d7')
    }
  }
  for(const a of [eastCamphor,redCamphor]){
    const {u,d}=redHouse.toLocal(a.x,a.z)
    f.box(k.finish,u,1.508,d+a.diameter*.45,.225,.125,.228,'#4a443d')
    f.panel(k.signs,u,1.503,d+a.diameter*.45+.126,.359,.266,'樟',{font:'Brush',width:192,color:'#f4efda',bg:'#38694a',sub:a.id})
  }
  const {x,z}=gateLantern
  k.steel.pole(x,.018,z,.13,.066,3.062,metal,8)
  k.steel.pole(x,.028,z,.161,.12,.711,metal,8)
  k.steel.pole(x,3.074,z,.13,.138,.146,metal,6)
  k.bright.pole(x,3.217,z,.132,.316,.493,'#efe7cd',6)
  k.steel.pole(x,3.709,z,.365,.092,.212,metal,6)
  k.steel.pole(x,3.917,z,.065,.032,.094,metal,6)
  for(let i=0;i<6;i++){
    const v=i*Math.PI/3
    k.metal.rod([x+.136*cos(v),3.219,z+.136*sin(v)],[x+.322*cos(v),3.71,z+.322*sin(v)],.014,.018,metal,4)
  }
  for(const {x,z,side} of gatePosts){
    k.steel.box(x,.14,z,.633,.292,.792,'#545858')
    k.g.box(x,.71,z,.459,1.072,.626,'#efa923')
    k.steel.box(x,1.188,z,.464,.136,.63,'#4b4747')
    k.finish.box(x,.826,z+.314,.284,.357,.036,'#353532')
    k.bright.box(x,.968,z+.336,.225,.031,.024,'#b9fbba')
    for(let i=0;i<6;i++){
      k.finish.box(x,.51+i*.037,z-.316,.283,.015,.017,'#6a5743')
    }
    k.steel.box(x-side*.149,1.453,z,.138,.424,.155,'#454749')
    k.steel.box(x-side*.149,1.67,z,.21,.15,.366,'#57616d')
  }
}
