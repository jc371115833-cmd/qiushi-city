import { icon } from '../icons'

type Options = { tr?: (zh: string, en: string) => string; holdToRun?: boolean }
type Bicycle = { speed: number; cycle?: { boost: number; sliding?: boolean; boosting?: boolean } | null }

export function cycleGear(bike: Bicycle) {
  return bike.speed < -0.44 ? 'R' : bike.cycle?.sliding ? 'DRIFT' : bike.cycle?.boosting ? 'BOOST' : ''
}

/** A bicycle borrows the running button. Dismounting never carries a boost onto the footpath. */
export function cycleGauge(hud: HTMLElement, run: HTMLElement, status: HTMLElement,
  { tr = zh => zh, holdToRun = false }: Options = {}) {
  const label = run.querySelector('span')!
  const fuel = document.createElement('p')
  fuel.hidden = true
  fuel.innerHTML = `${icon('bolt', 17)}<span class="fuel">${'<i></i>'.repeat(14)}</span>`
  status.querySelector('.gauge')!.append(fuel)
  const bars = fuel.querySelectorAll('i')
  let segments = -1

  function labels() {
    label.textContent = !fuel.hidden ? tr('加速', 'Boost') : holdToRun ? tr('奔跑', 'Run') : tr('跑', 'Run')
    run.title = !fuel.hidden ? tr('按住加速（Shift）', 'Hold to boost (Shift)')
      : holdToRun ? tr('按住奔跑（Shift）', 'Hold to run (Shift)') : tr('切换奔跑', 'Toggle running')
  }
  function show(bike: Bicycle | null) {
    if (fuel.hidden === !!bike) {
      fuel.hidden = !bike
      if (bike) run.removeAttribute('aria-pressed')
      else run.setAttribute('aria-pressed', 'false')
      hud.classList.toggle('riding-bike', !!bike)
      labels()
    }
    if (!bike) return
    const amount = Math.ceil((bike.cycle?.boost ?? 100) * bars.length / 100)
    if (segments === amount) return
    segments = amount
    bars.forEach((bar, i) => bar.classList.toggle('on', i < amount))
  }
  labels()
  return { labels, show }
}
