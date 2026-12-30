import {buildNames,complexions,cuts,dyes,animeTemplate,guestTemplate,guestIndex,hazumiTemplate,measurements,shapeGroups,preset,template,displayName,type Profile,type Measure} from '../../../../platform/identity'
import {hazumiPortrait,portraitOptions,students,naturalStudents} from '../../../../ui/portraitMenu'
import {builds} from '../../../../engine/avatar/physique'
import {icon} from './symbols'
import {expressionPanel,expressionsMarkup} from './expressions'

const pick=(n:number)=>Math.floor(Math.random()*n)
const measures=Object.keys(measurements) as Measure[]
const appearance=[...measures,'template','build','uniform','anime','natural','guest','base','hair','skin','dye','glasses','hazumi','expression','intensity'] as const
const bodyTab=shapeGroups.length+1
const colors=(id:string,values:string[],labels:string[])=>values.map((c,i)=>
  `<button class="q-swatch" style="--tone:${c}" data-${id}="${i}" aria-label="${labels[i]}" title="${labels[i]}">${icon('check')}</button>`).join('')
const options=(key:string,values:string[])=>values.map((label,i)=>`<button data-${key}="${i}">${label}</button>`).join('')
const slider=(k:Measure)=>`<div class="q-slide">
  <label for="q-${k}">${measurements[k]}</label>
  <input id="q-${k}" type="range" min="-100" max="100" step="1" data-shape="${k}">
  <button data-restore="${k}" title="还原${measurements[k]}" aria-label="还原${measurements[k]}"></button>
</div>`
const lights=[['day','sun','日光'],['shade','shade','树荫'],['evening','sunset','夕阳']] as const
const cameras=[['art','人像'],['front','正面'],['three','45°'],['side','侧面'],['half','半身'],['full','全身']] as const
const oldPortraits=import.meta.glob<string>('./{face,natural}-*.webp',{eager:true,query:'?url',import:'default'})
const offline=import.meta.env.MODE==='portable'
const defaults=(p:Profile)=>animeTemplate(p.template??0)

