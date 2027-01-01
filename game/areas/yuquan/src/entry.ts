import brush from '../../../assets/fonts/brush.woff2'
import race from '../../../assets/fonts/race.ttf'
import gate from './entrance/yuquan.webp'

// Keep the full 3D world out of the welcome and campus selection screens.
const params=new URLSearchParams(location.protocol==='file:'&&location.hash.startsWith('#play?')?location.hash.slice(6):location.search)
// Keep the main title, existing arrival links and inspection URLs intact.
const isLobby=()=>/^#(?:home|studio|campuses(?:\/[a-z0-9-]+)?)$/.test(location.hash)
async function play(options:URLSearchParams,fromLobby=false,profile?:import('../../../gameplay/profile').Profile){
  // The game owns a WebGL context. Tear it down on return to the artwork
  // instead of accumulating scenes, listeners or analytics timers.
  window.addEventListener('hashchange',()=>{if(isLobby())location.reload()})
  const cover=new Image()
  cover.alt='';cover.decoding='async';cover.src=gate
  document.getElementById('load')?.prepend(cover)
  // Both fonts are used for the hand-painted signs. Fetch them alongside
  // the world modules, only after the player has chosen this campus.
  if(import.meta.env.MODE!=='portable')for(const href of [brush,race]){
    const link=document.createElement('link')
    link.rel='preload';link.as='font';link.crossOrigin='anonymous';link.href=href
    document.head.append(link)
  }
  const {launch}=await import('./main')
  launch(options,fromLobby,profile)
}
async function enter(){
  if(!isLobby()||params.has('travel')||params.has('resume')){
    await play(params)
  }else{
    const {welcome}=await import('./entrance/welcome')
    welcome((options,profile)=>{void play(options,true,profile).catch(failed)})
  }
}
function failed(error:unknown){
  console.error(error)
  window.dispatchEvent(new CustomEvent('campus-load-error',{detail:'校园页面未能载入，请刷新重试。'}))
}
enter().catch(failed)
