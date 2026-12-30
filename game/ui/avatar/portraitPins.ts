import {MathUtils,Vector3,type Camera,type Object3D} from 'three'
import {heads,measurements,sculptPoint,type Measure,type Profile} from '../../platform/identity'
import type {editPortrait} from '../../platform/faceFit'
import {viewport} from '../../platform/viewport'

// Millimetres relative to the eye line. The generated head and GLB share axes,
// but their mouths and chins are at different heights for each base face.
const landmarks={
  chin:[0,-107,86],chinSide:[18,-94,80],jaw:[-48,-67,63],cheek:[53,-25,73],temple:[-62,18,59],
  leftEye:[-32,0,88],rightEye:[32,0,88],eyeCorner:[-46,1,82],
  brow:[21,18,91],browPeak:[-39,21,86],
  nose:[0,-32,116],bridge:[0,-10,106],nostril:[-16,-37,102],
  mouth:[20,-66,90],lips:[0,-67,96],leftLip:[-12,-62,90],
} satisfies Record<string,[number,number,number]>
type Landmark=keyof typeof landmarks
type Anchor=[landmark:Landmark,x:Measure|null,y?:Measure]
const sets:Anchor[][]=[
  [['chin',null,'chin'],['mouth','mouth'],['nose',null,'nose'],['jaw','jaw'],['cheek','cheek'],
    ['leftEye','spacing'],['rightEye',null,'eyes'],['brow',null,'brow']],
  [['chin',null,'chin'],['cheek','cheek','cheekbone'],['jaw','jaw','jawAngle'],['temple','temple'],['chinSide','chinWidth']],
  [['leftEye','spacing','eyeHeight'],['rightEye',null,'eyes'],['brow','browSpacing','brow'],
    ['browPeak',null,'browArch'],['eyeCorner','eyeWidth','eyeTilt']],
  [['nose','tipDepth','tipHeight'],['nostril','alarWidth','alarHeight'],['bridge','bridgeWidth','nose']],
  [['mouth','mouth','smile'],['lips','lipDepth','mouthHeight'],['leftLip',null,'upperLip']],
]

type Editor=ReturnType<typeof editPortrait>
function nearest(editor:NonNullable<Editor>,point:Landmark,base:number){
  let [x,y,z]=landmarks[point]
  const face=heads[base]
  if(y<=-90)y+=face.chin+113
  else if(y<=-60)y+=face.seam+67
  else if(point==='nose'||point==='nostril')y+=face.tip+32
  else if(point==='brow'||point==='browPeak')y+=face.brow-17
  else if(point==='leftEye'||point==='rightEye'){
    x=Math.sign(x)*face.eye
    y=-4 // the lower lid, away from the brow handles
  }
  if(editor.skin.userData.scholar){
    x=x/(base===0?840:790)
    y=1.469+y/(base===0?1200:1070)-47
    z=z/960
  }
  const rest=editor.rest
  let distance=Infinity,index=0
  for(let i=0;i<rest.count;i++){
    const d=(rest.getX(i)-x)**2+(rest.getY(i)-47-y)**2+.24*(rest.getZ(i)-z)**2
    if(d<distance){distance=d;index=i}
  }
  return index
}

