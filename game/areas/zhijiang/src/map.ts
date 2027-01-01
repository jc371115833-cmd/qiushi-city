import {MapSurface} from '../../../ui/map/surface'
import {destination,ink,label,lime,marker,miniNorth,paper,player,routeLine,yellow} from '../../../ui/map/render'
import type {MapRow} from '../../../ui/map/directory'
import {staff} from './gazette'
import {grove} from './grove'
import {boundary,bounds,bridge,walls,terrain,clamp,clockTree,clockWalls,consoleDesk,dist,gallery,lanes,lawnBed,pitch,places,race,riverBank,riverside,roads,terrace,track,trees,walks,type Point,type Place} from './campus'
import type {Game} from './game'
import {Navigation} from './navigation'
import {callouts,hit,type Pin} from './callouts'
import type {plan} from './directory'
import {excursion} from './tour'
import {along,crossing,piers,promenade,shipping,spanLength} from './river-route'
import {berth,covered,gauge,pickSpan,slip,trialRoute,wharves} from './voyage'

const {left,top}=bounds,width=bounds.right-left,height=bounds.bottom-top,north=.665
const tau=2*Math.PI
const frame={x:left+width/2,z:top+height/2,width,height,north,
  limit:{left,right:550,back:top,front:crossing.south.z}}
type Trip=ReturnType<typeof plan>
type Project=(p:Point)=>[number,number]

function circle(c:CanvasRenderingContext2D,p:Point,r:number,fill:string,stroke?:string){
  c.beginPath();c.arc(p.x,p.z,r,0,tau);c.fillStyle=fill;c.fill()
  if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}
}
function path(c:CanvasRenderingContext2D,line:number[][],w:number,color:string){
  c.beginPath()
  for(const [x,z] of line)c.lineTo(x,z)
  c.lineWidth=w;c.strokeStyle=color;c.lineCap=c.lineJoin='round';c.stroke()
}
// The relief and the profile in the directory use the walkable game's
// terrain. Heights are relative to the river path, not survey elevations.
function relief(c:CanvasRenderingContext2D){
  c.save();c.clip()
  const step=3
  const levels=new Float32Array(Math.ceil(width/step)+1)
  c.fillStyle='#f3e9b926'
  for(let z=top;z<riverBank;z+=step){
    let previous=0
    for(let x=left,i=0;x<left+width;x+=step,++i){
      const y=terrain(x,z),band=Math.floor(y/4),above=levels[i]
      c.fillStyle=band%2?'#b8d7950c':'#385d5c17'
      c.fillRect(x,z,step,step)
      c.fillStyle='#efeab333'
      if(band!==Math.floor(above/4))c.fillRect(x,z,step,.6)
      if(band!==Math.floor(previous/4))c.fillRect(x,z,.6,step)
      previous=levels[i]=y
    }
  }
  c.restore()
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
  path(c,boundary,3,'#9fba92');c.fillStyle='#54735b';c.fill();relief(c)
  for(const tree of trees)circle(c,tree,5*tree.size,'#34594388')
  c.fillStyle='#2e8892';c.beginPath();c.ellipse(316,55,30,51,0,0,tau);c.fill()
  c.fillRect(left,riverBank,width,30)
  path(c,riverside,15,'#718585');path(c,riverside,1,'#e8cc85')
  for(const line of roads)path(c,line,8,'#b1b59c')
  for(const line of walks)path(c,line,3.3,'#e0d6af')
  circle(c,lawnBed,lawnBed.r,'#c6775d')
  circle(c,clockTree,2.46,'#345943bf')
  for(const t of grove){
    circle(c,t,t.spread/2,t.id==='camphor'?'#206641a6':'#bf6830bf')
    circle(c,t,1.56,'#573e2b')
  }
  for(const deck of [gallery,terrace]){
    const x=deck.x-deck.w/2,z=deck.z-deck.d/2
    c.fillStyle='#deb47b';c.fillRect(x,z,deck.w,deck.d)
    c.strokeStyle='#865f39';c.lineWidth=1.2;c.strokeRect(x,z,deck.w,deck.d)
  }
  for(let i=-3;i<=3;i++)path(c,[[gallery.x+i*4,gallery.z-2],[gallery.x+i*4,gallery.z+2]],.75,'#37605a')
  for(const s of staff){
    c.fillStyle='#a4442b';c.fillRect(s.x-s.w/2,s.z-s.d/2,s.w,s.d)
  }
  circle(c,consoleDesk,1.8,'#284847')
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
  for(const b of [...walls,...clockWalls]){
    c.fillStyle='room' in b&&b.room?'#eaa179':'#9e5e44'
    c.strokeStyle='#f8cb9c';c.lineWidth=1.4
    c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
    c.strokeRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
  }
  c.font='bold 16px sans-serif';c.fillStyle='#bfe8e0';c.fillText('钱  塘  江',-75,252)
  return map
}

