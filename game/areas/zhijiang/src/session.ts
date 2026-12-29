import {advanceHour} from '../../../engine/daylight'
import {keyAction,mountShortcut,type ControlScheme,type GameAction} from '../../../engine/controls'
import {mountainLooks,type Profile} from '../../../gameplay/profile'
import {looks} from '../../../engine/avatar/wardrobe.js'
import {consumeArrival} from '../../../gameplay/travel'
import {byId} from './campus'
import type {Game} from './game'

// The journal uses a local three-colour index for readers of the preview.
// The global wardrobe uses stable ids, including looks without a local slot.
export const starters=mountainLooks.map(id=>looks.findIndex(look=>look.id===id))
// A storage event can refresh the live profile while the picker stays open.
export function starterOutfit(profile:Profile){
  const {state,look,face}=profile
  return {look,face,save(){return profile.choose(this.look,this.face,state)}}
}
export function arrivalPoint(){
  const id=consumeArrival('zhijiang')
  return id?byId(id)??byId('gate'):null
}
export const phaseAt=(hour:number)=>hour<5.5||hour>=19.5?2:hour>=17||hour<7?1:0

export function mountainTime(game:Game,profile:Profile){
  let hour=profile.state.clock
  function set(next:number){
    hour=next
    game.journal.time=phaseAt(hour)
  }
  set(hour)
  return {
    get hour(){return hour},
    tick(dt:number){if(profile.state.autoTime)set(advanceHour(hour,dt))},
    stage(){profile.stage({clock:hour})},
    apply(){set(profile.state.clock)},
    cycle(){
      const next=[18,21,10][phaseAt(hour)]
      const status=profile.update({clock:next,autoTime:false})
      if(status!=='changed')set(next)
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
}
const other:Record<string,string>={
  KeyG:'g',KeyL:'l',Digit6:'6',Enter:'enter',NumpadEnter:'enter',
  ArrowLeft:'arrowleft',ArrowRight:'arrowright',ArrowUp:'arrowup',ArrowDown:'arrowdown',
}
export function shortcut(code:string,scheme?:ControlScheme){
  // E resolves the actual interaction in act(), including mounts on either layout.
  if(mountShortcut(code))return 'f'
  const action=keyAction(code,false,scheme)
  return action?commands[action]:Object.hasOwn(other,code)?other[code]:undefined
}
