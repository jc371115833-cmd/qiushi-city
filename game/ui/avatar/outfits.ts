import {looks,travelKits,uniforms} from '../../engine/avatar/wardrobe.js'
import {campusName} from '../../gameplay/campuses'
import type {PlayerState} from '../../gameplay/profile'
import {icon} from '../icons'
import {oldOutfits,wearable} from './wardrobeDraft'

type Translate=(key:string)=>string

// Draw the same jacket palette as the rig. The gallery needs neither eleven
// model loads nor a second WebGL context to preview all available colours.
function jacket(index:number){
  const kit=travelKits[index]??uniforms[index-travelKits.length].kit
  const [shell,yoke,trousers,bag,trim]=kit.map(c=>'#'+c.toString(16).padStart(6,'0'))
  return `<svg class="q-jacket" aria-hidden="true" viewBox="0 0 80 72" fill="${shell}" stroke-linejoin="round">
    <path d="M22 14 33 9h14l11 5 14 37-11 4-6-17 1 25H24l1-25-6 17-11-4Z" stroke="#163d3830"/>
    <path fill="${yoke}" d="M15 32 22 14 33 9h14l11 5 7 18-10-5-15 7-15-7Z"/>
    <path fill="${trousers}" d="M32 9h16l-8 11Z M24 59h32v4H24Z M8 51l11 4-1 4-11-4Z M72 51l-11 4 1 4 11-4Z"/>
    <path d="M40 18v44M27 17l-2 24m28-24 2 24" fill="none" stroke="#162d3e44" stroke-width="2"/>
    <path d="M33 9l7 10 7-10" fill="none" stroke="${shell}" stroke-width="5"/>
    <path d="M40 18v42M28 53l5-7m19 7-5-7" stroke="#fff8" stroke-width="1.2"/>
    <path d="M45 34h8v6h-8z" fill="${bag}"/><path d="M46 36h6" stroke="${trim}" stroke-width="2"/>
  </svg>`
}

export function outfitGallery(opened:Readonly<PlayerState>,tr:Translate){
  const lockHint=tr('在玉泉完成毕业巡游，可解锁毕业纪念外套。')
  const items=looks.map(({name},i)=>{
    const locked=!wearable(opened,i)
    return `<button data-world-look="${i}"${locked?` disabled title="${lockHint}" aria-describedby="q-reward"`:''}>
      ${jacket(i)}<span>${tr(name)}</span>${icon(locked?'lock':'check')}
    </button>`
  })
  return `<div class="q-looks" role="group" aria-label="${tr('使用校园配色')}">${items.join('')}</div>
    ${wearable(opened,looks.findIndex(item=>item.id==='graduation'))?'':`<p id="q-reward">${icon('lock')}${lockHint}</p>`}`
}

export function oldOutfitList(choices:ReturnType<typeof oldOutfits>,prompt:boolean,tr:Translate){
  if(!choices.length)return ''
  return `<section class="q-legacy">
    <strong>${tr(prompt?'选择一套旧穿搭，或保留各校搭配':'旧穿搭 · 可随时选回')}</strong>
    <div>${choices.map(({area,look})=>`<button data-preset="${area}">
      <i style="background:${looks[look].color}"></i>${tr(campusName(area))} · ${tr(looks[look].name)}
    </button>`).join('')}</div>
  </section>`
}