const points=(path:Point[])=>path.map(p=>[p.x,p.z])
function drawRiver(c:CanvasRenderingContext2D,g:Game,k:number,planning=false){
  const {north,south}=crossing
  c.save()
  const wash=c.createLinearGradient(0,north.z,0,south.z)
  wash.addColorStop(0,'#347973');wash.addColorStop(.47,'#23617a');wash.addColorStop(1,'#337f82')
  c.fillStyle=wash;c.fillRect(-2600,north.z,5200,south.z-north.z)
  c.fillStyle='#324f44';c.fillRect(-2600,south.z,5200,420)
  for(const z of [north.z,south.z])path(c,[[-600,z],[800,z]],2,'#d7bf8b')
  const {start,end,z}=promenade
  path(c,[[start,z],[end,z]],2.8,'#72c8ae')
  if(planning){
    c.setLineDash([6/k,6/k])
    for(const z of shipping)path(c,[[-600,z],[800,z]],1.2/k,'#f8f3d247')
    c.setLineDash([])
    c.strokeStyle='#c3fbf932';c.lineWidth=.87/k
    c.beginPath()
    for(let i=0;i<72;i++){
      const x=5+i*73%642,z=north.z+12+(i*37)%208
      c.moveTo(x,z)
      for(let j=0;j<3;j++)c.quadraticCurveTo(x+3+6*j,z+2.5,x+6+6*j,z)
    }
    c.stroke()
  }
  const line=points([north,south])
  path(c,line,11,'#14302d');path(c,line,6,'#d5bf90')
  for(const p of piers)circle(c,p,3.8,'#14302d')
  c.fillStyle='#d2a278'
  for(const p of wharves)c.fillRect(p.x-p.w/2,p.z-p.d/2,p.w,p.d)
  const log=g.journal.voyage,choice=planning?g.plannedSpan:0
  const trial=planning&&(choice||!log)
  if(trial){
    c.setLineDash([6/k,5/k])
    path(c,points(trialRoute(choice)),2.3/k,'#ffdf83')
    c.setLineDash([])
  }else if(log){
    path(c,log.track,4.6/k,'#254545');path(c,log.track,2.4/k,'#ffdb6a')
  }
  c.textBaseline='middle'
  if(planning){
    const visited=covered(log)
    const radius=Math.min(10.5,spanLength*k*.44)/k
    c.textAlign='center';c.font='bold '+Math.min(11/k,spanLength*.48)+'px sans-serif'
    for(let i=1;i<=crossing.spans;i++){
      const p=along((i-.5)*spanLength),active=i===choice
      if(k<.74&&!active&&!visited.includes(i))continue
      if(active)circle(c,p,radius+3/k,'#fffce7')
      circle(c,p,radius,active?'#ffc552':visited.includes(i)?'#8be5c2':'#132f37')
      c.fillStyle=active||visited.includes(i)?'#173b3a':'#fff7db'
      if(k>=.74||active)c.fillText(String(i),p.x,p.z+.5/k)
    }
    if(k>=.9){
      c.fillStyle='#e8ffed';c.font='bold '+16/k+'px serif'
      c.fillText('钱  塘  江',181,345)
      c.font='bold '+12/k+'px sans-serif';c.fillStyle='#ffde82'
      c.fillText(choice?'试航 · 第 '+choice+' 孔':log?'最佳 · 第 '+log.span+' 孔':'试航示意',181,345+20/k)
      c.fillStyle='#c2e7db'
      c.font='bold '+11/k+'px sans-serif'
      c.fillText('已巡 '+visited.length+' / '+crossing.spans,181,345+38/k)
    }
  }
  c.textAlign='left'
  const pins=[slip,gauge,berth]
  pins.forEach((p,i)=>{
    circle(c,p,5/k,'#163b3e')
    circle(c,p,3.2/k,i===1?'#fd9265':'#fed785')
    if(k>.84){
      const y=p.z+(i===1?-12:0)/k
      c.fillStyle='#103638e0';c.beginPath()
      c.roundRect(p.x+7/k,y-9/k,34/k,18/k,4/k);c.fill()
      c.fillStyle='#ecffec';c.font='bold '+12/k+'px sans-serif'
      c.fillText(['北埠','水尺','南埠'][i],p.x+12/k,y+.7/k)
    }
  })
  c.restore()
}

