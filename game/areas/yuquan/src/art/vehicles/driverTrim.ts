import * as T from 'three'
import {type RideKind,vehicleSpecs} from '../../simulation/vehicleSpecs'
import {type V,Batch,chrome,alloy,black,dark,trim,amber,sides,white} from '../../../../../engine/vehicles/vehiclesGeometry'
import {PI,cos,sin} from '../../math'
import {isCycle,isCart} from '../../client/driverView'
import type {Dials} from './dials'
import type {RearView} from './rearView'
import {wetGlass} from './wetGlass'
import {hasGlass} from './wipers'

const graphite=0x1b2430,pale=0xaddfd7,brushed=0x657584
const trimMat=new T.MeshStandardMaterial({roughness:.47,metalness:.16,vertexColors:true})
function finish(g:T.Group,b:Batch){
  if(!b.count)return
  const m=new T.Mesh(b.geometry(),trimMat)
  m.receiveShadow=true;g.add(m)
}
function display(g:T.Group,b:Batch,mat:T.Material,center:V,w:number,h:number,tilt:number,metal=brushed){
  const [x,y,z]=center
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),mat)
  panel.name='液晶屏'
  panel.rotation.set(-tilt,PI,0,'YXZ');panel.position.set(x,y,z)
  g.add(panel)
  const back=(d:number):V=>[x,y-sin(tilt)*d,z+cos(tilt)*d]
  b.box(back(.013),[w+.033,h+.031,.024],metal,.009,[tilt,0,0])
  b.box(back(.006),[w+.024,h+.021,.011],dark,.005,[tilt,0,0])
  b.box(back(.026),[w+.022,h+.019,.018],trim,.008,[tilt,0,0])
}
function controls(g:T.Group,b:Batch,d:Dials,rear:RearView,k:RideKind){
  const bike=k==='bike',a=bike?1.077:1.019,z=bike?-.124:-.085
  const metal=bike?brushed:chrome
  for(const s of sides){
    // Cable, clamps, rubber end stops, lock rings and barrel adjusters.
    b.path([[s*.178,a-.013,z+.046],[s*.136,a-.044,z+.084],
      [s*.058,a-.124,z+.132],[-s*.058,a-.159,z+.118],[-s*.09,a-.228,z+.127]],.0042,black,8)
    b.rod([s*.159,a-.021,z+.065],[s*.139,a-.042,z+.081],.006,metal,9)
    b.box([s*.175,a,z+.012],[.046,.061,.065],graphite,.01,[0,s*.33,0])
    b.box([s*.173,a+.033,z+.012],[.022,.005,.024],s>0?amber:pale,.002)
    b.rod([s*.161,a+.022,z+.02],[s*.161,a+.032,z+.02],.0035,alloy)
    b.rod([s*.19,a,z],[s*.208,a,z-.007],.027,metal,12)
    const end=bike?.317:.333
    b.rod([s*(end-.02),a,z-.047],[s*end,a,z-.054],.0265,black,14)
    b.rod([s*(end-.008),a,z-.052],[s*(end-.004),a,z-.053],.027,metal,14)
    if(!bike)rear.panel(g,[s*.286,1.17,-.063],.108,.069,s,.361,.95)
  }
  if(bike){
    b.rod([0,1.03,-.083],[0,1.103,-.078],.022,trim,14)
    for(const s of sides)b.box([s*.084,1.038,-.086],[.021,.057,.047],black,.01)
    b.oval([.145,1.112,-.091],[.032,.021,.032],chrome)
    b.ring([.145,1.105,-.091],.032,.002,brushed,'y')
    b.rod([.145,1.127,-.091],[.145,1.134,-.091],.006,black)
    b.box([.171,1.09,-.132],[.02,.012,.028],trim,.005)
    display(g,b,d.gauge.material,[0,1.112,-.079],.146,.072,.643)
  }else{
    display(g,b,d.gauge.material,[0,1.11,-.172],.158,.078,.766,chrome)
    for(const s of sides){
      b.rod([s*.107,1.046,-.078],[s*.146,1.046,-.078],.028,alloy,12)
      b.rod([s*.118,1.046,-.078],[s*.135,1.046,-.078],.029,graphite,12)
    }
  }
}
function rim(b:Batch,k:RideKind){
  const r=isCart(k)?.164:.166
  b.ring([0,0,0],r,.019,0x242932,'z',64,10)
  b.ring([0,0,-.012],r-.012,.0016,brushed,'z',60,4)
  b.box([0,0,-.015],[.129,.092,.047],graphite,.021)
  b.box([0,0,-.037],[.099,.065,.013],0x303a44,.006)
  b.ring([0,0,-.045],.018,.0026,alloy,'z',20)
  b.path([[-.011,.004,-.046],[0,-.005,-.046],[.011,.004,-.046]],.0024,chrome)
  b.box([0,r,-.001],[.012,.044,.044],k==='coupe'?0xff693e:pale,.005)
  for(const s of sides){
    b.path([[s*.046,-.029,-.021],[s*.096,-.002,-.017],[s*.15,.009,-.012]],.007,alloy)
    b.box([s*.1,.011,-.011],[.071,.041,.023],trim,.011,[0,0,s*.074])
    b.box([s*.098,.013,-.024],[.044,.024,.006],black,.003)
    for(let i=-1;i<=1;i++)b.box([s*(.098+i*.011),.013,-.028],[.005,.003,.002],i===0?pale:chrome)
    b.path([[s*.029,-.029,-.021],[s*.012,-.093,-.015],[s*.021,-.154,-.009]],.006,brushed)
    for(let i=0;i<39;i++){
      const a=(.17+i*.07),x=sin(a)*s*(r-.011),y=cos(a)*(r-.011)
      b.rod([x,y,-.015],[x+s*cos(a)*.005,y-sin(a)*.005,-.015],.00085,k==='coupe'?0xdc8053:alloy,4)
    }
  }
}
function cockpit(g:T.Group,b:Batch,d:Dials,rear:RearView,k:RideKind){
  const {seat:[x,y,z]}=vehicleSpecs[k],van=k==='van',cart=isCart(k)
  if(k==='fork'){
    b.box([0,1.496,.089],[.319,.158,.089],trim,.021)
    display(g,b,d.gauge.material,[0,1.499,.011],.238,.113,.287)
    for(const s of [-1,1])rear.panel(g,[s*.52,1.594,.05],.077,.138,s)
    return
  }
  const paint=k==='coupe'?0xc15636:van?0xb0bdc4:0x326598
  const dash=cart?y+.356:van?1.151:.854,at=cart?z+.66:van?1.46:.381
  b.box([x,dash+.012,at+.117],[.354,.149,.122],black,.042)
  b.box([x,dash+.085,at+.077],[.355,.025,.076],trim,.012,[.116,0,0])
  display(g,b,d.gauge.material,[x,dash,at],.207,.098,.521)
  // Centre stack, tactile controls, vents and seam. Their fixed parts do
  // not turn with the steering column.
  const centre=van?1.265:cart?z+.824:.429
  const cy=van?1.159:cart?1.225:.913
  const cw=cart?.286:.281
  if(cart)b.box([0,1.102,centre+.063],[.312,.253,.094],black,.032)
  display(g,b,d.guide.material,[0,cy,centre],cw,.145,.172,cart?brushed:dark)
  b.box([0,cy-.13,centre+.023],[.31,.103,.072],graphite,.019)
  b.box([0,cy-.127,centre-.016],[.281,.055,.014],black,.006)
  for(const s of sides){
    b.rod([s*.119,cy-.125,centre-.012],[s*.119,cy-.125,centre-.029],.022,chrome,18)
    b.rod([s*.119,cy-.125,centre-.027],[s*.119,cy-.125,centre-.032],.019,trim,18)
    b.box([s*.119,cy-.111,centre-.034],[.002,.007,.002],white)
    b.rod([x+s*.049,y+.347,z+.531],[x+s*.202,y+.394,z+.498],.009,black,10)
    b.rod([x+s*.141,y+.387,z+.511],[x+s*.216,y+.39,z+.498],.015,trim,10)
    for(let i=0;i<3;i++){
      const a=s*(.023+.027*i)
      b.box([a,cy-.127,centre-.027],[.023,.029,.011],trim,.004)
      b.box([a,cy-.127,centre-.033],[.011,.003,.003],pale)
    }
    const width=cart?.697:van?.763:.849,mY=cart?1.363:van?1.224:.952
    const mZ=cart?vehicleSpecs[k].length/2-.289:van?1.31:.58
    rear.panel(g,[s*(width+.056),mY,mZ-.097],cart||van?.105:.155,cart||van?.181:.103,s)
    if(!cart){
      const x=s*.636,h=van?1.033:.846,u=van?1.295:.434
      b.box([x,h,u],[.135,.089,.079],brushed,.02)
      b.box([x,h,u-.027],[.119,.075,.036],dark,.016)
      for(let j=-2;j<=2;j++)b.box([x,h+j*.012,u-.044],[.104,.005,.011],trim)
      b.box([x,h,u-.054],[.022,.007,.014],alloy,.003)
      const inX=s*(van?.706:.754),f=van?.934:-.005
      b.box([inX,cy-.135,f],[.071,.142,.95],graphite,.026)
      b.box([inX-.041*s,cy-.104,f],[.016,.009,.931],paint,.003)
      b.box([inX-.042*s,cy-.141,f+.21],[.035,.042,.171],black,.013)
      b.box([inX-.053*s,cy-.137,f+.213],[.021,.016,.134],alloy,.006)
    }
  }
  if(!cart){
    b.box([0,cy-.093,centre+.057],[1.283,.129,.064],graphite,.019)
    b.box([0,cy-.086,centre+.019],[1.291,.012,.011],paint,.003)
    b.box([0,cy-.109,centre+.017],[1.29,.006,.014],alloy,.002)
  }
  // Central live rear view set in a soft-edged housing.
  const mx=.071,my=cart?1.777:van?1.656:1.314,mz=cart?z+.75:van?1.478:.337
  b.rod([mx,my,mz+.031],[mx,my+.168,mz-.054],.016,black)
  b.box([mx,my,mz],[.263,.081,.045],black,.018)
  rear.panel(g,[mx,my,mz-.024],.24,.063,0,.025,.22)
}
export function makeTrim(k:RideKind,d:Dials,rear:RearView){
  const fixed=new T.Group(),moving=new T.Group()
  const a=new Batch(),b=new Batch()
  fixed.name='驾驶舱';moving.name='转向组件'
  if(isCycle(k))controls(moving,b,d,rear,k)
  else{rim(b,k);cockpit(fixed,a,d,rear,k)}
  finish(fixed,a);finish(moving,b)
  const glass=hasGlass(k)?wetGlass(k):null
  if(glass)fixed.add(glass.unit)
  return {fixed,moving,glass}
}
