import {hazumiExpressions,type Profile} from '../../platform/identity'

// Grouping is independent of the stored ID. A preset and a fine expression
// both occupy the same channel, so full weights never stack on the same eye.
const groups=[
  {label:'表情预设',first:0,last:8},
  {label:'眉眼',first:9,last:17},
  {label:'视线',first:18,last:21},
  {label:'唇颊',first:22,last:27},
]

const icons=[
  'M8 10v2m8-2v2m-6 4h4',
  'M6 11q2 2 4 0m4 0q2 2 4 0m-8 5h4',
  'M8 10v2m8-2v2m-7 3q3 3 6 0',
  'M8 10v1m8-1v1m-2 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  'M6 8l4 1.5M18 8l-4 1.5M8 12h1m6 0h1m-6 5q2-2 4 0',
  'M6 8q2-2 4 0m4 0q2-2 4 0M8 10v2m8-2v2m-2 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  'M6 11q2-3 4 0m4 0q2-3 4 0M8 14h8q-4 8-8 0Z',
  'M6 9l4-2m8 2-4-2M8 11v1m8-1v1m-7 5q3-3 6 0',
  'M7 10v1m8-1v1m-6 5q2 2 5 0M6 14l1-1m1 1 1-1m6 1 1-1m1 1 1-1',
]

type Translate=(text:string)=>string
export function expressionsMarkup(tr:Translate){
  const buttons=hazumiExpressions.map((label,i)=>{
    const face=i<icons.length?`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10"/><path d="${icons[i]}"/></svg>`:''
    return `<button data-expression="${i}">${face}${tr(label)}</button>`
  })
  return `<section class="q-expression" hidden aria-label="${tr('角色表情')}">
    <div class="q-tabs" role="group" aria-label="${tr('表情类别')}">
      ${groups.map(({label},i)=>`<button data-expression-group="${i}">${tr(label)}</button>`).join('')}
    </div>
    ${groups.map(({label,first,last})=>`<div class="q-moods" role="group" aria-label="${tr(label)}" hidden>${buttons.slice(first,last+1).join('')}</div>`).join('')}
    <div class="q-slide">
      <label for="q-intensity">${tr('表情强度')}</label>
      <input id="q-intensity" type="range" min="0" max="100" step="1">
      <button type="button" title="${tr('恢复到 100%')}" aria-label="${tr('恢复到 100%')}"></button>
    </div>
  </section>`
}

export function expressionPanel(element:HTMLElement,select:(id:number)=>void,adjust:(value:number)=>void,finish:()=>void,tr:Translate){
  const group=Array.from(element.querySelectorAll<HTMLButtonElement>('[data-expression-group]'))
  const grids=element.querySelectorAll<HTMLElement>('.q-moods')
  const options=element.querySelectorAll<HTMLButtonElement>('[data-expression]')
  const input=element.querySelector<HTMLInputElement>('#q-intensity')!
  const reset=element.querySelector<HTMLButtonElement>('.q-slide button')!
  let previous=-1
  function reveal(id:number){
    group.forEach((button,i)=>{
      grids[i].hidden=i!==id
      button.setAttribute('aria-pressed',String(i===id))
    })
  }
  group.forEach((button,i)=>button.onclick=()=>reveal(i))
  options.forEach(button=>button.onclick=()=>select(Number(button.dataset.expression)))
  input.oninput=()=>adjust(input.valueAsNumber)
  input.onchange=finish
  reset.onclick=()=>{adjust(100);finish()}
  return (profile:Profile,available:boolean)=>{
    element.hidden=!profile.anime||!available
    if(element.hidden){previous=-1;return}
    const id=profile.expression??0
    if(id!==previous){
      previous=id
      reveal(groups.findIndex(g=>id>=g.first&&id<=g.last))
      options.forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.expression)===id)))
    }
    const value=id===0?0:profile.intensity??100
    const pct=value+'%'
    input.value=String(value)
    input.style.setProperty('--pct',pct)
    input.setAttribute('aria-valuetext',tr(hazumiExpressions[id])+' '+pct)
    input.disabled=reset.disabled=id===0
    reset.textContent=pct
  }
}
