import {groups,searchPlaces,type Group,type Kind} from '../navigation/directory'
import {type Game} from '../game'
import {icon} from './icons'
import {PLACES} from '../world/places'
import {el} from './ui'
import {meters} from '../format'

const kinds:Record<Kind,string>={校门:'gate',吃喝:'bowl',服务:'shop',教学:'book',宿舍:'home',运动:'basketball',景观:'pin',周边:'map'}
const symbols:Partial<Record<number,string>>={58:'hospital',151:'hospital',62:'tea',69:'tea',71:'parcel',78:'tea',79:'tea',80:'bowl',81:'shop',83:'shop',43:'flag'}

export class PlaceFinder{
  private root=el('place-finder')
  private input:HTMLInputElement
  private filter:Group='全部'
  private ids:number[]=[]
  private at=0
  visible=false
  constructor(private game:Game,private show:(i:number)=>void){
    this.root.innerHTML=`<button id="find-open" aria-controls="find-area" aria-expanded="false" aria-label="查找地点">${icon('search',18)}查找地点<kbd>/</kbd></button>
    <div id="find-area" hidden>
      <div class="find-bar">${icon('search',19)}<input id="find-query" type="search" spellcheck="false" maxlength="48" aria-label="输入地点、别名或道路" autocomplete="off" placeholder="地名、别名或道路" enterkeyhint="search" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="find-rows"><button id="find-close" aria-label="关闭地点搜索">${icon('close',19)}</button></div>
      <div class="find-tags">${groups.map(g=>`<button data-kind="${g}" aria-pressed="false">${g}</button>`).join('')}</div>
      <div class="find-caption"><span id="find-count" aria-live="polite"></span><span>直线距离</span></div>
      <div id="find-rows" role="listbox" aria-label="地点"></div>
    </div>`
    this.input=el('find-query')
    el('find-open').onclick=e=>this.open(e.detail===0||!matchMedia('(pointer:coarse)').matches)
    el('find-close').onclick=()=>this.hide(true)
    this.root.addEventListener('click',e=>{
      const node=(e.target as HTMLElement).closest('button')
      if(!node)return
      if(node.dataset.kind){
        this.filter=node.dataset.kind as Group
        this.input.value=''
        this.refresh()
      }else if(node.dataset.place!==undefined)this.show(+node.dataset.place)
    })
    this.input.addEventListener('input',()=>{
      if(this.input.value)this.filter='全部'
      this.refresh()
    })
    this.input.addEventListener('keydown',e=>{
      if(e.isComposing||e.keyCode===229)return
      if(e.key==='Enter'){
        e.preventDefault()
        if(this.ids.length)this.show(this.ids[this.at])
      }else if(e.key==='Escape'){
        e.preventDefault()
        if(this.input.value){this.input.value='';this.refresh()}
        else this.hide(true)
      }else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault()
        if(!this.ids.length)return
        this.at=(this.at+this.ids.length+(e.key==='ArrowDown'?1:-1))%this.ids.length
        this.mark(true)
      }
    })
    window.addEventListener('keydown',e=>{
      if(e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||
        e.target===this.input||el('atlas').hidden||e.code!=='Slash')return
      e.preventDefault()
      this.open(true)
    })
    el('atlas').addEventListener('pointerdown',e=>{
      if(this.visible&&!this.root.contains(e.target as HTMLElement))this.hide()
    },true)
  }
  private open(focus:boolean){
    this.visible=true
    el('find-open').hidden=true
    el('find-open').setAttribute('aria-expanded','true')
    el('find-area').hidden=false
    this.refresh()
    if(focus){this.input.focus({preventScroll:true});this.input.select()}
  }
  hide(reset=false){
    if(reset){this.input.value='';this.filter='全部'}
    if(!this.visible)return
    this.visible=false
    this.input.blur()
    el('find-open').hidden=false
    el('find-open').setAttribute('aria-expanded','false')
    el('find-area').hidden=true
  }
  private mark(scroll=false){
    this.input.removeAttribute('aria-activedescendant')
    for(const row of el('find-rows').querySelectorAll<HTMLButtonElement>('button')){
      const selected=Number(row.dataset.place)===this.ids[this.at]
      row.setAttribute('aria-selected',String(selected))
      if(selected){
        this.input.setAttribute('aria-activedescendant',row.id)
        if(scroll)row.scrollIntoView({block:'nearest'})
      }
    }
  }
  private refresh(){
    for(const b of this.root.querySelectorAll<HTMLButtonElement>('[data-kind]'))b.setAttribute('aria-pressed',String(this.filter===b.dataset.kind))
    const rows=searchPlaces(this.input.value,this.filter,this.game.journal.places,this.game.p)
    this.ids=rows.map(r=>r.i)
    this.at=0
    el('find-count').textContent=(this.filter==='全部'&&!this.input.value?'推荐地点':'匹配地点')+' · '+rows.length
    const list=el('find-rows')
    list.innerHTML=rows.map(({i,kind,seen,distance})=>{
      const place=PLACES[i]
      return `<button id="place-${i}" data-place="${i}" role="option" tabindex="-1">
        <i>${icon(symbols[i]||kinds[kind],19)}</i>
        <span><b>${place.name}${seen?icon('check',13):''}</b><small>${place.zone}</small></span>
        <em>${meters(distance)}</em></button>`
    }).join('')||'<div class="find-empty">没有匹配的地点<small>试试「毛像」「古茗」或「小桥门」</small></div>'
    list.scrollTop=0
    this.mark()
  }
}
