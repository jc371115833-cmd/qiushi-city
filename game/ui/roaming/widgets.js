const icons = {
  moon: '<path d="M20 15a9 9 0 0 1-11-11A9 9 0 1 0 20 15Zm-2-13v6m-3-3h6"/>',
  beacon:
    '<path d="M5 21h14M8 21l1-10h6l1 10M7 11h10M9 10V6h6v4M8 6l4-4 4 4M2 6l4 2-4 2m20-4-4 2 4 2M9 16l6-2"/>',
  kayak:
    '<path d="M2 15q10 4 20-1l-3 5H5Zm7-3 2-4h3l3 3M6 7l13 9M3 3l4 1 1 3-3-1Z"/><circle cx="14" cy="4" r="2"/>',
  kick: '<circle cx="15" cy="4.5" r="2"/><path d="m19 10-4-3-6 5-6 1m8-3 2 4 9-6m-9 6-5 6-6 0M8 4h-6m3 4H2"/>',
  basketball:
    '<circle cx="12" cy="12" r="10"/><path d="M4.9 4.9 19.1 19.1M4.9 19.1 19.1 4.9M2 12a10 10 0 0 0 10-10m0 20a10 10 0 0 1 10-10"/>',
  profile: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2Z"/>',
  car: '<path d="m3 11 2.5-6h13l2.5 6v7H3Zm0 0h18M6 18v2m12-2v2M6 14h2m8 0h2"/>',
  bike: '<circle cx="5.5" cy="16" r="4"/><circle cx="18.5" cy="16" r="4"/><path d="m5.5 16 4-8h6.5l-4.5 8h-6m6 0L8 5H6m12.5 11-4-12H18"/>',
  wave: '<path d="M5 13 3 9a1.4 1.4 0 0 1 2.5-1.2L8 12 5.2 5a1.4 1.4 0 0 1 2.6-1l2.9 6-2-6.5a1.4 1.4 0 0 1 2.7-.8L14 10l-.9-4.6A1.4 1.4 0 0 1 16 5l1.5 8 1.2-2a1.55 1.55 0 0 1 2.8 1.3c-1.2 4-1.7 8.9-7 9.5C9 22 7 18 5 13ZM2 16q1 4 4 5M19 3l2 3"/>',
  fist: '<path d="m5 20-2-8V7c0-2 3-2.5 4-.5V5c0-2.5 4-2.5 4 0v-.5c0-2.3 4-2.3 4 0v1c0-2.3 4-2 4 .5v4l2 2v4l-3 4ZM7 6v4m4-5v5m4-5v4m4 1h-7c-2 0-2 3 0 3h3l-2 3M6 20v2m11-2v2"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  rotate: '<path d="M20 10c-4-4-18-3-18 2s16 6 20 1M16 6l4 4-5 1M11 4v16"/>',
  door: '<path d="M3 21h18M5 21V4L16 2v19M16 5h3v16M12 12v1"/>',
  walk: '<circle cx="14" cy="4" r="2"/><path d="m6 13 1-4 5-2 3 5 4 1M12 8l-2 7 5 3 1 4m-6-7-2 4-4 2"/>',
  eye: '<path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  bird: '<path d="m2 10 10-6 10 6-10 6ZM3 15l9 5 9-5"/>',
  sun: '<circle cx="12" cy="12" r="4.3"/><path d="M2 12h2m16 0h2M12 2v2m0 16v2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  sunset: '<path d="M2 17h20M5 21h14M6 17a6 6 0 0 1 12 0M12 2v5m-3-3 3 3 3-3M2 10l2 1m18-1-2 1"/>',
  rain: '<path d="M5 15a4 4 0 0 1 .2-8A6 6 0 0 1 17 8a3.5 3.5 0 1 1 1 7M8 14l-2 5m6-4-2 6m6-7-2 5"/>',
  mist: '<path d="M7 5h11M3 9h11m4 0h2M6 13h15M3 17h3m4 0h8M7 21h9"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4l1 2v9l-1 2H3l-1-2V9Z"/><circle cx="12" cy="13" r="4"/>',
  full: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9a2.7 2.7 0 1 1 4 2.4Q12 12 12 14m0 3v.2"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  expand: '<path d="M14 4h6v6M4 14v6h6M20 4l-6 6m-4 4-6 6"/>',
  mouse: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
}
export const $ = (sel) => document.querySelector(sel)
export const icon = (name) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[name] + '</svg>'
document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
let timer
export function notify(msg) {
  const el = $('#toast')
  el.textContent = msg
  el.classList.add('show')
  clearTimeout(timer)
  timer = setTimeout(() => el.classList.remove('show'), 1900)
}
