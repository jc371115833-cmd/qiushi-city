type LinkControls={
  copy:HTMLButtonElement
  share:HTMLButtonElement
  fallback:HTMLInputElement
  notify:(text:string,error?:boolean)=>void
  active:()=>boolean
}

/** Bind only after an explicit player request. A dismissed sheet or a new
 * destination must not receive the previous clipboard/share result. */
export function bindInviteLink({copy,share,fallback,notify,active}:LinkControls,url:string|null,text:string,english:boolean){
  const tr=(zh:string,en:string)=>english?en:zh
  fallback.readOnly=true
  fallback.setAttribute('aria-label',tr('玩家链接','Game link'))
  fallback.onclick=()=>fallback.select()
  fallback.hidden=true
  fallback.value=url??''
  copy.hidden=share.hidden=!url
  if(!url){copy.onclick=share.onclick=null;return}
  copy.onclick=async()=>{
    try{
      await navigator.clipboard.writeText(url)
      if(active()){
        fallback.hidden=true
        notify(tr('已复制链接','Link copied'))
      }
    }catch{
      if(!active())return
      fallback.hidden=false
      notify(tr('长按或按 Ctrl+C 复制链接。','Press and hold or use Ctrl+C to copy.'))
      fallback.focus()
      fallback.select()
      fallback.scrollIntoView({block:'nearest'})
    }
  }
  const data={title:tr('GTA：求是之城','Qiushi City'),text,url}
  try{
    share.hidden=!navigator.share||navigator.canShare?.(data)===false
  }catch{share.hidden=true}
  share.onclick=async()=>{
    try{await navigator.share(data)}catch(error){
      if(active()&&!(error instanceof Error&&error.name==='AbortError'))
        notify(tr('分享未完成，可以复制链接再试。','Sharing unavailable. Copy the link instead.'),true)
    }
  }
}
