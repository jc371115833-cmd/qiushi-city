import type {RideKind} from './simulation/vehicleSpecs'
import type {Response as PeerResponse} from '../../../gameplay/reaction'
import type {Job} from './content'
import type {V2,V3} from './math'
export type Ride={kind:RideKind,x:number,z:number,yaw:number,deck?:number,paint?:string,temporary?:boolean,raised?:number}
export type Player=V3&{
  vx:number;vy:number;vz:number;yaw:number;speed:number;steer:number;lean:number;tilt:number;cadence?:number;
  boost:number;boosting:boolean;braking:boolean;sliding:boolean;grounded:boolean;gliding:boolean;
  ride:Ride|null;clock:number;air:number;airStart:V2;motion:number;action:'wave'|'throw'|'dance'|'bench'|'none';
  jumpLock:number;flip:number;padLock:number;stuck:number
}
export type Controls={
  x:number,forward:number,yaw:number,pitch:number,fast:boolean,brake:boolean,jump:boolean,aim:boolean,
  release:boolean,look:boolean,dash?:boolean,chest:boolean,chestRelease:boolean
}
export function neutral(yaw=0):Controls{return {x:0,forward:0,yaw,pitch:0,fast:false,brake:false,jump:false,aim:false,release:false,look:false,chest:false,chestRelease:false}}
export type Sfx='tap'|'clap'|'start'|'ring'|'success'|'fail'|'crash'|'kick'|'whoosh'|'cat'|'pop'|'collect'|'horn'|'bell'|'shoot'|'impact'|'photo'|'alarm'|'skid'|'step'|'firework'|'land'|'boost'|'shutter'|'whistle'|'swoosh'|'bounce'|'rim'|'swish'|'splash'
export type FXType='confetti'|'paper'|'spark'|'dust'|'air'|'firework'|'wave'|'leaf'|'heart'|'smoke'
export type HillScore={pages:number,peak:number,chain:number,missed:number[],challenge?:import('./activities/sports/downhillChallenge').HillChallenge}
export type Result={job:Job,calls?:number,cargo?:import('./activities/delivery/loader').CargoScore,climb?:import('./activities/sports/cycling').ClimbScore,hill?:HillScore,win:boolean,reason:string,time:number,best:boolean,prize:number,medal:number,first:boolean}
export type Event=
  | {type:'sfx',name:Sfx,vol:number}
  | {type:'fx',kind:FXType,x:number,y:number,z:number,size:number}
  | {type:'toast',title:string,comment?:string,tone?:'ok'|'bad'|'plain'|'gold'}
  | {type:'bubble',x:number,y:number,z:number,text:string}
  | {type:'activity',job:Job}
  | {type:'talk',name:string,text:string,face:number}
  | {type:'result',result:Result}
  | {type:'camera',yaw:number,pitch?:number}
  | {type:'shake',power:number}
  | {type:'save'}
  | {type:'wave'}
  | {type:'aerial'}
  | {type:'concert'}
  | {type:'print'}
  | {type:'eagle'}
  | {type:'lunch'}
  | {type:'season',counter:number}
  | {type:'shop',counter:number}
  | {type:'street',post:number}
  | {type:'library',page:import('./activities/study/reading').Page}
  | {type:'lift'}
  | {type:'defense'}
  | {type:'rc'}
  | {type:'court'}
  | {type:'swim'}
  | {type:'photo',blossom?:boolean}
  | {type:'jobState',id:Job['id'],status:'start'|'replace'|'abort'|'win'|'loss'}
  | {type:'place',placeId:number,name:string,zone:string,first:boolean}
  | {type:'celebrate'}
export type Dispatch=(e:Event)=>void
import {groundY} from './world/relief'
export function spawnPlayer():Player{
  return {x:1.4,z:18.6,y:groundY(1.4,18.6),vx:0,vy:0,vz:0,speed:0,yaw:0,steer:0,lean:0,tilt:0,boost:100,
    boosting:false,braking:false,sliding:false,grounded:true,gliding:false,ride:null,clock:0,air:0,
    airStart:{x:0,z:0},motion:0,jumpLock:0,action:'none',flip:0,padLock:0,stuck:0}
}
export type SolidProp=V3&{kind:'box'|'cone'|'bin'|'ball'|'barrier';vx:number;vy:number;vz:number;home:V2;rot:number;yaw:number;spin:number;radius:number;hit:number;lifted?:boolean;knocked:boolean;course:boolean}
export type Plane=V3&{vx:number,vy:number,vz:number,life:number,hit:boolean}
export type Peer=V2&{angle:number,name:string,seed:number,clock:number,panic:number,running:boolean,moving:boolean,talk:number,route:V2[],leg:number,npc:boolean,line?:string,
  reaction?:PeerResponse}
export type Traffic=Ride&{urban?:{lane:number,pace:number,cross?:boolean},speed:number,route:V2[],leg:number,pause:number,clock:number}
export type Patrol=V2&{
  yaw:number,v:number,target:V2[],refresh:number,stuck:number,id:number,
  role:'tail'|'cut'|'ahead',steer:number,braking:boolean,reverse:number,
  mode:'follow'|'intercept'|'search',sweep:number,range:number,visible:boolean,
  fan:V2[],beam:number,impact:number,slip:number,brakeTime:number,destination?:V2
  passing:'clear'|'close'|'hit'|'bonus'
}
export type Season={job:Job,meetup?:import('./activities/study/meetup').Meetup,cargo?:import('./activities/delivery/loader').StackRun,climb?:import('./activities/sports/cycling').Climb,descent?:import('./activities/sports/downhill').Downhill,index:number,elapsed:number,remaining:number,spilled:number,cones:number,countdown:number,warning:number,strikes:number,lap:number[][],ballTime:number}
export type Action={label:string,kind:'offer'|'meetup'|'cat'|'talk'|'car'|'exit'|'bench'|'stand'|'bell'|'photo'|'springPhoto'|'pad'|'ball'|'shop'|'parcel'|'lunch'|'print'|'printRoute'|'eagle'|'season'|'buffet'|'diningChair'|'hoops'|'swim'|'spray'|'hike'|'soar'|'outsideSteps'|'street'|'library'|'readingChair'|'studySeat'|'lecture'|'lectureSeat'|'rc'|'mathLift'|'wave'|'aerial'|'concert',ref:number}
