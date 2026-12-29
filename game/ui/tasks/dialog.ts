import { icon } from '../icons'
import { replaceBoard, taskBoard } from './board'
import './board.css'

/** One native dialog hosts the task list and the area's game or result view.
 * Each layout follows the rotated stage without rotating the content twice. */
export function createTaskDialog(id: string, titleId: string, variant = '') {
  const board = document.createElement('dialog')
  board.className = 'panel ' + variant
  board.dataset.dismissAction = 'missions'
  board.dataset.qsUi = ''
  board.id = id
  board.setAttribute('aria-labelledby', titleId)
  board.innerHTML = `
    <div class="bar">
      <div><small></small><h2 id="${titleId}"></h2></div>
      <strong hidden></strong>
      <button class="close" aria-label="回到校园">${icon('close')}</button>
    </div>
    <section tabindex="-1"></section>`
  document.body.append(board)
  const heading = board.querySelector('.bar')!
  const page = board.querySelector('section')!
  const summary = heading.querySelector('strong')!

  function show(title: string, subtitle: string, tasks = false, stats = '') {
    board.classList.toggle('task-modal', tasks)
    heading.querySelector('small')!.textContent = subtitle
    heading.querySelector('h2')!.textContent = title
    summary.textContent = stats
    summary.hidden = !stats
    if (!board.open) board.showModal()
    page.focus({preventScroll: true})
    board.scrollTop = 0
  }

  function render(model: Parameters<typeof taskBoard>[0], focus = false) {
    replaceBoard(page, taskBoard(model), focus)
  }

  return {board, page, show, render}
}
