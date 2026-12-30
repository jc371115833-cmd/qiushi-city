// Inlined before external CSS and modules, so a failed download still offers recovery.
(() => {
  let finished = false
  const fail = message => {
    const show = () => {
      const box = document.querySelector('[data-boot]')
      if (!box || box.classList.contains('error')) return
      finished = true
      clearTimeout(timer)
      // A hidden modal still makes the rest of the document inert.
      for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close()
      document.documentElement.classList.add('failed')
      // A lost WebGL context can leave the cursor locked to the hidden canvas.
      if (document.pointerLockElement) document.exitPointerLock()
      box.hidden = false
      box.classList.remove('done')
      box.classList.add('error')
      const text = box.querySelector('[data-boot-status]')
      if (text) text.textContent = message
      const retry = box.querySelector('[data-boot-retry]')
      if (retry) {
        retry.hidden = false
        retry.onclick = () => location.reload()
      }
    }
    if (document.querySelector('[data-boot-retry]')) show()
    else document.addEventListener('DOMContentLoaded', show, {once:true})
  }
  window.addEventListener('error', event => {
    if (finished) return
    // An unsupported bundle may download successfully and then fail to parse.
    if (event.target === window && event.filename && event.filename.startsWith(location.origin + '/') &&
        /\/assets\/[^/]+\.js(?:[?#]|$)/.test(event.filename)) {
      fail('校园程序启动失败。请重新载入，或用新版系统浏览器打开。')
      return
    }
    if (!event.target || !event.target.matches || !event.target.matches('script[type="module"],link[rel="stylesheet"]')) return
    fail(location.protocol === 'file:'
      ? '请打开「求是之城-双击游玩.html」。网页版需要通过网页服务器访问。'
      : '校园文件未能载入。请检查网络后重新载入，或用系统浏览器打开。')
  }, true)
  // Keep Enter/Space on the recovery controls out of the game's shortcut handlers.
  document.addEventListener('keydown', event => {
    if (event.target.closest && event.target.closest('[data-boot]')) event.stopPropagation()
  })
  const timeout = () => setTimeout(() => fail('校园载入超时，请检查网络后重试。'), 90000)
  let timer = timeout()
  window.addEventListener('campus-loading', () => {
    clearTimeout(timer)
    finished = false
    timer = timeout()
  }, {once:true})
  window.addEventListener('campus-load-error', event => fail(event.detail))
  window.addEventListener('campus-ready', () => { finished = true; clearTimeout(timer) }, {once:true})
  window.addEventListener('lobby-ready', () => { finished = true; clearTimeout(timer) }, {once:true})
})()