// Remap only the editor draft. Preserve slider edits relative to the previous
// sculpt, and keep accessories, colour edits and the player's nickname.
function studioPortrait(p:Profile){
  if(p.natural){
    const next=offline?animeTemplate(p.template??0):guestTemplate(guestIndex(p)!)
    return {...next,name:p.name}
  }
  if(p.anime)return {...p}
  const old=p.template===undefined?preset(p.base):template(p.template)
  const next=animeTemplate(p.base>=2?1:0)
  for(const k of measures)next[k]=Math.max(-100,Math.min(100,next[k]+p[k]-old[k]))
  for(const k of ['hair','skin','dye'] as const)if(p[k]!==old[k])next[k]=p[k]
  if(p.build!==undefined)next.build=p.build
  if(p.uniform)next.uniform=true
  next.name=p.name
  next.glasses=p.glasses
  return next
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

function buildLibrary(){
  const details=['肩腰平衡','窄肩细腰','线条清瘦','骨架小巧','肩背宽阔','双腿修长']
  return `<div hidden data-page="${bodyTab}" class="q-build-panel">
    <div class="q-group-tools">
      <span id="q-build-hint" role="status"></span>
      <button id="q-build-auto" title="恢复随脸模切换的身形">${icon('rotate')}恢复默认</button>
    </div>
    <div class="q-builds" role="group" aria-label="选择身形">
      ${buildNames.map((name,i)=>`<button data-build="${i}">${silhouette(i)}
        <span>${name}<small>${details[i]}</small></span>${icon('check')}
      </button>`).join('')}
    </div>
  </div>`
}

function faceLibrary(look:number){
  const card=(key:string,name:string,image:string,label:string)=>
    `<button ${key} aria-label="${label}">
      <img src="${image}" alt="" draggable="false">
      <strong>${name}</strong>${icon('check')}
    </button>`
  const anime=portraitOptions(true).map(({name,image},i)=>
    card(`data-template="${i}"`,name,image(look),`动漫 · ${name} · ${students[i].gender}生`))
  const guests=naturalStudents.map(({name,image,guest})=>
    card(`data-natural="${guest}"`,name.replace(/^短发学生·/,''),image,`写实 · ${name}`))
  return `<div class="q-styles" role="group" aria-label="选择角色风格">
      <button data-cast="anime" aria-controls="q-anime">动漫 <small>${anime.length+1}</small></button>
      <button data-cast="guests" aria-controls="q-guests" ${offline?'disabled title="请使用网页版"':''}>写实 <small>${offline?'网页版':guests.length}</small></button>
      <button id="q-more-looks" aria-label="查看发型、发色、肤色和眼镜">更多造型 ${icon('arrow')}</button>
    </div>
    <div role="group" aria-label="动漫角色" id="q-anime" class="q-cast">
      ${card('id="q-hazumi"','羽澄',hazumiPortrait,'羽澄 · 纸鹤邮局')}
      ${anime.join('')}
    </div>
    <div role="group" aria-label="写实角色" id="q-guests" class="q-cast" hidden>
      ${guests.join('')}
    </div>
    <p class="q-hazumi-notice" hidden role="status"></p>`
}

function layout(look:number){
  return `<section class="q-studio">
    <div class="q-preview">
      <canvas id="q-figure" tabindex="0" aria-label="拖动旋转角色，滚轮缩放"></canvas>
      <div class="q-points"></div>
      <div class="q-preview-top">
        <div class="q-switch" role="group" aria-label="预览光线">${lights.map(([k,i,s])=>`<button data-light="${k}" title="${s}" aria-label="${s}">${icon(i)}${s}</button>`).join('')}</div>
        <button id="q-compare" title="按住查看编辑前的角色">${icon('compare')}按住对比</button>
        <button id="q-stage" disabled title="在 360° 展台查看角色">${icon('rotate')}360° 展台</button>
        <div id="q-outfits" class="q-switch" role="group" aria-label="选择穿搭">
          <button data-uniform="0" aria-label="原画穿搭" title="随脸模切换原画穿搭">原画<span>穿搭</span></button>
          <button data-uniform="1" aria-label="校园装" title="使用校园配色">校园<span>装</span></button>
        </div>
      </div>
      <span id="q-progress" role="status">正在准备 3D 角色…</span>
      <div class="q-preview-bottom">
        <span id="q-feedback"></span>
        <div class="q-preview-tools">
          <div class="q-switch" role="group" aria-label="预览角度">${cameras.map(([k,s])=>`<button data-view="${k}">${s}</button>`).join('')}</div>
          <button id="q-pins">${icon('target')}直接捏脸</button>
        </div>
      </div>
    </div>
    <section class="q-editor">
      <div class="q-studio-head"><h1 tabindex="-1">角色工坊</h1>
        <button id="q-undo" title="撤销 (Ctrl+Z)" aria-label="撤销">${icon('undo')}</button>
        <button id="q-redo" title="重做 (Ctrl+Y)" aria-label="重做">${icon('redo')}</button>
        <button id="q-reset" title="还原进入工坊时的外观">${icon('rotate')}重置</button>
      </div>
      <div class="q-name-row">
        <label class="q-nickname">昵称<input id="q-name" maxlength="12" placeholder="怎么称呼你？" autocomplete="off" spellcheck="false"></label>
        <button id="q-random" title="随机生成一套造型">${icon('shuffle')}随机</button>
      </div>
      <nav aria-label="编辑部位" class="q-tabs" id="q-parts">${options('tab',['造型',...shapeGroups.map(g=>g.name),'身形'])}</nav>
      <div class="q-editor-fields">
        <div data-page="0">
          ${faceLibrary(look)}
          ${expressionsMarkup()}
          <div class="q-field"><span>发型</span><div>${options('hair',cuts)}</div></div>
          <div class="q-field"><span>发色</span><div>${colors('dye',dyes,['墨黑','浓咖','栗棕','浅棕','蓝灰'])}</div></div>
          <div class="q-field"><span>肤色</span><div>${colors('skin',complexions,['瓷白','米杏','暖杏','蜂蜜','古铜'])}</div></div>
          <div class="q-field"><span>眼镜</span><div>${options('glasses',['无','黑框'])}</div></div>
        </div>
        ${shapeGroups.map(({keys},i)=>`<div hidden data-page="${i+1}" class="q-sliders">
          <div class="q-group-tools"><span>点击数值可还原单项</span><button data-clear="${i}">${icon('rotate')}还原本组</button></div>
          ${keys.map(slider).join('')}
        </div>`).join('')}
        ${buildLibrary()}
      </div>
      <p id="q-warning" role="status"></p>
      <button class="q-primary" id="q-save">确认角色，选择校区 ${icon('arrow')}</button>
    </section>
  </section>`
}

export function studio(root:HTMLElement,saved:Profile,save:(p:Profile)=>string,look:number){
  const profile=studioPortrait(saved)
  let actor:ReturnType<typeof import('./portrait').portrait>|undefined,closed=false
  const q=<T extends HTMLElement=HTMLElement>(selector:string)=>root.querySelector<T>(selector)!
  const all=(selector:string)=>root.querySelectorAll<HTMLButtonElement>(selector)
  const listeners=new AbortController()
  root.innerHTML=layout(look)
  const preview=q('.q-preview'),points=q('.q-points')
  const model=root.parentElement!.querySelector<HTMLElement>('#q-model')
  if(model)model.textContent='正在载入模型…'
  const name=q<HTMLInputElement>('#q-name'),bar=q('#q-warning'),status=q('#q-progress')
  const undo=q<HTMLButtonElement>('#q-undo'),redo=q<HTMLButtonElement>('#q-redo')
  const feedback=q('#q-feedback'),pinControl=q('#q-pins'),outfits=q('#q-outfits')
  const hazumi=q<HTMLButtonElement>('#q-hazumi'),notice=q('.q-hazumi-notice')
  const random=q<HTMLButtonElement>('#q-random'),confirm=q<HTMLButtonElement>('#q-save')
  let ready:boolean|undefined
  let draft={...profile},tab=0,pins=false,comparing=false
  let animeChoice=animeTemplate(0),guestChoice=guestTemplate(0)
  let wasGuest=profile.guest!==undefined
  let guestStatus:{id:number,state:'loading'|'ready'|'error'}|undefined
  type Camera=typeof cameras[number][0]
  let view:Camera='front',faceView:Camera='front',light:typeof lights[number][0]='day'
  const zoomHint=matchMedia('(pointer: coarse)').matches?'双指缩放':'滚轮缩放'
  name.value=draft.name
  function pressed(key:string,value:string|number){
    for(const btn of all('[data-'+key+']'))btn.setAttribute('aria-pressed',String(btn.dataset[key]===String(value)))
  }
  function hint(){
    outfits.hidden=comparing||pins||draft.template===undefined||!!draft.hazumi||draft.guest!==undefined
    feedback.textContent=comparing?'编辑前的外观':pins?'拖动亮点调整五官 · 拖动空白处旋转':'左右拖动旋转 · '+zoomHint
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
    const waiting=guest!==undefined&&state!=='ready'&&state!=='error'
    const failed=guest!==undefined&&state==='error'
    confirm.disabled=(!!draft.hazumi&&ready===undefined)||waiting||failed
    preview.classList.toggle('q-waiting',waiting||failed)
    if(guest!==undefined){
      preview.style.setProperty('--preview-face','url("'+naturalStudents[guest].image+'")')
    }
    status.textContent=failed?'模型载入失败，点选角色重试':waiting?'正在载入写实角色…':'正在准备 3D 角色…'
    stage.disabled=confirm.disabled||!preview.dataset.model
    status.hidden=!stage.disabled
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
  },finish)
  function library(){
    const active=!!draft.hazumi
    const guest=draft.guest!==undefined
    const locked=active||guest
    if(locked&&tab!==0)showTab(0)
    if(locked&&pins)showPins(false)
    if(guest)guestChoice={...draft}
    else animeChoice={...draft}
    pressed('cast',guest?'guests':'anime')
    q('#q-anime').hidden=guest
    q('#q-guests').hidden=!guest
    hazumi.setAttribute('aria-pressed',String(active))
    hazumi.disabled=ready===false
    hazumi.title=ready===false?'羽澄需要网页版精细模型':'羽澄 · 纸鹤邮局'
    hazumi.setAttribute('aria-label',hazumi.title)
    pressed('template',active||draft.natural?-1:draft.template??0)
    pressed('natural',draft.guest??-1)
    pinControl.hidden=q('#q-parts').hidden=q('#q-more-looks').hidden=locked
    for(const field of root.querySelectorAll<HTMLElement>('.q-field'))field.hidden=locked
    expressions(draft,ready===true)
    random.disabled=active&&!ready
    random.title=active?'随机切换表情':guest?'随机切换写实角色':'随机生成一套造型'
    notice.hidden=!active||ready===true
    notice.textContent=ready===false?'羽澄暂未载入，当前以书宁代替。可刷新重试或选择其他角色。':'正在加载羽澄的造型与表情…'
    loading()
  }
  function sync(){
    library()
    pressed('build',draft.build??draft.template??-1)
    pressed('uniform',draft.uniform?1:0)
    preview.toggleAttribute('data-illustrated',draft.template!==undefined&&!draft.uniform)
    q('#q-build-hint').textContent=draft.build!==undefined?'更换角色会保留所选身形':
      '身形跟随角色变化'
    q<HTMLButtonElement>('#q-build-auto').disabled=draft.build===undefined
    for(const k of ['hair','skin','dye','glasses'] as const)pressed(k,Number(draft[k]))
    for(const k of measures)updateSlider(k)
    actor?.change(draft)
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
    if(appearance.some(k=>history[cursor][k]!==draft[k])){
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
    draft[key]=value
    updateSlider(key)
    actor?.change(draft)
    feedback.textContent=measurements[key]+'  '+(value>0?'+':'')+value
  }
  undo.onclick=()=>step(-1)
  redo.onclick=()=>step(1)
  window.addEventListener('keydown',e=>{
    if(e.target===name||e.isComposing||!(e.ctrlKey||e.metaKey)||e.altKey)return
    const k=e.key.toLowerCase()
    if(k==='z'||k==='y'){e.preventDefault();step(k==='y'||e.shiftKey?1:-1)}
  },{signal:listeners.signal})
  for(const btn of all('[data-tab]'))btn.onclick=()=>showTab(Number(btn.dataset.tab))
  function changeBuild(id?:number){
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
    if(draft.build!==undefined)next.build=draft.build
    if(draft.uniform&&next.template!==undefined)next.uniform=true
    draft=next
  }
  for(const btn of all('[data-cast]'))btn.onclick=()=>{
    if(btn.getAttribute('aria-pressed')==='true')return
    draft={...(btn.dataset.cast==='guests'?guestChoice:animeChoice)}
    sync();finish()
  }
  hazumi.onclick=()=>{
    if(draft.hazumi)return
    draft=hazumiTemplate()
    sync();finish()
  }
  for(const key of ['template','natural','hair','skin','dye','glasses','clear'] as const){
    for(const btn of all('[data-'+key+']'))btn.onclick=()=>{
      const n=Number(btn.dataset[key])
      if(key==='template')choose(animeTemplate(n))
      else if(key==='natural')draft=guestTemplate(n)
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
    if(draft.hazumi){
      const choices=[1,2,3,4,5,6,7,8].filter(i=>i!==draft.expression)
      setExpression(choices[pick(choices.length)])
      return
    }
    if(draft.guest!==undefined){
      draft=guestTemplate((draft.guest+1+pick(naturalStudents.length-1))%naturalStudents.length)
      sync();finish()
      return
    }
    choose(animeTemplate(pick(students.length)))
    draft.skin=pick(complexions.length);draft.dye=pick(dyes.length);draft.glasses=pick(5)===0
    for(const k of measures)draft[k]=Math.max(-100,Math.min(100,draft[k]+pick(53)-26))
    sync();finish()
  }
  q('#q-reset').onclick=()=>{draft={...profile};sync();finish()}
  for(const [v] of cameras)q('[data-view="'+v+'"]').onclick=()=>{
    if(v==='art'||v==='full'||v==='half')showPins(false)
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
    compare.title='按住查看旧存档中的角色'
  }
  function original(show:boolean){
    if(comparing===show)return
    comparing=show
    compare.setAttribute('aria-pressed',String(show))
    points.hidden=show
    actor?.change(show?saved:draft);hint()
  }
  compare.onpointerdown=e=>{if(e.button===0){compare.setPointerCapture(e.pointerId);original(true)}}
  compare.onlostpointercapture=compare.onblur=()=>original(false)
  compare.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();original(true)}}
  compare.onkeyup=()=>original(false)
  window.addEventListener('blur',()=>original(false),{signal:listeners.signal})
  const submit=()=>{
    if(confirm.disabled)return
    const result=save({...draft,name:displayName(name.value)||'新同学'})
    if(result==='changed')bar.textContent='另一页已改过角色，请刷新后再编辑。'
  }
  name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)submit()}
  confirm.onclick=submit
  showTab(0);sync();finish();markView(draft.guest===undefined?'art':'full');lighting('day')
  void import('./portrait').then(({portrait})=>{
    if(closed)return
    actor=portrait(q<HTMLCanvasElement>('#q-figure'),draft,look,points,{
      edit,finish,view:markView,model:detailed=>{
        preview.dataset.model=detailed?'detailed':'light'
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
        if(model)model.textContent=detailed?'精细模型':'轻量模型'
      },
    })
    actor.light(light);actor.pins(pins,tab-1)
    if(!pins)actor.view(tab===bodyTab?'full':view)
  }).catch(()=>{
    ready=false
    library()
    if(model)model.textContent='预览不可用'
    status.textContent='3D 预览未能启动。请检查 WebGL 2 或刷新重试。'
  })
  return ()=>{closed=true;listeners.abort();actor?.destroy()}
}
