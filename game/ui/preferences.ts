import {preferredView} from '../engine/camera/views'
import {keyLabel} from '../engine/controls'
import type {Preferences,PlayerState} from '../gameplay/profile'
import {graphics,setGraphics} from '../platform/graphics'
import type {SaveStatus} from '../platform/storage'
import {icon} from './icons'

export type PreferenceGroup='display'|'controls'|'weather'
type Choice={current:string;choices:Record<string,string>;change:(value:string)=>SaveStatus}
export type LocalSwitch={
  id:string;label:string;hint?:string;on:boolean;group:'display'|'controls';change:(on:boolean)=>SaveStatus
}
// A campus can contribute a renderer preset or a local aid to the matching
// section. Volume, time, camera and key preferences always use the same save.
export interface CampusSettings{
  graphics?:Choice
  switches?:LocalSwitch[]
  clockLock?:string
  status?:string
}
interface Options{
  group:PreferenceGroup
  state:Readonly<PlayerState>
  campus?:CampusSettings
  english:boolean
  update:(patch:Partial<Preferences>)=>SaveStatus
  changed:(status:SaveStatus)=>void
  select:(next:PreferenceGroup)=>void
  resize?:()=>void
}
const digits=(n:number)=>String(n).padStart(2,'0')

// Storage events may arrive on a background tab with a focused slider. Only
// update the warning, leaving the displayed values and their snapshot alone.
export function updateStorageNote(container:HTMLElement,text=''){
  const note=container.querySelector<HTMLElement>('#storage-note')
  if(!note||note.textContent===text)return
  note.hidden=!text
  note.textContent=text
}

