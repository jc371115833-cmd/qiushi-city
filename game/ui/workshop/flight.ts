import {setWorkshopKey} from '../../platform/gameKeys'
import {isModuleEnabled,moduleSettings,onModulesChanged,reportModuleError,requestModule} from '../../platform/workshop/access'
import type {Camera,Group,Scene} from 'three'
import type {createFlightSpace} from '../../engine/flight/roamingSpace'
import type {FlightOptions} from '../../engine/flight/flightSuit'

type Expansion = typeof import('../../expansions/lingxiao/index')
type Installed = {toggle():void,dispose():void}
const id='lingxiao'

/** The optional board is mounted only while the expansion is enabled.
 * Keep its code out of the base game, including offline Yuquan. */
export function flightBoardOpen(){
  return document.getElementById('lx-board')?.hasAttribute('open')===true
}

/** One binding per campus page. A late import cannot install into a disabled
 * slot. Settings mutate in place so a volume change never interrupts flight. */
export function watchFlight<T extends Installed>(
  install:(module:Expansion,settings:FlightOptions,signal:AbortSignal)=>T,
  load:()=>Promise<Expansion>=()=>import.meta.env?.MODE==='portable'?Promise.reject(Error('Requires the web edition')):import('../../expansions/lingxiao/index')
){
  if(import.meta.env?.MODE==='portable')return {current:undefined}
  const settings:FlightOptions={hotkey:'8',animation:true,effects:true,volume:100}
  let current:T|undefined, controller:AbortController|undefined
  function sync(){
    const saved=moduleSettings(id)
    settings.hotkey=saved.hotkey==='F7'||saved.hotkey==='F9'?saved.hotkey:'8'
    settings.animation=saved.animation!==false
    settings.effects=saved.effects!==false
    settings.volume=typeof saved.volume==='number'?Math.max(0,Math.min(100,saved.volume)):100
    if(!isModuleEnabled(id)){
      controller?.abort()
      controller=undefined
      const last=current
      current=undefined
      last?.dispose()
      return
    }
    if(controller)return
    const {signal}=controller=new AbortController()
    void load().then(module=>{
      if(!signal.aborted&&isModuleEnabled(id))current=install(module,settings,signal)
    }).catch(error=>{
      if(signal.aborted)return
      controller?.abort()
      controller=undefined
      reportModuleError(id,error)
    })
  }
  setWorkshopKey((code,repeat)=>{
    if(settings.hotkey==='8'?code!=='Digit8'&&code!=='Numpad8':code!==settings.hotkey)return false
    if(repeat)return true
    if(current)current.toggle()
    else if(!isModuleEnabled(id))requestModule(id)
    else sync()
    return true
  })
  onModulesChanged(sync)
  sync()
  return {get current(){return current}}
}

type RoamingHost={
  landmarks:readonly {name:string,x:number,z:number,en?:string}[]
  scene:Scene,canvas:HTMLCanvasElement,camera:Camera,mobile:boolean,
  walker:{root:Group,update(dt:number,speed:number,yaw:number,hide:boolean):void},
  active():boolean,available():boolean,prepare():number,notify(text:string):void,
  profile:{state:{volume:number}},english?:()=>boolean,
  landed(p:{x:number,z:number,yaw:number}):void,
  terrain():Parameters<typeof createFlightSpace>[0]
}
export function bindRoamingFlight(host:RoamingHost){
  const slot=watchFlight((module,settings,signal)=>module.createRoamingFlight({...host,terrain:host.terrain(),settings,signal}))
  return {
    get current(){return slot.current},
    get active(){return !!slot.current?.active},
    reset(){slot.current?.reset()},
    clear(){slot.current?.clear()},
    intercept(command:string){return slot.current?.intercept(command)??false},
  }
}