type Hooks={edit:(key:Measure,value:number)=>void,finish:()=>void,label?:(key:Measure)=>string}
export function portraitPins(parent:HTMLElement,hooks:Hooks,current:()=>Profile,turning:()=>boolean){
  const local=new Vector3()
  const label=(key:Measure)=>hooks.label?.(key)??measurements[key]
  let enabled=false,group=-1,editor:Editor
  let active:{id:number,button:HTMLButtonElement,initial:Profile,x:number,y:number}|undefined
  function release(){
    if(!active)return
    active.button.classList.remove('active')
    active=undefined
    hooks.finish()
  }
  let yaw=0
  function pin([point,x,y]:Anchor){
    const b=document.createElement('button')
    const [side,h,z]=landmarks[point]
    b.type='button';b.hidden=true;b.className='q-pin'
    b.dataset.key=x??y
    if(x&&y)b.dataset.y=y
    b.dataset.axis=x&&y?'xy':x?'x':'y'
    b.setAttribute('aria-label',[x&&label(x)+' ↔',y&&label(y)+' ↕'].filter(Boolean).join('　'))
    b.style.touchAction='none'
    const sx=()=>x==='tipDepth'||x==='lipDepth'?yaw<0?-1:1:Math.sign(side)||1
    const sy=y==='chin'?1:-1
    const set=(k:Measure,n:number)=>{
      const value=MathUtils.clamp(Math.round(n),-100,100)
      if(current()[k]!==value)hooks.edit(k,value)
    }
    b.onpointerdown=e=>{
      if(active||turning()||e.button!==0)return
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      active={id:e.pointerId,button:b,initial:{...current()},...viewport.point(e)}
      b.classList.add('active')
    }
    b.onpointermove=e=>{
      if(!active||active.button!==b||active.id!==e.pointerId)return
      const start=active,p=viewport.point(e)
      if(x)set(x,start.initial[x]+(p.x-start.x)*sx()*1.65)
      if(y)set(y,start.initial[y]+(p.y-start.y)*sy*1.65)
    }
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{
      if(active?.id===e.pointerId&&active.button===b)release()
    }
    b.onkeydown=e=>{
      if(active||!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key))return
      e.preventDefault()
      const horizontal=e.key==='ArrowRight'||e.key==='ArrowLeft'
      const k=horizontal?x:y
      if(!k)return
      const step=e.shiftKey?10:2
      set(k,current()[k]+(horizontal?sx():sy)*(e.key==='ArrowRight'||e.key==='ArrowDown'?step:-step))
      hooks.finish()
    }
    parent.append(b)
    return {b,point,side,h,z,index:-1}
  }
  let pins:ReturnType<typeof pin>[]=[]
  function bind(e:Editor){
    editor=e
    if(e)for(const p of pins)p.index=nearest(e,p.point,current().base)
  }
  function select(show:boolean,n:number){
    if(show===enabled&&n===group)return
    release()
    group=n;enabled=show
    parent.replaceChildren()
    pins=enabled?(sets[group+1]??sets[0]).map(pin):[]
    bind(editor)
  }
  function project(head:Object3D,camera:Camera,angle:number,w:number,h:number,full:boolean){
    yaw=Math.atan2(Math.sin(angle),Math.cos(angle))
    const visible:{x:number,y:number}[]=[]
    for(const p of pins){
      const {b,side}=p
      const selected=active?.button===b
      if(!selected&&(full||Math.abs(yaw)>1.67||(Math.abs(yaw)>.65&&side*yaw>0))){b.hidden=true;continue}
      if(editor){
        local.fromBufferAttribute(editor.skin.geometry.attributes.position,p.index)
        editor.skin.localToWorld(local)
      }else{
        const [x,y,z]=sculptPoint(side,p.h,p.z,current(),undefined,true)
        head.localToWorld(local.set(x*.001,(126+y)*.001,(z-3)*.001))
      }
      local.project(camera)
      let x=(local.x+1)*w/2,y=(1-local.y)*h/2
      // Give adjoining controls a little space on short touch viewports.
      // If the view is too oblique to separate them, hide the farther point.
      for(const v of visible){
        const dx=x-v.x,dy=y-v.y,d=Math.hypot(dx,dy)
        if(d<24&&d>=9&&Math.abs(yaw)<.65){
          x=v.x+24*dx/d;y=v.y+24*dy/d
        }
      }
      b.hidden=!selected&&(x<12||y<12||x>w-12||y>h-12||visible.some(v=>Math.hypot(v.x-x,v.y-y)<21))
      if(b.hidden)continue
      visible.push({x,y})
      b.style.left=x+'px';b.style.top=y+'px'
    }
  }
  return {select,bind,project,release,get dragging(){return !!active},destroy(){parent.replaceChildren();active=undefined;editor=undefined}}
}