function backdropAt(c:CanvasRenderingContext2D,pt:Project,scale:number,backdrop:HTMLCanvasElement,g:Game,planning=false,mini=false){
  const [x,y]=pt({x:left,z:top})
  c.drawImage(backdrop,x,y,width*scale,height*scale)
  if(mini&&g.z<riverBank-80)return
  const [u,v]=pt({x:0,z:0})
  c.save();c.translate(u,v);c.scale(scale,scale)
  drawRiver(c,g,scale,planning)
  c.restore()
}

function drawRoute(c:CanvasRenderingContext2D,pt:Project,g:Game,guide:Navigation,preview?:Trip,small=false){
  const ride=g.tour?.automatic?excursion:g.checkpoint>=0?[g,...race.slice(g.checkpoint)]:preview?.ride??guide.line
  routeLine(c,pt,ride[0]??g,ride,preview?.walk??[],small,!!preview)
  if(g.journal.bookmark){
    const [x,y]=pt(g.journal.bookmark)
    c.save();c.translate(x,y);c.rotate(Math.PI/4)
    const size=small?5:9
    c.fillStyle='#fa9554';c.strokeStyle=ink;c.lineWidth=1.5
    c.fillRect(-size/2,-size/2,size,size);c.strokeRect(-size/2,-size/2,size,size);c.restore()
  }
  for(const b of g.bikes)marker(c,...pt(b),small?2.4:4,paper,ink,1.15)
}

function radar(canvas:HTMLCanvasElement,g:Game,backdrop:HTMLCanvasElement,guide:Navigation){
  const c=canvas.getContext('2d')!,ratio=canvas.width/190,k=1.22
  const pt:Project=p=>[(p.x-g.x)*k,(p.z-g.z)*k]
  c.setTransform(ratio,0,0,ratio,0,0)
  c.fillStyle='#1a3735';c.fillRect(0,0,190,190)
  c.save();c.translate(95,95);c.rotate(-g.yaw)
  backdropAt(c,pt,k,backdrop,g,false,true);drawRoute(c,pt,g,guide,undefined,true)
  for(const p of places)if(dist(p,g)<82)marker(c,...pt(p),3,g.journal.visited.includes(p.id)?lime:'#ffefca',ink,1.35)
  const target=g.target??guide.destination
  if(target)destination(c,...pt(guide.line.find(p=>dist(g,p)>63)??target),true)
  c.restore()
  player(c,95,95,0)
  miniNorth(c,north-g.yaw)
}

