import {createInteraction} from '../../../../gameplay/interaction'
import {EVASION,respond,stepReaction} from '../../../../gameplay/reaction'
import type {Game} from '../game'
import {dist,heading} from '../math'
import type {Peer} from '../state'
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
    onStrike,
    react:({peer:n},kind,from,returningPaper)=>{
      n.angle=heading(n,from)
      n.moving=false
      n.talk=n.panic=0
      let previous=walkingSurface(n.x,n.z)
      n.reaction=respond(kind,n,from,n.seed,n.npc?undefined:(x,z)=>{
        const y=walkingSurface(x,z)
        if(Math.abs(y-previous)>.22||g.world.hit(x,z,.34,y,1.7))return false
        previous=y
        return true
      })
      if(returningPaper)return
      g.send({type:'bubble',x:n.x,y:2.16,z:n.z,text:kind==='wave'?'嗨，同学！':kind==='hit'?'哎哟！':'这招体育课教过吗？'})
      g.sfx(kind==='wave'?'pop':kind==='hit'?'clap':'kick',.63)
    },
    notify:text=>g.toast(text)
  })
}

export function reacting(n:Peer,dt:number){
  const r=n.reaction
  if(!r)return false
  if(!stepReaction(r,n,dt)){
    n.reaction=undefined
    if(r.kind!=='wave'&&!n.npc&&n.route.length)n.panic=EVASION.seconds
    return false
  }
  n.clock+=dt
  return true
}
