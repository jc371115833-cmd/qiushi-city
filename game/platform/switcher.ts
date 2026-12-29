// The HTML contains relative links even before the game has loaded. Keep the
// browser's native link behaviour for new tabs and for navigation failures.
interface CampusNavigation {
  currentEntry:NavigationHistoryEntry|null
  entries():NavigationHistoryEntry[]
  updateCurrentEntry(options:{state:unknown}):void
}

function visit(link:HTMLAnchorElement,ready:boolean){
  const nav=(window as Window & {navigation?:CampusNavigation}).navigation
  const current=nav?.currentEntry
  if(nav&&current){
    const entries=nav.entries()
    const previous=entries[current.index-1],next=entries[current.index+1]
    const from=previous?.url
    const target=link.href
    // Only resume an adjacent page when both sides identify the same trip.
    if(from&&from===document.referrer&&previous.getState()?.toArea===location.href&&
       (from===target||from===new URL('./',target).href)){
      if(ready)nav.updateCurrentEntry({state:{fromTitle:from}})
      history.back()
      return
    }
    if(ready&&next?.url===target&&next.getState()?.fromTitle===location.href){
      history.forward()
      return
    }
    if(ready)nav.updateCurrentEntry({state:{toArea:target}})
  }
  location.assign(link.href)
}

export function bindSwitcher(button:HTMLButtonElement|null){
  const menu=document.querySelector<HTMLElement>('[data-boot] [data-areas]')
  if(!menu||!button)return
  const links=Array.from(menu.querySelectorAll('a'))
  if(!links.length)return
  function bind(container:HTMLElement,close?:()=>void){
    container.addEventListener('click',event=>{
      const link=(event.target as Element).closest('a')
      if(!link||event.defaultPrevented||event.button||event.ctrlKey||event.shiftKey||event.metaKey||event.altKey)return
      event.preventDefault()
      close?.()
      visit(link,!!close)
    })
  }
  bind(menu)
  const label=links.length===1?links[0].textContent:'切换校区'
  const slot=button.querySelector('span')??button
  slot.textContent=label
  button.setAttribute('aria-label',label||'切换校区')
  button.hidden=false
  button.title='角色和偏好随行，地图进度在各校区分别保存'
  if(links.length===1){
    button.onclick=()=>visit(links[0],true)
    return
  }

  const picker=document.createElement('dialog')
  picker.dataset.areaPicker=''
  picker.setAttribute('aria-label','切换校区')
  picker.innerHTML='<h2>去哪里？</h2><p>角色和偏好随行，地图进度分别保留。</p>'
  const list=menu.cloneNode(true) as HTMLElement
  const cancel=document.createElement('button')
  cancel.textContent='留在这里'
  cancel.onclick=()=>picker.close()
  bind(list,()=>picker.close())
  const lobby=document.createElement('a')
  const home=links.find(a=>a.dataset.destination==='yuquan')
  lobby.href=(home?.href??location.href).split(/[?#]/)[0]+'#campuses'
  lobby.dataset.lobby=''
  lobby.textContent='返回校园大厅 · 编辑角色'
  picker.append(list)
  if(home||document.documentElement.dataset.area==='yuquan')picker.append(lobby)
  picker.append(cancel)
  // Prevent game-level shortcuts from reaching a covered title or picker.
  picker.addEventListener('keydown',event=>event.stopPropagation())
  document.body.append(picker)
  button.setAttribute('aria-haspopup','dialog')
  button.onclick=()=>picker.showModal()
  return picker
}
