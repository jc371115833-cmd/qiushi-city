import './welcome.css'
import './studio.css'
import {installWorkshop} from '../../../../ui/workshop/index'
import {icon as sharedIcon} from '../../../../ui/icons'
import {animeTemplate,guestFiles,guestTemplate,hazumiTemplate,naturalTemplate} from '../../../../platform/identity'
import {lastArea} from '../../../../gameplay/travel'
import {readLocal} from '../../../../platform/storage'
import {openProfile,hasWardrobe,type Profile} from '../../../../gameplay/profile'
import {graphics,qualityLabels,setGraphics,type Graphics,skies,type Climate} from '../../../../platform/graphics'
import {destinations,type Link} from './directory'
import {icon} from './symbols'
import {openStudio,studio} from '../../../../ui/avatar/studio'
import {outfitPreview} from '../../../../ui/portraitMenu'
import {bindScopedKeys} from '../../../../platform/gameKeys'
import {enterGameFullscreen,exitGameFullscreen} from '../../../../platform/gameScreen'
import zhijiang from '../../../../assets/gallery/zhijiang.jpg'
import yiwu from '../../../../assets/gallery/yiwu.jpg'
import haining from '../../../../assets/gallery/haining.jpg'
import yuquan from './yuquan.webp'
import xixi from './xixi.webp'
import huajiachi from './huajiachi.webp'
import zhoushan from './zhoushan.webp'

const photos:Record<string,string>={yuquan,xixi,huajiachi,zhoushan,zhijiang,yiwu,haining}
const activities=[
  ['free','自由探索','从正大门出发，骑上门口的小电驴。'],
  ['letter','一封来信','和同学约好碰面，决定信的去向。'],
  ['day','校园一日','去上课、随堂测验，加入社团，再回宿舍。'],
  ['ride','骑行挑战','在林荫道上限时穿过六道标记。'],
]
const title=`<span class="q-wordmark">${icon('plane')} 求是之城</span>`
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const mark=`<span class="q-brand">${icon('plane')} QIUSHI CITY</span>`
const point=(name:string)=>`<span>${icon('pin')} ${name}</span>`
const previous=(href:string,name:string)=>`<a class="q-back" href="${href}">${icon('back')} ${name}</a>`

