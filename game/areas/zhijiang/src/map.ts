import {staff} from './gazette'
import {boundary,bridge,walls,terrain,clock,consoleDesk,dist,gallery,lanes,pitch,places,race,riverBank,riverside,roads,terrace,track,trees,walks,type Point,type Place} from './campus'
import type {Game} from './game'
import {grove} from './grove'
import {route} from './route'
import {Navigation} from './navigation'
import {callouts,hit,type Pin} from './callouts'
import {excursion} from './tour'
import {MapSurface} from '../../../ui/map/surface'
import {along,crossing,piers,promenade,shipping,spanLength} from './river-route'
import {berth,covered,gauge,pickSpan,slip,trialRoute,wharves} from './voyage'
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
  for(const b of [...walls,clock]){
    c.fillStyle='room' in b&&b.room?'#eaa179':'#9e5e44'
    c.strokeStyle='#f8cb9c';c.lineWidth=1.4
    c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
    c.strokeRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
  }
  c.fillStyle='#13322f';c.fillRect(79,121,6,12)
  c.font='bold 16px sans-serif';c.fillStyle='#bfe8e0';c.fillText('钱  塘  江',-75,252)
  return map
}

function player(c:CanvasRenderingContext2D,g:Game,scale:number){
  c.save()
  c.translate(g.x,g.z);c.rotate(g.yaw)
  c.scale(scale,scale)
  path(c,[[0,-11],[8,10],[0,6],[-8,10],[0,-11]],3,'#0a3538')
  c.fillStyle='#70e1bf';c.fill();c.restore()
}
function bookmark(c:CanvasRenderingContext2D,g:Game,r:number){
  const p=g.journal.bookmark
  if(!p)return
  c.save();c.translate(p.x,p.z);c.rotate(Math.PI/4)
  c.fillStyle='#fa9554';c.fillRect(-r,-r,2*r,2*r)
  c.strokeStyle='#31251f';c.lineWidth=r*.24;c.strokeRect(-r,-r,2*r,2*r);c.restore()
}
const points=(path:Point[])=>path.map(p=>[p.x,p.z])
function itinerary(g:Game){
  if(g.tour?.automatic)return excursion
  if(g.checkpoint>=0)return [g,...race.slice(g.checkpoint)]
  return undefined
}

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

