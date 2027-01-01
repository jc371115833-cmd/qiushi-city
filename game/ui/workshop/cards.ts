import type {ModuleCard} from '../../gameplay/workshop/index'
import {classicGuestFiles} from '../../platform/identity'
import {localCast} from '../../platform/workshop/localCast'
import {guestStudents,hazumiPortrait} from '../portraitMenu'
import {icon} from '../icons'

export const tr=(zh:string,en:string)=>document.documentElement.lang==='en'?en:zh
export const escapeText=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const title=(card:ModuleCard)=>escapeText(tr(card.name,card.en))
export const busy=(card:ModuleCard)=>['queued','downloading','checking'].includes(card.status)
export const inClassicPack=(card:ModuleCard)=>card.category==='character'&&classicGuestFiles.some(id=>id===card.id)
const guestByModule=new Map<string,typeof guestStudents[number]>(guestStudents.map(item=>[item.module,item]))
export const isThemedGuest=(card:ModuleCard)=>!!guestByModule.get(card.id)?.theme
export const isLocalGuest=(card:ModuleCard)=>!!localCast[card.id]
export const action=(name:string,label:string,id='',kind='',disabled=false)=>
  `<button type="button" data-action="${name}" data-id="${escapeText(id)}" class="${kind}"${disabled?' disabled':''}>${label}</button>`
export function size(bytes:number){
  if(bytes<1024)return Math.max(0,bytes)+' B'
  const unit=bytes<1024**2?1:bytes<1024**3?2:3
  return (bytes/1024**unit).toFixed(1)+' '+['B','KB','MB','GB'][unit]
}
export function switcher(name:string,label:string,checked:boolean,id='',disabled=false){
  return `<button type="button" class="ws-toggle" data-action="${name}" data-id="${escapeText(id)}" role="switch" aria-checked="${checked}"${disabled?' disabled':''}>${label}<i></i></button>`
}
export function art(card:ModuleCard){
  if(card.category==='suit')return `<div class="ws-art ws-mech">
    <svg aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke-linejoin="round">
      <path fill="#183545" stroke="#87d2db" stroke-width="2" d="M26 19 42 11h16l16 8 11 25-4 25-21 20H40L19 69l-4-25Z"/>
      <path fill="#92b7cb" d="m27 23 12 3 6 16h10l6-16 12-3 6 21-7 19-16 12H44L28 63l-7-19Z"/>
      <path fill="#2e6179" d="M26 21 42 13h16l16 8-17 3-4 14h-6l-4-14Z"/>
      <path fill="#172d42" d="m22 43 28 10 28-10-5 13-11 5H38l-11-5Z"/>
      <path fill="#ffda43" d="m28 48 18 7-6 2-10-4Zm44 0-18 7 6 2 10-4Z"/>
      <path fill="#b4dfed" d="m34 66 8 8h16l8-8-9 17H43Z"/>
      <path fill="#ffda43" d="m17 40-6-12v24l9 18Zm66 0 6-12v24l-9 18Z"/>
    </svg></div>`
  const src=card.id==='hazumi'?hazumiPortrait:guestByModule.get(card.id)?.image
  return `<div class="ws-art">${src?`<img alt="" src="${escapeText(src)}" loading="lazy" decoding="async">`:icon('person',36)}</div>`
}
export function errorMessage(card:ModuleCard){
  return card.error?`<p class="ws-error" role="alert">${escapeText(tr(card.error,card.errorEn||'Operation failed. Please try again.'))}</p>`:''
}
function status(card:ModuleCard){
  if(card.status==='downloading')return tr('下载中','Downloading')
  if(card.status==='checking')return tr('校验中','Verifying')
  if(card.status==='queued')return tr('排队中','Queued')
  if(card.error)return tr('操作失败','Failed')
  if(!card.installed)return tr('未安装','Not installed')
  if(card.active)return tr('已启用','Enabled')
  return card.enabled?tr('已暂停','Paused'):tr('已禁用','Disabled')
}

