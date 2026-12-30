import {workshop,type ModuleCard} from '../../gameplay/workshop/index'
import {icon} from '../icons'
import {action,art,busy,controls,errorMessage,escapeText,isGuest,moduleCard,moduleSettings,size,summary,switcher,title,tr} from './cards'

export type Tab='featured'|'mine'|'downloads'|'settings'|'storage'
export type Page={kind:'browse'}|{kind:'bundle'}|{kind:'detail'|'prompt'|'uninstall'|'clear',id:string}

export function shell(cards:ModuleCard[]){
  const tabs:Record<Tab,string>={
    featured:tr('精选','Featured'),mine:tr('我的','Mine'),downloads:tr('下载管理','Downloads'),
    settings:tr('设置','Settings'),storage:tr('存储管理','Storage'),
  }
  const tags:Record<ModuleCard['category'],string>={
    character:tr('角色','Characters'),suit:tr('机甲','Suits'),vehicle:tr('载具','Vehicles'),
    graphics:tr('画面','Visuals'),map:tr('地图','Maps'),
  }
  const categories=[...new Set(cards.map(c=>c.category))]
  return `<div class="ws-sheet">
    <header>
      <h2>${icon('parcel',24)}${tr('求是创意工坊','Qiushi Workshop')}</h2>
      ${switcher('master',tr('总开关','Master'),workshop.master)}
      <button type="button" data-action="close" aria-label="${tr('关闭','Close')}">${icon('close')}</button>
    </header>
    <nav aria-label="${tr('工坊栏目','Workshop sections')}">${Object.entries(tabs).map(([key,name])=>
      `<button type="button" data-tab="${key}">${name}${key==='downloads'?'<b data-count></b>':''}</button>`).join('')}
    </nav>
    <div class="ws-tools">
      <label>${icon('search',17)}<input type="search" aria-label="${tr('搜索模块','Search modules')}" placeholder="${tr('搜索名称、作者或关键词','Name, author or keyword')}"></label>
      <select aria-label="${tr('分类','Category')}" data-category><option value="">${tr('全部分类','All categories')}</option>
        ${categories.map(c=>`<option value="${c}">${tags[c]}</option>`).join('')}
      </select>
    </div>
    <div class="ws-path">${action('back',icon('undo',16)+tr('返回','Back'))}</div>
    <div class="ws-content" tabindex="-1"></div>
    <div role="status" class="ws-notice"></div>
  </div>`
}

const empty=(text:string)=>`<p class="ws-empty">${text}</p>`
const gallery=(cards:ModuleCard[])=>`<div class="ws-grid">${cards.map(card=>moduleCard(card,workshop.available)).join('')}</div>`
const groupName=()=>tr('九款角色合集','Nine-character pack')
const remaining=(cards:ModuleCard[])=>workshop.remaining(cards.filter(c=>!c.installed||c.update).map(c=>c.id))

function collection(cards:ModuleCard[],detail=false){
  const guests=cards.filter(isGuest)
  if(!guests.length)return ''
  const count=guests.filter(c=>c.installed).length
  const content=`<div class="ws-stack">${[1,4,5].map(i=>guests[i]?art(guests[i]):'').join('')}</div>
    <div><h3>${groupName()}</h3><small>${tr('已安装','Installed')} ${count} / ${guests.length} · ${tr('还需下载','Remaining')} ${size(remaining(guests))}</small></div>`
  if(!detail)return action('bundle',content+icon('arrow'),'','ws-bundle')
  const missing=guests.some(c=>!c.installed||c.update)
  const pending=guests.some(busy)
  const enabled=guests.every(c=>c.enabled)
  return `<section class="ws-section"><div class="ws-bundle">${content}</div>
    <p>${tr('只下载会保留已安装角色的开关设置。合集不含羽澄。','Download only keeps existing switches. Hazumi is not part of this pack.')}</p>
    <div class="ws-actions">${pending?action('cancel-pack',tr('取消合集下载','Cancel pack download')):
      (missing?action('download',tr('只下载','Download only'),'bundle','',!workshop.available):'')+
      (missing||!enabled?action('install',missing?tr('下载并启用','Download & enable'):tr('全部启用','Enable all'),'bundle','ws-primary',!workshop.available&&missing):'')}
    </div></section>`+gallery(guests)
}

function settings(cards:ModuleCard[]){
  const muted=cards.filter(card=>workshop.suppressed(card.id))
  const custom=cards.filter(card=>card.installed&&Object.keys(card.settings).length)
  return `<section class="ws-section">
    <h3>${tr('七校共用','Shared by all campuses')}</h3>
    <p>${tr('总开关关闭后，所有扩展都会暂停。各模块的开关和设置会保留在此浏览器中。',
      'The master switch pauses all modules. Individual switches and settings stay in this browser.')}</p>
    ${action('updates',tr('查看可用更新','See available updates'))}
    </section>
    <section class="ws-section"><h3>${tr('下载提示','Download prompts')}</h3>
      ${muted.length?muted.map(card=>`<div class="ws-line">${title(card)}${action('restore',tr('恢复提示','Restore prompt'),card.id)}</div>`).join(''):
      `<p>${tr('没有隐藏的提示。','No prompts are hidden.')}</p>`}
    </section>
    ${custom.map(card=>moduleSettings(card)).join('')}`
}

