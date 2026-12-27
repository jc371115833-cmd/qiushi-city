// The renderer, UI and pointer events use the same landscape coordinates.
// In a portrait-only browser the stage is rotated clockwise by CSS. The
// inverse maps the physical right edge to the top of the logical display.
type Pointer=Pick<PointerEvent,'clientX'|'clientY'>
export class GameViewport{
  width=1
  height=1
  rotated=false
  resize(width:number,height:number,landscape:boolean){
    this.rotated=landscape&&height>width
    this.width=Math.max(1,this.rotated?height:width)
    this.height=Math.max(1,this.rotated?width:height)
  }
  point({clientX,clientY}:Pointer){
    return this.rotated?{x:clientY,y:this.height-clientX}:{x:clientX,y:clientY}
  }
  box(element:Element){
    const r=element.getBoundingClientRect()
    return this.rotated?{left:r.top,top:this.height-r.right,width:r.height,height:r.width}:r
  }
}
export const viewport=new GameViewport()

// Some browsers expose unlock() but omit lock() or reject it outside
// fullscreen. The game can already be played while the native request runs.
type Orientation=ScreenOrientation&{lock?:(direction:'landscape')=>Promise<void>}
export class GameDisplay{
  readonly mobile=matchMedia('(pointer:coarse)').matches
  private wide=false
  private automatic=false
  private locked=false
  private generation=0
  constructor(private stage:HTMLElement){}
  get portraitMenu(){return this.mobile&&innerHeight>innerWidth}
  resize(){
    const previous=viewport.rotated,portrait=viewport.height>viewport.width
    viewport.resize(innerWidth,innerHeight,this.wide)
    const {rotated,width,height}=viewport
    this.stage.classList.toggle('rotated',rotated)
    this.stage.style.width=rotated?width+'px':''
    this.stage.style.height=rotated?height+'px':''
    return previous!==rotated||portrait!==(height>width)
  }
  enter(landscape:boolean){
    this.wide=landscape&&this.mobile
    if(this.wide)void this.expand(true)
  }
  private async expand(automatic:boolean){
    const id=++this.generation
    const root=document.documentElement
    if(!document.fullscreenElement){
      try{
        await root.requestFullscreen({navigationUI:'hide'})
        if(id!==this.generation){
          if(!this.wide&&automatic&&document.fullscreenElement===root)await document.exitFullscreen()
          return
        }
        this.automatic=automatic
      }catch{
        // A home-screen web app may still allow orientation lock.
        if(!automatic)throw new Error('fullscreen unavailable')
      }
    }
    if(id!==this.generation||!this.wide)return
    const orientation=screen.orientation as Orientation|undefined
    if(!orientation?.lock)return
    try{
      await orientation.lock('landscape')
      if(id===this.generation)this.locked=true
      else if(!this.wide)orientation.unlock()
    }catch{/* OS rotation lock or unsupported API. Keep the in-page layout. */}
  }
  private release(){
    this.generation++
    if(this.locked){
      try{screen.orientation.unlock()}catch{/* Already released by the browser. */}
      this.locked=false
    }
  }
  async toggleFullscreen(){
    if(!document.fullscreenElement)return this.expand(false)
    this.release();this.automatic=false
    await document.exitFullscreen()
  }
  leave(){
    this.wide=false
    this.release()
    if(this.automatic&&document.fullscreenElement)void document.exitFullscreen().catch(()=>{})
    this.automatic=false
  }
}
