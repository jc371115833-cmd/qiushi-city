import {advanceHour,displayHour,phaseAt as worldPhase,phaseHour} from '../../../engine/daylight'
import {getControlScheme,playAction,type ControlScheme,type GameAction} from '../../../engine/controls'
import {mountainLooks,type Profile} from '../../../gameplay/profile'
import {looks} from '../../../engine/avatar/wardrobe.js'
import type {Game} from './game'

// The journal uses a local three-colour index for readers of the preview.
// The global wardrobe uses stable ids, including looks without a local slot.
export const starters=mountainLooks.map(id=>looks.findIndex(look=>look.id===id))
// A storage event can refresh the live profile while the picker stays open.
export function starterOutfit(profile:Profile){
  const {state,look,face}=profile
  return {look,face,save(){return profile.choose(this.look,this.face,state)}}
}
const phases={day:0,dusk:1,night:2} as const
export const phaseAt=(hour:number)=>phases[worldPhase(hour)]
export const hours=[phaseHour.day,phaseHour.dusk,phaseHour.night] as const

export function mountainTime(game:Game,profile:Profile,preview:string|null=null){
  let hour=profile.state.clock,automatic=profile.state.autoTime
  function set(next:number){
    hour=next
    // Only the real time goes into the local journal and travelling profile.
    game.journal.time=phaseAt(hour)
  }
  set(hour)
  return {
    get hour(){return displayHour(hour,preview,false)},
    tick(dt:number){if(automatic)set(advanceHour(hour,dt))},
    stage(){profile.stage({clock:hour})},
    apply(){
      if(profile.state.clock!==hour||automatic!==profile.state.autoTime)preview=null
      automatic=profile.state.autoTime
      set(profile.state.clock)
    },
    cycle(){
      const next=hours[(phaseAt(displayHour(hour,preview,false))+1)%hours.length]
      const status=profile.update({clock:next,autoTime:false})
      if(status!=='changed'){
        preview=null
        automatic=false
        set(next)
      }
      return status
    },
  }
}

// Local actions are also used by the HUD. Only physical key events are
// remapped, so a touch control cannot acquire a different meaning on T.
const commands:Partial<Record<GameAction,string>>={
  interact:'e',mount:'f',missions:'n',perspective:'v',character:'c',map:'m',travel:'travel',
  garage:'garage',how:'h',weather:'settings',photo:'p',reset:'r',escape:'escape',
  hideHud:'hide',full:'full',buildings:'b',pin:'k',view0:'1',view1:'2',view2:'3',jump:' ',
  wave:'g',kick:'l',punch:'punch',selfie:'6',life:'life',boost:'boost',item:'item',
}
const other:Record<string,string>={
  Enter:'enter',NumpadEnter:'enter',
  ArrowLeft:'arrowleft',ArrowRight:'arrowright',ArrowUp:'arrowup',ArrowDown:'arrowdown',
}
export function shortcut(code:string,scheme:ControlScheme=getControlScheme(),shift=false,driving=false){
  // E resolves the actual interaction in act(), including mounts on either layout.
  const action=playAction(code,shift,driving,scheme)
  if(action==='horn'||action==='rear'||action==='recall')return action
  if(action==='reset'&&scheme==='legacy')return 'recall'
  return action?commands[action]:Object.hasOwn(other,code)?other[code]:undefined
}
