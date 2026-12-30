import {type Rig,type Batch,PI,TAU,sides,black,tire,trim,chrome,alloy,white,amber,red,shade} from '../../../../../engine/vehicles/vehiclesGeometry'
import {steering} from './vehiclesUtility'

function wheels(rig:Rig,s:number,rear:boolean){
  const r=rear?.284:.337,x=rear?.449:.501,w=rear?.102:.126
  // The pivot is on the rear axle, so a right turn steers the tyres left.
  const knuckle=rig.joint(rear?'steer':'suspension',[x*s,r,rear?-1.223:.129],-.978)
  const hub=knuckle.joint('axle',[0,0,0],r).body
  hub.revolve([[-w,r*.51],[-w,r-.042],[-w+.028,r],[-.02,r],[-.016,r-.011],[.014,r-.011],
    [.019,r],[w-.024,r],[w,r-.037],[w,r*.51],[-w,r*.51]],tire,32)
  for(let i=0;i<23;i++){
    const a=i*TAU/23
    hub.box([0,Math.cos(a)*(r-.009),Math.sin(a)*(r-.009)],[1.51*w,.022,.037],0x2d3237,0,[a,0,.16*s])
  }
  hub.rod([0,0,0],[s*w,0,0],r*.56,alloy,22)
  hub.rod([s*w,0,0],[s*(w+.009),0,0],r*.481,trim,22)
  hub.rod([s*w,0,0],[s*(w+.037),0,0],r*.204,black,12)
  for(let i=0;i<7;i++){
    const a=i*TAU/7,y=r*.337*Math.cos(a),z=r*.337*Math.sin(a)
    hub.rod([s*w,y,z],[s*(w+.026),y,z],.017,chrome,6)
  }
}
function chassis(r:Rig,paint:number){
  const b=r.body
  b.box([0,.374,-.568],[.814,.52,2.038],black,.054)
  b.box([0,.411,-.626],[1.152,.313,.716],paint,.046)
  b.box([0,.246,-.647],[1.119,.072,.696],trim,.012)
  b.box([0,.582,-.935],[.868,.49,.655],trim,.063)
  // Curved battery counterweight with cooling vents and reverse lights.
  b.loft([[-1.69,.416,.483,.194],[-1.658,.508,.571,.361],[-1.556,.579,.568,.398],
    [-1.457,.593,.636,.357],[-1.411,.588,.811,.196],[-1.023,.612,.812,.206],
    [-.908,.56,.818,.198]],paint,.359,24)
  b.box([0,.976,-1.257],[1.13,.136,.582],shade(paint,.655),.063)
  b.box([0,.724,-1.678],[.814,.248,.049],black,.02)
  b.box([0,.752,-1.706],[.537,.168,.016],0x234351,.008)
  r.decals.label(15,[0,.752,-1.717],.482,.157,PI)
  for(let j=0;j<4;j++)b.box([0,.366+j*.047,-1.691],[.547,.022,.04],trim,.006)
  for(const s of sides){
    wheels(r,s,false);wheels(r,s,true)
    b.box([s*.405,.785,-1.673],[.175,.132,.069],black,.016)
    r.tail.box([s*.405,.807,-1.709],[.154,.063,.029],red,.009)
    b.box([s*.405,.751,-1.708],[.149,.036,.022],white,.005)
    b.box([s*.484,.941,-1.597],[.118,.039,.072],amber,.012)
    b.box([s*.532,.681,.097],[.225,.089,.671],paint,.041)
    b.box([s*.582,.465,-.61],[.092,.082,.566],trim,.014)
    for(let j=0;j<8;j++)b.box([s*.512,.572,-.866+j*.069],[.124,.021,.024],alloy,.005)
    for(let i=0;i<7;i++)b.box([s*.597,.772,-1.398+i*.053],[.028,.124,.026],trim,.006,[.29,0,0])
    b.box([s*.61,.895,-1.271],[.012,.034,.446],black)
    b.box([s*.603,.375,-.607],[.01,.084,.467],trim)
    for(let i=0;i<6;i++)b.box([s*.61,.375,-.792+i*.072],[.012,.09,.034],amber,0,[-.47,0,0])
    b.box([s*.499,.856,-.198],[.096,.351,.267],trim,.026)
    b.box([s*.529,.622,-.094],[.072,.18,.284],black,.017)
  }
}
function cab(r:Rig,paint:number){
  const b=r.body
  b.box([0,.718,-.68],[.65,.289,.61],black,.049)
  b.box([0,.856,-.595],[.588,.139,.538],0x36404b,.065)
  b.box([0,1.137,-.876],[.569,.529,.137],trim,.066,[-.124,0,0])
  b.box([0,1.414,-.945],[.389,.164,.103],black,.044,[-.124,0,0])
  for(const s of sides){
    b.box([s*.267,.947,-.56],[.075,.161,.432],black,.03)
    b.rod([s*.503,.811,-1.034],[s*.503,2.075,-1.034],.044,black,8)
    b.rod([s*.49,.706,.173],[s*.485,2.071,.012],.043,trim,8)
    b.box([s*.485,2.062,-.492],[.086,.091,1.402],trim,.019)
    b.path([[s*.491,.985,-.998],[s*.491,1.168,-.891],[s*.491,1.168,-.566]],.023,trim)
    b.path([[s*.52,1.458,.064],[s*.57,1.387,.027],[s*.57,1.028,.049],[s*.502,.984,.133]],.018,black)
    b.box([s*.492,1.924,.098],[.158,.137,.161],black,.02)
    r.head.box([s*.492,1.924,.182],[.124,.104,.021],white,.009)
    b.box([s*.52,1.591,.1],[.092,.165,.068],black,.016,[0,-s*.31,0])
    b.box([s*.52,1.591,.061],[.082,.144,.013],chrome,.008,[0,-s*.31,0])
  }
  for(const z of [-1.131,.139])b.box([0,2.06,z],[1.034,.091,.106],black,.018)
  for(let j=0;j<7;j++)b.box([0,2.057,-.996+j*.154],[.934,.051,.052],trim)
  b.box([0,2.123,-.506],[1.12,.052,1.431],paint,.023)
  b.box([0,2.155,-.533],[.967,.019,1.23],shade(paint,.91),.009)
  b.rod([.377,2.17,-.925],[.377,2.213,-.925],.091,trim,14)
  r.beaconA.rod([.377,2.204,-.925],[.377,2.316,-.925],.072,amber,16)
  b.box([0,.879,.094],[.534,.245,.196],black,.032,[-.203,0,0])
  b.box([0,.982,.055],[.32,.122,.117],trim,.027,[-.168,0,0])
  steering(r,0,1.275,-.117,.164,.698)
  for(let j=0;j<3;j++){
    const x=-.298-j*.063
    b.rod([x,.852,-.164],[x,1.138,-.245+j*.046],.011,alloy)
    b.oval([x,1.146,-.245+j*.046],[.025,.04,.025],j?black:amber)
  }
}

