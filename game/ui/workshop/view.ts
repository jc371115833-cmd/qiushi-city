import {workshop,type ModuleCard} from '../../gameplay/workshop/index'
import {icon} from '../icons'
import {action,art,busy,controls,errorMessage,escapeText,inClassicPack,isLocalGuest,isThemedGuest,moduleCard,moduleSettings,size,summary,switcher,title,tr} from './cards'

export type Tab='featured'|'mine'|'downloads'
type Preferences='settings'|'storage'
export type Page={kind:'browse'|Preferences|'bundle'}|{kind:'prompt',id:string,selection:boolean}|{kind:'detail'|'uninstall'|'clear',id:string}

export function shell(cards:ModuleCard[]){
  const tags:Record<ModuleCard['category'],string>={
    character:tr('角色','Characters'),suit:tr('机甲','Suits'),vehicle:tr('载具','Vehicles'),
    graphics:tr('画面','Visuals'),map:tr('地图','Maps'),
  }
  const categories=[...new Set(cards.map(c=>c.category))]
  const tab=(key:Tab|Preferences,label:string)=>`<button type="button" data-tab="${key}">${label}${key==='downloads'?'<b data-count></b>':''}</button>`
  return `<div class="ws-sheet">
    <header>
      ${action('back',icon('undo',17)+tr('返回','Back'),'','ws-path')}
      <h2>${icon('parcel',23)}${tr('求是创意工坊','Qiushi Workshop')}</h2>
      ${switcher('master',tr('总开关','Master'),workshop.master)}
      <button type="button" data-action="preferences" data-id="" aria-label="${tr('工坊管理','Manage Workshop')}">${icon('gear',17)}<span>${tr('管理','Manage')}</span></button>
      <button type="button" data-action="close" aria-label="${tr('关闭','Close')}">${icon('close')}</button>
    </header>
    <div class="ws-bar">
      <nav aria-label="${tr('工坊栏目','Workshop sections')}">
        ${tab('featured',tr('发现','Discover'))}${tab('mine',tr('已安装','Installed'))}${tab('downloads',tr('下载','Downloads'))}
      </nav>
      <nav class="ws-admin" aria-label="${tr('工坊管理','Manage Workshop')}" hidden>
        ${tab('settings',tr('工坊偏好','Preferences'))}${tab('storage',tr('空间管理','Storage'))}
      </nav>
      <div class="ws-tools">
        <label>${icon('search',17)}<input type="search" aria-label="${tr('搜索扩展','Search extensions')}" placeholder="${tr('搜索名称、作者','Name or author')}"></label>
        <select aria-label="${tr('分类','Category')}" data-category><option value="">${tr('全部分类','All categories')}</option>
          ${categories.map(c=>`<option value="${c}">${tags[c]}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="ws-content" tabindex="-1"></div>
    <div role="status" class="ws-notice"></div>
  </div>`
}

const empty=(text:string,link='')=>`<div class="ws-empty"><p>${text}</p>${link}</div>`
const discover=()=>action('discover',tr('去发现','Discover'),'','ws-primary')
const gallery=(cards:ModuleCard[])=>cards.length?`<div class="ws-grid">${cards.map(card=>moduleCard(card,workshop.available)).join('')}</div>`:''
const groupName=()=>tr('九款角色合集','Nine-character pack')
const remaining=(cards:ModuleCard[])=>workshop.remaining(cards.filter(c=>!c.installed||c.update).map(c=>c.id))

function collection(cards:ModuleCard[],detail=false){
  const guests=cards.filter(inClassicPack)
  if(!guests.length)return ''
  const count=guests.filter(c=>c.installed).length
  const content=`<div class="ws-stack">${[1,4,5].map(i=>guests[i]?art(guests[i]):'').join('')}</div>
    <div><h3>${groupName()}</h3><small>${tr('已安装','Installed')} ${count} / ${guests.length} · ${tr('还需下载','Remaining')} ${size(remaining(guests))}</small></div>`
  if(!detail)return action('bundle',content+icon('arrow'),'','ws-bundle')
  const missing=guests.some(c=>!c.installed||c.update)
  const pending=guests.some(busy)
  const enabled=guests.every(c=>c.enabled)
  return `<section class="ws-section"><div class="ws-bundle">${content}</div>
    <p>${tr('只下载会保留已安装角色的开关设置。羽澄、校园学姐和迷你搭档需单独安装。','Download only keeps existing switches. Install Hazumi, campus seniors and mini companions separately.')}</p>
    <div class="ws-actions">${pending?action('cancel-pack',tr('取消合集下载','Cancel pack download')):
      (missing?action('download',tr('只下载','Download only'),'bundle','',!workshop.available):'')+
      (missing||!enabled?action('install',missing?tr('下载并启用','Download & enable'):tr('全部启用','Enable all'),'bundle','ws-primary',!workshop.available&&missing):'')}
    </div></section>`+gallery(guests)
}

function preferences(cards:ModuleCard[]){
  const muted=cards.filter(card=>workshop.suppressed(card.id))
  return `<section class="ws-section">
    <h3>${tr('扩展总开关','Master switch')}</h3>
    <p>${tr('七校共用。关闭时暂停所有扩展，保留每一项的开关和设置。',
      'Pause all extensions on every campus without changing individual settings.')}</p>
  </section>
  <section class="ws-section"><h3>${tr('快捷键下载提示','Shortcut prompts')}</h3>
    ${muted.length?muted.map(card=>`<div class="ws-line">${title(card)}${action('restore',tr('恢复提示','Restore prompt'),card.id)}</div>`).join(''):
      `<p>${tr('没有隐藏的提示。','No prompts are hidden.')}</p>`}
  </section>${cards.map(card=>moduleSettings(card)).join('')}`
}

const hasPreferences=(card:ModuleCard)=>workshop.suppressed(card.id)||
  Object.entries(card.settings).some(([key,value])=>value!==card.defaults?.[key])

function storage(cards:ModuleCard[]){
  const rows=cards.filter(card=>card.installed||hasPreferences(card))
  return `<section class="ws-section">
    <h3>${tr('本机存储','Browser storage')}</h3><p data-usage>${tr('正在统计…','Measuring…')}</p>
    <p>${tr('卸载保留偏好和校园进度。清空设置会恢复默认值。',
      'Uninstalling keeps preferences and campus progress. Clear settings to restore defaults.')}</p>
  </section>${rows.length?`<section class="ws-section">${rows.map(card=>`<div class="ws-line ws-storage" data-module="${card.id}">
    <strong>${title(card)}</strong><small>${card.installed?size(card.storedBytes):tr('仅有设置','Settings only')}</small>
    ${card.installed?action('uninstall',tr('卸载','Uninstall'),card.id,'',busy(card)):''}
    ${hasPreferences(card)?action('clear',tr('清空设置','Clear settings'),card.id,'ws-danger',busy(card)):''}
    ${errorMessage(card)}</div>`).join('')}</section>`:empty(tr('还没有安装扩展。','No extensions installed.'))}`
}

function downloads(cards:ModuleCard[],intents:ReadonlyMap<string,boolean>){
  const section=(title:string,items:ModuleCard[])=>items.length?
    `<h3 class="ws-label">${title} <small>${items.length}</small></h3>${gallery(items)}`:''
  return section(tr('下载中','In progress'),cards.filter(busy))+
    section(tr('需要处理','Needs attention'),cards.filter(c=>!busy(c)&&(c.error||c.update)))+
    section(tr('本次已完成','Completed this session'),cards.filter(c=>intents.has(c.id)&&c.installed&&!c.error&&!c.update&&!busy(c)))||
    empty(tr('没有下载任务或待更新的扩展。','No downloads or updates pending.'),discover())
}

export function browse(cards:ModuleCard[],tab:Tab,category:string,query:string,intents:ReadonlyMap<string,boolean>){
  if(tab==='downloads')return downloads(cards,intents)
  const terms=query.trim().toLowerCase().split(/\s+/)
  const matches=(text:string)=>terms.every(term=>text.toLowerCase().includes(term))
  const list=cards.filter(card=>{
    if(tab==='mine'&&!card.installed)return false
    if(category&&card.category!==category)return false
    const size=isThemedGuest(card)&&card.id.endsWith('-mini')?'Q版 小比例 迷你 chibi petite':''
    const kind=card.category==='character'?'角色 character':card.category==='suit'?'机甲 suit':''
    return matches([card.name,card.en,card.author,card.description,card.descriptionEn,card.id,kind,size].join(' '))
  })
  if(tab==='featured'&&(!category||category==='character')){
    if(query&&matches('九款角色合集 经典 nine-character pack classic outfits')){
      return collection(cards)+gallery(list)
    }
    if(list.length&&!query){
      const companions=list.filter(isThemedGuest)
      const intro=companions.length?`<div class="ws-series"><h3>${tr('学姐与迷你搭档','Campus seniors & minis')}</h3>
        <small>${companions.some(isLocalGuest)?tr('本机精细版 · 每款单独安装','Local edition · Install individually'):
          tr('非官方同人原创 · 每款单独安装','Unofficial fan designs · Install individually')}</small></div>`:''
      return gallery(list.filter(card=>!inClassicPack(card)&&!isThemedGuest(card)))+
        intro+gallery(companions)+collection(list)+gallery(list.filter(inClassicPack))
    }
  }
  if(list.length)return gallery(list)
  if(tab==='mine'&&!query&&!category)return empty(tr('还没有安装扩展。','No extensions installed.'),discover())
  return empty(tr('没有符合条件的扩展。','No matching extensions.'),action('clear-filter',tr('清除筛选','Clear filters')))
}

function prompt(card:ModuleCard,selection:boolean,enable?:boolean){
  const {id}=card
  const outfit=card.category==='character'
  const loading=busy(card)
  const paused=card.installed&&!workshop.master
  const ready=loading?(enable===false?tr('下载后可手动启用。','Enable it manually after the download.'):
    tr('可在这里等待，也可在后台继续下载。','Wait here or continue in the background.')):
    card.requiresUpdate?tr('请先更新，再使用这款扩展。','Update this extension to continue.'):
    paused?tr('总开关已关。恢复后，之前启用的扩展会一起生效。','Resuming restores all previously enabled extensions.'):
    card.active?outfit?tr('试穿后再确认，当前形象不会立即改变。','Preview the outfit before confirming.'):
      tr('机甲已启用，返回游戏后即可调用。','Suit enabled. Return to the game to use it.'):
    !card.installed?tr('首次使用需要下载。','Download to use this extension.'):
    tr('已下载，启用后即可使用。','Downloaded. Enable to use it.')
  const primary=loading||card.error||card.requiresUpdate||!card.installed?
    controls(card,workshop.available,true,!selection):
    paused?action('resume',tr('打开总开关','Resume extensions'),id,'ws-primary'):
    !card.enabled?action('enable',tr('启用','Enable'),id,'ws-primary'):
    outfit&&!selection?action('try',tr('试穿','Try on'),id,'ws-primary'):''
  const canReturn=card.active&&(!outfit||selection)&&!loading
  const dismiss=action('dismiss',loading?tr('后台下载','Download in background'):
    canReturn?outfit?tr('返回试穿','Try on'):tr('返回游戏','Return to game'):tr('暂不','Not now'),'',canReturn?'ws-primary':'')
  return `<p>${ready}</p>${errorMessage(card)}
    <div class="ws-actions">
      ${!selection&&!card.installed&&!loading?action('suppress',tr('不再提示','Do not ask again'),id):''}
      ${loading?primary+dismiss:dismiss+primary}</div>`
}

export function subpage(page:Page,cards:ModuleCard[],intents:ReadonlyMap<string,boolean>){
  if(page.kind==='bundle')return collection(cards,true)
  if(page.kind==='settings')return preferences(cards)
  if(page.kind==='storage')return storage(cards)
  if(!('id' in page))return ''
  const card=cards.find(c=>c.id===page.id)
  if(!card)return empty(tr('找不到此扩展。','Extension not found.'))
  const {id}=card
  if(page.kind==='clear'||page.kind==='uninstall'){
    const clear=page.kind==='clear'
    return `<div class="ws-confirm"><h3>${clear?tr('清空扩展设置？','Clear extension settings?'):tr('卸载扩展？','Uninstall extension?')}</h3>
      <strong>${title(card)}</strong><p>${clear?tr('恢复默认值和下载提示，保留校园进度。','Reset preferences and prompts. Campus progress stays intact.'):
      tr('移除本机文件，保留偏好和校园进度。','Remove local files and keep preferences and campus progress.')}</p>
      <div class="ws-actions">${action('back',tr('取消','Cancel'))}${action('confirm',clear?tr('确认清空','Clear'):tr('确认卸载','Uninstall'),id,'ws-danger')}</div></div>`
  }
  const info=card.category==='suit'?tr('在校园内按 '+(card.settings.hotkey??'8')+' 或点穿甲按钮。','Press '+(card.settings.hotkey??'8')+' or tap Suit up.'):
    tr('试穿后确认，七校共用。','Try it on and confirm to wear it across all campuses.')
  return `<article class="ws-detail" data-module="${id}">
    ${summary(card,true,page.kind==='prompt')}
    ${!busy(card)&&(card.update||!card.installed&&card.bytes!==card.remaining)?`<p>${tr('还需下载','Remaining')} ${size(card.remaining)}</p>`:''}
    ${card.conflicts.length?`<p class="ws-error">${tr('不兼容','Incompatible with')} ${escapeText(card.conflicts.join(', '))}</p>`:''}
    ${page.kind==='prompt'?prompt(card,page.selection,intents.get(id)):`<p class="ws-info">${info}</p>
      ${errorMessage(card)}
      <div class="ws-actions">${controls(card,workshop.available,true)}</div>`}
    </article>${page.kind==='prompt'?'':moduleSettings(card)}
    ${page.kind==='detail'&&(card.installed||hasPreferences(card))?`<div class="ws-actions">
      ${hasPreferences(card)?action('clear',tr('清空设置','Clear settings'),id,'ws-danger',busy(card)):''}
      ${card.installed?action('uninstall',tr('卸载','Uninstall'),id,'ws-danger',busy(card)):''}
    </div>`:''}`
}
