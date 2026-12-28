const zhoushanEntry='./zhoushan/index.html'

// Direct links and older browsers retain the ordinary anchor, including on a
// failed campus load. Avoid writing any navigation data into the game saves.
interface CampusNavigation {
  currentEntry:NavigationHistoryEntry|null
  entries():NavigationHistoryEntry[]
  updateCurrentEntry(options:{state:unknown}):void
}
const nav=(window as Window & {navigation?:CampusNavigation}).navigation

export function visitZhoushan(){
  const current=nav?.currentEntry
  const next=current&&nav?.entries()[current.index+1]
  // Never resume a failed load or an unrelated history entry.
  if(next?.url===new URL(zhoushanEntry,location.href).href&&next.getState()?.fromTitle===location.href){
    history.forward()
  }else location.assign(zhoushanEntry)
}

export function enableCampusReturn(){
  for(const link of document.querySelectorAll<HTMLAnchorElement>('#loading a, #start .yuquan')){
    link.addEventListener('click',event=>{
      if(event.defaultPrevented||event.button||event.ctrlKey||event.shiftKey||event.metaKey||event.altKey)return
      const current=nav?.currentEntry
      if(!current||!nav)return
      const previous=nav.entries()[current.index-1]?.url
      // Only traverse to the immediately preceding Yuquan title. The browser
      // can then restore the scene from its back/forward cache when available.
      if(!previous||previous!==document.referrer)return
      if(previous!==link.href&&previous!==new URL('./',link.href).href)return
      if(location.href!==new URL(zhoushanEntry,previous).href)return
      if(link.classList.contains('yuquan'))nav.updateCurrentEntry({state:{fromTitle:previous}})
      event.preventDefault()
      history.back()
    })
  }
}
