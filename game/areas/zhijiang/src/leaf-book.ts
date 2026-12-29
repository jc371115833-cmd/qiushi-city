import {viewport} from '../../../platform/viewport'
import {byId,clamp,type Place} from './campus'
import type {Game} from './game'
import {grove,type Specimen} from './grove'
import {albumSheet,leafSheet,rubbing} from './leaf-art'
import {resetDragOnTurn} from './gestures'
import './leaf-book.css'

type Host={
  show:(title:string,html:string,kind:string)=>void,close:()=>void,journal:()=>void,
  map:(p:Place,buildings:boolean,theme:string)=>void,save:()=>void,travel:(p:Place)=>void,
  download:(canvas:HTMLCanvasElement,title:string,prefix:string)=>void
}
// On touch, the first tap following a rotated canvas drag can lose its
// compatibility click. Accept a release on the same button, deduplicating
// the native click. Keyboard activation still uses the native click alone.
function releaseButton(button:HTMLElement,action:()=>void){
  let down:PointerEvent|undefined,release=0
  button.onpointerdown=e=>{
    if(e.pointerType==='touch'&&e.isPrimary)down=e
  }
  button.onpointercancel=()=>{down=undefined}
  button.onpointerup=e=>{
    if(!down||e.pointerId!==down.pointerId)return
    const start=down
    down=undefined
    if(Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>12||
      !button.contains(document.elementFromPoint(e.clientX,e.clientY)))return
    release=performance.now()
    action()
  }
  button.onclick=e=>{
    if(e.detail&&release&&performance.now()-release<600)return
    action()
  }
}

export function leafBook(panel:HTMLElement,game:Game,host:Host){
  const saved=game.journal
  const has=(tree:Specimen)=>saved.leaves?.includes(tree.id)
  const find=(id:string)=>panel.querySelector<HTMLElement>('#'+id)!
  const next=()=>grove.find(t=>!has(t))
  function index(){
    const target=next()??grove[0]
    host.show('古树寻访',`
      <div class="summary">叶谱　${saved.leaves?.length??0} / 2　·　${next()?'完成两张叶拓，合成古树叶谱':'古树叶谱已集齐'}</div>
      <p>${next()?'沿路寻找两株古树。站在导览点或树下，按 E 或点「叶拓」，在纸上擦出叶脉。':
        '在义乌点亮三座风筝台，打开校园手册的「履历」即可领取「风与叶」双校纪念画。'}</p>
      <div class="leaf-stops">${grove.map(t=>`
        <button data-tree="${t.id}"><strong>${has(t)?'✓ ':''}${t.name}</strong>
        <small>${t.site}</small><span>前往观察　›</span></button>`).join('')}
      </div>
      <button class="gold" id="leafRoute">${next()?'下一站 · '+target.species:'查看两株古树'}</button>
      ${next()?'':'<button id="saveTrees">保存古树叶谱</button>'}
      <button id="leafBack">回手记</button>`,'leaf-index')
    for(const t of grove){
      const button=panel.querySelector<HTMLButtonElement>('[data-tree="'+t.id+'"]')!
      if(has(t))button.classList.add('pressed-leaf')
      button.prepend(leafSheet(t))
      button.onclick=()=>{host.close();host.travel(byId(t.id))}
    }
    find('leafBack').onclick=host.journal
    find('leafRoute').onclick=()=>host.map(byId(target.id),false,'古树寻访')
    if(!next())find('saveTrees').onclick=()=>host.download(albumSheet(),'古树叶谱','之江校区')
  }
  function study(){
    const current=grove.find(s=>s.id===game.near?.id)
    if(!current||game.room||game.inVehicle)return
    const t=current
    host.show(t.name+' · 叶拓',`
      <div class="leaf-layout">
        <div id="leafPaper"></div>
        <div class="leaf-notes">
          <strong>${t.site}</strong>
          <small>古树编号　${t.number}</small>
          <p>${t.feature}</p>
          <div id="leafPercent" role="status">擦过叶片的 75%　·　0%</div>
          <progress id="leafLevel" max="100" value="0" aria-label="叶拓覆盖率"></progress>
          <p id="leafHint">按住拖动，或用方向键在叶面上涂擦。叶柄和纸面留白不计入进度。</p>
          <div id="leafResult" hidden>
            <button id="leafNext" class="gold"></button>
            <button id="leafSave">保存这片叶</button>
            <button id="leafIndex">查看叶谱</button>
          </div>
        </div>
      </div>`,'leaf-study')
    releaseButton(panel.querySelector<HTMLButtonElement>('.close')!,host.close)
    const {base,stroke,width,height}=rubbing(t)
    const holder=find('leafPaper'),level=find('leafLevel') as HTMLProgressElement
    base.tabIndex=0;base.setAttribute('aria-label',t.species+'叶片，用方向键涂擦或按住拖动')
    holder.append(base)
    base.focus({preventScroll:true})
    const cursor=document.createElement('span')
    holder.append(cursor)
    let px=width/2,py=height/2,finger=-1,complete=false
    function paint(x:number,y:number,start=false){
      if(complete)return
      const amount=start?stroke(x,y):stroke(px,py,x,y)
      px=x;py=y
      cursor.style.left=100*x/width+'%';cursor.style.top=100*y/height+'%'
      level.value=amount
      if(amount<75){
        find('leafPercent').textContent='擦过叶片的 75%　·　'+amount+'%'
        return
      }
      complete=true
      if(!has(t)){
        saved.leaves??=[]
        saved.leaves.push(t.id)
        host.save()
      }
      level.value=100
      cursor.hidden=find('leafHint').hidden=true
      find('leafResult').hidden=false
      find('leafPercent').textContent='已收入叶谱　·　'+saved.leaves!.length+' / 2'
      releaseButton(find('leafSave'),()=>host.download(base,t.species+'叶拓','之江校区'))
      releaseButton(find('leafIndex'),index)
      const pending=next(),button=find('leafNext')
      button.textContent=pending?'地图看'+pending.species:'保存古树叶谱'
      releaseButton(button,pending?()=>host.map(byId(pending.id),false,'古树寻访'):
        ()=>host.download(albumSheet(),'古树叶谱','之江校区'))
      base.style.touchAction='auto'
    }
    function pointer(e:PointerEvent,start:boolean){
      const {x,y}=viewport.point(e),r=viewport.box(base)
      paint(clamp((x-r.left)*width/r.width,0,width),clamp((y-r.top)*height/r.height,0,height),start)
    }
    resetDragOnTurn(base,()=>{finger=-1})
    base.onpointerdown=e=>{
      if(complete||finger>=0||e.button!==0)return
      finger=e.pointerId;base.setPointerCapture(finger);pointer(e,true)
    }
    base.onpointermove=e=>{if(finger===e.pointerId)pointer(e,false)}
    base.onpointercancel=base.onlostpointercapture=base.onpointerup=e=>{if(e.pointerId===finger)finger=-1}
    base.onkeydown=e=>{
      if(complete||e.altKey||e.metaKey||e.ctrlKey)return
      const k=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].indexOf(e.key)
      if(k<0)return
      e.preventDefault()
      paint(clamp(px+[-48,0,0,48][k],0,width),clamp(py+[0,-48,48,0][k],0,height))
    }
  }
  return {index,study}
}