export function welcome(play:(options:URLSearchParams,profile:Profile)=>void){
  const offline=import.meta.env.MODE==='portable'
  if(!offline)installWorkshop()
  const listeners=new AbortController()
  const {signal}=listeners
  const desktop=()=>!matchMedia('(pointer:coarse)').matches
  const primary=(e:MouseEvent)=>!e.defaultPrevented&&!e.button&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey
  const links:Link[]=[{id:'yuquan',name:'玉泉校区',href:'?campus=yuquan'}]
  for(const a of document.querySelectorAll<HTMLAnchorElement>('[data-boot] [data-destination]')){
    links.push({id:a.dataset.destination!,name:a.textContent!.replace(/^返回/,''),href:a.getAttribute('href')!})
  }
  const cards=destinations(links,offline)
  const root=document.createElement('main')
  root.id='welcome'
  document.body.append(root)
  const shared=openProfile('yuquan')
  const returning=()=>hasWardrobe(shared.state)
  let status='',destroy:(()=>void)|undefined
  let mode=graphics(),selected=0
  let studioBack:string|undefined
  let portraitMode=false
  const find=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!
  let endPreview:(()=>void)|undefined
  if(!offline)window.addEventListener('qiushi-try-outfit',event=>{
    // An open editor owns its draft and handles the event itself.
    if(endPreview||root.querySelector('#q-studio'))return
    const preview=outfitPreview(event.detail.id)
    if(!preview)return
    shared.refresh()
    endPreview=openStudio(root,shared,shared.state,shared.look,shared.face,result=>{
      if(!endPreview)return
      endPreview=undefined
      if(!result)return event.detail.resume?.()
      find('#q-profile span').textContent=shared.state.portrait?.name||'编辑角色'
      const enter=root.querySelector<HTMLAnchorElement>('#q-enter')
      if(enter)enter.hash='campuses'
      if(result==='blocked')dialog('尚未写入存档','<p>形象已在本页生效，请检查浏览器的存储空间。</p>','知道了').showModal()
    },false,preview,{allowLegacy:true})
  },{signal})
  function header(left:string){
    return `<header class="q-header">${left}<div class="q-tools">
      ${offline?'':`<button type="button" data-workshop aria-label="求是创意工坊" title="求是创意工坊">${sharedIcon('parcel')}<span>创意工坊</span></button>`}
      <a href="#studio" id="q-profile" aria-label="编辑角色">${icon('person')}<span>${esc(shared.state.portrait?.name||(returning()?'编辑角色':'创建角色'))}</span></a>
      <button id="q-settings" aria-label="画质设置">${icon('settings')}<span>${qualityLabels[mode]}</span></button>
    </div></header>`
  }
  function dialog(heading:string,content:string,done:string){
    const d=document.createElement('dialog')
    d.id='q-options';d.setAttribute('aria-label',heading)
    d.innerHTML=`<div class="q-title"><h2>${heading}</h2><button aria-label="关闭">×</button></div>
      ${content}<button class="q-primary" id="q-done">${done}</button>`
    root.append(d)
    d.querySelector('button')!.onclick=d.querySelector<HTMLButtonElement>('#q-done')!.onclick=()=>d.close()
    d.onclick=e=>{if(e.target===d)d.close()}
    d.onclose=()=>d.remove()
    return d
  }
  function quality(){
    const d=dialog('画面设置',`<p>设置会应用到所有校区。</p>
      <button data-graphics="standard">${icon('sun')}<span><strong>标准画质</strong><small>建筑细节、道路标线和绿化，优先保持流畅。</small></span>${icon('check')}</button>
      <button data-graphics="high">${icon('settings')}<span><strong>高画质</strong><small>更精细的材质、光影和天气，适合性能较好的设备。</small></span>${icon('check')}</button>
      <p>入校天气</p><div class="q-sky">${Object.entries(skies).map(([k,v])=>`<button data-sky="${k}">${v}</button>`).join('')}</div>
      <p role="status"></p>`,'完成')
    const items=d.querySelectorAll<HTMLButtonElement>('[data-graphics]')
    const weather=d.querySelectorAll<HTMLButtonElement>('[data-sky]')
    const markSky=(k:Climate)=>weather.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sky===k)))
    markSky(shared.state.weather)
    for(const b of weather)b.onclick=()=>{
      const k=b.dataset.sky as Climate
      const result=shared.update({weather:k})
      d.querySelector('[role=status]')!.textContent=result==='blocked'?'浏览器禁止保存天气设置。':
        result==='changed'?'其他页面已更新设置，请刷新后重试。':''
      markSky(shared.state.weather)
    }
    const update=()=>items.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.graphics===mode)))
    for(const b of items)b.onclick=()=>{
      mode=b.dataset.graphics as Graphics
      const stored=setGraphics(mode)
      d.querySelector('[role=status]')!.textContent=stored?'':'浏览器禁止本地保存，切换页面后设置可能丢失。'
      find('#q-settings span').textContent=qualityLabels[mode]
      update()
    }
    update();d.showModal()
  }
  function home(){
    root.className='q-home q-landscape'
    const last=offline?null:readLocal(lastArea)
    const recent=cards.find(c=>c.id===last&&c.state==='open')
    const resume=recent?.href?new URL(recent.href,location.href):null
    if(resume&&recent)resume.searchParams.set('resume',recent.id)
    root.innerHTML=header(mark)+`<div class="q-home-copy">
      <div class="q-overline">GTA <i></i> AFTER CLASS</div>
      <h1 tabindex="-1">求是之城</h1>
      <div class="q-caption">浙江大学校园漫游</div>
      <a id="q-enter" class="q-primary" href="${returning()?'#campuses':'#studio'}">进入校园 ${icon('arrow')}</a>
      ${resume&&recent?`<a id="q-resume" class="q-shortcut" href="${esc(resume.href)}">${icon('rotate')}继续上次 · ${esc(recent.name)}</a>`:''}
    </div><footer class="q-footer"><span>非官方校园游戏 <i></i> 单人探索</span>${point('杭州 · 紫金港校区南大门')}</footer>`
  }
  function select(){
    root.className='q-list'
    const open=cards.filter(c=>c.state==='open'),pending=cards.filter(c=>c.state!=='open')
    root.innerHTML=header(previous('#home','首页'))+`<section class="q-directory">
      <div class="q-overline">CAMPUS GUIDE <i></i> ${String(open.length).padStart(2,'0')} / ${String(cards.length).padStart(2,'0')}</div>
      <h1 tabindex="-1">选择校区</h1>
      <div class="q-open" data-grid="${open.length>=5?'wide':'normal'}" data-count="${open.length}">${open.map((c,i)=>`<a data-campus="${c.id}" href="${c.id==='yuquan'?'#campuses/yuquan':esc(c.href!)}">
        ${photos[c.id]?`<img alt="" src="${photos[c.id]}">`:''}
        <b>0${i+1}</b><div><small>${c.en}</small><h2>${esc(c.name).replace('一带一路国际医学院','一带一路<wbr>国际医学院')}</h2><span>${esc(c.intro)}</span></div>${icon('arrow')}</a>`).join('')}</div>
      <div class="q-future">${pending.map(c=>`<a data-campus="${c.id}" href="#campuses/${c.id}">
        ${icon('lock')}<b>${c.name}</b><span>${c.state==='offline'?'查看网页版':'暂未开放'}</span>${icon('arrow')}</a>`).join('')}</div>
      <div class="q-note">${icon('info')} ${status||'角色外观和画质通用，各校区分别保存游戏进度。'}</div>
    </section>`
  }
  function preview(c:typeof cards[number]){
    root.className='q-landscape q-preview-area q-'+c.id
    const open=c.id==='yuquan'
    // Yuquan and Zhijiang have their own entrance art. Reuse the directory
    // photos for other web campuses without embedding a second offline copy.
    if(!open&&c.id!=='zhijiang'&&photos[c.id]){
      root.classList.add('q-preview-photo')
      root.style.setProperty('--image',`url("${photos[c.id]}")`)
    }
    const info=c.state==='offline'?'离线版只含玉泉校区。请在网页版的校区大厅查看开放情况。':'当前展示的是场景概念图。漫游地图和任务暂未开放。'
    root.innerHTML=header(previous('#campuses','选择校区'))+`<section class="q-area-copy">
      <div class="q-overline">${c.en} <i></i> CAMPUS</div>
      <h1 tabindex="-1">${esc(c.name)}</h1>
      ${open?`<nav aria-label="选择玩法" class="q-activities">${activities.map((a,i)=>`<button data-plan="${i}">${a[1]}</button>`).join('')}</nav>
        <p id="q-explain"></p>
        <a class="q-primary" id="q-play">进入玉泉 ${icon('arrow')}</a>
        <a class="q-shortcut" id="q-campus-menu" href="${offline?'#play?campus=yuquan':'?campus=yuquan'}">${icon('pin')}校区主菜单</a>
        <label class="q-portrait-setting"><input type="checkbox" id="q-portrait" ${portraitMode?'checked':''}> 竖屏游玩</label>`:
        `<b class="q-closed">${icon('lock')} ${c.state==='offline'?'查看网页版':'暂未开放'}</b>
        <p>${info}</p><a class="q-primary" href="#campuses">返回选择校区 ${icon('arrow')}</a>`}
    </section><footer class="q-footer">${title}${point(c.region+' · '+c.name+(open?'正大门':''))}</footer>`
    if(!open)return
    const choices=root.querySelectorAll<HTMLButtonElement>('[data-plan]')
    function choose(i:number){
      selected=i
      choices.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)))
      find('#q-explain').textContent=activities[i][2]
      find<HTMLAnchorElement>('#q-play').href=c.href+'&play=1&plan='+activities[i][0]+(portraitMode?'&portrait=1':'')
    }
    choices.forEach((b,i)=>{b.onclick=()=>choose(i)})
    const vertical=find<HTMLInputElement>('#q-portrait')
    vertical.onchange=()=>{portraitMode=vertical.checked;choose(selected)}
    choose(selected)
  }
  // Hand the live profile to Yuquan without a reload. This preserves desktop
  // fullscreen and lets a phone keep playing when storage is unavailable.
  function startHere(link:HTMLAnchorElement,e:MouseEvent){
    const url=new URL(link.href)
    try{history.pushState(null,'',location.protocol==='file:'?'#play'+url.search:url.href)}
    catch{return false}
    e.preventDefault()
    if(desktop())enterGameFullscreen()
    listeners.abort()
    destroy?.()
    root.remove()
    document.documentElement.classList.remove('q-landing')
    window.dispatchEvent(new Event('campus-loading'))
    play(url.searchParams,shared)
    return true
  }
  function route(){
    const stop=endPreview
    endPreview=undefined
    stop?.()
    destroy?.();destroy=undefined
    const url=new URL(location.href)
    const student=url.searchParams.get('student')
    const slot=guestFiles.findIndex((id,i)=>student===id||student==='guest'+i)
    const guest=slot>=0?slot:undefined
    const page=location.hash.slice(1)||(guest===undefined?'':'studio')
    if(!page||page.startsWith('play?')){location.reload();return}
    const which=cards.find(c=>'campuses/'+c.id===page)
    root.style.removeProperty('--image')
    // Cancel returns to the panel the player opened. Deep links have no
    // previous lobby panel. Confirming a character always opens the directory.
    if(page!=='studio')studioBack=which?'#campuses/'+which.id:page==='campuses'?'#campuses':'#home'
    if(page==='studio'){
      root.className='q-edit'
      const back=studioBack??(returning()?'#campuses':'#home')
      root.innerHTML=header(previous(back,'返回')+'<span class="q-studio-label">求是之城</span><span id="q-model" role="status"></span>')+'<div id="q-studio-slot"></div>'
      find('#q-profile').hidden=true
      find('#q-settings').hidden=true
      // A direct link previews a template once. Saving is still explicit,
      // and returning from a campus must restore the edited character.
      let preview
      if(guest!==undefined&&!offline)preview=guestTemplate(guest)
      else if(student==='hazumi'&&!offline)preview=hazumiTemplate()
      else if(student==='linchuan'||student==='suhe'){
        preview=naturalTemplate(student==='linchuan'?0:1)
      }else if(student==='mingyuan'||student==='shuning'){
        preview=animeTemplate(student==='mingyuan'?0:1)
      }
      if(preview||guest!==undefined){
        url.hash='studio'
        url.searchParams.delete('student')
        history.replaceState(history.state,'',url)
      }
      const opened=shared.state
      destroy=studio(find('#q-studio-slot'),opened,shared.face,(p,look)=>{
        const result=shared.sculpt(p,look,opened)
        if(result==='changed')return result
        status=result==='blocked'?'角色暂未保存。换校时会重试，也可在本页进入玉泉。':''
        location.hash='campuses'
        return result
      },shared.look,undefined,false,preview??(!returning()?animeTemplate(0):undefined))
      if(offline&&(guest!==undefined||shared.portrait?.guest!==undefined))find('#q-warning').textContent='整套角色仅在网页版提供，原存档会保留到你主动保存。'
      else if(shared.state.choice!=='shared')find('#q-warning').textContent='捏脸后各校使用同一张脸。未选新配色时沿用各校原搭配。'
      else if(shared.state.portrait&&!shared.state.portrait.anime&&!shared.state.portrait.natural)find('#q-warning').textContent='已保留旧角色，确认后才会保存修改。'
    }else if(page==='campuses')select()
    else if(which&&(which.id==='yuquan'||!which.href))preview(which)
    else if(which)select()
    else home()
    find('#q-settings').onclick=quality
    root.scrollTop=0
    find('h1').focus({preventScroll:true})
  }
  root.addEventListener('click',e=>{
    const link=(e.target as Element).closest<HTMLAnchorElement>('a[href]')
    if(!link||!primary(e)||(link.target&&link.target!=='_self')||link.hasAttribute('download'))return
    if(link.id==='q-enter'&&desktop())enterGameFullscreen()
    // Local panels keep the profile. The portable #play route reloads it.
    if(link.getAttribute('href')!.startsWith('#')&&!link.hash.startsWith('#play?'))return
    const result=shared.retry()
    if(result==='ok')status=''
    if(link.id==='q-play'&&(desktop()||result==='blocked')&&startHere(link,e))return
    if(result==='ok')return
    e.preventDefault()
    const reason=result==='changed'?'另一页修改了档案。请刷新后再试。':
      '角色或设置尚未保存。请检查浏览器存储空间，再点一次入口重试。也可在本页进入玉泉。'
    dialog('尚未离开大厅',`<p role="alert">${reason}</p>`,'留在大厅').showModal()
  })
  window.addEventListener('hashchange',route,{signal})
  window.addEventListener('pageshow',e=>{if(e.persisted){shared.refresh();mode=graphics();route()}},{signal})
  bindScopedKeys(()=>root.isConnected,e=>{
    if(e.key==='Escape'&&exitGameFullscreen()){e.preventDefault();return}
    if(root.querySelector('dialog[open]')||e.defaultPrevented||e.isComposing||e.repeat)return
    if(e.key==='Escape'){root.querySelector<HTMLAnchorElement>('.q-back')?.click()}
    if(e.key==='Enter'&&!(e.target as Element).closest('a,button,input,canvas'))root.querySelector<HTMLAnchorElement>('#q-enter,#q-play')?.click()
  },{signal})
  route()
  document.documentElement.classList.add('q-landing')
  window.dispatchEvent(new Event('lobby-ready'))
}
