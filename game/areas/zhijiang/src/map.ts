import {boundary,bridge,walls,clamp,clock,dist,lanes,pitch,places,race,riverside,roads,track,trees,walks,type Point} from './campus'
import type {Game} from './game'
import {route} from './route'
import {Navigation} from './navigation'
import {callouts,hit,type Pin} from './callouts'
import {excursion} from './tour'
import {viewport} from '../../../platform/viewport'
import {resetDragOnTurn} from './gestures'

const left=-596,top=-208,width=1100,height=472
const tau=2*Math.PI

function circle(c:CanvasRenderingContext2D,p:Point,r:number,fill:string,stroke?:string){
  c.beginPath();c.arc(p.x,p.z,r,0,tau);c.fillStyle=fill;c.fill()
  if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}
}
function path(c:CanvasRenderingContext2D,line:number[][],w:number,color:string){
  c.beginPath()
  for(const [x,z] of line)c.lineTo(x,z)
  c.lineWidth=w;c.strokeStyle=color;c.lineCap=c.lineJoin='round';c.stroke()
}
function base(){
  const map=document.createElement('canvas')
  map.width=width*2;map.height=height*2
  const c=map.getContext('2d')!
  c.scale(2,2);c.translate(-left,-top)
  c.fillStyle='#1a3735';c.fillRect(left,top,width,height)
  c.strokeStyle='#e3f0c70d';c.lineWidth=.7
  for(let x=left;x<left+width;x+=50)for(let z=top;z<top+height;z+=50)c.strokeRect(x,z,50,50)
  c.beginPath()
  boundary.forEach(([x,z])=>c.lineTo(x,z))
  c.closePath();c.strokeStyle='#101e1b';c.lineWidth=9;c.stroke()
  path(c,boundary,3,'#9fba92');c.fillStyle='#54735b';c.fill()
  for(const tree of trees)circle(c,tree,5*tree.size,'#34594388')
  c.fillStyle='#2e8892';c.beginPath();c.ellipse(316,55,30,51,0,0,tau);c.fill()
  c.fillRect(left,239,width,30)
  path(c,riverside,15,'#718585');path(c,riverside,1,'#e8cc85')
  for(const line of roads)path(c,line,8,'#b1b59c')
  for(const line of walks)path(c,line,3.3,'#e0d6af')
  c.fillStyle='#dfc089';c.fillRect(282,bridge.z-3,68,6)
  c.strokeStyle='#cc8d67';c.lineWidth=9;c.beginPath()
  c.roundRect(track.x-44,track.z-23,88,46,23);c.stroke()
  c.save();c.translate(pitch.x,pitch.z);c.rotate(-pitch.yaw)
  c.fillStyle='#729963';c.fillRect(-45,-20,90,40)
  c.strokeStyle='#f4e6ca';c.lineWidth=.7
  for(const v of lanes)for(const u of [-29,0,29]){
    c.fillStyle=u<0?'#bf6c54':u===0?'#84a69e':'#538bb2'
    c.fillRect(u-13,v-6,26,12)
    c.strokeRect(u-13,v-6,26,12);c.strokeRect(u-13,v-6,13,12)
  }
  c.restore()
  for(const b of [...walls,clock]){
    c.fillStyle='room' in b&&b.room?'#eaa179':'#9e5e44'
    c.strokeStyle='#f8cb9c';c.lineWidth=1.4
    c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
    c.strokeRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
  }
  c.fillStyle='#13322f';c.fillRect(79,121,6,12)
  c.font='bold 16px sans-serif';c.fillStyle='#bfe8e0';c.fillText('钱  塘  江',-75,252)
  c.save();c.translate(454,-155);c.rotate(.665)
  path(c,[[0,16],[0,-13],[-6,-3],[0,-13],[6,-3]],3,'#fce5b2')
  c.restore();c.fillStyle='#ffedbf';c.fillText('N',469,-165)
  return map
}

