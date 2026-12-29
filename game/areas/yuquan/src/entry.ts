// Keep the full 3D world out of the welcome and campus selection screens.
const params=new URLSearchParams(location.protocol==='file:'&&location.hash.startsWith('#play?')?location.hash.slice(6):location.search)
const game=params.get('campus')==='yuquan'||params.get('travel')==='yuquan'||params.get('resume')==='yuquan'||(import.meta.env.DEV&&params.has('inspect'))
async function play(options:URLSearchParams,fromLobby=false,profile?:import('../../../gameplay/profile').Profile){
  const address=location.href
  // Returning to the lobby via browser history also tears down the renderer.
  window.addEventListener('popstate',()=>{
    if(location.href!==address)location.reload()
  })
  const {launch}=await import('./main')
  launch(options,fromLobby,profile)
}
async function enter(){
  if(game){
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
