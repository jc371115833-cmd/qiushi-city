import * as T from 'three'
import type {Profile} from '../../../../platform/identity'
import {createPerson,updateFace,type Person} from '../art/people/people'

// Render the playable rig. Animation and blink timing are the same as on foot.
export function portrait(canvas:HTMLCanvasElement,initial:Profile,look=3){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.85))
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.08
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.05,8)
  const sun=new T.DirectionalLight(0xffeedb,2.1),edge=new T.DirectionalLight(0xffefd2,2.6)
  sun.position.set(2.4,3.5,4)
  edge.position.set(-2,3,-2.3)
  scene.add(new T.HemisphereLight(0xf8fbff,0xf4d6b7,1.52),sun,edge)
  let figure:Person,frame=0,angle=.15,target=.15,full=false,zoom=0
  let pending:Profile|null={...initial},last=0,pointer:number|undefined,start=0
  function draw(ms:number){
    frame=requestAnimationFrame(draw)
    if(ms-last<29&&!pending)return
    last=ms
    if(pending){
      if(!figure||!updateFace(figure,pending)){
        if(figure){figure.root.removeFromParent();figure.dispose()}
        figure=createPerson(0,true,0,{look,face:pending.base,portrait:pending})
        scene.add(figure.root)
      }
      pending=null
    }
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const ratio=renderer.getPixelRatio()
    if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){
      renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
    }
    zoom+=(Number(full)-zoom)*.22
    const focus=1.615-zoom*.71
    const d=T.MathUtils.lerp(Math.max(1.085,.815/camera.aspect),4.48,zoom)
    camera.position.set(0,focus+.042+zoom*.16,d)
    camera.lookAt(0,focus,0)
    angle+=(target-angle)*.36
    figure.root.rotation.y=angle
    figure.pose('idle',ms*.001)
    renderer.render(scene,camera)
  }
  canvas.onpointerdown=e=>{
    if(pointer!==undefined)return
    pointer=e.pointerId;start=e.clientX;canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(pointer!==e.pointerId)return
    target+=(e.clientX-start)*.013;start=e.clientX
  }
  canvas.onlostpointercapture=()=>{pointer=undefined}
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return
    target+=e.key==='ArrowLeft'?-.26:.26
    e.preventDefault()
  }
  draw(performance.now())
  return {
    change(profile:Profile){pending={...profile}},
    zoom(){full=!full;return full},
    reset(){target=0;angle=0},
    destroy(){
      cancelAnimationFrame(frame);figure?.dispose();renderer.dispose();renderer.forceContextLoss()
    },
  }
}