export function campusMap(g:Game,mini:HTMLCanvasElement){
  const backdrop=base()
  const guide=new Navigation()
  const centre={x:left+width/2,z:top+height/2}
  let zoom=1,origin={x:left,z:top},preview:Point[]=[]
  let pins:Pin[]=[]
  const pointer=(x:number,z:number)=>({x:origin.x+x*width/zoom,z:origin.z+z*height/zoom})
  function limit(){
    origin.x=clamp(origin.x,left,left+width-width/zoom)
    origin.z=clamp(origin.z,top,top+height-height/zoom)
  }
  function paint(canvas:HTMLCanvasElement,active?:Point){
    const c=canvas.getContext('2d')!,small=canvas===mini
    const {line:trail,destination}=guide
    const factor=small?2.3:canvas.width/width*zoom
    c.setTransform(factor,0,0,factor,small?canvas.width/2-g.x*factor:-origin.x*factor,
      small?canvas.height/2-g.z*factor:-origin.z*factor)
    c.fillStyle='#1a3735';c.fillRect(left-140,top-140,width+280,height+280)
    c.drawImage(backdrop,left,top,width,height)
    if(g.tour?.automatic)path(c,excursion.map(p=>[p.x,p.z]),3,'#ffe058')
    else if(g.checkpoint>=0)path(c,[[g.x,g.z],...race.slice(g.checkpoint).map(p=>[p.x,p.z])],4,'#ffe058')
    else if(!small&&preview.length>1)path(c,preview.map(p=>[p.x,p.z]),4/zoom,'#ffda4d')
    else if(trail.length>1&&!g.room)path(c,trail.map(p=>[p.x,p.z]),small?2:4/zoom,'#ffda4d')
    const size=small?1:1/zoom
    c.textAlign='center';c.textBaseline='middle'
    if(g.journal.bookmark){
      const p=g.journal.bookmark
      c.save();c.translate(p.x,p.z);c.rotate(Math.PI/4)
      const r=small?3.3:7*size
      c.fillStyle='#fa9554';c.fillRect(-r,-r,2*r,2*r)
      c.strokeStyle='#31251f';c.lineWidth=1.7*size;c.strokeRect(-r,-r,2*r,2*r);c.restore()
    }
    for(const b of g.bikes)circle(c,b,small?1.8:4*size,'#40efe4','#126f6b')
    if(small){
      for(const p of places){
        const selected=p===destination,visited=g.journal.visited.includes(p.id)
        circle(c,p,selected?5:2.7,selected?'#ffd55c':visited?'#9de7c5':'#ffefca','#2c4038')
      }
    }else{
      const {items,font,radius}=callouts(origin,zoom,width,height,canvas.clientWidth,g,active)
      pins=items
      c.save();c.setTransform(2,0,0,2,0,0)
      for(const p of items){
        const a=p.anchor
        if(dist(a,p)<1)continue
        const line=[[p.x,p.z],[a.x,a.z]]
        path(c,line,5,'#102e29');path(c,line,2,'#ffe8ab')
        circle(c,a,3,'#ffeaac','#102e29')
      }
      for(const p of items){
        const selected=active===p.place,visited=g.journal.visited.includes(p.place.id)
        if(selected)circle(c,p,radius+4,'#ffce4a88')
        circle(c,p,radius,selected?'#ffd55c':visited?'#9de7c5':'#ffefca','#163832')
        c.font='bold '+radius*1.13+'px sans-serif'
        c.fillStyle='#173633';c.fillText(String(places.indexOf(p.place)+1),p.x,p.z+1)
        if(p.label){
          const {x,z,w,d}=p.label
          c.beginPath();c.roundRect(x-w/2,z-d/2,w,d,5)
          c.fillStyle='#0a2621de';c.fill()
          c.font='bold '+font+'px sans-serif'
          c.fillStyle=selected?'#ffd55c':'#fff3d6';c.fillText(p.place.name,x,z+1)
        }
      }
      c.restore()
    }
    if(g.target&&small)circle(c,g.target,4,'#ffdb52','#785621')
    if(active&&!places.some(p=>p===active))circle(c,active,8*size,'#ffdb52','#785621')
    c.save()
    c.translate(g.x,g.z);c.rotate(g.yaw)
    const scale=small?.75:size*clamp(width/canvas.clientWidth,1,2)
    c.scale(scale,scale)
    path(c,[[0,-11],[8,10],[0,6],[-8,10],[0,-11]],3,'#0a3538')
    c.fillStyle='#fff';c.fill();c.restore()
    if(small&&destination){
      const next=trail.find(p=>dist(g,p)>63)??destination
      const u=next.x-g.x,v=next.z-g.z,r=Math.hypot(u,v)
      if(r>63)circle(c,{x:g.x+u*67/r,z:g.z+v*67/r},5,'#ffd447','#603e21')
    }
  }

  // Coordinates below are normalized to the canvas after GameDisplay's
  // optional landscape transform. Pinching keeps the terrain under the
  // fingers, and a drag must not also select a new stop on release.
  function attach(canvas:HTMLCanvasElement,select:(p:typeof places[number])=>void){
    zoom=1;origin={x:left,z:top}
    canvas.width=width*2;canvas.height=height*2
    let active:Point|undefined
    const frame=canvas.parentElement!
    const fingers=new Map<number,Point>()
    resetDragOnTurn(canvas,()=>fingers.clear())
    const redraw=()=>{
      canvas.setAttribute('aria-label','之江校区地图 · 缩放 '+Math.round(zoom*100)+'% · 点编号选择地点，可拖动和缩放')
      paint(canvas,active)
    }
    function setZoom(next:number,at:Point,center={x:.5,z:.5}){
      zoom=clamp(next,1,5)
      origin={x:at.x-center.x*width/zoom,z:at.z-center.z*height/zoom}
      limit();redraw()
    }
    function local(e:PointerEvent|WheelEvent){
      const p=viewport.point(e),b=viewport.box(canvas)
      return {x:(p.x-b.left)/b.width,z:(p.y-b.top)/b.height}
    }
    function midpoint(){
      const [a,b]=fingers.values()
      return b?{x:(a.x+b.x)/2,z:(a.z+b.z)/2}:a
    }
    function gap(){
      if(fingers.size<2)return 1
      const [a,b]=fingers.values()
      return Math.max(.01,Math.hypot((b.x-a.x)*width/height,b.z-a.z))
    }
    let dragging=false,start={x:0,z:0}
    canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0||fingers.size>=2)return
      e.preventDefault()
      start=local(e);dragging=!!fingers.size
      fingers.set(e.pointerId,start);canvas.setPointerCapture(e.pointerId)
    })
    canvas.addEventListener('pointermove',e=>{
      if(!fingers.has(e.pointerId))return
      const p=local(e)
      if(dist(start,p)>.014)dragging=true
      if(!dragging)return
      const mid=midpoint(),here=pointer(mid.x,mid.z),before=gap()
      fingers.set(e.pointerId,p)
      setZoom(zoom*gap()/before,here,midpoint())
    })
    canvas.addEventListener('pointerup',e=>{
      if(!fingers.delete(e.pointerId)||dragging)return
      const p=local(e),pos=pointer(p.x,p.z)
      const selected=hit(pins,{x:p.x*width,z:p.z*height})
      if(selected){select(selected);return}
      const nearby=[...places].sort((a,b)=>dist(pos,a)-dist(pos,b))[0]
      if(dist(nearby,pos)*zoom<34)select(nearby)
    })
    for(const key of ['pointercancel','lostpointercapture'] as const)
      canvas.addEventListener(key,e=>{fingers.delete(e.pointerId)})
    canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      const p=local(e)
      setZoom(zoom*(e.deltaY<0?1.22:.82),pointer(p.x,p.z),p)
    },{passive:false})
    for(const b of frame.querySelectorAll<HTMLButtonElement>('[data-zoom]')){
      b.onclick=()=>{
        const action=b.dataset.zoom
        if(action==='reset')setZoom(1,centre)
        else setZoom(action==='in'?zoom*1.65:zoom/1.65,zoom===1&&active?active:pointer(.5,.5))
      }
    }
    return (p:Point)=>{
      active=p
      preview=g.room||g.tour||g.checkpoint>=0?[]:route({x:g.x,z:g.z},p,g.onBike)
      if(zoom>1)setZoom(zoom,p)
      else redraw()
      return preview
    }
  }
  return {
    update(){
      const target=g.tour||g.room||g.checkpoint>=0?undefined:g.target??g.station
      guide.update(g,target,g.onBike)
      paint(mini)
    },
    attach,guide
  }
}