function mast(r:Rig,paint:number){
  const b=r.body
  b.box([0,.361,.401],[.97,.392,.126],trim,.027)
  const rails=r.joint('rails',[0,0,0]).body
  const carrier=r.joint('carriage',[0,0,0]).body
  for(const s of sides){
    b.box([s*.401,1.151,.426],[.11,2.078,.161],trim,.008)
    b.box([s*.424,1.173,.339],[.055,1.988,.03],black)
    b.box([s*.392,1.173,.332],[.017,1.966,.032],alloy)
    b.rod([s*.257,.203,.412],[s*.257,1.306,.412],.061,black,16)
    b.rod([s*.257,1.247,.412],[s*.257,1.328,.412],.07,alloy,16)
    rails.box([s*.32,1.097,.486],[.068,1.936,.131],alloy,.005)
    rails.rod([s*.257,.344,.412],[s*.257,2.024,.412],.037,chrome,16)
    rails.rod([s*.205,2.019,.4],[s*.302,2.019,.4],.094,black,12)
    rails.box([s*.257,1.107,.503],[.027,1.886,.029],black)
    for(let j=0;j<23;j++)rails.box([s*.257,.253+j*.08,.514],[.043,.047,.021],trim)
    carrier.box([s*.472,.494,.557],[.043,.789,.063],black,.009)
    carrier.box([s*.275,.292,.614],[.107,.507,.069],trim,.008)
    carrier.box([s*.275,.068,1.135],[.109,.067,1.084],alloy,.012)
    carrier.box([s*.275,.061,1.686],[.108,.043,.197],chrome,.009,[.102,0,0])
    carrier.box([s*.275,.514,.62],[.123,.062,.097],paint,.014)
    carrier.rod([s*.275,.535,.622],[s*.275,.578,.622],.018,black)
    for(let j=0;j<4;j++)carrier.box([s*(.081+j*.109),.658,.557],[.019,.426,.023],trim)
  }
  b.box([0,2.166,.433],[.92,.065,.132],trim,.011)
  rails.box([0,1.968,.462],[.695,.092,.109],black)
  for(const y of [.206,.432,.873])carrier.box([0,y,.557],[.988,.074,.067],black,.009)
  for(let i=0;i<14;i++)carrier.box([-.433+.066*i,.879,.596],[.029,.057,.019],amber,0,[0,0,-.44])
}
export function forklift(r:Rig,paint:number){
  chassis(r,paint);cab(r,paint);mast(r,paint)
}
export function distantFork(b:Batch,paint:number){
  b.box([0,.538,-.716],[1.06,.75,1.741],paint)
  b.box([0,.847,-1.237],[1.139,.261,.617],paint)
  b.box([0,1.194,-.876],[.557,.58,.102],trim)
  b.box([0,2.104,-.503],[1.103,.086,1.391],paint)
  b.box([0,2.165,.438],[.891,.06,.139],black)
  for(const s of sides){
    for(const z of [-1.221,.13])b.rod([s*.348,.303,z],[s*.595,.303,z],.316,tire,12)
    for(const z of [-1.034,.075])b.box([s*.486,1.406,z],[.068,1.301,.076],trim)
    b.box([s*.381,1.137,.425],[.153,2.09,.152],trim)
    b.box([s*.27,.07,1.136],[.119,.065,1.205],alloy)
  }
}
