import {clamp,dist,places,type Place,type Point,type Rect} from './campus'

export type Pin=Point & {place:Place,anchor:Point,radius:number,label?:Rect}

// The atlas uses the same virtual pixels at every zoom. Never move a road,
// the end of a route or a travel point to make space for a label. Only the
// click target is offset, with a leader back to its original position.
export function callouts(origin:Point,zoom:number,w:number,h:number,cssWidth:number,player:Point,active?:Point,visible=places,avoid?:Rect[],scale=zoom){
  const unit=w/Math.max(1,cssWidth)
  const radius=clamp(11.8*unit,14,26)
  const project=(p:Point)=>({x:(p.x-origin.x)*zoom,z:(p.z-origin.z)*zoom})
  const items:Pin[]=[]
  const arrow=project(player)
  const blocked=avoid??[{x:59*unit,z:23.5*unit,w:118*unit,d:47*unit}]
  const spacing=radius*2+3
  const inFrame=(x:number,z:number,u:number,v:number)=>
    x>=u+1&&x<=w-u-1&&z>=v+1&&z<=h-v-1&&
    blocked.every(b=>Math.abs(b.x-x)>b.w/2+u||Math.abs(b.z-z)>b.d/2+v)
  // First try the anchor. Then sample concentric rings in front of it,
  // keeping each new pin clear of every previously placed one.
  for(const place of [...visible].sort((a,b)=>Number(b===active)-Number(a===active))){
    const anchor=project(place)
    if(anchor.x<0||anchor.x>w||anchor.z<0||anchor.z>h)continue
    for(let i=0;i<201;i++){
      const r=i===0?0:(.75+Math.ceil(i/20)*.25)*spacing
      const a=i*Math.PI*.1-Math.PI/2
      const p={x:anchor.x+r*Math.cos(a),z:anchor.z+r*Math.sin(a)}
      if(avoid&&r>radius*4.5&&place!==active)break
      if(!inFrame(p.x,p.z,radius,radius)||dist(p,arrow)<radius*2+1||items.some(t=>dist(p,t)<spacing-.01))continue
      items.push({...p,anchor,place,radius});break
    }
  }
  // Give the current pin first choice of space, while keeping list, paint
  // and hit testing in the directory's order even after a selection.
  if(active)items.sort((a,b)=>visible.indexOf(a.place)-visible.indexOf(b.place))
  const font=clamp(unit*13,17,30)
  const space:Rect[]=[...items,arrow].map(p=>({...p,w:2*radius,d:2*radius}))
  // Prefer a name for the selected stop in an overview. Add more at higher
  // zoom, but skip names where a number or existing name is in the way.
  const isActive=(i:Pin)=>i.place===active
  for(const p of [...items].sort((a,b)=>Number(isActive(b))-Number(isActive(a)))){
    if(scale<1.56&&!isActive(p))continue
    const u=(font*p.place.name.length+12)/2,v=(font+9)/2
    for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0],[1,-1],[-1,-1],[1,1],[-1,1]]){
      const x=p.x+dx*(radius+u+4),z=p.z+dz*(radius+v+4)
      if(!inFrame(x,z,u,v)||space.some(t=>Math.abs(x-t.x)<u+t.w/2+2&&Math.abs(z-t.z)<v+t.d/2+2))continue
      p.label={x,z,w:u*2,d:v*2}
      space.push(p.label);break
    }
  }
  return {items,font,radius}
}

export function hit(pins:Pin[],point:Point){
  const found=pins.find(({label:t})=>t&&Math.abs(point.x-t.x)<t.w/2&&Math.abs(point.z-t.z)<t.d/2)
  if(found)return found.place
  const pin=[...pins].sort((a,b)=>dist(a,point)-dist(b,point))[0]
  if(pin&&dist(pin,point)<=pin.radius*1.28)return pin.place
  return undefined
}