function storage(cards:ModuleCard[]){
  return `<section class="ws-section">
    <h3>${tr('浏览器存储','Browser storage')}</h3><p data-usage>${tr('正在统计…','Measuring…')}</p>
    <p>${tr('卸载只移除扩展文件。单独清空模块数据会丢失它的个人设置，不影响校区进度。',
      'Uninstall removes module files only. Clearing module data removes its preferences and keeps campus progress.')}</p>
  </section>
  <section class="ws-section">${cards.map(card=>`<div class="ws-line ws-storage" data-module="${card.id}">
    <strong>${title(card)}</strong><small>${card.installed?size(card.bytes):tr('未安装','Not installed')}</small>
    ${card.installed?action('uninstall',tr('卸载','Uninstall'),card.id,'',busy(card)):''}
    ${action('clear',tr('清空数据','Clear data'),card.id,'ws-danger',busy(card))}
    ${errorMessage(card)}</div>`).join('')}</section>`
}

export function browse(cards:ModuleCard[],tab:Tab,category:string,query:string,history:Set<string>){
  if(tab==='storage')return storage(cards)
  if(tab==='settings')return settings(cards)
  const list=cards.filter(card=>{
    if(tab==='downloads')return busy(card)||card.error||history.has(card.id)||card.update
    if(tab==='mine'&&!card.installed)return false
    return (!category||card.category===category)&&[card.name,card.en,card.author,card.description,card.descriptionEn,card.id]
      .some(label=>label.toLowerCase().includes(query))
  })
  const banner=tab==='featured'&&!query&&(!category||category==='character')?collection(cards):''
  if(list.length)return banner+gallery(list)
  if(tab==='downloads')return empty(tr('没有进行中的下载或待更新模块。','No downloads or updates pending.'))
  if(tab==='mine'&&!query&&!category)return empty(tr('你还没有安装扩展。去精选看看吧。','No installed modules yet. Browse Featured to get started.'))
  return empty(tr('没有符合条件的模块。','No matching modules.'))
}

export function subpage(page:Exclude<Page,{kind:'browse'}>,cards:ModuleCard[]){
  if(page.kind==='bundle')return collection(cards,true)
  const card=cards.find(c=>c.id===page.id)
  if(!card)return empty(tr('找不到此模块。','Module not found.'))
  const {id}=card
  if(page.kind==='clear'||page.kind==='uninstall'){
    const clear=page.kind==='clear'
    return `<div class="ws-confirm"><h3>${clear?tr('清空模块数据？','Clear module data?'):tr('卸载模块？','Uninstall module?')}</h3>
      <strong>${title(card)}</strong><p>${clear?tr('该模块的个人设置将被删除，此操作无法撤销。游戏进度会保留。','Module preferences will be erased permanently. Game progress will be kept.'):
      tr('将移除下载的文件，保留模块设置和游戏进度。','Downloaded files will be removed. Settings and game progress will be kept.')}</p>
      <div class="ws-actions">${action('back',tr('取消','Cancel'))}${action('confirm',clear?tr('确认清空','Clear data'):tr('确认卸载','Uninstall'),id,'ws-danger')}</div></div>`
  }
  const prompt=page.kind==='prompt'
  const ready=card.update?tr('更新后即可继续使用此扩展。','Update this module to continue using it.'):card.active?tr('模块已启用，返回后可再次选择。','Enabled. Return to the game and select it again.'):
    !card.installed?tr('此内容需要下载。','This content requires a download.'):
    card.enabled?tr('模块已启用，打开总开关后生效。','Turn on the master switch to use this module.'):
    tr('此模块已安装，启用后可使用。','This module is installed. Enable it to play.')
  return `<article class="ws-detail" data-module="${id}">
    ${summary(card,true)}
    ${prompt?`<p>${ready}</p>`:`<div class="ws-info"><strong>${tr('使用方法','How to use')}</strong>
      <p>${card.category==='suit'?tr('在校园内按 '+(card.settings.hotkey??'8')+' 或点穿甲按钮。','In game, press '+(card.settings.hotkey??'8')+' or tap Suit up.'):
        tr('启用后，在角色与穿搭中选择并应用这位角色。','After enabling this module, pick and apply the character in Avatar and outfits.')}</p>
      <small>${tr('支持游戏版本','Game versions')} ${escapeText(card.game)}</small></div>`}
    ${!card.installed||card.update?`<p>${tr('还需下载','Remaining')} ${size(card.remaining)}</p>`:''}
    ${card.conflicts.length?`<p class="ws-error">${tr('不兼容','Incompatible with')} ${escapeText(card.conflicts.join(', '))}</p>`:''}
    ${errorMessage(card)}
    <div class="ws-actions">${prompt&&card.installed&&!busy(card)&&!card.error&&!card.update?
      (card.enabled?'':action('enable',tr('启用','Enable'),id,'ws-primary')):controls(card,workshop.available,true)}</div>
    ${prompt?`<div class="ws-actions">
      ${!card.installed&&!busy(card)?action('suppress',tr('不再提示','Do not ask again'),id):''}
      ${action('dismiss',card.active||busy(card)?tr('返回游戏','Return'):tr('暂不','Not now'))}</div>`:
      card.installed?`<div class="ws-actions">${action('clear',tr('清空模块数据','Clear module data'),id,'ws-danger',busy(card))}</div>`:''}
    </article>${prompt?'':moduleSettings(card)}`
}
