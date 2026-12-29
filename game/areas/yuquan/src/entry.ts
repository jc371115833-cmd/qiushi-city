// Keep the full 3D world out of the welcome and campus selection screens.
const params=new URLSearchParams(location.protocol==='file:'&&location.hash.startsWith('#play?')?location.hash.slice(6):location.search)
// Keep the main title, existing arrival links and inspection URLs intact.
const isLobby=()=>/^#(?:home|studio|campuses(?:\/[a-z0-9-]+)?)$/.test(location.hash)
async function play(options:URLSearchParams,fromLobby=false,profile?:import('../../../gameplay/profile').Profile){
  // The game owns a WebGL context. Tear it down on return to the artwork
  // instead of accumulating scenes, listeners or analytics timers.
  window.addEventListener('hashchange',()=>{if(isLobby())location.reload()})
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
