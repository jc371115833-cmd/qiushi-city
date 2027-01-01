import {readLocal as read,writeLocal} from './storage'

// Only an explicitly enabled web build talks to its own origin. No save data.
type Send=(payload:Record<string,string|number>)=>void
function randomId(){
  try{return crypto.randomUUID()}catch{return ''}
}
export class PlayStats {
  private play=''
  private attempt?:{id:string,job:string}
  private active=false
  private stamp=0
  private elapsed=0
  private seq=0
  private places=new Set<number>()
  constructor(private send:Send,private id:()=>string=randomId){}
  enter(now:number){
    // Changing outfits or spawns resumes a play. Opt-out discards it.
    if(this.play)return
    this.play=this.id()
    if(!this.play)return
    this.places.clear();this.elapsed=0;this.seq=0
    this.attempt=undefined;this.stamp=now;this.active=true
    this.publish('enter')
  }
  private publish(event:string){
    this.send({event,play:this.play,seconds:Math.floor(this.elapsed/1000),seq:++this.seq})
  }
  update(now:number,active:boolean){
    if(!this.play)return
    if(this.active===active&&(!active||now-this.stamp<15000))return
    if(this.active)this.elapsed+=Math.max(0,Math.min(now-this.stamp,30000))
    this.active=active;this.stamp=now
    this.publish(active?'beat':'pause')
  }
  exit(now:number){
    if(!this.play)return
    if(this.active)this.elapsed+=Math.max(0,Math.min(now-this.stamp,30000))
    if(this.attempt)this.job(this.attempt.job,'abort')
    this.publish('exit')
    this.discard()
  }
  // Opting out discards the current identifiers without sending a final event.
  discard(){
    this.play='';this.attempt=undefined;this.places.clear()
  }
  place(place:number){
    if(!this.play||this.places.has(place))return
    this.places.add(place)
    this.send({event:'place',play:this.play,place})
  }
  job(job:string,status:'start'|'win'|'loss'|'abort'|'replace'){
    if(!this.play)return
    if(status==='start'){
      const id=this.id()
      this.attempt=id?{id,job}:undefined
    }
    if(this.attempt?.job!==job)return
    this.send({event:'job_'+(status==='replace'?'abort':status),play:this.play,job,attempt:this.attempt.id})
    if(status!=='start')this.attempt=undefined
  }
}

const optOut='qiushi.stats.off',browserId='qiushi.stats.id'
const lifetime=90*86400000
// Match the collector's UUID v4 check so a corrupted ID cannot silently
// invalidate every event for the rest of its lifetime.
const uuid=/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/
const privacyRequested=()=>navigator.doNotTrack==='1'||(navigator as Navigator&{globalPrivacyControl?:boolean}).globalPrivacyControl

export function storedVisitor(raw:string|null|undefined,now=Date.now()){
  const [id,expiry]=(raw??'').split('|')
  const until=Number(expiry)
  if(uuid.test(id)&&Number.isSafeInteger(until)&&until>now&&until<=now+lifetime&&raw===id+'|'+until)
    return {id,until}
  return undefined
}

// Areas with a language selector can redraw the optional privacy control
// without reinitialising analytics or causing any network or storage writes.
type StatsLanguage={
  tr:(zh:string,en:string)=>string
  watch:(update:()=>void)=>void
}
export function enableStats(anchor:Element|null,language?:StatsLanguage):PlayStats|undefined {
  if(import.meta.env.MODE==='portable'||import.meta.env.VITE_ANALYTICS!=='1')return
  const area=document.documentElement.dataset.area
  if(!area||!anchor)return
  if(!/^https?:$/.test(location.protocol)||!globalThis.crypto?.randomUUID)return
  if(privacyRequested())return

  let disabled=read(optOut)==='1',visitor='',page='',persistent=false,expires=0
  const stats=new PlayStats(send)
  const button=document.createElement('button')
  const tr=(zh:string,en:string)=>language?.tr(zh,en)??zh
  const label=()=>{button.textContent=tr('匿名统计 · '+(disabled?'关':'开'),'Analytics · '+(disabled?'Off':'On'))}

  function send(fields:Record<string,string|number>){
    if(disabled||privacyRequested()||read(optOut)==='1')return forget()
    // An open tab can miss storage events while frozen. Never reconnect a
    // previous attempt or session to a replacement browser identifier.
    if(visitor&&(Date.now()>=expires||persistent&&read(browserId)!==visitor+'|'+expires)){
      if(fields.event!=='enter')return forget()
      visitor='' // A fresh play already has a new ID and can start a new page.
    }
    if(!visitor&&fields.event==='enter')view()
    if(!visitor)return
    try{
      void fetch('/_qiushi',{method:'POST',mode:'same-origin',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,
        headers:{'Content-Type':'application/json'},body:JSON.stringify({visitor,page,area,...fields})}).catch(()=>{})
    }catch{/* analytics never blocks the game */}
  }
  function forget(){
    stats.discard()
    page=visitor='';persistent=false;expires=0
  }
  function view(renew=false){
    if(privacyRequested()||read(optOut)==='1')return forget()
    // Re-enabling must rotate the ID even if removing it was denied.
    const stored=renew?undefined:storedVisitor(read(browserId))
    page=randomId()
    visitor=stored?.id??randomId()
    if(!page||!visitor)return forget()
    expires=stored?.until??Date.now()+lifetime
    persistent=!!stored||writeLocal(browserId,visitor+'|'+expires)
    send({event:'view'})
  }
  // Only record the action. A character selection, nickname, URL and
  // workshop settings must never be included in the analytics payload.
  window.addEventListener('qiushi-workshop-stats',event=>{
    const action=(event as CustomEvent).detail?.action
    if(['open','detail','start','success','error','enable','disable','uninstall'].includes(action)){
      send({event:'workshop_'+action})
    }
  })
  button.style.marginInline='10px'
  button.onclick=()=>{
    const question=tr(
      '仅统计访问、设备类别、游玩时长、委托结果、到访地标和工坊操作。随机浏览器标识保留 90 天，不读取姓名、学号或存档。\n\n确定'+(disabled?'开启':'关闭')+'匿名统计？',
      'Anonymous analytics record visits, device type, play time, mission outcomes, landmarks visited and workshop actions. A random browser ID lasts 90 days. We do not read your name, student ID or saved game.\n\nTurn '+(disabled?'on':'off')+' analytics?')
    if(!confirm(question))return
    disabled=!disabled
    forget()
    if(disabled)try{localStorage.removeItem(browserId)}catch{writeLocal(browserId,'')}
    if(!writeLocal(optOut,disabled?'1':'0')&&read(optOut)==='1')disabled=true
    if(!disabled)view(true)
    label()
  }
  window.addEventListener('storage',event=>{
    if(event.key!==null&&event.key!==optOut&&event.key!==browserId)return
    if(event.key===optOut)disabled=read(optOut)==='1'
    if(disabled||read(browserId)!==visitor+'|'+expires)forget()
    label()
  })
  label()
  language?.watch(label)
  button.dataset.stats=''
  anchor.after(button)
  if(!disabled)view()
  window.addEventListener('pagehide',event=>event.persisted?stats.update(performance.now(),false):stats.exit(performance.now()))
  return stats
}
