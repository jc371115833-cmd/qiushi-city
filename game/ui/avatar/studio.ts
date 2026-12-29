import {complexions,cuts,dyes,measurements,shapeGroups,preset,displayName,type Profile,type Measure} from '../../platform/identity'
import {asset} from '../../assets/catalog.js'
import {faces,portraitPath} from '../../engine/avatar/wardrobe.js'
import {portraitDraft,type PlayerState,type Profile as Wardrobe} from '../../gameplay/profile'
import type {SaveStatus} from '../../platform/storage'
import {icon} from '../icons'
import {worldEnglish} from '../worldEnglish'
import './editor.css'

const pick=(n:number)=>Math.floor(Math.random()*n)
const measures=Object.keys(measurements) as Measure[]
const lights=[['day','sun','日光'],['shade','shade','树荫'],['evening','sunset','夕阳']] as const
const cameras=[['front','正面'],['three','45°'],['side','侧面'],['full','全身']] as const

function layout(look:number,local:boolean,tr:(value:string)=>string){
  const colors=(id:string,values:string[],labels:string[])=>values.map((c,i)=>
    `<button class="q-swatch" style="--tone:${c}" data-${id}="${i}" aria-label="${tr(labels[i])}" title="${tr(labels[i])}">${icon('check')}</button>`).join('')
  const options=(key:string,values:string[])=>values.map((label,i)=>`<button data-${key}="${i}">${tr(label)}</button>`).join('')
  const slider=(k:Measure)=>{
    const label=tr(measurements[k]),reset=tr('还原')+' '+label
    return `<div class="q-slide">
      <label for="q-${k}">${label}</label>
      <input id="q-${k}" type="range" min="-100" max="100" step="1" data-shape="${k}">
      <button data-restore="${k}" title="${reset}" aria-label="${reset}"></button>
    </div>`
  }
  return `<section class="q-studio" id="q-studio">
    <div class="q-preview">
      <canvas id="q-figure" tabindex="0" aria-label="${tr('左右拖动或按左右方向键旋转，滚轮、双指或上下方向键缩放')}"></canvas>
      <div class="q-points"></div>
      <div class="q-preview-top">
        <div class="q-switch" role="group" aria-label="${tr('预览光线')}">${lights.map(([k,i,s])=>`<button data-light="${k}">${icon(i)}${tr(s)}</button>`).join('')}</div>
        <button id="q-compare" aria-pressed="false" title="${tr('按住查看编辑前的角色')}">${icon('compare')}${tr('按住对比')}</button>
      </div>
      <span id="q-progress" role="status">${tr('正在准备 3D 角色…')}</span>
      <div class="q-preview-bottom">
        <span id="q-feedback"></span>
        <div class="q-preview-tools">
          <div class="q-switch" role="group" aria-label="${tr('预览角度')}">${cameras.map(([k,s])=>`<button data-view="${k}">${tr(s)}</button>`).join('')}</div>
          <button id="q-pins">${icon('target')}${tr('直接捏脸')}</button>
        </div>
      </div>
    </div>
    <section class="q-editor">
      <div class="q-studio-head"><h1 tabindex="-1">${tr(local?'精细捏脸':'角色工坊')}</h1>
        <button id="q-undo" title="${tr('撤销')} (Ctrl+Z)" aria-label="${tr('撤销')}">${icon('undo')}</button>
        <button id="q-redo" title="${tr('重做')} (Ctrl+Y)" aria-label="${tr('重做')}">${icon('redo')}</button>
        <button id="q-reset" title="${tr('还原进入工坊时的外观')}">${icon('rotate')}${tr('重置')}</button>
        ${local?`<button id="q-cancel" aria-label="${tr('取消编辑')}">${icon('close')}</button>`:''}
      </div>
      <div class="q-name-row">
        <label class="q-nickname">${tr('昵称')}<input id="q-name" maxlength="12" placeholder="${tr('怎么称呼你？')}" autocomplete="off" spellcheck="false"></label>
        <button id="q-random" title="${tr('随机生成一套造型')}">${icon('shuffle')}${tr('随机')}</button>
      </div>
      <nav aria-label="${tr('编辑部位')}" class="q-tabs">${options('tab',['造型',...shapeGroups.map(g=>g.name)])}</nav>
      <div class="q-editor-fields">
        <div data-page="0">
          <div class="q-bases">${faces.map((face,i)=>`<button data-base="${i}"><img src="${asset(portraitPath(look,i))}" alt="">${tr(face.name)}</button>`).join('')}</div>
          <div class="q-field"><span>${tr('发型')}</span><div>${options('hair',cuts)}</div></div>
          <div class="q-field"><span>${tr('发色')}</span><div>${colors('dye',dyes,['墨黑','浓咖','栗棕','浅棕','蓝灰'])}</div></div>
          <div class="q-field"><span>${tr('肤色')}</span><div>${colors('skin',complexions,['瓷白','米杏','暖杏','蜂蜜','古铜'])}</div></div>
          <div class="q-field"><span>${tr('眼镜')}</span><div>${options('glasses',['无','黑框'])}</div></div>
        </div>
        ${shapeGroups.map(({keys},i)=>`<div hidden data-page="${i+1}">
          <div class="q-group-tools"><span>${tr('点击数值可还原单项')}</span><button data-clear="${i}">${icon('rotate')}${tr('还原本组')}</button></div>
          ${keys.map(slider).join('')}
        </div>`).join('')}
      </div>
      <p id="q-warning" role="status"></p>
      ${local?`<div class="q-submit"><button id="q-original">${tr('恢复原脸')}</button>`:''}
      <button class="q-primary" id="q-save">${tr(local?'保存形象':'确认角色，选择校区')} ${icon('arrow')}</button>
      ${local?'</div>':''}
    </section>
  </section>`
}

