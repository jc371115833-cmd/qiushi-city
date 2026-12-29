import {complexions,cuts,dyes,faces,measurements,preset,displayName,type Profile,type Measure} from '../../../../platform/identity'
import {icon} from './symbols'

const parts:Measure[][]=[[],['cheek','jaw','chin'],['eyes','spacing','brow','nose','mouth']]
const pick=(n:number)=>Math.floor(Math.random()*n)
const colors=(id:string,values:string[],label:string)=>values.map((c,i)=>
  `<button class="q-swatch" style="--tone:${c}" data-${id}="${i}" aria-label="${label} ${i+1}">${icon('check')}</button>`).join('')
const options=(key:string,values:string[])=>values.map((label,i)=>`<button data-${key}="${i}">${label}</button>`).join('')
const slider=(k:Measure)=>`<label class="q-slide">${measurements[k]}<output></output><input aria-label="${measurements[k]}" type="range" min="-100" max="100" step="1" data-shape="${k}"></label>`

export function studio(root:HTMLElement,profile:Profile,save:(p:Profile)=>string,look:number){
  let actor:ReturnType<typeof import('./portrait').portrait>|undefined,closed=false
  const q=<T extends HTMLElement=HTMLElement>(selector:string)=>root.querySelector<T>(selector)!
  let draft={...profile}
  root.innerHTML=`<section class="q-studio">
    <div class="q-preview">
      <div class="q-crosshair" aria-hidden="true"></div>
      <div class="q-preview-name"><span>01</span><span>STUDENT<br>PORTRAIT</span></div>
      <canvas id="q-figure" tabindex="0" aria-label="拖动角色或按方向键转动视角"></canvas>
      <span id="q-progress" role="status">正在准备 3D 角色…</span>
      <div class="q-preview-tools"><button id="q-centre">${icon('rotate')}回正</button><span>左右拖动可旋转</span><button id="q-wide">${icon('expand')}全身</button></div>
    </div>
    <section class="q-editor">
      <div class="q-title"><h1 tabindex="-1">创建角色</h1><button id="q-random">${icon('shuffle')}随机</button><button id="q-reset">重置</button></div>
      <label class="q-nickname">昵称<input id="q-name" maxlength="12" placeholder="怎么称呼你？" autocomplete="off" spellcheck="false"></label>
      <nav aria-label="编辑部位" class="q-tabs">${options('tab',['造型','脸型','五官'])}</nav>
      <div class="q-editor-fields">
        <div data-page="0">
          <div class="q-field"><span>基础脸型</span><div>${options('base',faces)}</div></div>
          <div class="q-field"><span>发型</span><div>${options('hair',cuts)}</div></div>
          <div class="q-field"><span>发色</span><div>${colors('dye',dyes,'发色')}</div></div>
          <div class="q-field"><span>肤色</span><div>${colors('skin',complexions,'肤色')}</div></div>
          <div class="q-field"><span>眼镜</span><div>${options('glasses',['无','黑框'])}</div></div>
        </div>
        ${parts.slice(1).map((group,i)=>`<div hidden data-page="${i+1}">${group.map(slider).join('')}<button class="q-plain" data-clear="${i+1}">${icon('rotate')}还原本组</button></div>`).join('')}
      </div>
      <p id="q-warning" role="status"></p>
      <button class="q-primary" id="q-save">确认角色，选择校区 ${icon('arrow')}</button>
    </section>
  </section>`
  const name=q<HTMLInputElement>('#q-name')
  name.value=draft.name
  const bar=q('#q-warning')
  const status=q('#q-progress')
  function showTab(n:number){
    for(const node of root.querySelectorAll<HTMLElement>('[data-page]'))node.hidden=Number(node.dataset.page)!==n
    for(const button of root.querySelectorAll<HTMLElement>('[data-tab]'))button.setAttribute('aria-pressed',String(Number(button.dataset.tab)===n))
    q('.q-editor-fields').scrollTop=0
  }
  function sync(){
    for(const k of ['base','hair','skin','dye','glasses'] as const){
      for(const btn of root.querySelectorAll<HTMLElement>('[data-'+k+']'))btn.setAttribute('aria-pressed',String(Number(btn.dataset[k])===Number(draft[k])))
    }
    for(const s of root.querySelectorAll<HTMLInputElement>('[data-shape]')){
      const v=draft[s.dataset.shape as Measure]
      s.value=String(v)
      s.style.setProperty('--pct',(v+100)/2+'%')
      s.previousElementSibling!.textContent=v>0?'+'+v:String(v)
    }
    actor?.change(draft)
  }
  for(const tab of root.querySelectorAll<HTMLButtonElement>('[data-tab]'))tab.onclick=()=>showTab(Number(tab.dataset.tab))
  for(const key of ['base','hair','skin','dye','glasses','clear'] as const){
    for(const btn of root.querySelectorAll<HTMLButtonElement>('[data-'+key+']'))btn.onclick=()=>{
      const n=Number(btn.dataset[key])
      if(key==='base')draft=preset(n)
      else if(key==='glasses')draft.glasses=!!n
      else if(key==='clear')for(const k of parts[n])draft[k]=preset(draft.base)[k]
      else draft[key]=n
      sync()
    }
  }
  for(const s of root.querySelectorAll<HTMLInputElement>('[data-shape]'))s.oninput=()=>{
    draft[s.dataset.shape as Measure]=Number(s.value);sync()
  }
  q('#q-random').onclick=()=>{
    draft=preset(pick(4));draft.hair=pick(3);draft.skin=pick(5);draft.dye=pick(5);draft.glasses=pick(5)===0
    for(const k of Object.keys(measurements) as Measure[])draft[k]=pick(121)-60
    sync()
  }
  q('#q-reset').onclick=()=>{draft={...profile};name.value=draft.name;sync();actor?.reset()}
  q('#q-centre').onclick=()=>actor?.reset()
  q('#q-wide').onclick=()=>{if(actor)q('#q-wide').innerHTML=icon('expand')+(actor.zoom()?'近景':'全身')}
  const submit=()=>{
    draft.name=displayName(name.value)||'新同学'
    const result=save({...draft})
    if(result==='changed')bar.textContent='另一页已改过角色，请刷新后再编辑。'
  }
  name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)submit()}
  q('#q-save').onclick=submit
  showTab(0);sync()
  void import('./portrait').then(({portrait})=>{
    if(closed)return
    actor=portrait(q<HTMLCanvasElement>('#q-figure'),draft,look)
    status.hidden=true
  }).catch(()=>{status.textContent='3D 预览未能启动。请检查 WebGL 2 或刷新重试。'})
  return ()=>{closed=true;actor?.destroy()}
}
