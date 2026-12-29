import {windows,specials,SPECIAL_SECONDS} from '../../activities/dining/seasons'
import {icon} from '../../../../../ui/icons'
import {duration} from '../../format'

function bowl(index:number){
  const colors=['#91461c','#387248','#88401d','#c59c75'],fill=colors[index]
  const noodles=Array.from({length:8},(_,i)=>`<path d="M${45+i*4} 50q-15 -12 13 -19t22 19" fill="none" stroke="#f3d196" stroke-width="2.64"/>`).join('')
  const garnish=index===0?noodles:index===1?'<path d="M26 43Q37 14 64 24L111 46Z" fill="#b0c75d"/><ellipse cx="69" cy="32" rx="19" ry="10" fill="#e7bd95"/>':index===2?'<path d="M32 39l27-16 22 9 18-3 15 13H42" fill="#ffca69"/><rect x="48" y="32" rx="5" width="24" height="14" fill="#a0491e"/>':'<g fill="#f4d9a3"><ellipse cx="52" cy="41" rx="16" ry="10"/><ellipse cx="94" cy="37" rx="14" ry="9"/><ellipse cx="72" cy="29" rx="15" ry="10"/></g>'
  return `<svg width="122" height="88" viewBox="0 0 148 106" aria-hidden="true">
    <ellipse cx="75" cy="92" rx="48" ry="6" fill="#000" opacity=".17"/>
    <g stroke="#fff2ce" fill="none" stroke-width="2.6" stroke-linecap="round"><path d="M45 21Q37 17 45 7M64 15Q55 11 64 2M80 16Q73 12 80 5"/></g>
    <ellipse cx="72" cy="45" rx="60" ry="16" fill="#fff4e6"/><ellipse cx="72" cy="47" rx="55" ry="14" fill="${fill}"/>
    ${garnish}
    <g transform="rotate(-38 106 22)" fill="#f9cf89"><rect x="61" y="18" width="92" height="3.6" rx="1.8"/><rect x="61" y="24" width="92" height="3.6" rx="1.8"/></g>
    <ellipse cx="82" cy="43" rx="20" ry="10" fill="#fff6ea"/><ellipse cx="84" cy="41" rx="10" ry="6.3" fill="#ffac2a"/>
    <g stroke="#81a34b" stroke-width="4"><path d="M24 44l9-5m3 10l8 1M50 40l4 1m49-2l8 7m-9 2l7 4"/></g>
    <path d="M12 45c5 30 34 45 43 45v5h33v-5q39-10 44-45c-13 16-107 16-120 0" fill="#ffefe0"/>
    <path d="M18 59q58 17 107 0" stroke="#cb573b" stroke-width="4" fill="none"/>
    <path d="M58 89q40 3 64-21-13 23-48 23Z" fill="#e2c4a8"/>
  </svg>`
}

export function seasonCard(counter:number,selected:number,tried:number[],touch:boolean){
  const w=windows[counter],offset=counter*6
  const rows=specials.slice(offset,offset+6).map(([term,dish],i)=>{
    const known=tried.includes(offset+i)
    return `<button data-act="choose.${offset+i}" aria-pressed="${selected===offset+i}" class="${known?'tried':''}"><b>${term}</b><span>${dish}</span>${known?icon('check',15):touch?'':`<kbd>${i+1}</kbd>`}</button>`
  }).join('')
  return `<section class="menu-card" style="--ink:${w.color}">
    <div class="stall"><div><small>玉泉一食堂　 ·　 节气菜单</small><h2>${w.name}</h2></div>${bowl(counter)}<button data-act="back" aria-label="离开餐台">${icon('close',20)}</button></div>
    <div class="season-dishes">${rows}</div>
    <p class="cook">“${specials[selected][2]}”</p>
    <div class="perforation"></div>
    <div class="special"><i>${icon(w.icon,22)}</i><div><strong>${w.effect}　${duration(SPECIAL_SECONDS)}</strong><p>${w.text}</p></div></div>
    <div class="take"><span>已尝鲜 <b>${tried.length}</b> / 24</span><button data-act="taste">${tried.includes(selected)?'再来一份':'开饭　+15 灵感'}${touch?'':'<kbd>Enter</kbd>'}</button></div>
    <p class="menu-note">游戏限定菜品 · 新效果替换上一份，挑战时暂停</p>
  </section>`
}
