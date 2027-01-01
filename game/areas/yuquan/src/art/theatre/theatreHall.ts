import * as T from 'three'
import {Batch,textPlate,tint} from '../core/mesh'
import {rankWidth,apron,stageY,sideStairs,stageRun,baseY,TX,TZ,axis} from '../../world/buildings/theatre'
import {lerp,rng,PI} from '../../math'
import {seating} from './theatreSeats'
import {foyer} from './theatreLobby'
import {theatreFinish,type TheatreFinish} from './theatreFinish'
import type {PlayerVisual} from '../people/playerVisual'
import {ensemble} from './ensemble'
import {lighting,audience} from './showLights'
import type {Encore} from '../../activities/concert/encore'
import {concertScreen} from './concertScreen'

function auditorium(root:T.Group,f:TheatreFinish){
  const b=new Batch(),oak=b.get(f.wood),g=b.get(f.plain),glow=b.get(f.glow),drape=b.get(f.velvet)
  const red='#924b31',grey='#e5dad0',black='#231c26',random=rng(526)
  for(const side of [-1,1]){
    for(let i=0;i<7;i++){
      const u=side*(14.795+i*.222)
      g.box(u,7.886,-32.876,.231,16.06,3.738,grey)
    }
    oak.box(side*13.125,7.968,-31.986,.214,5.74,1.566,'#a57961',0,2.12)
    oak.box(side*12.653,3.489,-33.91,1.234,6.332,6.212,'#bd946f',0,2.56)
    g.box(side*14.741,11.364,-34.652,3.363,8.926,.312,'#b79171')
    oak.box(side*14.585,13.204,-31.171,3.036,5.522,.444,'#b48568',0,2.23)
    const sign=textPlate('楼座',1.305,.453,{color:'#ffedb0',emissive:.98,bg:'#4c3b37'})
    sign.position.set(14.351*side,9.791,-34.443);root.add(sign)
    for(let i=0;i<7;i++){
      const start=34.57+3.064*i,end=start+3.069
      const a:[number,number]=[rankWidth(start)*side,-start],p:[number,number]=[rankWidth(end)*side,-end]
      oak.wall(a,p,.317,7.749,15.938,i%2===1?'#e0ac88':'#dca484',3.16)
      g.wall(a,p,.371,2.19,3.686,'#8f6853')
      g.wall(a,p,.418,.601,.502,'#49302c')
      for(let j=0;j<13;j++){
        const d=lerp(start,end,j/13)
        oak.box((rankWidth(d)-.236)*side,2.546,-d,.133,3.47,.145,tint('#bb916c',random()*.23+.834),.166*side,2.691)
      }
      g.wall(a,p,.461,4.125,.068,'#815137')
      g.box((rankWidth(start)-.145)*side,9.36,-start,.087,10.99,.037,'#855847',.166*side)
      if(i%2){
        const d=start+1.095
        g.box((rankWidth(d)-.231)*side,7.411,-d,.282,.75,.332,'#956649',.166*side)
        glow.box((rankWidth(d)-.39)*side,7.482,-d,.061,.548,.303,'#ffdda1',.166*side)
      }
    }
    g.box(10.813*side,8.127,-61.893,.414,16.642,13.937,black)
    for(let j=0;j<11;j++){
      const d=54.977+j*.775
      for(let k=0;k<3;k++)drape.pole(side*(10.45-.039*(k%2)),stageY,-d-.233*k,.257,.239,11.063,k===0?'#481e2c':'#341821',6)
    }
    // Splayed side walls and dark speaker grille below the relay screens.
    const a=-.323*side
    oak.box(side*10.132,7.315,-55.673,3.463,14.63,1.12,'#d19a71',a,2.994)
    oak.box(side*8.659,7.308,-55.126,.68,14.619,1.33,'#e8ba93',0,2.268)
    g.box(side*10.04,2.921,-54.95,1.447,2.882,.286,'#533b38',a)
    for(let j=0;j<34;j++)g.box(side*10.003,1.602+j*.078,-54.783,1.38,.025,.057,'#2d2829',a)
    oak.box(8.406*side,7.524,-55.17,.191,14.622,.373,'#9e6147')
    for(let j=0;j<10;j++)g.box(side*8.96,1.123+j*1.32,-55.018,.615,.029,1.235,'#af765e')
    g.box(side*10.027,6.089,-54.893,3.66,2.183,.284,'#0d0e14',a)
    const exit=textPlate('安全出口',1.037,.246,{emissive:.958,color:'#caffd4',bg:'#235b43'})
    exit.position.set(10.31*side,3.24,-49.19)
    exit.rotation.y=side*(-PI/2+.168)
    root.add(exit)
    oak.box(11.361*side,1.868,-49.14,.205,3.048,1.941,'#473431',.157*side,2.18)
  }
  g.box(0,10.934,-55.409,17.382,2.241,.793,'#522637')
  g.box(0,13.931,-55.209,19.722,4.232,1.238,'#dfae8c')
  oak.box(0,12.298,-54.72,20.64,.83,1.011,'#bc8f76',0,2.172)
  g.box(0,11.841,-54.745,20.637,.142,1.05,'#f0d6bf')
  g.box(0,7.532,-66.491,23.849,16.577,1.396,'#181420')
  g.box(0,15.878,-60.002,24.1,.583,14.352,'#1c1a22')
  g.box(0,15.839,-42.44,32.854,.416,24.17,grey)
  for(let i=0;i<8;i++){
    const d=31.967+2.919*i,h=15.51-.283*i
    const half=rankWidth(d)
    g.box(0,h-.24,-d,half*2+.224,.913,2.469,'#e6d3bf')
    g.box(0,h-.704,-d+.592,half*2+.227,.072,.074,'#755747')
    glow.box(0,h-.344,-d-1.309,half*2+.28,.115,.208,'#ffe4af')
    for(let j=-4;j<=4;j++){
      const u=half*j*.207
      g.pole(u,h-.743,-d,.207,.223,.067,'#493b3c')
      glow.pole(u,h-.751,-d,.124,.156,.017,'#fff5d9')
    }
  }
  for(const sign of [-1,1]){
    g.box(sign*7.59,10.668,-30.99,14.09,9.591,.364,'#b48568')
    for(let j=0;j<30;j++)oak.box(sign*(j*.482+.322),9.443,-31.27,.107,6.832,.201,'#bf936b',0,2.23)
    for(const offset of [2.15,6.73,10.937]){
      const x=offset*sign
      g.box(x,10.331,-31.429,2.716,1.424,.321,grey)
      g.box(x,10.331,-31.63,2.574,1.295,.111,'#3e5365')
      for(let i=-2;i<=2;i++)g.box(x+i*.459,10.331,-31.709,.044,1.3,.061,'#7397a9')
    }
  }
  g.box(0,4.887,-31.31,4.708,1.287,.465,'#554342')
  for(const k of [-1,1])g.box(k*1.118,4.887,-31.59,2.148,1.133,.089,'#547080')
  g.box(0,11.015,-31.109,1.66,9.462,.307,'#b68566')
  // The first three rows look onto a curved wooden apron with stairs
  // cut into its left and right corners.
  oak.box(0,stageY-.55,-61.297,21.857,1.092,10.92,red,0,2.8)
  for(let j=-24;j<24;j++){
    const a=8.89*j/24,e=8.89*(j+1)/24
    oak.quad([a,stageY,-apron(a)],[e,stageY,-apron(e)],[e,stageY,-55.913],[a,stageY,-55.913],'#c37c53',[a*.421,0,e*.421,.9])
    if(Math.abs(a+e)<13.614){
      oak.wall([a,-apron(a)],[e,-apron(e)],.18,.937,1.126,'#ac5b38',1.98)
      g.wall([a,-apron(a)+.093],[e,-apron(e)+.093],.076,1.453,.082,'#8b472d')
      glow.wall([a,-apron(a)+.098],[e,-apron(e)+.098],.034,.514,.024,'#ed9b4d')
      for(const u of [a,(a+e)/2])g.box(u,.933,-apron(u)+.092,.028,.941,.047,'#6a321f')
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const h=stageY-i*.18,d=apron(sideStairs)-i*stageRun
      oak.box(side*sideStairs,h/2,-d-.159,2.078,h,.329,'#aa6344',0,1.59)
      g.box(side*sideStairs,h-.024,-d,2.082,.044,.062,'#dc9559')
    }
  }
  b.finish(root,false,false)
}

