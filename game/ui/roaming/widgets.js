import {icon} from '../icons'
export {icon}
export const $ = (sel) => document.querySelector(sel)
document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
let timer
export function notify(msg) {
  const el = $('#toast')
  el.textContent = msg
  el.classList.add('show')
  clearTimeout(timer)
  timer = setTimeout(() => el.classList.remove('show'), 1900)
}

// The HUD toast is below a modal start picker. Keep conflict feedback in
// the same top layer, in the player's current orientation.
export function notifyStart(panel, message) {
  panel.querySelector('.start-notice')?.remove()
  const notice = document.createElement('div')
  notice.className = 'start-notice'
  notice.setAttribute('role', 'alert')
  notice.textContent = message
  panel.append(notice)
  const clear = () => {
    clearTimeout(timeout)
    panel.removeEventListener('close', clear)
    notice.remove()
  }
  const timeout = setTimeout(clear, 5000)
  panel.addEventListener('close', clear)
}
