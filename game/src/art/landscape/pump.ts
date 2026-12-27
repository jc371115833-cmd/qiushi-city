import type {Group} from 'three'
import {Batch,textPlate,shadow,tint,type P3} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {pump} from '../../world/scenery/gardenLayout'
import {PI,rng,sin,lerp,type Point} from '../../math'

// Static exhibit. U follows the walking beam in the vertical plane, D is
// transverse. Two pitmans connect the cranks to the tail on either side.
export function pumpjack(s:Surfaces,root:Group,b:Batch){
  const steel=b.get(s.metal),stone=b.get(s.stone),faces=b.get(s.trim)
  const {x,z}=pump,gold='#da971b',oxide='#7a4625',edge='#ecaf2a',dark='#534539'
  const at=(u:number,y:number,d=0):P3=>[x+d,y,z-u]
  const axle=(u:number,y:number,d:number,len:number,r:number,c:string,n=12)=>
    steel.rod(at(u,y,d-len/2),at(u,y,d+len/2),r,r,c,n)
  const bar=(u:number,v:number,y:number,h:number,d:number,w:number,c:string)=>
    steel.box(...at((u+v)*.5,y,d),w,h,v-u,c)
  const panel=(a:Point,q:Point,h:number,w:number,d:number,c:string)=>{
    const l=Math.hypot(q[0]-a[0],q[1]-a[1]),t=(a[1]-q[1])*.5*h/l,k=(q[0]-a[0])*.5*h/l
    const p=(end:Point,side:number,dir:number)=>at(end[0]+dir*t,end[1]+dir*k,d+w*.5*side)
    for(const i of [-1,1]){
      faces.quad(p(a,i,1),p(q,i,1),p(q,i,-1),p(a,i,-1),c)
      faces.quad(p(a,1,i),p(q,1,i),p(q,-1,i),p(a,-1,i),tint(c,i>0?1.15:.6))
    }
  }
  const pad=shadow(7.5,14.3)
  pad.position.set(x,.042,z);root.add(pad)
  stone.box(x,.17,z,3.89,.32,10.86,'#887d70',0,2.3)
  stone.box(x,.37,z,3.75,.12,10.76,'#c3bcac',0,2.54)
  for(const sign of [-1,1]){
    bar(-4.65,1.38,.596,.312,sign*.856,.228,oxide)
    bar(-4.67,1.41,.742,.052,sign*.856,.29,gold)
    for(let j=0;j<7;j++)axle(-4.37+j*.89,.633,.872*sign,.28,.051,dark,6)
    const p:[Point,Point]=[[-2.27,.78],[.93,.78]],q:Point=[0,5.36]
    for(const f of p){
      steel.rod(at(...f,sign*.86),at(...q,sign*.389),.133,.104,gold,6)
      steel.rod(at(...f,sign*.83),at(...q,sign*.357),.068,.058,dark,5)
    }
    for(let i=1;i<=4;i++){
      const t=i/5,u=lerp(-2.27,0,t),v=.93*(1-t)
      const h=lerp(.78,5.36,t),d=lerp(.86,.389,t)*sign
      steel.rod(at(u,h,d),at(v,h,d),.051,.051,edge,5)
      steel.rod(at(v,h,d),at(u+.43,h+.869,d-.1*sign),.043,.043,gold,5)
    }
    // Service ladder, gearbox with flywheel, connecting rods and counterweights.
    steel.rod(at(1.18,.77,sign*.258),at(.23,5.21,sign*.258),.025,.026,oxide,5)
    bar(-4.55,-3.49,1.21,.87,sign*.334,.67,gold)
    bar(-3.66,-2.1,1.45,1.36,sign*.365,.766,'#bb771a')
    axle(-2.86,2.08,sign*.7,.399,.646,gold,21)
    axle(-2.86,2.08,sign*.917,.173,.397,oxide,20)
    panel([-3.36,1.41],[-2.17,2.997],.416,.18,1.082*sign,gold)
    axle(-3.364,1.408,sign*1.082,.274,.618,edge,20)
    axle(-3.364,1.408,sign*1.082,.292,.214,dark,16)
    axle(-2.17,2.997,sign*1.16,.32,.163,oxide)
    steel.rod(at(-2.17,2.997,sign*1.238),at(-3.57,6.227,sign*1.174),.063,.063,edge,7)
    for(const u of [-4.57,-3.42,-2.25,-1.7])steel.pole(...at(u,.44,sign*1.51),.031,.031,1.46,edge,6)
    for(const y of [1.24,1.89])bar(-4.57,-1.7,y,.057,sign*1.51,.06,gold)
  }
  for(let i=0;i<14;i++)axle(1.14-.066*i,.995+.309*i,0,.542,.024,gold,6)
  bar(-.53,.53,5.218,.25,0,1.1,oxide)
  axle(0,5.49,0,1.33,.269,edge,18);axle(0,5.49,0,1.41,.119,dark,10)
  axle(-3.57,6.227,0,2.55,.198,gold);axle(-3.57,6.227,0,2.65,.091,dark)
  const a:Point=[-3.66,6.245],q:Point=[4.09,4.65]
  panel(a,q,.47,.424,0,gold)
  for(const dir of [-1,1])panel([a[0],a[1]+dir*.258],[q[0],q[1]+dir*.258],.065,.564,0,edge)
  const curve=(t:number):Point=>[3.849+sin(PI*t)*.654,5.936-3.041*t]
  const inner=(t:number):Point=>[3.618-sin(PI*t)*.027,5.878-2.922*t]
  const r=rng(6132)
  for(let j=0;j<14;j++){
    const t=j/14,end=(j+1)/14,p=curve(t),q=curve(end),k=inner(t),l=inner(end)
    faces.quad(at(...p,-.384),at(...p,.384),at(...q,.384),at(...q,-.384),oxide)
    for(const sign of [-1,1]){
      const d=sign*.388
      faces.quad(at(...p,d),at(...q,d),at(...l,d),at(...k,d),tint(edge,.82+r()*.17))
      if(j%2>0)axle((p[0]+k[0])*.5,(p[1]+k[1])*.5,d,.021,.054+.067*sin(PI*t),dark)
    }
  }
  for(const side of [-1,1]){
    const d=side*.197
    steel.rod(at(4.495,4.47,d),at(4.49,1.06,d),.022,.023,dark,6)
    for(let i=0;i<34;i++){
      const u=-3.56+r()*7.17,h=5.493-u*.206+.37*(r()-.5)
      const du=.014+r()*.102
      faces.tri(at(u,h,side*.214),at(u+du,h-.04,side*.214),at(u+.029,h+.045,side*.214),oxide)
    }
  }
  axle(4.49,1.063,0,.552,.096,edge)
  steel.pole(...at(4.49,.412),.32,.167,.632,dark,12)
  const plaque=textPlate('源 泉',1.532,.724,{font:'Brush',color:'#ffe8a8',bg:'#4e4438',border:'#caa264',sub:'胜利油田赠    ·    游梁式抽油机'})
  plaque.position.set(...at(1.71,.857,1.897));plaque.rotation.y=PI/2;root.add(plaque)
  bar(.858,2.565,.63,1.04,1.773,.235,'#494947')
}
