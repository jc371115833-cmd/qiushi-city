import {createInteraction} from '../../../../gameplay/interaction'
import {durations} from '../../../../engine/avatar/gestures.js'
import type {Game} from '../game'
import {dist,heading,move} from '../math'
import type {Peer} from '../state'
import type {Campus} from '../world/campus'
import {padY} from '../world/grades'
import {groundY} from '../world/relief'
import {poolWalk} from '../world/sports/swimming'
import {landscapeFloor} from '../world/survey'
import {shopFloor} from '../world/streets/service'
import {laboratorySteps} from '../world/buildings/hillHalls'
import {gateSteps} from '../world/buildings/gateHalls'
import {zhiSteps} from '../world/buildings/zhiquan'
import {traceSight} from './sight'

// The renderer and interactions must agree about the ground below a passerby.
export function walkingSurface(x:number,z:number){
  const excess=Math.max(poolWalk(x,z),landscapeFloor(x,z),shopFloor(x,z),laboratorySteps(x,z),gateSteps(x,z),zhiSteps(x,z)),soil=groundY(x,z)
  return excess>0?Math.max(soil,padY(x,z)+excess):soil
}

export function campusInteraction(g:Game,onStrike:()=>void){
  // Keep identity across frames, but sample the current height only for nearby people.
  const actors=g.crowd.peers.map(peer=>({
    peer,
    get position(){
      const {x,z}=peer
      return {x,y:walkingSurface(x,z),z}
    },
    get action(){return peer.reaction}
  }))
  return createInteraction({
    position:()=>g.p,
    people:()=>actors.filter(({peer})=>(!peer.npc||!g.active)&&dist(peer,g.p)<6.3),
    clear:(a,b)=>traceSight(g.world,{...a,y:a.y+1.1},{...b,y:b.y+1.1})>=dist(a,b)-.01,
    react:({peer:n},kind,from)=>{
      n.angle=heading(n,from)
      n.moving=false
      n.talk=n.panic=0
      n.reaction={kind:kind==='kick'?'fall':kind,time:0}
      if(kind!=='wave')onStrike()
      g.send({type:'bubble',x:n.x,y:2.16,z:n.z,text:kind==='wave'?'嗨，同学！':kind==='hit'?'哎哟！':'这招体育课教过吗？'})
      g.sfx(kind==='wave'?'pop':kind==='hit'?'clap':'kick',.63)
    },
    notify:text=>g.toast(text)
  })
}

export function reacting(world:Campus,n:Peer,dt:number){
  const r=n.reaction
  if(!r)return false
  r.time+=dt
  const duration=r.kind==='fall'?1.65:durations[r.kind]
  if(r.time>=duration){n.reaction=undefined;return false}
  // Quest givers must stay at their mapped markers. Walkers resume their old route.
  if(!n.npc&&r.kind!=='wave'&&r.time<.3){
    const next=move(n,n.angle,-(r.kind==='fall'?3.8:1.7)*(1-r.time/.3)*dt)
    const y=walkingSurface(next.x,next.z)
    if(Math.abs(y-walkingSurface(n.x,n.z))<.25&&!world.hit(next.x,next.z,.26,y,1.7))Object.assign(n,next)
  }
  n.clock+=dt
  return true
}