export function theatreHall(avatar:PlayerVisual){
  const root=new T.Group(),room=new T.Group(),lobby=new T.Group()
  root.name='永谦剧场'
  root.position.set(TX,baseY,TZ);root.rotation.y=-axis;root.userData.surveyed=true
  root.add(room,lobby)
  const f=theatreFinish()
  foyer(lobby,f)
  const seatDetail=seating(room,f)
  auditorium(room,f)
  const screen=concertScreen(room),lights=lighting()
  room.add(lights.root)
  let band:ReturnType<typeof ensemble>|undefined,fans:ReturnType<typeof audience>|undefined,performing=false
  return {root,update(u:number,d:number,h:number,night:number,run?:Encore|null){
    root.visible=d> -115&&d<73&&Math.abs(u)<97&&h<47
    // Leaving can also teleport the camera outside the hall in this frame.
    if(!run&&performing&&band&&fans){
      band.finish()
      band.root.visible=fans.root.visible=performing=false
      lights.run();screen(0,0,0,'#65ceff')
      f.tint.value.set('#65ceff')
    }
    if(!root.visible)return
    room.visible=d>12&&Math.abs(u)<27&&h<17.1
    if(room.visible)seatDetail(u,d,h)
    if(run){
      if(!band||!fans){
        band=ensemble(f,avatar);fans=audience()
        room.add(band.root,fans.root)
      }
      band.root.visible=fans.root.visible=true
      band.tick(run);fans.update(run.time)
      const hue=lights.run(run),k=run.state==='ready'?0:1
      f.clock.value.set(run.time,Math.exp(-(run.time%.5)*9.84)*k,night,k)
      f.tint.value.set(hue)
      screen(run.time,k,run.intensity,hue)
      performing=true
    }else f.clock.value.set(0,0,night,0)
  }}
}
