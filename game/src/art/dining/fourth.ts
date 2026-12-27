import * as T from 'three'
import {Batch} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {frame,angle,base,at,local,inFourth,sets,length,eave,mainDepth,deck} from '../../world/dining/fourth'
import {glazing} from './yishan'
import {yFinish} from './yishanFinish'
import {furniture} from './mealSeats'
import {hallRoof,longWindows,serviceCourt} from './fourthShell'
import {fourthEntry} from './fourthEntry'
import {fourthLine,fourthMenu} from './fourthKitchen'
import {decks,fourthStairs} from './fourthStairs'
import {ceiling,pillars} from './fourthLights'
import {fourthRoom} from './fourthRooms'

// Light from the long south windows and the end doors. Use local metres
// for the window reveals, columns, pendants and contact near the floor.
const lighting=`
  vec3 n=normalize(mealN)*(gl_FrontFacing?1.:-1.);
  vec3 eye=normalize(mealEye);
  float x=mealP.x,d=-mealP.z,h=mealP.y;
  bool upper=h>4.705;
  float lowest=upper?4.745:.074;
  float contact=abs(h-lowest);
  float u=max(0.,min(x,51.206-x));
  float bay=abs(mod(x-7.49+3.016,6.032)-3.016);
  float line=min(abs(d-4.664),abs(d-15.722));
  float pier=length(vec2(bay,line));
  float end=min(min(u,max(d-.31,.0)),abs(d-19.55));
  float occ=.64+.36*smoothstep(.01,.9,min(end+.21,pier-.23)+.87*contact);
  float shade=1.-.394*exp(-4.3*contact)*(1.-abs(n.y));
  float reveal=pow(.5+.5*cos(2.084*x-3.142),.57);
  float wall=exp(-.219*max(d-.33,0.))*(.72+.28*reveal);
  float doors=exp(-.273*u-.47*abs(d-(x<25.?17.045:11.54)));
  float day=(1.-.95*mealNight)*(wall+1.06*doors);
  float down=exp(-1.239*bay*bay);
  float strip=pow(.5+.5*cos(3.829*(x-.978)),3.);
  float pair=pow(.5+.5*cos(2.37*(d-1.881)),2.)*exp(-1.86*(bay-1.31)*(bay-1.31));
  float cove=upper?.19+.237*strip:.079+.311*pair+.192*down;
  float service=exp(-.31*abs(d-19.8));
  float close=pow(max(0.,dot(normalize(mealWorldN),eye)),2.);
  vec3 warm=upper?vec3(1.,.827,.641):vec3(1.,.92,.818);
  float face=.946+.255*n.y+.115*n.z-.053*n.x;
  vec3 power=vec3(.674,.637,.602)+warm*(cove+.276*service);
  power+=vec3(.746,.93,1.12)*day*(.957+.294*max(0.,n.z));
  if(!upper&&d>19.51&&h<2.56){
    float windowLight=pow(.5+.5*cos(1.8136*(x-10.043)),3.);
    power*=.374+.396*windowLight+.176*max(n.y,0.);
    power+=vec3(.788,.589,.34)*exp(-2.75*abs(d-20.124))*max(n.y,0.);
  }
  if(upper&&d>19.56&&x>30.75&&x<48.33){
    vec2 lightDist=vec2(mod(x-30.754,5.858)-2.929,d-24.437);
    power+=warm*(.898*exp(-.35*dot(lightDist,lightDist))-.135);
  }
  outgoingLight*=max(power,vec3(.19))*max(.49,face)*occ*shade*mix(.833,1.,smoothstep(.0,.85,contact));
  outgoingLight/=1.+.194*outgoingLight;
  if(contact<.015&&n.y>.85){
    float gleam=pow(1.-sqrt(min(1.,close)),2.);
    float reflection=.025+.136*cove+.11*service;
    outgoingLight+=gleam*(day*vec3(.26,.314,.386)+warm*reflection)*occ;
  }
  #include <opaque_fragment>
`

export function fourthHall(s:Surfaces){
  const root=new T.Group(),details=new T.Group(),room=new T.Group()
  root.name='第四食堂 · 食天一隅'
  root.position.set(frame.a[0],base,frame.a[1]);root.rotation.y=-angle;root.userData.surveyed=true
  const body=new Batch(),near=new Batch(),glass=glazing(),g=body.get(s.trim),r=near.get(s.plain)
  hallRoof(g,r)
  g.box(length/2,eave/2,-mainDepth+.121,length,.999*eave,.243,'#e7e2d8')
  serviceCourt(g,r,body.get(s.glass))
  longWindows(g,r,body.get(glass),deck)
  fourthEntry(details,body,near,s,glass)
  body.finish(root);near.finish(details)
  root.add(details,room)
  const f=yFinish(lighting,'fourth'),common=new Batch(),menu=fourthMenu()
  decks(common,f);fourthStairs(room,common,f)
  common.finish(room,false,false)
  const floors=[false,true].map(upper=>{
    const level=new T.Group(),b=new Batch()
    pillars(b,f,upper);ceiling(b,f,upper)
    fourthLine(b,f,menu,upper);fourthRoom(b,f,upper)
    b.finish(level,false,false);room.add(level)
    return level
  })
  const show=furniture(room,f,sets,[0,deck],true)
  const centre=at(length/2,22.547)
  return {root,update(x:number,y:number,z:number,night:number){
    const d2=(x-centre.x)**2+(z-centre.z)**2
    root.visible=d2<490**2
    if(!root.visible)return
    details.visible=d2<149**2
    room.visible=d2<107**2
    if(!room.visible)return
    const p={x,y,z},h=y-base,{d,u}=local(p),inside=inFourth(p)
    f.night.value=night
    const both=!inside||d<.287||d>18.253&&u<7.592||Math.abs(h-deck)<.343
    floors[0].visible=both||h<=deck
    floors[1].visible=both||h>deck
    show(d2,inside,h,d)
  }}
}