export function preferences(container:HTMLElement,options:Options){
  const {group,state:p,campus,update,changed}=options
  const tr=(zh:string,en:string)=>options.english?en:zh
  function el<K extends keyof HTMLElementTagNameMap>(name:K,cls='',text=''){
    const node=document.createElement(name)
    node.className=cls
    node.textContent=text
    return node
  }
  function button(label:string,fn:()=>void){
    const node=el('button','',label)
    node.type='button'
    node.onclick=fn
    return node
  }
  const root=el('div','pref-layout')
  const nav=el('nav','pref-groups')
  nav.setAttribute('aria-label',tr('设置分类','Settings categories'))
  const content=el('section','pref-content')
  for(const [key,symbol,label] of [
    ['display','eye',tr('画面与声音','Video & sound')],
    ['controls','gamepad',tr('操作与镜头','Controls')],
    ['weather','sun',tr('时间与天气','Time & weather')],
  ] as const){
    const node=button(label,()=>options.select(key))
    node.insertAdjacentHTML('afterbegin',icon(symbol,18))
    node.dataset.preference=key
    node.setAttribute('aria-pressed',String(group===key))
    nav.append(node)
    if(group===key)content.setAttribute('aria-label',label)
  }
  root.append(nav,content)
  container.append(root)

  function row(label:string,hint=''){
    const line=el('div','pref-line')
    const copy=el('div','pref-copy')
    copy.append(el('b','',label))
    if(hint)copy.append(el('small','',hint))
    line.append(copy)
    content.append(line)
    return line
  }
  function choices(name:string,label:string,{current,choices,change}:Choice,hint='',disabled=false){
    const line=row(label,hint)
    const list=el('div','pref-pick')
    list.setAttribute('role','group')
    list.setAttribute('aria-label',label)
    for(const [key,caption] of Object.entries(choices)){
      const b=button(caption,()=>changed(change(key)))
      b.dataset.option=name
      b.value=key
      b.setAttribute('aria-pressed',String(current===key))
      b.disabled=disabled
      list.append(b)
    }
    line.append(list)
  }
  function toggle(id:string,label:string,on:boolean,run:()=>void,hint=''){
    const b=button('',run)
    b.dataset.switch=id
    b.setAttribute('role','switch')
    b.setAttribute('aria-checked',String(on))
    b.setAttribute('aria-label',label)
    b.append(el('span','',on?tr('开','On'):tr('关','Off')),el('i'))
    row(label,hint).append(b)
  }
  function slider(name:string,label:string,value:number,min:number,max:number,step:number,
    format:(n:number)=>string,patch:(n:number)=>Partial<Preferences>,disabled=false){
    const line=row(label)
    const block=el('label','pref-slider')
    const input=el('input'),output=el('output')
    input.type='range'
    input.name=name
    input.disabled=disabled
    input.min=String(min)
    input.max=String(max)
    input.step=String(step)
    input.value=String(value)
    input.setAttribute('aria-label',label)
    function read(){
      output.value=format(input.valueAsNumber)
      input.setAttribute('aria-valuetext',output.value)
    }
    read()
    input.oninput=read
    input.onchange=()=>changed(update(patch(input.valueAsNumber)))
    block.append(input,output)
    line.append(block)
  }
  if(group==='display'){
    const standard:Choice={
      current:graphics(),
      choices:{standard:tr('标准','Standard'),high:tr('精细','High')},
      change(value){
        const next=value==='high'?'high':'standard'
        if(!setGraphics(next))return 'blocked'
        document.documentElement.dataset.graphics=next
        options.resize?.()
        return 'ok'
      },
    }
    choices('quality',tr('画面质量','Quality'),campus?.graphics??standard,campus?.graphics?'':tr(
      '部分场景细节在下次进入校区时生效。','Some details update on your next visit.'))
    slider('volume',tr('音量','Volume'),Math.round(p.volume*100),0,100,1,n=>n?n+'%':tr('静音','Muted'),n=>({volume:n/100}))
    toggle('music',tr('背景音乐','Music'),p.music,()=>changed(update({music:!p.music})))
  }else if(group==='controls'){
    choices('keys',tr('按键方案','Key layout'),{
      current:p.keys,choices:{unified:tr('统一键位','Unified'),legacy:tr('原分校键位','Classic')},
      change:key=>update({keys:key==='legacy'?'legacy':'unified'}),
    })
    const hint=el('div','pref-bindings')
    for(const [id,label] of [['mount',tr('上下车','Ride')],['missions',tr('任务','Tasks')],
      ['perspective',tr('镜头','View')],['character',tr('角色','Character')]] as const){
      const item=el('span','',label)
      item.append(el('kbd','',keyLabel(id,p.keys)))
      hint.append(item)
    }
    content.append(hint)
    choices('camera',tr('默认镜头','Default view'),{
      current:String(preferredView(p.camera)),choices:{0:tr('跟随','Follow'),1:tr('第一人称','First person')},
      change:value=>update({camera:Number(value)}),
    })
    slider('sensitivity',tr('镜头灵敏度','Sensitivity'),Math.round(p.sensitivity*100),35,210,5,n=>n+'%',n=>({sensitivity:n/100}))
  }else{
    const lock=campus?.clockLock
    choices('time',tr('校园时钟','Campus clock'),{
      current:p.autoTime?'auto':p.clock===10?'day':p.clock===18?'dusk':p.clock===21?'night':'',
      choices:{auto:tr('自动流逝','Auto'),day:tr('晴昼','Day'),dusk:tr('黄昏','Dusk'),night:tr('夜晚','Night')},
      change:key=>update(key==='auto'?{autoTime:!p.autoTime}:{clock:key==='day'?10:key==='dusk'?18:21,autoTime:false}),
    },lock,!!lock)
    const minutes=Math.min(1439,Math.round(p.clock*60))
    slider('clock',tr('指定时刻','Time'),minutes,0,1439,1,n=>digits(Math.floor(n/60))+':'+digits(n%60),
      n=>({clock:n/60,autoTime:false}),!!lock)
    choices('weather',tr('天气和季节','Weather'),{
      current:p.weather,choices:{sun:tr('晴空','Clear'),rain:tr('阵雨','Rain'),mist:tr('山雾','Mist'),spring:tr('春樱','Spring'),fall:tr('金秋','Autumn')},
      change:key=>update({weather:key as Preferences['weather']}),
    })
  }
  for(const item of campus?.switches??[])if(item.group===group){
    toggle(item.id,item.label,item.on,()=>changed(item.change(!item.on)),item.hint)
  }
  if(campus?.status!==undefined){
    const status=el('p','qw-note')
    status.id='storage-note'
    status.hidden=true
    status.setAttribute('role','status')
    content.prepend(status)
    updateStorageNote(content,campus.status)
  }
}
