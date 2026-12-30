import {CanvasCapacityError} from './drawing'

// Keep diagnostic details in the console. The same early boot screen is
// available before scene creation and after a renderer stops mid-session.
export function reportCampusError(error:unknown,fallback?:string){
  console.error(error)
  const en=document.documentElement.lang==='en'
  const reason=String(error)
  let detail=fallback??(en?'Scene interrupted. Reload the page.':'校园画面加载中断。请重新载入，或用系统浏览器打开。')
  if(error instanceof CanvasCapacityError){
    detail=en?'Not enough memory for the scene. Close other tabs and retry.':
      '无法为校园画面分配内存。请关闭其他页面后重新载入，或用系统浏览器打开。'
  }else if(/WebGL context lost/i.test(reason)){
    detail=en?'Graphics disconnected. Wait for the page to reload or refresh to retry.':
      '图形设备已断开，恢复后将重新载入。也可以刷新页面重试。'
  }else if(/WebGL|GPU/i.test(reason)){
    detail=en?'WebGL 2 is unavailable. Enable hardware acceleration or try a different browser.':
      '无法启动 WebGL 2。请打开浏览器硬件加速，或用新版系统浏览器重试。'
  }
  window.dispatchEvent(new CustomEvent('campus-load-error',{detail}))
}
