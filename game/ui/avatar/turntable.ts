import * as T from 'three'
import {guestRigOf} from '../../engine/avatar/guests'
import type {createBody} from '../../engine/avatar/sculpt/body'
import {viewport} from '../../platform/viewport'
import {icon} from '../icons'
import './turntable.css'

type Person=ReturnType<typeof createBody>
const directions=['正面','右前','右侧','右后','背面','左后','左侧','左前']
const lights=[['day','sun','日光'],['shade','shade','树荫'],['evening','sunset','夕阳']] as const
type Light=typeof lights[number][0]
const {clamp,degToRad,radToDeg,euclideanModulo}=T.MathUtils

// The engraved dial turns with the actor. The two contact shadows stay
// attached to the soles while the light and the pedestal remain stationary.
function plinth(scene:T.Scene,figure:Person){
  const stand=new T.Group()
  scene.add(stand)
  const make=(shape:T.BufferGeometry,material:T.Material)=>{
    const part=new T.Mesh(shape,material)
    stand.add(part)
    return part
  }
  const dial=document.createElement('canvas')
  dial.width=dial.height=1024
  const pen=dial.getContext('2d')!
  pen.translate(512,512)
  pen.fillStyle='#f1eee4'
  pen.fillRect(-512,-512,1024,1024)
  // Dial scale is one pixel per millimetre. Project each ankle in the
  // actor's frame to respect the stance and the supporting leg of each build.
  const guest=guestRigOf(figure.root)
  const courier=figure.root.getObjectByName('Hazumi')
  for(const [i,{ankle}] of [figure.controls.left,figure.controls.right].entries()){
    const foot=guest?figure.root.worldToLocal((i?guest.right:guest.left).foot.getWorldPosition(new T.Vector3()))
      :courier?new T.Vector3(i?-.11:.11,0,.015):
      figure.root.worldToLocal(ankle.localToWorld(new T.Vector3(0,-.085,.053)))
    pen.save()
    pen.translate(foot.x*1000,foot.z*1000);pen.scale(.55,1)
    const contact=pen.createRadialGradient(0,0,0,0,0,250)
    contact.addColorStop(0,'#152928ba')
    contact.addColorStop(.48,'#31454459')
    contact.addColorStop(1,'#31454400')
    pen.fillStyle=contact;pen.fillRect(-250,-250,500,500)
    pen.restore()
  }
  for(const radius of [429,497]){
    pen.beginPath();pen.arc(0,0,radius,0,2*Math.PI)
    pen.lineWidth=4;pen.strokeStyle='#978769';pen.stroke()
  }
  for(let i=0;i<72;i++){
    const major=i%9===0
    pen.fillStyle=i===0?'#146758':major?'#685031':'#a2947c'
    pen.fillRect(major?-6:-3,major?432:459,major?12:6,major?62:26)
    pen.rotate(-Math.PI/36)
  }
  const map=new T.CanvasTexture(dial)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const top=make(new T.CircleGeometry(.512,128),new T.MeshStandardMaterial({map,roughness:.64}))
  top.rotation.x=-Math.PI/2;top.position.y=-.002
  top.receiveShadow=true
  function rim(r:number,y:number,h:number,color:number){
    const ring=make(new T.CylinderGeometry(r,r,h,128),new T.MeshStandardMaterial({color,roughness:.36,metalness:.21}))
    ring.position.y=y
  }
  rim(.513,-.007,.009,0xc6ac7e)
  rim(.510,-.033,.043,0xe8e5d9)
  rim(.495,-.061,.014,0x516e68)
  const shade=make(new T.PlaneGeometry(1.92,1.92),new T.ShaderMaterial({
    depthWrite:false,transparent:true,
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      void main(){float r=length(p+vec2(.029,.014));
        gl_FragColor=vec4(.072,.132,.114,.26*(1.-smoothstep(.44,.61,r))+.18*(1.-smoothstep(.33,.92,r)));}`,
  }))
  shade.rotation.x=-Math.PI/2;shade.position.y=-.069
  return {
    turn(angle:number){top.rotation.z=angle},
    show(value:boolean){stand.visible=value},
    dispose(){
      stand.removeFromParent()
      map.dispose()
      for(const o of stand.children)if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}
    },
  }
}

type Translate=(text:string)=>string
function layout(tr:Translate){
  return `<div class="q-orbit-top">
    <button id="q-stage-close" title="${tr('返回工坊 (Esc)')}" aria-label="${tr('返回工坊')}">${icon('close')}<span>${tr('返回工坊')}</span></button>
    <div class="q-switch" role="group" aria-label="${tr('展台景别')}">
      ${['全身','半身','特写'].map((s,i)=>`<button data-shot="${i}">${tr(s)}</button>`).join('')}
    </div>
    <div class="q-switch" role="group" aria-label="${tr('展台光线')}">
      ${lights.map(([k,i,s])=>`<button data-lamp="${k}" title="${tr(s)}" aria-label="${tr(s)}">${icon(i)}<span>${tr(s)}</span></button>`).join('')}
    </div>
  </div>
  <div class="q-orbit-caption">
    <strong>${tr('360° 展台')}</strong>
    <span>${tr('左右旋转 · 上下俯仰')}</span>
    <span>${tr(matchMedia('(pointer: coarse)').matches?'双指缩放':'滚轮缩放')}</span>
  </div>
  <div class="q-orbit-bottom">
    <div class="q-orbit-directions" role="group" aria-label="${tr('查看方向')}">
      ${directions.map((s,i)=>`<button data-bearing="${i*45}">${tr(s)}</button>`).join('')}
    </div>
    <div class="q-orbit-controls">
      <button id="q-spin" title="${tr('自动旋转 (空格)')}"></button>
      <button id="q-speed" title="${tr('切换转速')}">1×</button>
      <input id="q-bearing" type="range" min="0" max="359" value="0" aria-label="${tr('旋转角度')}">
      <span id="q-degrees"></span>
      <button id="q-recenter" title="${tr('恢复正面与默认缩放')}" aria-label="${tr('恢复正面与默认缩放')}">${icon('rotate')}</button>
    </div>
  </div>`
}

// Reuse the studio canvas, model, lights and animation loop. No graphics
// resources or event handlers are needed before the player opens the stage.
export function turntable(canvas:HTMLCanvasElement,scene:T.Scene,camera:T.PerspectiveCamera,figure:Person,
  initial:Light,light:(k:Light)=>void,schedule:()=>void,leave:()=>void,tr:Translate,pair?:(show:boolean,close:number,wide:number)=>void){
  const studio=canvas.closest<HTMLElement>('.q-studio')!
  const preview=canvas.closest<HTMLElement>('.q-preview')!
  const previous=document.activeElement
  const ui=document.createElement('div')
  ui.className='q-orbit'
  ui.innerHTML=layout(tr)
  preview.append(ui)
  studio.classList.add('q-exhibit')
  const stand=plinth(scene,figure)
  const guest=guestRigOf(figure.root)
  const crown=guest?.frame?.crown??0
  const closeHeight=guest?Math.max(guest.mini ? .72 : guest.illustrated ? .57 : .5,crown*2.42):figure.root.getObjectByName('Hazumi')||figure.root.getObjectByName('Scholar') ? .46 : .381
  const q=<E extends HTMLElement=HTMLElement>(key:string)=>ui.querySelector<E>(key)!
  const spin=q('#q-spin'),speed=q('#q-speed'),degrees=q('#q-degrees')
  const ruler=q<HTMLInputElement>('#q-bearing')
  const back=q('#q-stage-close')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let playing=!reduced,multiplier=1,shot=0,paired=false
  let yaw=0,target=0,tilt=0,zoom=1,scale=1,wide=1,close=0,lastTime=0
  let lastDegree=-1,lastBearing=-1
  const far=camera.far
  camera.far=36
  const listeners=new AbortController()
  function select(key:string,value:string|number){
    for(const b of ui.querySelectorAll<HTMLButtonElement>('[data-'+key+']'))
      b.setAttribute('aria-pressed',String(b.dataset[key]===String(value)))
  }
  function play(on:boolean){
    playing=on
    lastTime=0
    spin.textContent=tr(playing?'暂停':'旋转')
    spin.setAttribute('aria-pressed',String(playing))
    schedule()
  }
  function point(angle:number){
    play(false)
    target=yaw+Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))
  }
  function compose(id:number){
    shot=id;select('shot',shot);zoom=1;tilt=0
    if(paired)point(shot===2?-1.13:shot===1?.82:0)
    schedule()
  }
  if(pair){
    const duo=document.createElement('button')
    duo.id='q-duo'
    duo.setAttribute('aria-pressed','false')
    duo.textContent=tr('双人同框')
    duo.onclick=()=>{
      paired=!paired
      duo.setAttribute('aria-pressed',String(paired))
      duo.textContent=tr(paired?'返回单人':'双人同框')
      stand.show(!paired)
      if(!paired){pair(false,0,0);point(0)}
      compose(paired?1:shot)
    }
    ui.append(duo)
  }
  for(const b of ui.querySelectorAll<HTMLButtonElement>('[data-shot]')){
    b.onclick=()=>compose(Number(b.dataset.shot))
  }
  for(const b of ui.querySelectorAll<HTMLButtonElement>('[data-bearing]')){
    b.onclick=()=>point(degToRad(Number(b.dataset.bearing)))
  }
  for(const [k] of lights)q('[data-lamp="'+k+'"]').onclick=()=>{
    select('lamp',k);preview.dataset.lightMode=k;light(k)
  }
  spin.onclick=()=>play(!playing)
  speed.onclick=()=>{
    multiplier=multiplier===2 ? .5 : multiplier+.5
    speed.textContent=multiplier+'×'
    play(true)
  }
  ruler.oninput=()=>{play(false);target=yaw=degToRad(ruler.valueAsNumber)}
  q('#q-recenter').onclick=()=>{zoom=1;tilt=0;point(0)}
  back.onclick=leave
  window.addEventListener('keydown',e=>{
    if(e.isComposing)return
    if(e.key==='Escape'){
      e.preventDefault();e.stopImmediatePropagation()
      if(!e.repeat)leave()
    }else if(e.key===' '&&e.target===canvas){
      e.preventDefault()
      if(!e.repeat)play(!playing)
    }else if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){
      e.preventDefault();e.stopImmediatePropagation()
    }
  },{capture:true,signal:listeners.signal})
  select('shot',shot)
  select('lamp',initial)
  play(playing)
  canvas.focus({preventScroll:true})
  const ease=(v:number,to:number)=>reduced||Math.abs(v-to)<.001?to:T.MathUtils.lerp(v,to,.3)
  let room=1
  function measure(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    // Use the space between controls as the optical centre. Keep rendering
    // behind the controls so a close-up never ends at a rectangular cut.
    const origin=viewport.box(canvas).top,bar=viewport.box(q('.q-orbit-top'))
    const top=bar.top+bar.height-origin
    const bottom=viewport.box(q('.q-orbit-bottom')).top-origin
    room=h/Math.max(h*.47,bottom-top)
    camera.setViewOffset(w,h,0,(h-bottom-top)/2,w,h)
    schedule()
  }
  const resize=new ResizeObserver(measure)
  resize.observe(canvas)
  resize.observe(q('.q-orbit-bottom'))
  measure()
  return {
    get fullLength(){return wide},
    drag(x:number,y:number){
      if(!x&&!y)return
      if(playing)play(false)
      yaw+=x
      target=yaw
      tilt=clamp(tilt+y,-.28,.39)
      schedule()
    },
    scale(factor:number){
      zoom=clamp(zoom*factor,.76,shot===2?1.72:2.2)
      schedule()
    },
    advance(time:number){
      if(playing){
        if(lastTime)yaw+=Math.min(time-lastTime,100)*multiplier*Math.PI/7000
        target=yaw
        lastTime=time
      }else yaw=ease(yaw,target)
      scale=ease(scale,zoom)
      wide=ease(wide,Number(shot===0))
      close=ease(close,Number(shot===2))
      if(playing||yaw!==target||scale!==zoom||wide!==Number(shot===0)||close!==Number(shot===2))schedule()
      stand.turn(yaw)
      const angle=euclideanModulo(Math.round(radToDeg(yaw)),360)
      if(angle!==lastDegree){
        ruler.value=String(angle)
        degrees.textContent=angle+'°'
        lastDegree=angle
        const bearing=Math.round(angle/45)%8
        if(bearing!==lastBearing){select('bearing',bearing*45);lastBearing=bearing}
      }
      return yaw
    },
    frame(focus:T.Vector3,w:number,h:number){
      const half=1-close-wide
      if(paired){
        pair!(true,close,wide)
        const vertical=wide*2.1+half*1.09+close*.393
        const horizontal=wide*1.53+half*1.19+close*.82
        const d=Math.max(vertical*room*.94,horizontal*h/w)*.5/Math.tan(degToRad(camera.fov/2))/scale
        const y=.89*wide+1.333*half+1.583*close
        const pitch=Math.max(tilt+.05*wide+.141*half+.034*close,Math.asin(Math.max(-1,-.94*y/d)))
        camera.position.set(0,y+d*Math.sin(pitch),d*Math.cos(pitch))
        camera.lookAt(0,y,0)
        return
      }
      const stature=guest?.frame?.height
      const height=wide*(stature?stature*1.17:focus.y+.47)+half*Math.max(.997,crown*2.97)+close*closeHeight
      const d=Math.max(height*room,(wide*1.16+half*Math.max(.73,crown*2)+close*Math.max(.31,crown*1.95))*h/w)*.5/Math.tan(degToRad(camera.fov/2))/scale
      const x=focus.x*close,z=focus.z*close
      const y=wide*(stature??(focus.y+(guest?.mini ? .27 : 0)))*.5+half*(focus.y-(guest?.mini ? .15 : .285))+close*(focus.y-.011)
      const pitch=Math.max(tilt+.064*wide+.034*half+.018*close,Math.asin(Math.max(-1,-.94*y/d)))
      camera.position.set(x,y+d*Math.sin(pitch),z+d*Math.cos(pitch))
      camera.lookAt(x,y,z)
    },
    dispose(){
      if(paired)pair?.(false,0,0)
      listeners.abort()
      resize.disconnect()
      stand.dispose()
      camera.far=far
      camera.clearViewOffset()
      ui.remove()
      studio.classList.remove('q-exhibit')
      preview.dataset.lightMode=initial
      light(initial)
      if(previous instanceof HTMLElement)previous.focus({preventScroll:true})
    },
  }
}
