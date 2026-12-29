import {flavors,roasts,supplies,TEA_TIME,PARCEL_TIME} from '../activities/delivery/errands'
import {icon} from '../../../../ui/icons'
import {duration} from '../format'
import type {Journal} from '../save'
function espresso(index:number,house:boolean){
  const blue=house?['#623829','#aa5d3b','#47645b'][index]:['#0a2e78','#2364bc','#225098'][index]
  return `<svg viewBox="0 0 78 82" width="76" height="76" aria-hidden="true">
    <ellipse cx="39" cy="74" rx="23" ry="3.8" opacity=".14"/>
    <g transform="rotate(${[-6,0,6][index]} 38 40)">
    <path d="M20 24h38l-5 44q-13 6-28 0z" fill="${blue}" stroke="#12305b"/>
    <path d="m22 25 3 40 7 1-3-40z" fill="#fff" opacity=".12"/>
    <path d="M17 24v-5l3-1 1-6q18-4 36 0l1 6 3 1v5z" stroke="#334f79" stroke-width="1.4" fill="#fff"/>
    <path d="M17 19h44m-18-6h7" stroke="#334f79" stroke-width="1.5"/>
    <circle cx="39" cy="45" r="10.5" fill="#fcfcf0"/><path d="M33 42h11q0 10-6 10t-5-10M44 43q7 1-1 5" fill="${blue}"/>
    <path d="M38 41q-3-2 0-4m3 4q-3-2 0-4" fill="none" stroke="${blue}"/></g></svg>`
}
function cup(index:number){
  const t=flavors[index].tint
  return `<svg viewBox="0 0 78 82" width="76" height="76" aria-hidden="true">
  <ellipse cx="39" cy="75" rx="24" ry="3.7" opacity=".12"/>
  <g transform="rotate(${[-6,0,6][index]} 38 40)">
    <path d="m39 24 7-20 3 1-6 20" fill="#24483c"/>
    <path d="m19 22 5 46q14 7 29 0l6-46" stroke="#755538" stroke-width="1.4" fill="${t}"/>
    <path d="M21 24l4 43q4 5 10 4L29 24Z" fill="#fff" opacity=".25"/>
    <path d="M21 38q18-4 36 0l-2.2 20q-16-4-32 0z" fill="#fff9eb"/>
    <circle cx="39" cy="47" r="7.4" fill="#294b3d"/><path d="M35 44h8m-4-2v4.5m-2.7 0h5v4.8h-5z" stroke="#fff8ea" stroke-width="1.5" fill="none"/>
    <path d="M16 25q21-2 46 0l-2-6-3-1-1-5H22l-1 5-3 1z" fill="#fff" stroke="#3c554e" stroke-width="1.3"/>
    <path d="M21 19h36" stroke="#3c554e" stroke-width="1.2"/>
  </g></svg>`
}
const parcels=`<svg width="115" height="102" viewBox="0 0 122 106" aria-hidden="true">
  <ellipse cx="57" cy="95" rx="51" ry="6" fill="#25466a" opacity=".13"/>
  <g transform="rotate(-6 55 51)">
    <path d="m14 23 58 2 31 15-1 46-59-1-29-19z" fill="#b4824f"/>
    <path d="m14 23 58 2 31 15-60 1z" fill="#f7d297"/>
    <path d="M43 41l60-1v47H43z" fill="#dfa466"/>
    <path d="m37 24 10 .3 30 16V57h-9V40Z" fill="#cf6842"/>
    <path d="M52 55h31v24H52z" fill="#fffaee"/>
    <path stroke="#4f555a" stroke-width="2" d="M57 59h6m3 0h10m-19 4h17m-17 4h5m-4 4v5m3-5v5m3-5v5m5-5v5m3-5v5m3-5v5"/>
  </g><circle cx="95" cy="26" r="17" fill="#17664e"/><path fill="none" stroke="#fff" stroke-width="4" d="m87 26 6 6 10-11"/></svg>`
export function shopCard(ref:number,selected:number,j:Journal,touch:boolean){
  const tea=ref===0||ref===4,post=ref===2,coffee=ref===6||ref===7||ref===8
  const list=tea?flavors:coffee?roasts:supplies
  const title=ref===8?'生活空间':coffee?'瑞幸咖啡':tea?'古茗':post?'下课取件':'求是生活'
  const strip=['启园店  /  游戏特调','启园店  /  探索补给','菜鸟驿站  /  智泉路','玉泉店  /  探索补给','玉泉北门店  /  游戏特调','玉古路店  /  探索补给','新桥门店  /  游戏特调','智泉路店  /  游戏特调','二食堂一楼  /  游戏特调'][ref]
  const head=`<header><div><small>${strip}</small><h2>${title}</h2></div>
    <button aria-label="关闭" data-act="back">${icon('close')}</button></header>`
  let body=''
  if(post)body=`<div class="mail-how">${parcels}<div><b>${PARCEL_TIME} 秒　·　3 个包裹</b>
      <p>看蓝色分区牌，按提示依次去货架前取件，最后回左侧服务台签收。找错一次扣 3 秒。</p></div></div>`
  else body=`<div class="retail-row">${list.map((v,i)=>`<button data-act="shopPick.${i}" aria-pressed="${i===selected}">
    <i>${tea?cup(i):coffee?espresso(i,ref===8):icon(supplies[i].icon,37)}</i><b>${v.name}</b><span>${v.effect}</span>
    <em>${tea&&j.teas.includes(i)?icon('check',16):touch?'':i+1}</em></button>`).join('')}</div>
    <p class="retail-text">${list[selected].line}</p>`
  const score=post?(j.parcelBest?'最快 '+duration(j.parcelBest,true):'未完成挑战'):coffee?`探索有效　·　${TEA_TIME} 秒`:tea?`杯贴 ${j.teas.length} / 3　·　${TEA_TIME} 秒`:'自动标出位置'
  const hint=post?(touch?'走近后点取件提示':'WASD 移动　E 取件或交件'):(touch?'点选一种，再确认领取':'数字键 1–3 选择　回车确认')
  return `<section class="retail-card" style="--ink:${ref===8?'#864831':coffee?'#164895':tea?'#784534':post?'#215687':'#275445'}">
    ${head}${body}<div class="perforation"></div>
    <div class="retail-foot"><strong>${score}</strong>${ref===8?`<button class="cup-start" data-act="latteStart">试试拉花${touch?'':' · L'}</button>`:''}<button data-act="shopTake">${tea||coffee?'拿一杯':post?'开始取件':'领取补给'} ${icon(post?'play':'check',18)}</button></div>
    <p class="retail-instruction">${hint}</p></section>`
}
