import {gameKey} from '../../platform/gameKeys'
import {icon} from '../icons'
import type {Position} from './projection'

export type Section='landmark'|'building'|'fleet'
export interface MapRow{
  section:Section
  index:number
  name:string
  at:Position
  hint:string
  symbol:string
  model?:string
  status?:string
  terms?:string
  seen?:boolean
  distance?:number
  objective?:boolean
  reference?:boolean
  number?:string
  prefix?:string
  caption?:string
  title?:string
}
interface DirectorySource{
  translate?:(label:string)=>string
  groups:readonly string[]
  list:(section:Section,query?:string)=>MapRow[]
  matchesEntry?:(row:MapRow,query:string)=>boolean
  search:(query:string,group:string)=>MapRow[]
  choose:(row:MapRow)=>void
  position:()=>Position
  // Optional shortcuts are only for destinations the area can safely enter.
  transfer:(row:MapRow,porch:boolean)=>void
  canTransfer?:()=>boolean
  rooms?:boolean
  changed?:(section:Section,rows:MapRow[])=>void
}
const sections:Section[]=['landmark','building','fleet']
const panel={landmark:'landmarkList',building:'entryPanel',fleet:'fleetPanel'}
const container={landmark:'places',building:'entryList',fleet:'fleet'}
const byId=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const escapeText=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fold=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[\s·\-，.、]+/gu,'')
export function matches(row:MapRow,text:string){
  const haystack=fold([row.name,row.hint,row.terms].join(' '))
  return text.trim().split(/\s+/).every(term=>haystack.includes(fold(term)))
}

