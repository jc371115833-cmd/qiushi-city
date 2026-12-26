import {clamp} from './math'
import {icon} from './icons'

export const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
export const pad=(v:number)=>('0'+Math.floor(v)).slice(-2)
export const timeOfDay=(hour:number)=>pad(hour)+':'+pad(hour*60%60)
export const duration=(ss:number,precise=false)=>pad(ss/60)+':'+pad(ss%60)+(precise?'.'+pad(ss*100%100):'')
export const meters=(d:number)=>d>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m'
export const bar=(p:number,color?:string)=>`<span class="progress-line"><i style="width:${Math.round(clamp(p)*100)}%;${color?'background:'+color:''}"></i></span>`
export const btn=(action:string,label:string,ic='',kind='',disabled=false)=>`<button class="btn ${kind}" data-act="${action}" ${disabled?'disabled':''}>${ic?icon(ic,18):''}${label}</button>`
export function update(node:HTMLElement,value:string){
  const n=node as HTMLElement&{_value?:string}
  if(n._value!==value){n.innerHTML=value;n._value=value}
}
export function wipe(node:HTMLElement){node.replaceChildren();delete (node as HTMLElement&{_value?:string})._value}
let hintTimer=0
export function hint(text:string){
  const span=document.createElement('span');span.textContent=text;el('hint').replaceChildren(span)
  clearTimeout(hintTimer);hintTimer=window.setTimeout(()=>wipe(el('hint')),2700)
}
export function flash(newScene=false){
  const n=el('fade')
  n.style.backgroundColor=newScene?'#0b151c':'#fff'
  n.animate([{opacity:newScene?.91:.79},{opacity:0}],{duration:newScene?410:284,easing:'ease-out'})
}
export function download(url:string,name:string){
  const a=document.createElement('a');a.download=name;a.href=url
  document.body.appendChild(a);a.click();a.remove()
}
export function downloadFile(data:string,name:string,mime:string){
  const url=URL.createObjectURL(new Blob([data],{type:mime}))
  download(url,name)
  window.setTimeout(()=>URL.revokeObjectURL(url),5000)
}
