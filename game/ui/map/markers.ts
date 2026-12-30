import {ink,label,lime,marker,selection} from './render'
import type {LabelField,Position} from './projection'
import type {Section} from './directory'

type Point=[number,number]
type Ctx=CanvasRenderingContext2D
export type MarkerRow={
  section:Section|'job'
  index:number
  at:Position
  name:string
  caption?:string
  seen?:boolean
  estimate?:boolean
  offset?:Point
}

export function vehicleMark(c:Ctx,x:number,y:number,small=false){
  const r=small?1.95:4
  c.fillStyle=ink;c.fillRect(x-r-1,y-r-1,2*r+2,2*r+2)
  c.fillStyle='#e0f1f7';c.fillRect(x-r,y-r,2*r,2*r)
}

// Reserve the title before other labels. Paint the selected ring last so
// it remains legible above routes, jobs and vehicle symbols.
export function selectedMarker<T>(c:Ctx,field:LabelField<T>,[x,y]:Point,title:string,r=15.5){
  field.avoid(x,y,r+3,r+3)
  const caption=field.caption(x,y,7*title.length+4,r)
  return ()=>selection(c,x,y,title,r,caption)
}

export function drawMarkers<T extends MarkerRow>(
  c:Ctx,field:LabelField<T>,rows:T[],pt:(v:Position)=>Point,k:number,
  selected:(row:T)=>boolean
){
  // Reserve all visible icons before placing any labels. A dense layer
  // (parked bikes, lecture halls) should still expose every visible pin.
  const visible=[]
  for(const row of rows){
    const [x,y]=pt(row.at)
    if(!field.pin(row,x,y))continue
    if(row.section==='fleet')vehicleMark(c,x,y)
    else{
      const color=row.estimate?'#ffd283':row.seen||row.section==='building'?lime:'#caf0ed'
      marker(c,x,y,4,color,ink,1.5)
    }
    if(!selected(row))visible.push({row,x,y})
  }
  const size=k<.7?11:13
  for(const {row,x,y} of visible){
    const caption=row.caption??row.name
    const spot=field.place(row,x,y,caption.length*size*.5+4,row.offset)
    if(spot)label(c,caption,spot.x,spot.y,row.estimate?'#ffda90':'#e2efed',size)
  }
}