export function studio(root:HTMLElement,opened:Readonly<PlayerState>,face:number,save:(p:Profile)=>SaveStatus,look=3,cancel?:()=>void,english=false){
  const profile=portraitDraft(opened,face)
  const tr=(text:string)=>english?worldEnglish(text):text
  let actor:ReturnType<typeof import('./portrait').portrait>|undefined,closed=false
  const q=<T extends HTMLElement=HTMLElement>(selector:string)=>root.querySelector<T>(selector)!
  const all=(selector:string)=>root.querySelectorAll<HTMLButtonElement>(selector)
  const listeners=new AbortController()
  root.innerHTML=layout(look,!!cancel,tr)
  const preview=q('.q-preview'),points=q('.q-points')
  const model=root.closest('#welcome')?.querySelector<HTMLElement>('#q-model')
  if(model)model.textContent=tr('正在载入模型…')
  const name=q<HTMLInputElement>('#q-name'),bar=q('#q-warning'),status=q('#q-progress')
  const undo=q<HTMLButtonElement>('#q-undo'),redo=q<HTMLButtonElement>('#q-redo')
  const feedback=q('#q-feedback'),pinControl=q('#q-pins')
  let draft={...profile},tab=0,pins=false,comparing=false
  let view:string='front',light:typeof lights[number][0]='day'
  const zoomHint=tr(matchMedia('(pointer: coarse)').matches?'双指缩放':'滚轮缩放')
  name.value=draft.name
  function pressed(key:string,value:string|number){
    for(const btn of all('[data-'+key+']'))btn.setAttribute('aria-pressed',String(btn.dataset[key]===String(value)))
  }
  function hint(){
    feedback.textContent=comparing?tr('编辑前的外观'):pins&&view!=='full'?tr('拖动亮点调整五官 · 拖动空白处旋转'):tr('左右拖动旋转')+' · '+zoomHint
  }
  function markView(v:string){
    view=v;pressed('view',v);hint()
  }
  function showPins(on:boolean){
    pins=on
    pinControl.setAttribute('aria-pressed',String(on))
    actor?.pins(on,tab-1)
    hint()
  }
  function showTab(n:number){
    tab=n
    for(const node of root.querySelectorAll<HTMLElement>('[data-page]'))node.hidden=Number(node.dataset.page)!==n
    pressed('tab',n)
    q('.q-editor-fields').scrollTop=0
    showPins(n>0)
  }
  const sliders=new Map<Measure,HTMLInputElement>()
  function updateSlider(k:Measure){
    const s=sliders.get(k)!,v=draft[k]
    s.value=String(v)
    s.style.setProperty('--pct',(v+100)/2+'%')
    s.nextElementSibling!.textContent=v>0?'+'+v:String(v)
  }
  function sync(){
    for(const k of ['base','hair','skin','dye','glasses'] as const)pressed(k,Number(draft[k]))
    for(const k of measures)updateSlider(k)
    if(cancel)bar.textContent=draft.original&&opened.portrait?.base===draft.base&&!opened.portrait.original?
      tr('已预览基础脸型，保存后清除自定义造型。'):''
    if(!comparing)actor?.change(draft)
  }

  // Snapshot only completed gestures, so a two-axis drag is a single undo.
  const history=[{...profile}]
  let cursor=0
  function finish(){
    const previous=history[cursor]
    if(previous.original!==draft.original||(Object.keys(draft) as (keyof Profile)[]).some(k=>previous[k]!==draft[k])){
      history.splice(cursor+1,history.length,{...draft})
      if(history.length>81)history.shift()
      cursor=history.length-1
    }
    undo.disabled=cursor===0;redo.disabled=cursor===history.length-1
    hint()
  }
  function step(delta:number){
    if(!history[cursor+delta]||comparing)return
    cursor+=delta;draft={...history[cursor]};sync();finish()
  }
  function edit(key:Measure,value:number){
    if(comparing){updateSlider(key);return}
    if(draft.original){delete draft.original;bar.textContent=''}
    draft[key]=value
    updateSlider(key)
    actor?.change(draft)
    feedback.textContent=tr(measurements[key])+'  '+(value>0?'+':'')+value
  }
  if(cancel){
    q('#q-cancel').onclick=cancel
    q('#q-original').onclick=()=>{
      draft={...preset(draft.base),original:true}
      sync();finish()
    }
  }
  undo.onclick=()=>step(-1)
  redo.onclick=()=>step(1)
  root.addEventListener('keydown',e=>{
    if(e.target===name||e.isComposing||!(e.ctrlKey||e.metaKey)||e.altKey)return
    const k=e.key.toLowerCase()
    if(k==='z'||k==='y'){
      e.preventDefault()
      if(!e.repeat)step(k==='y'||e.shiftKey?1:-1)
    }
  },{signal:listeners.signal})
  for(const btn of all('[data-tab]'))btn.onclick=()=>showTab(Number(btn.dataset.tab))
  for(const key of ['base','hair','skin','dye','glasses','clear'] as const){
    for(const btn of all('[data-'+key+']'))btn.onclick=()=>{
      delete draft.original
      const n=Number(btn.dataset[key])
      if(key==='base')draft=n===face||opened.choice==='shared'?portraitDraft(opened,n):preset(n)
      else if(key==='glasses')draft.glasses=!!n
      else if(key==='clear'){
        const base=preset(draft.base)
        for(const k of shapeGroups[n].keys)draft[k]=base[k]
      }else draft[key]=n
      sync();finish()
    }
  }
  for(const s of root.querySelectorAll<HTMLInputElement>('[data-shape]')){
    const k=s.dataset.shape as Measure
    sliders.set(k,s)
    s.oninput=()=>edit(k,Number(s.value))
    s.onchange=finish
    q('[data-restore="'+k+'"]').onclick=()=>{edit(k,preset(draft.base)[k]);finish()}
  }
  q('#q-random').onclick=()=>{
    draft=preset(pick(faces.length))
    draft.hair=pick(cuts.length);draft.skin=pick(complexions.length);draft.dye=pick(dyes.length);draft.glasses=pick(5)===0
    for(const k of measures)draft[k]=Math.min(100,Math.max(-100,draft[k]+pick(91)-45))
    sync();finish()
  }
  q('#q-reset').onclick=()=>{draft={...profile};sync();finish()}
  for(const [v] of cameras)q('[data-view="'+v+'"]').onclick=()=>{
    if(v==='full')showPins(false)
    markView(v)
    actor?.view(v)
  }
  function lighting(k:typeof light){
    light=k;preview.dataset.lightMode=k;pressed('light',k);actor?.light(k)
  }
  for(const [k] of lights)q('[data-light="'+k+'"]').onclick=()=>lighting(k)
  pinControl.onclick=()=>showPins(!pins)
  const compare=q('#q-compare')
  function original(show:boolean){
    if(comparing===show)return
    comparing=show
    compare.setAttribute('aria-pressed',String(show))
    points.hidden=show
    actor?.change(show?profile:draft);hint()
  }
  compare.onpointerdown=e=>{if(e.button===0){compare.setPointerCapture(e.pointerId);original(true)}}
  compare.onpointerup=compare.onpointercancel=compare.onlostpointercapture=compare.onblur=()=>original(false)
  compare.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();original(true)}}
  compare.onkeyup=()=>original(false)
  window.addEventListener('blur',()=>original(false),{signal:listeners.signal})
  const submit=()=>{
    const result=save({...draft,name:displayName(name.value)||tr('新同学')})
    if(result==='changed')bar.textContent=tr('另一页已改过角色，请刷新后再编辑。')
  }
  name.onkeydown=e=>{
    if(e.key==='Enter'&&!e.repeat&&!e.isComposing){e.preventDefault();submit()}
  }
  q('#q-save').onclick=submit
  showTab(0);sync();finish();markView('front');lighting('day')
  void import('./portrait').then(({portrait})=>{
    if(closed)return
    actor=portrait(q<HTMLCanvasElement>('#q-figure'),comparing?profile:draft,look,points,{
      edit,finish,label:k=>tr(measurements[k]),view:markView,model:detailed=>{
        preview.dataset.model=detailed?'detailed':'light'
        status.hidden=true
      },
      prepared:detailed=>{if(model)model.textContent=tr(detailed?'精细模型':'轻量模型')},
    })
    actor.light(light);actor.pins(pins,tab-1)
    const camera=cameras.find(([key])=>key===view)
    if(camera)actor.view(camera[0])
  }).catch(()=>{
    if(closed)return
    if(model)model.textContent=tr('预览不可用')
    status.textContent=tr('3D 预览未能启动。请检查 WebGL 2 或刷新重试。')
  })
  return ()=>{closed=true;listeners.abort();actor?.destroy()}
}