export function progress(card:ModuleCard){
  const percent=Math.floor(Math.min(1,Math.max(0,card.progress))*100)
  return `<progress aria-label="${tr('下载进度','Download progress')}" value="${percent}" max="100"></progress>
    <small>${percent}% · ${size(card.loaded)} / ${size(card.bytes)}${card.speed>0?' · '+size(card.speed)+'/s':''}</small>`
}

function facts(card:ModuleCard,detail:boolean){
  const deps=card.dependencies.length?tr('依赖 ','Requires ')+escapeText(card.dependencies.join(', ')):tr('无依赖','No dependencies')
  const metadata=detail?`<span>v${escapeText(card.version)}</span><span>${deps}</span><span>${escapeText(card.license)}</span>`:''
  return `<div class="ws-facts"><span>${size(card.bytes)}</span><span>${escapeText(card.author)}</span>${metadata}</div>`
}

export function summary(card:ModuleCard,detail=false,prompt=false){
  const credits=isLocalGuest(card)?tr('本机精细版 · 非官方同人改编。署名和修改说明见游戏内许可。','Local fan adaptation. See in-game credits for attribution and changes.'):
    tr('非官方同人原创，与相关品牌无关联。','Original fan art, unaffiliated with the named brands.')
  const content=`${art(card)}<div class="ws-copy">
    <div class="ws-state"><small class="ws-status" data-on="${card.active}">${status(card)}</small>
      ${card.update?`<small class="ws-update">${card.requiresUpdate?tr('需先更新','Update required'):tr('可更新','Update')}</small>`:''}</div>
    <strong>${title(card)}</strong>
    <p>${escapeText(tr(card.description,card.descriptionEn))}</p>${facts(card,detail&&!prompt)}
    ${detail&&!prompt&&isThemedGuest(card)?`<small>${credits}</small>`:''}</div>`
  return detail?`<div class="ws-intro">${content}</div>`:action('detail',content,card.id,'ws-intro')
}

export function controls(card:ModuleCard,available:boolean,detail=false,allowTry=true){
  const {id}=card
  if(busy(card))return `<div class="ws-meter" data-progress="${escapeText(id)}">${progress(card)}</div>`+
    action('cancel',tr('取消','Cancel'),id)
  const retry=card.error?action('retry',tr('重试','Retry'),id,'ws-primary'):''
  if(!card.installed)return (retry||action('download',tr('只下载','Download only'),id,'',!available))+
    action('install',tr('下载并启用','Download & enable'),id,retry?'':'ws-primary',!available)
  const toggle=switcher(card.enabled?'disable':'enable',tr('启用','Enable'),card.enabled,id,card.requiresUpdate&&!card.enabled)
  const update=card.update?action('update',tr('更新','Update'),id,'ws-primary',!available):''
  const preview=allowTry&&card.active&&card.category==='character'?action('try',tr('试穿','Try on'),id,'ws-primary'):''
  const manage=!detail&&!update&&!retry?action('manage',card.category==='suit'?tr('机甲设置','Suit controls'):tr('详情','Details'),id):''
  return toggle+manage+(retry||update)+preview
}

export function moduleCard(card:ModuleCard,available:boolean){
  return `<article class="ws-item" data-module="${escapeText(card.id)}">${summary(card)}
    ${errorMessage(card)}<div class="ws-actions">${controls(card,available)}</div></article>`
}

export function moduleSettings(card:ModuleCard){
  if(!card.installed||card.category!=='suit')return ''
  const {settings,id}=card
  return `<section class="ws-section"><div class="ws-line"><h3>${tr('机甲设置','Suit controls')}</h3>
    ${action('reset',tr('恢复默认','Reset'),id)}</div>
    <div class="ws-fields">
      ${switcher('animation',tr('穿甲动画','Suit-up animation'),!!settings.animation,id)}
      ${switcher('effects',tr('特效','Effects'),!!settings.effects,id)}
      <label>${tr('机甲音量','Suit volume')}<input data-setting="volume" type="range" min="0" max="100" value="${Number(settings.volume)}"><output>${Number(settings.volume)}%</output></label>
      <label>${tr('调用按键','Suit hotkey')}<select data-setting="hotkey">
        ${['8','F7','F9'].map(key=>`<option${key===settings.hotkey?' selected':''}>${key}</option>`).join('')}
      </select></label>
    </div></section>`
}
