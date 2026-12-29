import {guideposts,streetsAt,type Guidepost} from '../navigation/wayfinding'
import {PLACES} from '../world/places'
import {dist,type V2} from '../math'
import {radiusOf} from '../simulation/motion'
import {roadProfile} from '../navigation/gradient'
import {btn} from './ui'
import {meters,pad} from '../format'
import {icon} from '../../../../ui/icons'
import type {Game} from '../game'

const groups=(p:Guidepost)=>[p.along,p.across].flatMap(f=>[
  {road:f.name,to:f.left,places:f.first},
  {road:f.name,to:f.right,places:f.second}
])

// A sign is a short, contextual trip planner. Preview and Start use the
// same entrance, clearance and bicycle/car restrictions as the full map.
export class StreetPanel{
  private directions:ReturnType<typeof groups>
  private post:Guidepost
  private tab=0
  private row=0
  private paths=new Map<number,V2[]>()
  constructor(private g:Game,post:number){
    this.post=guideposts[post]
    this.directions=groups(this.post)
    const {waypoint}=g
    if(waypoint){
      const i=this.directions.findIndex(v=>v.places.some(j=>PLACES[j].name===waypoint.label))
      if(i>=0){
        this.tab=i;this.row=this.list.findIndex(j=>PLACES[j].name===waypoint.label)
      }
    }
  }
  private get list(){return this.directions[this.tab].places}
  get selected(){return this.list[this.row]}
  get path(){
    if(!this.paths.has(this.selected)){
      const g=this.g,p=PLACES[this.selected],goal=g.world.clearSpot(p.x,p.z,1.35)
      const path=g.nav.path(g.p,goal,radiusOf(g.p)<.701)
      this.paths.set(this.selected,path.length&&dist(path[path.length-1],goal)<4?path:[])
    }
    return this.paths.get(this.selected)!
  }
  choose(op:string,key:string){
    if(op==='guideKey'){
      if(key==='Left'||key==='Right'){
        this.tab=(4+this.tab+(key==='Left'?-1:1))%4;this.row=0
      }else if(key==='Up'||key==='Down'){
        this.row=(this.list.length+this.row+(key==='Up'?-1:1))%this.list.length
      }else return false
    }else if(op==='guideDir'&&this.directions[+key]){
      this.tab=+key;this.row=0
    }else if(op==='guideStop'&&this.list[+key]!==undefined)this.row=+key
    else return false
    return true
  }
  go(){
    if(!this.path.length)return false
    const p=PLACES[this.selected]
    this.g.showMapTarget(p.x,p.z,p.name)
    this.g.toast('导航至'+p.name,meters(roadProfile(this.path).d)+' · '+p.zone,'ok')
    return true
  }
  html(touch:boolean){
    const post=this.post,to=PLACES[this.selected],profile=roadProfile(this.path)
    const choices=this.directions.map((f,i)=>`<button data-act="guideDir.${i}" aria-pressed="${this.tab===i}"><b>往${f.to}</b><small>${f.road}</small></button>`)
    const stations=this.list.map((index,i)=>`<button data-act="guideStop.${i}" aria-pressed="${this.row===i}">
      <i></i><span>${PLACES[index].name}</span>${icon('pin',17)}</button>`)
    const rise=Math.round(profile.rise),fall=Math.round(profile.fall)
    const heights=(rise||fall)?'爬升 '+rise+' m　下降 '+fall+' m':'沿途平缓'
    return `<div class="street-guide">
      <header><b>${pad(post.no)}</b><div><small>玉泉校区　/　路口导览</small><h2>${streetsAt(post)}</h2></div>
      <button data-act="back" aria-label="收起路牌">${icon('close',21)}</button></header>
      <nav aria-label="选择方向">${choices.join('')}</nav>
      <div class="street-body"><div class="street-list">${stations.join('')}</div>
        <section aria-live="polite"><canvas width="640" height="326" id="street-preview" aria-label="从当前位置到${to.name}的路线"></canvas>
          <div><strong>${to.name}</strong><b>${this.path.length?meters(profile.d):'—'}</b></div>
          <span>${this.path.length?heights:'当前载具难以通行，可下车步行'}</span>
        </section>
      </div>
      <footer><small>${touch?'点选方向与目的地':'← → 换方向　↑ ↓ 选地点　回车导航'}</small>
        ${btn('guideMap','全图','map')}${btn('guideGo','开始导航','navigation','primary',!this.path.length)}
      </footer>
    </div>`
  }
}
