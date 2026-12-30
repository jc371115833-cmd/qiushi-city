import './welcome.css'
import './studio.css'
import {animeTemplate,hazumiTemplate,guestTemplate} from '../../../../platform/identity'
import {openProfile,type Profile} from '../../../../gameplay/profile'
import {lastArea} from '../../../../gameplay/travel'
import {readLocal} from '../../../../platform/storage'
import {graphics,qualityLabels,setGraphics,type Graphics,skies,type Climate} from '../../../../platform/graphics'
import {destinations,type Link} from './directory'
import {icon} from './symbols'
import {studio} from './studio'
import {enterGameFullscreen,exitGameFullscreen} from '../../../../platform/gameScreen'
import yuquan from './yuquan.webp'
import xixi from './xixi.webp'
import huajiachi from './huajiachi.webp'
import zhoushan from './zhoushan.webp'

const photos:Record<string,string>={yuquan,xixi,huajiachi,zhoushan}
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
  const listeners=new AbortController()
  const {signal}=listeners
  const desktop=()=>!matchMedia('(pointer:coarse)').matches
  const primary=(e:MouseEvent)=>!e.defaultPrevented&&!e.button&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey
  const links:Link[]=[{id:'yuquan',name:'玉泉校区',href:'?campus=yuquan'}]
  for(const a of document.querySelectorAll<HTMLAnchorElement>('[data-boot] [data-destination]')){
    links.push({id:a.dataset.destination!,name:a.textContent!,href:a.getAttribute('href')!})
  }
  const cards=destinations(links,offline)
  const root=document.createElement('main')
  root.id='welcome'
  document.body.append(root)
  const shared=openProfile('yuquan')
  const returning=()=>!!shared.state.portrait||shared.state.journey.visited.length>0||Object.keys(shared.state.presets).length>0
  let status='',destroy:(()=>void)|undefined
  let mode=graphics(),selected=0
  let portraitMode=false
  const find=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!
  function header(left:string){
    return `<header class="q-header">${left}<div class="q-tools">
      <a href="#studio" id="q-profile" aria-label="编辑角色">${icon('person')}<span>${esc(shared.state.portrait?.name||(returning()?'编辑角色':'创建角色'))}</span></a>
      <button id="q-settings" aria-label="画质设置">${icon('settings')}<span>${qualityLabels[mode]}</span></button>
    </div></header>`
  }
  function quality(){
    const d=document.createElement('dialog')
    d.id='q-options';d.setAttribute('aria-label','画质设置')
    d.innerHTML=`<div class="q-title"><h2>画面设置</h2><button aria-label="关闭设置">×</button></div>
      <p>设置会应用到所有校区。</p>
      <button data-graphics="standard">${icon('sun')}<span><strong>标准画质</strong><small>建筑细节、道路标线和绿化，优先保持流畅。</small></span>${icon('check')}</button>
      <button data-graphics="high">${icon('settings')}<span><strong>高画质</strong><small>更精细的材质、光影和天气，适合性能较好的设备。</small></span>${icon('check')}</button>
      <p>入校天气</p><div class="q-sky">${Object.entries(skies).map(([k,v])=>`<button data-sky="${k}">${v}</button>`).join('')}</div>
      <p role="status"></p><button class="q-primary" id="q-done">完成</button>`
    root.append(d)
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
    d.querySelector('button')!.onclick=find('#q-done').onclick=()=>d.close()
    d.onclick=e=>{if(e.target===d)d.close()}
    d.onclose=()=>d.remove()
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
      <div class="q-open">${open.map((c,i)=>`<a data-campus="${c.id}" href="${c.id==='yuquan'?'#campuses/yuquan':esc(c.href!)}">
        ${photos[c.id]?`<img alt="" src="${photos[c.id]}">`:''}
        <b>0${i+1}</b><div><small>${c.en}</small><h2>${esc(c.name)}</h2><span>${esc(c.intro)}</span></div>${icon('arrow')}</a>`).join('')}</div>
      <div class="q-future">${pending.map(c=>`<a data-campus="${c.id}" href="#campuses/${c.id}">
        ${icon('lock')}<b>${c.name}</b><span>${c.state==='web'?'网页版开放':'暂未开放'}</span>${icon('arrow')}</a>`).join('')}</div>
      <div class="q-note">${icon('info')} ${status||'角色外观和画质通用，各校区分别保存游戏进度。'}</div>
    </section>`
  }
  function preview(c:typeof cards[number]){
    root.className='q-landscape q-preview-area q-'+c.id
    const open=c.id==='yuquan'
    const info=c.state==='web'?'此校区在网页版中开放，离线单文件仅包含玉泉校区。':'当前展示的是场景概念图。漫游地图和任务暂未开放。'
    root.innerHTML=header(previous('#campuses','选择校区'))+`<section class="q-area-copy">
      <div class="q-overline">${c.en} <i></i> CAMPUS</div>
      <h1 tabindex="-1">${esc(c.name)}</h1>
      ${open?`<nav aria-label="选择玩法" class="q-activities">${activities.map((a,i)=>`<button data-plan="${i}">${a[1]}</button>`).join('')}</nav>
        <p id="q-explain"></p>
        <a class="q-primary" id="q-play">进入玉泉 ${icon('arrow')}</a>
        <a class="q-shortcut" id="q-campus-menu" href="?campus=yuquan">${icon('pin')}校区主菜单</a>
        <label class="q-portrait-setting"><input type="checkbox" id="q-portrait" ${portraitMode?'checked':''}> 竖屏游玩</label>`:
        `<b class="q-closed">${icon('lock')} ${c.state==='web'?'网页版开放':'暂未开放'}</b>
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
    const link=find<HTMLAnchorElement>('#q-play')
    link.onclick=e=>{
      if(!desktop()||!primary(e))return
      // A full page navigation would end fullscreen and lose the click
      // activation. Keep the shareable URL, including in the portable file.
      const url=new URL(link.href)
      try{history.pushState(null,'',location.protocol==='file:'?'#play'+url.search:url.href)}
      catch{return}
      e.preventDefault()
      // The canvas exists before the lazy campus chunk. Reserve the click
      // for relative motion now, before fullscreen consumes activation.
      const canvas=document.querySelector<HTMLCanvasElement>('#game')
      enterGameFullscreen(canvas??undefined)
      listeners.abort()
      destroy?.()
      root.remove()
      document.documentElement.classList.remove('q-landing')
      window.dispatchEvent(new Event('campus-loading'))
      play(url.searchParams,shared)
    }
  }
  function route(){
    destroy?.();destroy=undefined
    const url=new URL(location.href)
    const student=url.searchParams.get('student')
    const guest=student==='linchuan'?2:student==='suhe'?0:
      student&&/^guest[0-8]$/.test(student)?Number(student.slice(5)):undefined
    const page=location.hash.slice(1)||(guest!==undefined?'studio':'')
    const which=cards.find(c=>'campuses/'+c.id===page)
    if(page==='studio'){
      root.className='q-edit'
      root.innerHTML=header(previous(returning()?'#campuses':'#home','返回')+'<span class="q-studio-label">求是之城</span><span id="q-model" role="status"></span>')+'<div id="q-studio-slot"></div>'
      find('#q-profile').hidden=true
      find('#q-settings').hidden=true
      // A direct link previews a template once. Saving is still explicit,
      // and returning from a campus must restore the edited character.
      let preview
      if(guest!==undefined&&!offline){
        preview=guestTemplate(guest)
      }else if(student==='mingyuan'||student==='shuning'){
        preview=animeTemplate(student==='mingyuan'?0:1)
      }
      if(preview){
        url.hash='studio'
        url.searchParams.delete('student')
        history.replaceState(history.state,'',url)
      }
      const initial=preview??shared.state.portrait??(!returning()&&import.meta.env.MODE!=='portable'
        ?hazumiTemplate():animeTemplate(shared.face>=2?1:0))
      destroy=studio(find('#q-studio-slot'),initial,p=>{
        const result=shared.sculpt(p)
        if(result==='changed')return result
        status=result==='blocked'?'浏览器禁止保存设置，进入地图后可能使用默认角色。':''
        location.hash='campuses'
        return result
      },shared.look)
      if(offline&&(guest!==undefined||initial.guest!==undefined))find('#q-warning').textContent='写实角色需要网页版，请从本机试玩入口打开。'
      else if(shared.state.choice!=='shared')find('#q-warning').textContent='确认后，四个校区都会使用所选角色。'
      else if(shared.state.portrait&&!shared.state.portrait.anime&&!shared.state.portrait.natural)find('#q-warning').textContent='旧角色已适配新版预览，确认后才会保存。'
    }else if(page==='campuses')select()
    else if(which&&(which.id==='yuquan'||!which.href))preview(which)
    else if(which)select()
    else home()
    find('#q-settings').onclick=quality
    root.scrollTop=0
    find('h1').focus({preventScroll:true})
  }
  root.addEventListener('click',e=>{
    if((e.target as Element).closest('#q-enter')&&primary(e)&&desktop())enterGameFullscreen()
  })
  window.addEventListener('hashchange',route,{signal})
  window.addEventListener('pageshow',e=>{if(e.persisted){shared.refresh();mode=graphics();route()}},{signal})
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&exitGameFullscreen()){e.preventDefault();return}
    if(root.querySelector('dialog[open]')||e.defaultPrevented||e.isComposing||e.repeat)return
    if(e.key==='Escape'){root.querySelector<HTMLAnchorElement>('.q-back')?.click()}
    if(e.key==='Enter'&&!(e.target as Element).closest('a,button,input,canvas'))root.querySelector<HTMLAnchorElement>('#q-enter,#q-play')?.click()
  },{signal})
  route()
  document.documentElement.classList.add('q-landing')
  window.dispatchEvent(new Event('lobby-ready'))
}