/** Keep the handbook modal underneath so Esc and cancellation return to
 * the exact outfit selection, without resuming simulation or analytics. */
export function openStudio(
  root:HTMLElement,wardrobe:Wardrobe,opened:Readonly<PlayerState>,look:number,face:number,
  finished:(status?:SaveStatus)=>void,english=false,
){
  const dialog=document.createElement('dialog')
  dialog.id='q-avatar'
  dialog.className='qs-world'
  dialog.lang=english?'en':'zh-CN'
  dialog.setAttribute('aria-label',english?worldEnglish('精细捏脸'):'精细捏脸')
  const opener=document.activeElement
  function close(result?:SaveStatus){
    if(!dialog.isConnected)return
    dispose()
    dialog.close()
    dialog.remove()
    if(opener instanceof HTMLElement)opener.focus({preventScroll:true})
    finished(result)
  }
  const dispose=studio(dialog,opened,face,draft=>{
    const status=wardrobe.sculpt(draft,look,opened)
    if(status!=='changed')close(status)
    return status
  },look,()=>close(),english)
  dialog.oncancel=e=>{e.preventDefault();close()}
  dialog.onkeydown=e=>{
    e.stopPropagation()
    if(e.key==='Escape'&&!e.isComposing){e.preventDefault();if(!e.repeat)close()}
  }
  dialog.onkeyup=e=>e.stopPropagation()
  dialog.onclick=e=>{if(e.target===dialog)close()}
  root.append(dialog)
  dialog.showModal()
  dialog.querySelector('h1')!.focus({preventScroll:true})
  return ()=>close()
}