// Pin positions are virtual pixels so the numbered tour keeps its original
// collision rules at every zoom and DPR. The terrain itself is never offset.
class MountainMap extends MapSurface<Place>{
  private pins:Pin[]=[]
  private scale=1
  visible=places
  plan?:(span:number)=>void
  selected?:MapRow
  preview?:Trip
  onPick?:(p:Point,place?:Place)=>void
  constructor(private canvas:HTMLCanvasElement,private g:Game,private guide:Navigation,private backdrop:HTMLCanvasElement){
    super(canvas,frame)
  }
  fitRoute(points:Point[]){this.fit(points)}
  river(){this.fit([{x:112,z:103},{x:480,z:485}])}
  pick(point:Point){
    if(this.plan){
      const span=pickSpan(point,this.size)
      if(span){this.plan(span);return}
    }
    const [x,y]=this.projection.project(point)
    const place=hit(this.pins,{x:x*this.scale,z:y*this.scale})
    this.onPick?.(point,place)
  }
  render(){
    const drawing=this.begin()
    if(!drawing)return
    const hint=this.plan?' · 点桥面选孔 · '+(this.g.plannedSpan?'第 '+this.g.plannedSpan+' 孔':'自动选孔'):''
    this.canvas.setAttribute('aria-label','之江导览 · '+Math.round(this.zoom*100)+'% · 拖动缩放或点选编号'+hint)
    const {c,k,pt,finish}=drawing,{g,guide}=this
    backdropAt(c,pt,k,this.backdrop,g,!!this.plan);drawRoute(c,pt,g,guide,this.preview)
    const active=this.selected?.section==='fleet'?undefined:places[this.selected?.index??-1]
    const scale=this.scale=clamp(width/this.width,1,2)
    const boxes=[...this.canvas.parentElement!.querySelectorAll<HTMLElement>('#legend,#map-tools,.map-note,.trail-actions')].map(el=>({
      x:(el.offsetLeft+el.offsetWidth/2)*scale,z:(el.offsetTop+el.offsetHeight/2)*scale,w:el.offsetWidth*scale,d:el.offsetHeight*scale,
    }))
    boxes.push({x:65*scale,z:(this.height-25)*scale,w:120*scale,d:42*scale},
      {x:(this.width-38)*scale,z:(this.height-38)*scale,w:58*scale,d:58*scale})
    const origin=this.projection.unproject({x:0,y:0})
    const {items,font,radius}=callouts(origin,k*scale,this.width*scale,this.height*scale,this.width,g,active,this.visible,boxes,this.zoom)
    this.pins=items
    c.save();c.scale(1/scale,1/scale)
    for(const p of items){
      const a=p.anchor
      if(dist(a,p)<1)continue
      const line=[[p.x,p.z],[a.x,a.z]]
      path(c,line,4,ink);path(c,line,1.6,paper)
      marker(c,a.x,a.z,3,paper)
    }
    for(const p of items){
      const selected=active===p.place,visited=g.journal.visited.includes(p.place.id)
      if(selected)marker(c,p.x,p.z,radius+4,'#ffce4a88',ink,0)
      marker(c,p.x,p.z,radius,selected?yellow:visited?lime:'#ffefca')
      c.textAlign='center';c.textBaseline='middle'
      c.font='bold '+radius*1.13+'px sans-serif'
      c.fillStyle=ink;c.fillText(String(places.indexOf(p.place)+1),p.x,p.z+1)
      if(p.label)label(c,p.place.name,p.label.x,p.label.z,selected?yellow:'#fff3d6',font)
    }
    c.restore()
    const goal=this.selected?.at??g.target??guide.destination
    if(goal)destination(c,...pt(goal))
    player(c,...pt(g),g.yaw)
    finish()
  }
}

export function campusMap(g:Game,mini:HTMLCanvasElement){
  const image=base(),guide=new Navigation()
  function preview(canvas:HTMLCanvasElement,p:Place){
    const c=canvas.getContext('2d')!
    c.save();c.drawImage(image,0,0,width,height);c.translate(-left,-top)
    for(const stop of places)circle(c,stop,6,g.journal.visited.includes(stop.id)?'#9de7c5':'#ffefca','#173633')
    circle(c,p,33,'#ffd54455','#ffda43')
    circle(c,p,15,'#ffda43','#143d38')
    c.restore()
  }
  function update(){
    const target=g.tour||g.room||g.checkpoint>=0?undefined:g.target??g.station
    guide.update(g,target,g.onBike)
    radar(mini,g,image,guide)
  }
  return {update,guide,preview,attach:(canvas:HTMLCanvasElement)=>new MountainMap(canvas,g,guide,image)}
}
