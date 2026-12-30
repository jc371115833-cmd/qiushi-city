import {animeTemplate,guestTemplate,naturalTemplate,hazumiTemplate,template,buildNames,complexions,cuts,dyes,measurements,shapeGroups,preset,displayName,type Profile,type Measure} from '../../platform/identity'
import {asset} from '../../assets/catalog.js'
import {faces,portraitPath} from '../../engine/avatar/wardrobe.js'
import {portraitDraft,type PlayerState,type Profile as Wardrobe} from '../../gameplay/profile'
import type {SaveStatus} from '../../platform/storage'
import {icon} from '../icons'
import {guestStudents,hazumiPortrait,portraitOptions,requestCharacter,students,naturalStudents} from '../portraitMenu'
import {characterModule,visiblePortrait} from '../../engine/avatar/selection'
import {isModuleEnabled,onModulesChanged} from '../../platform/workshop/access'
import {builds} from '../../engine/avatar/physique'
import {expressionPanel,expressionsMarkup} from './expressions'
import {worldEnglish} from '../worldEnglish'
import './editor.css'

const portable=import.meta.env.MODE==='portable'
const workshopEnglish:Record<string,string>={
  '校园角色':'Students','整套角色':'Full outfits','选择角色风格':'Character style',
  '创意工坊':'Workshop','已保留原造型，点击角色卡可前往创意工坊启用。':'Your saved look is preserved. Select the card to enable it in the Workshop.',
  '正在载入整套角色…':'Loading outfit…','模型载入失败，点选角色重试':'Could not load this model. Select the card to retry.',
  '随机切换整套角色':'Try another outfit','整套角色使用固定造型，切换到校园角色可捏脸换装。':'Full outfits are fixed. Select Students to edit a face or clothing.',
  ...Object.fromEntries(guestStudents.map(item=>[item.name,item.en])),
}
const pick=(n:number)=>Math.floor(Math.random()*n)
const measures=Object.keys(measurements) as Measure[]
const bodyTab=shapeGroups.length+1
const lights=[['day','sun','日光'],['shade','shade','树荫'],['evening','sunset','夕阳']] as const
const cameras=[['art','人像'],['front','正面'],['three','45°'],['side','侧面'],['half','半身'],['full','全身']] as const
const oldPortraits=import.meta.glob<string>('./{face,natural}-*.webp',{eager:true,query:'?url',import:'default'})
function defaults(p:Profile){
  if(p.template===undefined)return preset(p.base)
  if(p.natural)return naturalTemplate(p.template)
  return p.anime?animeTemplate(p.template):template(p.template)
}

// Use the rig's proportions for the selector icons without loading six models.
function silhouette(i:number){
  const {legs,trunk,shoulder,hip,waist,calf}=builds[i]
  const belt=51-legs*65,neck=belt-29-trunk*65
  const s=shoulder*62,w=waist*10,h=hip*12
  const half=`<path d="M0 ${neck-3} H3 Q3 ${neck} ${s} ${neck+2}
    Q${s+3} ${neck+3} ${s+5} ${belt+7} l-3 1 -5 -21
    Q${w} ${belt-6} ${h} ${belt} H0 Z"/>
    <path fill-opacity=".62" d="M0 ${belt+1} H${h} L${7+calf*3} 101 H${7-calf*3} L0 ${belt+7} Z M5 102 H9 L13 106 H5 Z"/>`
  return `<svg aria-hidden="true" viewBox="-26 0 52 110" fill="currentColor">
    <ellipse cx="0" cy="${neck-10}" rx="5.5" ry="6.5"/>
    ${half}<g transform="scale(-1 1)">${half}</g></svg>`
}

type Translate=(text:string)=>string
function buildLibrary(tr:Translate){
  const details=['肩腰平衡','窄肩细腰','线条清瘦','骨架小巧','肩背宽阔','双腿修长']
  return `<div hidden data-page="${bodyTab}" class="q-build-panel">
    <div class="q-group-tools">
      <span id="q-build-hint" role="status"></span>
      <button id="q-build-auto" title="${tr('恢复随脸模切换的身形')}">${icon('rotate')}${tr('恢复默认')}</button>
    </div>
    <div class="q-builds" role="group" aria-label="${tr('选择身形')}">
      ${buildNames.map((name,i)=>`<button data-build="${i}">${silhouette(i)}
        <span>${tr(name)}<small>${tr(details[i])}</small></span>${icon('check')}
      </button>`).join('')}
    </div>
  </div>`
}

