import {readLocal as read,writeLocal} from './storage'

// Only an explicitly enabled web build talks to its own origin. No save data.
type Send=(payload:Record<string,string|number>)=>void
export class PlayStats {
  private play=''
  private attempt?:{id:string,job:string}
  private active=false
  private stamp=0
  private elapsed=0
  private seq=0
  private places=new Set<number>()
  constructor(private send:Send,private id=()=>crypto.randomUUID() as string){}
  enter(now:number){
    // Changing outfits or spawns resumes a play. Opt-out discards it.
    if(this.play)return
    this.play=this.id();this.places.clear();this.elapsed=0;this.seq=0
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
    if(status==='start')this.attempt={id:this.id(),job}
    if(this.attempt?.job!==job)return
    this.send({event:'job_'+(status==='replace'?'abort':status),play:this.play,job,attempt:this.attempt.id})
    if(status!=='start')this.attempt=undefined
  }
}

const optOut='qiushi.stats.off',browserId='qiushi.stats.id'
const lifetime=90*86400000
const uuid=/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/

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
  if(navigator.doNotTrack==='1'||(navigator as Navigator&{globalPrivacyControl?:boolean}).globalPrivacyControl)return

  let disabled=read(optOut)==='1',visitor='',page='',persistent=false
  const stats=new PlayStats(send)
  const button=document.createElement('button')
  const tr=(zh:string,en:string)=>language?.tr(zh,en)??zh
  const label=()=>{button.textContent=tr('匿名统计 · '+(disabled?'关':'开'),'Analytics · '+(disabled?'Off':'On'))}

  function send(fields:Record<string,string|number>){
    if(disabled||read(optOut)==='1')return
    // An open tab can miss storage events while frozen. Never reconnect a
    // previous attempt or session to a replacement browser identifier.
    if(persistent&&read(browserId)?.split('|')[0]!==visitor){
      forget()
      return
    }
    if(!visitor&&fields.event==='enter')view()
    if(!visitor)return
    try{
      void fetch('/_qiushi',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,
        headers:{'Content-Type':'application/json'},body:JSON.stringify({visitor,page,area,...fields})}).catch(()=>{})
    }catch{/* analytics never blocks the game */}
  }
  function forget(){
    stats.discard()
    page=visitor='';persistent=false
  }
  function view(){
    page=crypto.randomUUID()
    const [id,until]=(read(browserId)??'').split('|')
    if(Number(until)>Date.now()&&uuid.test(id)){
      visitor=id;persistent=true
    }else{
      visitor=crypto.randomUUID()
      persistent=writeLocal(browserId,visitor+'|'+(Date.now()+lifetime))
    }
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
    try{
      if(disabled)localStorage.removeItem(browserId)
      localStorage.setItem(optOut,disabled?'1':'0')
    }catch{/* in-memory preference */}
    if(!disabled)view()
    label()
  }
  window.addEventListener('storage',event=>{
    if(event.key!==null&&event.key!==optOut&&event.key!==browserId)return
    if(event.key===optOut)disabled=read(optOut)==='1'
    if(disabled||read(browserId)?.split('|')[0]!==visitor)forget()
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
