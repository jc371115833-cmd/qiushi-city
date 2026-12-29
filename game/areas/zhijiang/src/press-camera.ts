import * as T from 'three'
import {ground} from './campus'
import {contact,type Topic,type Choice,type Desk} from './gazette'
import {drawingContext} from '../../../platform/drawing'

export type Framing={desk:Desk,spareWidth:number,spareHeight:number}
type Exposure={topic:Topic,frame:Choice}
export type PressView=Framing|Exposure
export function focusOn(view:PressView){return 'desk' in view?view.desk:contact(view.topic)}

export function frameDesk(c:T.PerspectiveCamera,view:PressView,w:number,h:number){
  if('desk' in view){
    // Shift the optical centre to the unoccupied half of the logical
    // stage. This also works on phones rotated by the display controller.
    const {desk:s,spareWidth:x,spareHeight:y}=view
    const press=s.id==='press',height=ground(s.x,s.z),centre=press?1.39:1.1
    // Allow for the awning, which projects more than a metre in front of the desk.
    const distance=4.3,span=Math.max((press?3.59:3.18)*h/y,(press?5.94:4.73)*h/x)
    c.position.set(s.x-(press?.16:.43)*s.face,height+1.57,s.z+distance*s.face)
    c.lookAt(s.x,height+centre,s.z)
    c.fov=2*Math.atan(span/(2*distance))*180/Math.PI
    c.setViewOffset(w,h,(w-x)*.5,(h-y)*.5,w,h)
    return
  }
  // Elevations relative to the actual levelled building pad.
  const side=view.frame===1
  if(view.topic==='promptbook'){
    const base=ground(125,-44)
    c.position.set(side?125:120.3,base+(side?5.74:3.56),side?-12.7:-6.25)
    c.lookAt(side?125:128.2,base+(side?8.31:7.18),-29.5)
    c.fov=side?29:42
  }else{
    const base=ground(188,-20)
    c.position.set(side?190.1:181.6,base+(side?4.65:-.18),side?6.4:16.7)
    c.lookAt(188,base+(side?7.86:5.12),-10)
    c.fov=side?32:51
  }
}

// The print always has a landscape negative, even in portrait and at low
// graphics quality. Render at most once per requested frame per visit.
// The player's camera and WebGL target must survive a failed readback too.
export function pressCamera(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,draw:(shot:Exposure)=>void){
  const cache=new Map<string,HTMLCanvasElement>()
  return (topic:Topic,frame:Choice)=>{
    const id=topic+frame,hit=cache.get(id)
    if(hit)return hit
    const w=1024,h=576,prev=renderer.getRenderTarget()
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const pixels=new Uint8Array(w*h*4),previous=camera.clone()
    try{
      renderer.setRenderTarget(target)
      camera.aspect=w/h
      draw({topic,frame})
      renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
    }finally{
      renderer.setRenderTarget(prev)
      target.dispose()
      camera.copy(previous)
    }
    const c=drawingContext(w,h)
    const photo=c.createImageData(c.canvas.width,c.canvas.height)
    // Flip GPU rows, print a two-ink halftone and keep the paper grain
    // fixed across different reprints. No browser screenshots are stored.
    const ink=topic==='promptbook'?[72,32,28]:[21,50,54],paper=[251,240,204]
    for(let y=0;y<photo.height;y++)for(let x=0;x<photo.width;x++){
      const a=4*((h-1-Math.floor(y*h/photo.height))*w+Math.floor(x*w/photo.width))
      const b=4*(y*photo.width+x)
      const luma=(pixels[a]*.28+pixels[a+1]*.59+pixels[a+2]*.13)/255
      const dots=.045*Math.sin((x+y)*1.53)*Math.sin((x-y)*1.53)
      const mix=Math.max(0,Math.min(1,(luma-.14)*1.42+dots))
      for(let k=0;k<3;k++)photo.data[b+k]=ink[k]+(paper[k]-ink[k])*mix
      photo.data[b+3]=255
    }
    c.putImageData(photo,0,0)
    cache.set(id,c.canvas)
    return c.canvas
  }
}