function faceLibrary(look:number,tr:Translate){
  const card=(key:string,name:string,image:string,label:string)=>
    `<button ${key} aria-label="${label}">
      <img src="${image}" alt="" draggable="false">
      <strong>${tr(name)}</strong>${icon('check')}
    </button>`
  const anime=portraitOptions(true).map(({name,image},i)=>
    card(`data-template="${i}"`,name,image(look),`${tr('动漫')} · ${tr(name)} · ${tr(students[i].gender+'生')}`))
  const natural=naturalStudents.map(({name,image},i)=>
    card(`data-natural="${i}"`,name,image,`${tr('写实')} · ${tr(name)} · ${tr(students[i].gender+'生')}`))
  const guests=portable?[]:guestStudents.map(({name,guest,image})=>
    card(`data-guest="${guest}"`,name,image,tr(name)))
  return `<div class="q-styles" role="group" aria-label="${tr('选择角色风格')}">
      <button data-cast="anime" aria-controls="q-anime">${tr('校园角色')} <small>${anime.length+natural.length+1}</small></button>
      ${portable?'':`<button data-cast="guests" aria-controls="q-guests">${tr('整套角色')} <small>${guests.length}</small></button>`}
      <button id="q-more-looks" aria-label="${tr('查看发型、发色、肤色和眼镜')}">${tr('更多造型')} ${icon('arrow')}</button>
    </div>
    <div role="group" aria-label="${tr('选择角色')}" id="q-anime" class="q-cast">
      ${card('id="q-hazumi"','羽澄',hazumiPortrait,tr('羽澄 · 纸鹤邮局'))}
      ${anime.join('')}
      ${natural.join('')}
    </div>
    <div role="group" aria-label="${tr('整套角色')}" id="q-guests" class="q-cast" hidden>${guests.join('')}</div>
    <p class="q-hazumi-notice" hidden role="status"></p>`
}