export class MapDirectory{
  private atlas=byId('atlas')
  private root=byId('place-finder')
  private input=byId<HTMLInputElement>('find-query')
  private entry=byId<HTMLInputElement>('findEntry')
  private filter='全部'
  private results:MapRow[]=[]
  private at=0
  visible=false
  section:Section='landmark'
  constructor(private source:DirectorySource){
    this.root.querySelector('.find-tags')!.innerHTML=source.groups.map(g=>`<button data-kind="${g}" aria-pressed="false">${g}</button>`).join('')
    byId('find-open').onclick=e=>this.open(e.detail===0||!matchMedia('(pointer:coarse)').matches)
    byId('find-close').onclick=()=>this.hide(true)
    this.root.addEventListener('click',e=>{
      const button=(e.target as HTMLElement).closest('button')
      if(!button)return
      if(button.dataset.kind){
        this.filter=button.dataset.kind
        this.input.value=''
        this.refresh()
      }else if(button.dataset.row!==undefined)this.choose(this.results[+button.dataset.row])
    })
    this.input.addEventListener('input',()=>{
      if(this.input.value)this.filter='全部'
      this.refresh()
    })
    this.input.addEventListener('keydown',e=>{
      if(e.isComposing||e.keyCode===229)return
      if(e.key==='Enter'){
        e.preventDefault()
        if(this.results.length)this.choose(this.results[this.at])
      }else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault()
        if(!this.results.length)return
        this.at=(this.at+this.results.length+(e.key==='ArrowDown'?1:-1))%this.results.length
        this.mark(true)
      }
    })
    window.addEventListener('keydown',e=>{
      if(e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||
        this.atlas.hidden||this.atlas instanceof HTMLDialogElement&&!this.atlas.open)return
      if(e.key==='Escape'&&(this.visible||e.target===this.entry)){
        e.preventDefault();e.stopImmediatePropagation()
        if(this.visible){
          if(this.input.value){this.input.value='';this.refresh()}
          else this.hide(true)
        }else if(this.entry.value){this.entry.value='';this.drawList()}
        else this.entry.blur()
      }else if((gameKey(e)==='Slash'||e.key==='/')&&e.target!==this.input&&e.target!==this.entry){
        e.preventDefault();e.stopImmediatePropagation()
        this.open(true)
      }
    },true)
    this.atlas.addEventListener('pointerdown',e=>{
      if(this.visible&&!this.root.contains(e.target as HTMLElement))this.hide()
    },true)
    this.entry.oninput=()=>this.drawList()
    if(source.matchesEntry)this.entry.onkeydown=e=>{
      if(e.isComposing||e.keyCode===229||e.key!=='Enter')return
      e.preventDefault()
      byId('entryList').querySelector<HTMLButtonElement>('button')?.focus()
    }
    for(const section of sections)byId(section+'Tab').onclick=()=>this.reset(section)
  }
  reset(section:Section='landmark'){
    this.hide(true)
    this.section=section
    for(const key of sections){
      byId(key+'Tab').setAttribute('aria-pressed',String(key===section))
      byId(panel[key]).hidden=key!==section
    }
    this.entry.value=''
    this.drawList()
  }
  private label(value:string){
    return escapeText(this.source.translate?.(value)??value)
  }
  private choose(row:MapRow){
    this.hide()
    this.source.choose(row)
  }
  private details(row:MapRow){
    const p=this.source.position()
    const d=row.distance??Math.hypot(p.x-row.at.x,p.z-row.at.z)
    const number=row.number?`<span class="map-number">${escapeText((row.prefix??'')+row.number)}</span> `:''
    return `<i>${icon(row.symbol,18)}</i><span><b>${number}${escapeText(row.name)}${row.seen?icon('check',13):''}</b><small>${escapeText(row.hint)}</small></span><em>${Math.round(d)} m</em>`
  }
  private drawList(){
    const {section,source}=this
    const list=byId(container[section])
    let rows=source.list(section,this.entry.value)
    if(section==='building'&&this.entry.value)rows=rows.filter(row=>(source.matchesEntry??matches)(row,this.entry.value))
    const transfer=source.canTransfer?.()!==false
    list.innerHTML=rows.map((row,i)=>{
      const number=row.number?` data-number="${escapeText(row.number)}"`:''
      const label=row.title?` title="${escapeText(row.title)}"`:''
      const attrs=number+label+(row.model?` data-model="${escapeText(row.model)}"`:'')+(row.status?` data-status="${escapeText(row.status)}"`:'')
      if(row.reference)return `<button class="reference" data-row="${i}"${attrs}>${this.details(row)}</button>`
      const preview=`<button data-row="${i}" class="${row.objective?'objective':''}"${attrs}>${this.details(row)}</button>`
      const action=(op:string,text:string)=>`<button data-map-transfer="${i}" class="${op}" aria-label="${this.label(text)} · ${escapeText(row.name)}" ${transfer?'':'disabled'}>${this.label(text)}</button>`
      const quick=section==='building'&&source.rooms
        ? action('enter','进楼')+action('porch','门口')
        : action('quick','快旅')
      return `<div class="map-row">${preview}${quick}</div>`
    }).join('')||`<div class="find-empty">${this.label('没有匹配的结果')}</div>`
    list.scrollTop=0
    list.onclick=e=>{
      const button=(e.target as HTMLElement).closest('button')
      if(!button||button.disabled)return
      const {row,mapTransfer}=button.dataset
      if(row!==undefined)this.choose(rows[+row])
      else if(mapTransfer!==undefined&&source.canTransfer?.()!==false)
        source.transfer(rows[+mapTransfer],button.classList.contains('porch'))
    }
    source.changed?.(section,rows)
  }
  private open(focus:boolean){
    this.visible=true
    this.atlas.classList.add('searching')
    byId('find-open').hidden=true
    byId('find-open').setAttribute('aria-expanded','true')
    byId('find-area').hidden=false
    this.refresh()
    if(focus){this.input.focus({preventScroll:true});this.input.select()}
  }
  hide(reset=false){
    if(reset){this.input.value='';this.filter='全部'}
    if(!this.visible)return
    this.visible=false
    this.input.blur()
    this.atlas.classList.remove('searching')
    byId('find-open').hidden=false
    byId('find-open').setAttribute('aria-expanded','false')
    byId('find-area').hidden=true
  }
  private mark(scroll=false){
    this.input.removeAttribute('aria-activedescendant')
    for(const row of byId('find-rows').querySelectorAll<HTMLButtonElement>('button')){
      const selected=Number(row.dataset.row)===this.at
      row.setAttribute('aria-selected',String(selected))
      if(selected){
        this.input.setAttribute('aria-activedescendant',row.id)
        if(scroll)row.scrollIntoView({block:'nearest'})
      }
    }
  }
  private refresh(){
    for(const b of this.root.querySelectorAll<HTMLButtonElement>('[data-kind]'))b.setAttribute('aria-pressed',String(this.filter===b.dataset.kind))
    const rows=this.results=this.source.search(this.input.value,this.filter)
    this.at=0
    const title=this.filter==='全部'&&!this.input.value?'推荐地点':'匹配地点'
    byId('find-count').textContent=(this.source.translate?.(title)??title)+' · '+rows.length
    const list=byId('find-rows')
    list.innerHTML=rows.map((row,i)=>{
      const id=(row.section==='landmark'?'place':row.section)+'-'+row.index
      return `<button id="${id}" data-place="${row.index}" data-row="${i}" role="option" tabindex="-1">${this.details(row)}</button>`
    }).join('')||`<div class="find-empty">${this.label('没有匹配的地点')}<small>${this.label('换个地名或关键词试试')}</small></div>`
    list.scrollTop=0
    this.mark()
  }
}
