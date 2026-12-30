import {MapGesture} from './gesture'
import {clearOnTurn} from '../rotation'
import {bg,legend,scaleBar} from './render'
import {Projection,LabelField,localPoint,type Position,type Pixel} from './projection'

export type MapFrame=Position&{
  width:number,height:number,north:number,
  limit:{left:number,right:number,back:number,front:number}
}
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(n,hi))

// Pointer events, labels and markers all use CSS pixels local to the canvas.
// A portrait-only browser can rotate the entire game under the user's hand.
function local(canvas:HTMLCanvasElement,e:MouseEvent):Pixel{
  return localPoint(e,canvas.getBoundingClientRect(),!!canvas.closest('.rotated, #stage.rotated ~ dialog#atlas'))
}

export abstract class MapSurface<T=number>{
  protected labels=new LabelField<T>(1,1)
  protected projection=new Projection({x:0,z:0},1,0,0)
  zoom=1
  center:Position
  protected size=1
  protected width=1
  protected height=1
  protected centerY=0
  private gesture=new MapGesture()
  private opened=false
  get full(){return this.opened}
  set full(open:boolean){
    this.gesture.clear()
    this.opened=open
  }
  protected cancelGesture(){this.gesture.clear()}
  abstract render():void
  abstract pick(point:Position):void
  constructor(private big:HTMLCanvasElement,protected frame:MapFrame){
    this.center={x:frame.x,z:frame.z}
    big.addEventListener('keydown',e=>{
      if(!this.full||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return
      switch(e.key){
        case '+':case '=':this.changeZoom(1.38);break
        case '-':this.changeZoom(1/1.38);break
        case 'ArrowLeft':this.pan(54,0);break
        case 'ArrowRight':this.pan(-54,0);break
        case 'ArrowUp':this.pan(0,54);break
        case 'ArrowDown':this.pan(0,-54);break
        default:return
      }
      e.preventDefault()
      e.stopPropagation()
    })
    const {gesture}=this
    clearOnTurn(()=>gesture.clear())
    window.addEventListener('blur',()=>gesture.clear())
    document.addEventListener('visibilitychange',()=>gesture.clear())
    new ResizeObserver(()=>{
      if(this.full&&(this.width!==big.clientWidth||this.height!==big.clientHeight)){
        gesture.clear()
        this.render()
      }
    }).observe(big)
    big.addEventListener('pointerdown',e=>{
      if(!this.full||e.button!==0)return
      e.preventDefault()
      big.setPointerCapture(e.pointerId)
      gesture.start(e.pointerId,local(big,e))
    })
    big.addEventListener('pointermove',e=>{
      if(!this.full)return
      const change=gesture.move(e.pointerId,local(big,e))
      if(!change)return
      if(change.zoom!==undefined)this.changeZoom(change.zoom,gesture.anchor)
      else this.pan(change.dx,change.dy)
    })
    big.addEventListener('pointerup',e=>{
      const point=local(big,e)
      if(gesture.end(e.pointerId,point)&&this.full&&this.labels.visible(point.x,point.y))
        this.pick(this.projection.unproject(point))
    })
    for(const event of ['pointercancel','lostpointercapture'] as const){
      big.addEventListener(event,e=>gesture.cancel(e.pointerId))
    }
    big.addEventListener('wheel',e=>{
      if(!this.full||!e.deltaY)return
      e.preventDefault()
      this.changeZoom(e.deltaY>0?1/1.21:1.21,local(big,e))
    },{passive:false})
  }
  private pan(dx:number,dy:number){
    this.move({x:this.center.x-dx/this.size,z:this.center.z-dy/this.size})
  }
  private move(point:Position){
    const {limit}=this.frame
    this.center.x=clamp(point.x,limit.left,limit.right)
    this.center.z=clamp(point.z,limit.back,limit.front)
    this.render()
  }
  changeZoom(f:number,anchor?:Pixel){
    const zoom=clamp(this.zoom*f,.42,11.5)
    const ratio=zoom/this.zoom
    this.zoom=zoom
    if(anchor)this.move(this.projection.anchored(anchor,ratio))
    else this.render()
  }
  focus(v:Position,z?:number){
    this.center={x:v.x,z:v.z}
    if(z)this.zoom=z
    this.render()
  }
  home(){this.focus(this.frame,1)}
  tool(action:string,player:Position,fitTrip:()=>void,reset:()=>void){
    switch(action){
      case 'zoomIn':this.changeZoom(1.38);break
      case 'zoomOut':this.changeZoom(1/1.38);break
      case 'locate':this.focus(player,2.1);break
      case 'fitTrip':fitTrip();break
      case 'mapHome':reset();this.home();break
      default:return false
    }
    return true
  }
  previewAt(at:Position,distance:number,fitTrip:()=>void,zoom=2.68){
    if(distance>20)fitTrip()
    else this.focus(at,zoom)
  }
  protected fit(points:Position[]){
    if(!this.full||!points.length)return
    let {x:x1,z:z1}=points[0],x2=x1,z2=z1
    for(const p of points){
      x1=Math.min(x1,p.x);x2=Math.max(x2,p.x);z1=Math.min(z1,p.z);z2=Math.max(z2,p.z)
    }
    const left=Math.min(55,this.width*.14),right=this.width-left-40
    const top=54,bottom=this.height-45
    const k=Math.min(Math.max(40,right-left)/Math.max(1,x2-x1),Math.max(40,bottom-top)/Math.max(1,z2-z1))
    const base=this.size/this.zoom
    this.zoom=clamp(k/base,.42,5.15)
    this.center={x:(x1+x2)*.5+(this.width-right-left)*.5/(base*this.zoom),z:(z1+z2)*.5+(this.centerY-(top+bottom)*.5)/(base*this.zoom)}
    this.render()
  }
  protected begin(){
    if(!this.full)return
    const w=this.width=this.big.clientWidth,h=this.height=this.big.clientHeight
    if(!w||!h)return
    const ratio=Math.min(window.devicePixelRatio||1,2)
    const bw=Math.round(w*ratio),bh=Math.round(h*ratio)
    if(this.big.width!==bw||this.big.height!==bh){this.big.width=bw;this.big.height=bh}
    const c=this.big.getContext('2d')!
    c.setTransform(ratio,0,0,ratio,0,0)
    c.fillStyle=bg;c.fillRect(0,0,w,h)
    this.centerY=h/2
    const k=this.size=Math.max(.05,Math.min((w-52)/this.frame.width,(h-36)/this.frame.height))*this.zoom
    const field=this.labels=new LabelField<T>(w,h)
    const bar=scaleBar(k,w)
    let compass=w-39
    // Exclude the legend, buttons, licence and scale from label hit areas.
    for(const el of this.big.parentElement!.querySelectorAll<HTMLElement>('#legend,#map-tools,.map-note')){
      const {offsetLeft:x,offsetTop:y,offsetWidth:w,offsetHeight:h}=el
      if(w&&h)field.mask(x+w/2,y+h/2,w/2,h/2)
      if(el.id==='map-tools'&&y+h>this.height-80)compass=x-35
    }
    field.mask(17+bar.pixels*.5,h-25,Math.max(20,bar.pixels*.5+5),20)
    field.mask(compass,h-47,30,30)
    this.projection=new Projection(this.center,k,w/2,this.centerY)
    const pt=this.projection.project
    return {c,k,pt,finish:()=>legend(c,h,bar,this.frame.north,compass)}
  }
}