function layout(look:number,local:boolean,tr:Translate){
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
        <button id="q-stage" disabled title="${tr('在 360° 展台查看角色')}">${icon('rotate')}${tr('360° 展台')}</button>
        <div id="q-outfits" class="q-switch" role="group" aria-label="${tr('选择穿搭')}">
          <button data-uniform="0" aria-label="${tr('原画穿搭')}" title="${tr('随脸模切换原画穿搭')}">${tr('原画穿搭')}</button>
          <button data-uniform="1" aria-label="${tr('校园装')}" title="${tr('使用校园配色')}">${tr('校园装')}</button>
        </div>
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
      <nav aria-label="${tr('编辑部位')}" class="q-tabs" id="q-parts">${options('tab',['造型',...shapeGroups.map(g=>g.name),'身形'])}</nav>
      <div class="q-editor-fields">
        <div data-page="0">
          ${faceLibrary(look,tr)}
          ${expressionsMarkup(tr)}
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
        ${buildLibrary(tr)}
      </div>
      <p id="q-warning" role="status"></p>
      ${local?`<div class="q-submit"><button id="q-original">${tr('恢复原脸')}</button>`:''}
      <button class="q-primary" id="q-save">${tr(local?'保存形象':'确认角色，选择校区')} ${icon('arrow')}</button>
      ${local?'</div>':''}
    </section>
  </section>`
}

export function studio(root:HTMLElement,opened:Readonly<PlayerState>,face:number,save:(p:Profile)=>SaveStatus,look=3,cancel?:()=>void,english=false,previewProfile?:Profile){
  const saved=portraitDraft(opened,face)
  const initial=previewProfile??saved
  const profile={...initial,name:saved.name}
  const tr=(text:string)=>english?workshopEnglish[text]??worldEnglish(text):text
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
  const feedback=q('#q-feedback'),pinControl=q('#q-pins'),outfits=q('#q-outfits')
  const hazumi=q<HTMLButtonElement>('#q-hazumi'),notice=q('.q-hazumi-notice')
  const random=q<HTMLButtonElement>('#q-random'),confirm=q<HTMLButtonElement>('#q-save')
  let ready:boolean|undefined
  let guestStatus:{id:number,state:'loading'|'ready'|'error'}|undefined
  let guestChoice=saved.guest===undefined?guestTemplate(0):{...saved}
  let studentChoice=saved.guest===undefined?{...saved}:naturalTemplate(saved.template??0)
  let wasGuest=profile.guest!==undefined
  let draft={...profile},tab=0,pins=false,comparing=false
  const blocked=()=>{
    const id=characterModule(draft)
    return !!id&&!isModuleEnabled(id)
  }
  const appearance=()=>visiblePortrait(comparing?profile:draft)!
  type Camera=typeof cameras[number][0]
  let view:Camera='front',faceView:Camera='front',light:typeof lights[number][0]='day'
  const zoomHint=tr(matchMedia('(pointer: coarse)').matches?'双指缩放':'滚轮缩放')
  name.value=draft.name
  function pressed(key:string,value:string|number){
    for(const btn of all('[data-'+key+']'))btn.setAttribute('aria-pressed',String(btn.dataset[key]===String(value)))
  }
  function hint(){
    outfits.hidden=comparing||pins||draft.template===undefined||!!draft.hazumi||draft.guest!==undefined
    feedback.textContent=comparing?tr('编辑前的外观'):pins&&view!=='full'?tr('拖动亮点调整五官 · 拖动空白处旋转'):tr('左右拖动旋转')+' · '+zoomHint
  }
  function markView(v:Camera|'free'){
    // Dragging changes the angle but preserves the framing for outfit previews.
    if(v!=='free'){
      view=v
      if(tab!==bodyTab&&v!=='full'&&v!=='half')faceView=v
    }
    pressed('view',v);hint()
  }
  function showPins(on:boolean){
    pins=on
    pinControl.setAttribute('aria-pressed',String(on))
    actor?.pins(on,tab-1)
    hint()
  }
  function showTab(n:number){
    const fromBody=tab===bodyTab,previous=faceView
    tab=n
    for(const node of root.querySelectorAll<HTMLElement>('[data-page]'))node.hidden=Number(node.dataset.page)!==n
    pressed('tab',n)
    q('.q-editor-fields').scrollTop=0
    showPins(n>0&&n!==bodyTab)
    if(n===bodyTab)actor?.view('full')
    else if(fromBody&&!pins)actor?.view(previous)
  }
  const sliders=new Map<Measure,HTMLInputElement>()
  function updateSlider(k:Measure){
    const s=sliders.get(k)!,v=draft[k]
    s.value=String(v)
    s.style.setProperty('--pct',(v+100)/2+'%')
    s.nextElementSibling!.textContent=v>0?'+'+v:String(v)
  }
  const stage=q<HTMLButtonElement>('#q-stage')
  function loading(){
    const guest=draft.guest
    const state=guestStatus?.id===guest?guestStatus?.state:undefined
    const failed=guest!==undefined&&state==='error'
    const waiting=!blocked()&&(guest!==undefined?state!=='ready':!!draft.natural&&ready===undefined&&preview.dataset.model!=='detailed')
    confirm.disabled=blocked()||!!draft.hazumi&&ready!==true||guest!==undefined&&waiting
    preview.classList.toggle('q-waiting',waiting)
    if(waiting){
      const image=guest===undefined?naturalStudents[draft.template??0].image:guestStudents[guest].image
      preview.style.setProperty('--preview-face','url("'+image+'")')
    }
    status.textContent=tr(failed?'模型载入失败，点选角色重试':guest!==undefined?'正在载入整套角色…':'正在准备 3D 角色…')
    stage.disabled=confirm.disabled||waiting||!preview.dataset.model
    status.hidden=blocked()||!stage.disabled
  }
  stage.onclick=()=>{if(!comparing)actor?.stage()}
  q('#q-more-looks').onclick=()=>{
    q('[data-hair][aria-pressed=true]').focus({preventScroll:true})
    q('.q-field').scrollIntoView({block:'start'})
  }
  function setExpression(id:number){
    if(!draft.anime||!ready)return
    draft.expression=id
    if(!id||!draft.intensity)draft.intensity=100
    if(view==='full'||view==='half')actor?.view('art')
    sync();finish()
  }
  const expressions=expressionPanel(q('.q-expression'),setExpression,value=>{
    draft.intensity=value
    expressions(draft,true)
    actor?.change(draft)
  },finish,tr)
  function library(){
    const active=!!draft.hazumi
    const guest=draft.guest!==undefined
    const locked=active||guest
    if(locked&&tab!==0)showTab(0)
    if(locked&&pins)showPins(false)
    if(guest)guestChoice={...draft}
    else studentChoice={...draft}
    pressed('cast',guest?'guests':'anime')
    q('#q-anime').hidden=guest
    q('#q-guests').hidden=!guest
    hazumi.setAttribute('aria-pressed',String(active))
    hazumi.disabled=portable
    hazumi.title=tr(portable?'羽澄需要网页版精细模型':'羽澄 · 纸鹤邮局')
    hazumi.setAttribute('aria-label',hazumi.title)
    pressed('template',active||!draft.anime?-1:draft.template??0)
    pressed('natural',!guest&&draft.natural?draft.template??0:-1)
    pressed('guest',draft.guest??-1)
    const outfit=q('[data-uniform="0"]')
    const label=draft.natural?'日常':'原画'
    outfit.textContent=tr(label+'穿搭')
    outfit.setAttribute('aria-label',tr(label+'穿搭'))
    outfit.title=tr(label+'穿搭')
    pinControl.hidden=q('#q-parts').hidden=q('#q-more-looks').hidden=locked
    for(const field of root.querySelectorAll<HTMLElement>('.q-field'))field.hidden=locked
    expressions(draft,ready===true&&!blocked())
    q('.q-bases').hidden=locked
    random.disabled=active&&(!ready||blocked())||guest&&!guestStudents.some(item=>item.guest!==draft.guest&&isModuleEnabled(item.module))
    random.title=tr(active?'随机切换表情':guest?'随机切换整套角色':'随机生成一套造型')
    notice.hidden=!guest&&(!active||ready===true)
    notice.textContent=tr(guest?'整套角色使用固定造型，切换到校园角色可捏脸换装。':ready===false?'羽澄暂未载入，当前以书宁代替。可刷新重试或选择其他角色。':'正在加载羽澄的造型与表情…')
    if(blocked()){
      notice.hidden=false
      notice.textContent=tr(portable?'羽澄需要网页版精细模型':'已保留原造型，点击角色卡可前往创意工坊启用。')
    }
    loading()
  }
  function sync(){
    library()
    pressed('build',draft.build??draft.template??-1)
    pressed('uniform',draft.uniform?1:0)
    preview.toggleAttribute('data-illustrated',draft.template!==undefined&&!draft.uniform)
    q('#q-build-hint').textContent=tr(draft.build!==undefined?'更换角色会保留所选身形':
      '身形跟随角色变化')
    q<HTMLButtonElement>('#q-build-auto').disabled=draft.build===undefined
    pressed('base',draft.template===undefined?draft.base:-1)
    for(const k of ['hair','skin','dye','glasses'] as const)pressed(k,Number(draft[k]))
    for(const k of measures)updateSlider(k)
    if(cancel)bar.textContent=draft.original&&opened.portrait?.base===draft.base&&!opened.portrait.original?
      tr('已预览基础脸型，保存后清除自定义造型。'):''
    if(!comparing)actor?.change(appearance())
    const guest=draft.guest!==undefined
    if(guest!==wasGuest){
      wasGuest=guest
      q('.q-editor-fields').scrollTop=0
      markView(guest?'full':'art')
      actor?.view(view)
    }
  }

  // Snapshot only completed gestures, so a two-axis drag is a single undo.
  const history=[{...profile}]
  let cursor=0
  function finish(){
    const previous=history[cursor]
    if((Object.keys({...previous,...draft}) as (keyof Profile)[]).some(k=>previous[k]!==draft[k])){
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
  function changeBuild(id?:number){
    delete draft.original
    if(id===undefined)delete draft.build
    else draft.build=id
    actor?.view('full');sync();finish()
  }
  q('#q-build-auto').onclick=()=>changeBuild()
  for(const btn of all('[data-build]'))btn.onclick=()=>changeBuild(Number(btn.dataset.build))
  for(const btn of all('[data-uniform]'))btn.onclick=()=>{
    if(btn.dataset.uniform==='1')draft.uniform=true
    else delete draft.uniform
    if(view!=='full'&&view!=='half')actor?.view('half')
    sync();finish()
  }
  function choose(next:Profile){
    // Reselecting a saved character restores that sculpt, without applying
    // its face to a different student who shares the same base mesh.
    const saved=opened.portrait
    if(saved&&!saved.hazumi&&saved.guest===next.guest&&saved.anime===next.anime&&saved.natural===next.natural&&saved.template===next.template){
      next={...saved}
    }
    if(draft.build!==undefined)next.build=draft.build
    if(draft.uniform&&next.template!==undefined)next.uniform=true
    draft=next
  }
  for(const btn of all('[data-cast]'))btn.onclick=()=>{
    if(btn.getAttribute('aria-pressed')==='true')return
    draft={...(btn.dataset.cast==='guests'?guestChoice:studentChoice)}
    sync();finish()
  }
  for(const btn of all('[data-guest]'))btn.onclick=()=>{
    const id=Number(btn.dataset.guest)
    if(!requestCharacter(guestStudents[id].module))return
    draft=guestTemplate(id)
    sync();finish()
  }
  hazumi.onclick=()=>{
    if(!requestCharacter('hazumi')||draft.hazumi)return
    ready=undefined
    draft=opened.portrait?.hazumi?{...opened.portrait}:hazumiTemplate()
    sync();finish()
  }
  for(const key of ['template','natural','base','hair','skin','dye','glasses','clear'] as const){
    for(const btn of all('[data-'+key+']'))btn.onclick=()=>{
      delete draft.original
      const n=Number(btn.dataset[key])
      if(key==='base'){
        // Classic cards must stay usable even when a new student shares
        // their base ID. Only the matching card restores a custom sculpt.
        draft=opened.portrait?.template!==undefined?{...preset(n),original:true}:
          n===face||opened.choice==='shared'?portraitDraft(opened,n):preset(n)
      }
      else if(key==='template')choose(animeTemplate(n))
      else if(key==='natural')choose(naturalTemplate(n))
      else if(key==='glasses')draft.glasses=!!n
      else if(key==='clear'){
        const base=defaults(draft)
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
    q('[data-restore="'+k+'"]').onclick=()=>{edit(k,defaults(draft)[k]);finish()}
  }
  random.onclick=()=>{
    if(draft.guest!==undefined){
      const choices=guestStudents.filter(item=>item.guest!==draft.guest&&isModuleEnabled(item.module))
      if(!choices.length)return
      draft=guestTemplate(choices[pick(choices.length)].guest)
      sync();finish()
      return
    }
    if(draft.hazumi){
      const choices=[1,2,3,4,5,6,7,8].filter(i=>i!==draft.expression)
      setExpression(choices[pick(choices.length)])
      return
    }
    if(draft.template===undefined)draft=preset(pick(faces.length))
    else choose(draft.natural?naturalTemplate(pick(naturalStudents.length)):animeTemplate(pick(students.length)))
    draft.skin=pick(complexions.length);draft.dye=pick(dyes.length);draft.glasses=pick(5)===0
    for(const k of measures)draft[k]=Math.max(-100,Math.min(100,draft[k]+pick(53)-26))
    sync();finish()
  }
  q('#q-reset').onclick=()=>{draft={...profile};sync();finish()}
  for(const [v] of cameras)q('[data-view="'+v+'"]').onclick=()=>{
    if(v==='art'||v==='half'||v==='full')showPins(false)
    markView(v)
    actor?.view(v)
  }
  function lighting(k:typeof light){
    light=k;preview.dataset.lightMode=k;pressed('light',k);actor?.light(k)
  }
  for(const [k] of lights)q('[data-light="'+k+'"]').onclick=()=>lighting(k)
  pinControl.onclick=()=>{
    if(tab===bodyTab)showTab(0)
    showPins(!pins)
  }
  const compare=q('#q-compare')
  if(saved.template!==undefined&&!saved.anime&&!saved.natural){
    const img=new Image()
    img.alt=''
    img.src=oldPortraits['./'+(saved.realistic?'natural':'face')+'-'+saved.template+'.webp']
    compare.prepend(img)
    compare.title=tr('按住查看旧存档中的角色')
  }
  function original(show:boolean){
    if(comparing===show)return
    comparing=show
    compare.setAttribute('aria-pressed',String(show))
    points.hidden=show
    actor?.change(appearance());hint()
  }
  compare.onpointerdown=e=>{if(e.button===0){compare.setPointerCapture(e.pointerId);original(true)}}
  compare.onpointerup=compare.onpointercancel=compare.onlostpointercapture=compare.onblur=()=>original(false)
  compare.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();original(true)}}
  compare.onkeyup=()=>original(false)
  window.addEventListener('blur',()=>original(false),{signal:listeners.signal})
  const submit=()=>{
    if(confirm.disabled||blocked())return
    const result=save({...draft,name:displayName(name.value)||tr('新同学')})
    if(result==='changed')bar.textContent=tr('另一页已改过角色，请刷新后再编辑。')
  }
  name.onkeydown=e=>{
    if(e.key==='Enter'&&!e.repeat&&!e.isComposing){e.preventDefault();submit()}
  }
  confirm.onclick=submit
  function modulesChanged(){
    for(const btn of [hazumi,...all('[data-guest]')]){
      const id=btn===hazumi?'hazumi':guestStudents[Number(btn.dataset.guest)].module
      if(!portable&&!isModuleEnabled(id))btn.dataset.optional=tr('创意工坊')
      else delete btn.dataset.optional
    }
    if(blocked()){guestStatus=undefined;ready=undefined}
    sync()
  }
  const stopModules=onModulesChanged(modulesChanged)
  showTab(0);modulesChanged();finish();markView(profile.guest!==undefined?'full':profile.template===undefined?'front':'art');lighting('day')
  void import('./portrait').then(({portrait})=>{
    if(closed)return
    actor=portrait(q<HTMLCanvasElement>('#q-figure'),appearance(),look,points,{
      edit,finish,tr,label:k=>tr(measurements[k]),view:markView,model:(detailed,character)=>{
        preview.dataset.model=detailed?'detailed':'light'
        preview.dataset.character=character??'base'
        loading()
      },
      guest:(id,state)=>{
        if(closed||id!==draft.guest)return
        guestStatus={id,state}
        loading()
      },
      prepared:(detailed,hazumiReady)=>{
        ready=hazumiReady
        library()
        if(model)model.textContent=tr(detailed?'精细模型':'轻量模型')
      },
    })
    actor.light(light);actor.pins(pins,tab-1)
    if(!pins)actor.view(tab===bodyTab?'full':view)
  }).catch(()=>{
    if(closed)return
    ready=false
    library()
    if(model)model.textContent=tr('预览不可用')
    status.textContent=tr('3D 预览未能启动。请检查 WebGL 2 或刷新重试。')
  })
  return ()=>{closed=true;stopModules();listeners.abort();actor?.destroy()}
}

/** Keep the handbook modal underneath so Esc and cancellation return to
 * the exact outfit selection, without resuming simulation or analytics. */
export function openStudio(
  root:HTMLElement,wardrobe:Wardrobe,opened:Readonly<PlayerState>,look:number,face:number,
  finished:(status?:SaveStatus)=>void,english=false,preview?:Profile,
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
  },look,()=>close(),english,preview)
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
