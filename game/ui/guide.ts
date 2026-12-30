import {icon} from './icons'
import {keyLabel,type GameAction} from '../engine/controls'
import './guide.css'

export type GuideSection=[string,...[string,string][]]

// Content is authored in the game. The same vocabulary and current key
// scheme are used whether this guide is a native dialog or a local panel.
export function guideIntro(title:string,description:string,heading:'h2'|'h3'='h2'){
  return `<div class="welcome"><i>${icon('plane',36)}</i><div><${heading}>${title}</${heading}><p>${description}</p></div></div>`
}

export function guideTable(sections:GuideSection[]){
  return sections.map(([name,...lines])=>
    `<article class="key-card"><h3>${name}</h3>${lines.map(([key,desc])=>
      `<div><kbd>${key}</kbd><span>${desc}</span></div>`).join('')}</article>`).join('')
}

export function guideControls(equipment:string):GuideSection{
  const pair=(id:GameAction,label:string):[string,string]=>[keyLabel(id),label]
  const actions:GuideSection=['校园手册',pair('map','地图、定位和快速旅行'),
    ['/','在大地图中搜索地标或店名'],pair('buildings','查看楼宇入口'),
    pair('missions','本校委托或手记'),pair('life','校园生活与本校活动'),pair('garage',equipment),
    pair('character','角色与换装'),pair('weather','时间、天气与操作设置')]
  if(import.meta.env.MODE!=='portable')actions.push(pair('travel','跨校区旅行'))
  actions.push(pair('how','查看操作指南'),pair('escape','暂停游戏或返回上一层'))
  return actions
}