// Keep stations at their true coordinates. The screen-space numbers slide
// out of dense clusters, with short leaders back to the road or viewpoint.
class HillsideMap extends MapSurface<Place>{
  private active?:Point
  private station?:Place
  private visible=places
  private pins:Pin[]=[]
  plan?:(span:number)=>void
  private unit=1
  private trail:Point[]=[]
  constructor(private canvas:HTMLCanvasElement,private game:Game,private image:HTMLCanvasElement,private select:(p:Place)=>void){
    super(canvas,{x:left+width/2,z:top+height/2,width,height,north:.665,
      limit:{left,right:550,back:top,front:crossing.south.z}})
    resetDragOnTurn(canvas,()=>this.cancelGesture())
  }
  highlight(p:Point|undefined,place:Place|undefined,visible:Place[],focus=false){
    const g=this.game
    this.active=p;this.station=place;this.visible=visible
    this.trail=!p||g.room||g.tour||g.checkpoint>=0?[]:route({x:g.x,z:g.z},p,g.onBike)
    if(focus&&p)this.focus(p,Math.max(this.zoom,2.24))
    else if(this.zoom>1&&p)this.focus(p)
    else this.render()
    return this.trail
  }
  fitTrip(){
    const travel=itinerary(this.game)??this.trail
    if(travel.length)this.fit(travel)
    else this.home()
  }
  river(){
    this.fit([{x:112,z:103},{x:480,z:485}])
  }
  pick(p:Point){
    if(this.plan){
      const n=pickSpan(p,this.size)
      if(n){this.plan(n);return}
    }
    const [x,y]=this.projection.project(p)
    const selected=hit(this.pins,{x:x*this.unit,z:y*this.unit})
    if(selected){this.select(selected);return}
    const nearest=[...this.visible].sort((a,b)=>dist(p,a)-dist(p,b))[0]
    if(nearest&&dist(nearest,p)*this.size<18)this.select(nearest)
  }
  render(){
    const surface=this.begin()
    if(!surface)return
    const {c,k,pt,finish}=surface
    const g=this.game,[u,v]=pt({x:0,z:0})
    const span=g.plannedSpan
    const hint=this.plan?' · 点桥面选孔 · '+(span?'第 '+span+' 孔':'自动选孔'):''
    this.canvas.setAttribute('aria-label','之江校区地图 · 缩放 '+Math.round(this.zoom*100)+'% · 点编号选择地点，可拖动和缩放'+hint)
    c.save()
    c.fillStyle='#1a3735';c.fillRect(0,0,this.width,this.height)
    c.translate(u,v);c.scale(k,k)
    c.drawImage(this.image,left,top,width,height)
    drawRiver(c,g,k,!!this.plan)
    const trail=itinerary(g)??this.trail
    if(trail.length>1){
      path(c,points(trail),6/k,'#1b39339e')
      path(c,points(trail),3.4/k,'#ffda4d')
    }
    for(const b of g.bikes)circle(c,b,3.4/k,'#e0f1f7')
    bookmark(c,g,5.2/k)
    if(this.active&&this.active!==this.station)circle(c,this.active,6/k,'#ffdb52')
    player(c,g,.91/k)
    c.restore()
    const unit=this.unit=width/this.width
    const avoid=Array.from(this.canvas.parentElement!.querySelectorAll<HTMLElement>('#legend,#map-tools,.map-note,.trail-actions'),el=>({
      x:(el.offsetLeft+el.offsetWidth/2)*unit,z:(el.offsetTop+el.offsetHeight/2)*unit,w:el.offsetWidth*unit,d:el.offsetHeight*unit
    }))
    avoid.push({x:65*unit,z:(this.height-19)*unit,w:125*unit,d:37*unit},
      {x:(this.width-37)*unit,z:(this.height-36)*unit,w:62*unit,d:65*unit})
    const origin=this.projection.unproject({x:0,y:0})
    const {items,font,radius}=callouts(origin,k*unit,width,this.height*unit,this.width,g,this.station,this.visible,avoid,this.zoom)
    this.pins=items
    c.save();c.scale(1/unit,1/unit);c.textAlign='center';c.textBaseline='middle'
    for(const p of items){
      const a=p.anchor
      if(dist(a,p)<1)continue
      const line=[[p.x,p.z],[a.x,a.z]]
      path(c,line,5,'#102e29');path(c,line,2,'#ffe8ab')
      circle(c,a,3,'#ffeaac','#102e29')
    }
    for(const p of items){
      const selected=this.station===p.place,visited=this.game.journal.visited.includes(p.place.id)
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
    const c=mini.getContext('2d')!,factor=mini.width/155
    c.setTransform(factor,0,0,factor,mini.width/2-g.x*factor,mini.height/2-g.z*factor)
    c.fillStyle='#1a3735';c.fillRect(g.x-80,g.z-80,160,160)
    c.drawImage(image,left,top,width,height)
    if(g.z>riverBank-80)drawRiver(c,g,factor)
    const trail=itinerary(g)??guide.line
    if(trail.length>1&&!g.room)path(c,points(trail),2,'#ffda4d')
    bookmark(c,g,3.3)
    for(const b of g.bikes)circle(c,b,1.8,'#40efe4','#126f6b')
    for(const p of places){
      const selected=p===target,visited=g.journal.visited.includes(p.id)
      circle(c,p,selected?5:2.7,selected?'#ffd55c':visited?'#9de7c5':'#ffefca','#2c4038')
    }
    if(g.target)circle(c,g.target,4,'#ffdb52','#785621')
    player(c,g,.75)
    if(target){
      const next=trail.find(p=>dist(g,p)>63)??target
      const u=next.x-g.x,v=next.z-g.z,r=Math.hypot(u,v)
      if(r>63)circle(c,{x:g.x+u*67/r,z:g.z+v*67/r},5,'#ffd447','#603e21')
    }
  }
  return {update,guide,preview,attach:(canvas:HTMLCanvasElement,select:(p:Place)=>void)=>new HillsideMap(canvas,g,image,select)}
}
