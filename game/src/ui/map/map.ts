import {viewport} from '../../client/viewport'
import {MapGesture} from './gesture'
import {HOSPITAL,serviceBlock,inpatientBlock} from '../../world/buildings/clinic'
import {atrium,flow,link} from '../../world/buildings/westLabs'
import {cartMarkers,coverage} from './patrolRadar'
import {roadProfile} from '../../navigation/gradient'
import {remaining} from '../../navigation/directions'
import {radiusOf} from '../../simulation/motion'
import {drawInterior} from './indoorMap'
import {streetRows} from '../../world/streets/xixi'
import {gatePlaces} from '../../navigation/directory'
import {rowsOfTea} from '../../world/scenery/tea'
import {courtOutline,tennis} from '../../world/sports/sportSites'
import {estimatedPlots} from '../../world/scenery/gardenLayout'
import {type Game} from '../../game'
import {type V2,type Point,PI,TAU,dist,abs,max,min,vec,clamp,cos,sin} from '../../math'
import {PINS,PLACES,SEALS,SPORTS,LIMIT} from '../../world/places'
import {standBox,banks} from '../../world/sports/stadium'
import {storeOutline} from '../../world/sports/fieldBoundary'
import {stadium,halfStraight,rim,curb,turf,pitch,jumpMats,sprint} from '../../world/sports/athletics'
import {JOBS,trackAt} from '../../content'
import {enclosure,wallLines,openings} from '../../world/streets/perimeter'
import {buildings,roads,plazas,water,greenIslands} from '../../world/campus'
import {landscapeY,pathsOnHill} from '../../world/relief'
import {villageEdges} from '../../world/buildings/residence'
import {sites,sculptures,bankShapes} from '../../world/survey'
type Ctx=CanvasRenderingContext2D
const bg='#162932',ink='#0d1f29',paper='#d8e7e9',lime='#52e1c2'
const places=[...gatePlaces,...PLACES.map((_,i)=>i).filter(i=>!gatePlaces.includes(i))]
const scale=2.08,X=-530,Z=-1140,width=1490,height=1340
function line(c:Ctx,p:Point[],closed=false){
  c.beginPath()
  for(const [x,z] of p)c.lineTo(x,z)
  if(closed)c.closePath()
}
function marker(c:Ctx,x:number,y:number,r:number,color:string,stroke=ink,lw=2){
  c.beginPath();c.arc(x,y,r,0,TAU)
  c.fillStyle=color;c.fill()
  if(lw){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke()}
}
function mapLayer(){
  const canvas=document.createElement('canvas')
  canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale)
  const c=canvas.getContext('2d')!
  c.scale(scale,scale);c.translate(-X,-Z)
  c.fillStyle=bg;c.fillRect(X,Z,width,height)
  // Trace contours from the same relief that the player walks on.
  const levels=Array.from({length:16},()=>new Path2D())
  const cut=(a:number[],b:number[],q:number)=>[a[0]+(q-a[2])*(b[0]-a[0])/(b[2]-a[2]),a[1]+(q-a[2])*(b[1]-a[1])/(b[2]-a[2])] as Point
  function edge(a:number[],b:number[],d:number[]){
    const v=[a,b,d].sort((l,r)=>l[2]-r[2])
    for(let h=max(1,Math.ceil(v[0][2]/10));h<=min(15,v[2][2]/10);h++){
      const q=h*10
      if(q===v[0][2])continue
      levels[h].moveTo(...cut(v[0],v[2],q))
      levels[h].lineTo(...(q<=v[1][2]?cut(v[0],v[1],q):cut(v[1],v[2],q)))
    }
  }
  const node=(x:number,z:number)=>[x,z,landscapeY(x,z)]
  for(let x=X;x<X+width;x+=10)for(let z=Z;z<-558;z+=10){
    const a=node(x,z),b=node(x+10,z),d=node(x+10,z+10),e=node(x,z+10)
    if((a[2]+b[2]+d[2]+e[2])<6)continue
    c.fillStyle=`rgba(43,103,80,${.12+a[2]*.0028})`
    c.fillRect(x,z,10.02,10.02)
    edge(a,b,d);edge(a,d,e)
  }
  for(let i=1;i<levels.length;i++){
    c.strokeStyle=i%5?'#55837470':'#69998499'
    c.lineWidth=i%5?.9:1.61
    c.stroke(levels[i])
  }
  c.strokeStyle='#213943';c.lineWidth=.8
  for(let i=-1150;i<1100;i+=50){
    c.beginPath();c.moveTo(i,-1150);c.lineTo(i,290);c.moveTo(-640,i);c.lineTo(1200,i);c.stroke()
  }
  c.strokeStyle='#518359';c.lineWidth=1.426
  for(const p of rowsOfTea()){line(c,p);c.stroke()}
  line(c,enclosure,true);c.fillStyle='#294842';c.fill()
  c.strokeStyle='#578078';c.lineWidth=1.42;c.stroke()
  c.fillStyle='#417458'
  for(const p of greenIslands){line(c,p,true);c.fill()}
  c.fillStyle='#526568'
  for(const p of plazas){line(c,p,true);c.fill()}
  c.fillStyle='#1c617b'
  for(const p of water){line(c,p,true);c.fill()}
  for(const p of bankShapes){line(c,p,true);c.fill()}
  c.lineCap='round';c.lineJoin='round'
  for(const r of roads){
    if(r.kind==='lawn')continue
    line(c,r.p);c.lineWidth=r.w+(r.w>=6?2.6:.8)
    c.strokeStyle=pathsOnHill.has(r.id)||r.id===587415790?'#c3ba90':r.w>=7?'#82999c':r.w>4?'#617c7d':r.p[0][1]<-703?'#7c9488':'#48625f';c.stroke()
  }
  for(const p of SPORTS){line(c,p,true);c.fillStyle='#386c60';c.fill()}
  line(c,sites.adjacentTrack.p,true);c.fillStyle='#855d50';c.fill()
  line(c,sites.adjacentField.p,true);c.fillStyle='#385848';c.fill()
  for(const court of tennis){
    line(c,courtOutline(court),true);c.fillStyle='#4c7880';c.fill()
    c.strokeStyle='#94b5b2';c.lineWidth=.85;c.stroke()
  }
  c.save()
  c.translate(stadium.x,stadium.z);c.rotate(stadium.rotation)
  c.fillStyle='#ab6556';c.beginPath()
  c.arc(halfStraight,0,rim,-PI/2,PI/2);c.arc(-halfStraight,0,rim,PI/2,PI*1.5)
  c.closePath();c.fill()
  c.fillRect(sprint.runOut,-rim,sprint.back-sprint.runOut,rim-curb)
  c.fillStyle='#548363';c.fillRect(-turf.u,-turf.v,2*turf.u,2*turf.v)
  c.lineWidth=.85;c.strokeStyle='#a7c1ab';c.strokeRect(-pitch.half,-pitch.wide,2*pitch.half,2*pitch.wide)
  c.beginPath();c.arc(0,0,9.15,0,TAU);c.moveTo(0,-pitch.wide);c.lineTo(0,pitch.wide);c.stroke()
  c.fillStyle='#5e85ab'
  for(const m of jumpMats)c.fillRect(m.u-m.w/2,m.v-m.d/2,m.w,m.d)
  c.restore()
  for(const p of [standBox(-20.632,20.632,49.464,74.33),...banks.map(b=>standBox(b.start,b.end,48.531,54.828)),storeOutline(-8.214,10.334,-4.23,4.805)]){
    line(c,p,true);c.fillStyle='#acb9b3';c.fill()
    c.strokeStyle='#718789';c.lineWidth=.94;c.stroke()
  }
  for(const p of streetRows){line(c,p,true);c.fillStyle='#49636e';c.fill()}
  for(const b of buildings){
    line(c,b.p,true);c.fillStyle=b.campus?'#556d73':'#2a414e';c.fill()
    c.strokeStyle=b.campus?'#768d8d':'#435763';c.lineWidth=1.1;c.stroke()
    c.save();c.translate(0,-2.2)
    line(c,b.p,true);c.fillStyle=b.campus?'#748588':'#3e555d';c.fill()
    if(b.id===HOSPITAL){
      line(c,serviceBlock.p,true);c.fillStyle='#5a7378';c.fill()
      line(c,inpatientBlock.p,true);c.fillStyle='#789397';c.fill()
    }
    if(b.id===flow.id||b.courtyard){
      line(c,b.id===flow.id?atrium:b.courtyard as Point[],true);c.fillStyle='#2b4d40';c.fill();c.strokeStyle='#4e6264';c.stroke()
    }
    c.restore()
  }
  line(c,link,true);c.fillStyle='#789da2';c.fill()
  c.fillStyle='#adb1a7';line(c,sites.gate.p,true);c.fill()
  c.lineCap='butt'
  c.beginPath()
  for(const [a,b] of [...wallLines,...villageEdges]){c.moveTo(...a);c.lineTo(...b)}
  c.strokeStyle='#1b2d32';c.lineWidth=3.5;c.stroke()
  c.strokeStyle='#b0b6a5';c.lineWidth=1.29;c.stroke()
  for(const {a,b} of openings){
    line(c,[a,b]);c.strokeStyle='#68dac2';c.lineWidth=2.3;c.stroke()
    for(const [x,z] of [a,b])marker(c,x,z,1.415,'#ffe4ab',ink,.75)
  }
  for(const key of sculptures){
    const t=sites[key]
    if(t.p.length){line(c,t.p,true);c.fillStyle='#d8c49c';c.fill()}
    else marker(c,t.x,t.z,1.99,'#e2c797',ink,.71)
  }
  return canvas
}
const labelOffset:Record<number,Point>={0:[0,13],4:[0,-11],8:[0,0],15:[0,18],14:[0,-16],18:[0,-17],20:[0,-9],21:[0,-9],11:[-21,7],19:[0,-9]}
function label(c:Ctx,title:string,x:number,y:number,color=paper,size=13){
  c.lineJoin='round';c.lineWidth=3.8
  c.textAlign='center';c.textBaseline='middle';c.font=`650 ${size}px "Microsoft YaHei",sans-serif`
  c.strokeStyle='#10242cf5';c.strokeText(title,x,y);c.fillStyle=color;c.fillText(title,x,y)
}
export class Cartography{
  private layer=mapLayer()
  public zoom=1
  public center:V2= {x:191,z:-449}
  public select:{type:'place'|'job'|'pin'|'photo',index:number,at:V2,label:string}|null=null
  private size=1
  private width=1
  private height=1
  private lastMini=0
  private centerY=0
  private labels:{i:number,x:number,z:number,w:number}[]=[]
  private preview:V2[]=[]
  // Reuse the baked campus drawing without moving the big map, opening a
  // second map instance or requiring a network tile for a roadside preview.
  inset(canvas:HTMLCanvasElement,path:V2[]){
    if(!path.length)return
    const a=path[0],b=path[path.length-1],w=canvas.width,h=canvas.height
    let x1=a.x,x2=a.x,z1=a.z,z2=a.z
    for(const p of path){
      x1=min(x1,p.x);x2=max(x2,p.x);z1=min(z1,p.z);z2=max(z2,p.z)
    }
    const k=min(5.8,(w-104)/max(1,x2-x1),(h-94)/max(1,z2-z1))
    const pt=(v:V2):Point=>[w/2+(v.x-(x1+x2)*.5)*k,h/2+(v.z-(z1+z2)*.5)*k]
    const g=canvas.getContext('2d')!
    g.fillStyle=bg;g.fillRect(0,0,w,h)
    g.drawImage(this.layer,...pt({x:X,z:Z}),width*k,height*k)
    g.fillStyle='#07172645';g.fillRect(0,0,w,h)
    g.lineCap='round';g.lineJoin='round'
    line(g,path.map(pt));g.strokeStyle='#332807ac';g.lineWidth=12;g.stroke()
    g.strokeStyle='#ffe06b';g.lineWidth=6;g.stroke()
    for(const p of [a,b]){
      const [x,z]=pt(p)
      g.fillStyle='#102932';g.beginPath();g.arc(x,z,17,0,TAU);g.fill()
      g.fillStyle=p===a?lime:'#ffdc56';g.beginPath();g.arc(x,z,11,0,TAU);g.fill()
      if(p===b){g.fillStyle=ink;g.beginPath();g.arc(x,z,4,0,TAU);g.fill()}
    }
    g.save();g.translate(w-37,46);g.rotate(1.221)
    line(g,[[0,-21],[8,8],[0,4],[-8,8]],true);g.fillStyle=paper;g.fill();g.restore()
    label(g,'N',w-43,22,paper,18)
  }
  private previewWalk:V2[]=[]
  private previewTarget:typeof this.select=null
  get split(){
    const {game:g}=this
    if(!this.select&&g.changeAtGate&&g.route.length>1)return {road:remaining(g.p,g.route),foot:roadProfile(g.walkAfterGate).d}
    if(!this.previewWalk.length)return null
    return {road:roadProfile(this.preview).d,foot:roadProfile(this.previewWalk).d}
  }
  profile(){
    const s=this.select,g=this.game
    if(!s||g.active||g.parcels)return null
    if(s!==this.previewTarget){
      const point=s.type==='place'?PLACES[s.index]:s.at
      const end=g.world.clearSpot(point.x,point.z,1.35)
      const trip=g.nav.itinerary(g.p,end,radiusOf(g.p)<.701,!!g.p.ride)
      this.preview=trip.complete?trip.ride:[]
      this.previewWalk=trip.complete?trip.walk:[]
      this.previewTarget=s
    }
    return this.preview.length?roadProfile([...this.preview,...this.previewWalk.slice(1)]):null
  }
  private gesture=new MapGesture()
  private opened=false
  get full(){return this.opened}
  set full(open:boolean){
    this.gesture.clear()
    this.opened=open
  }
  constructor(private game:Game,private mini:HTMLCanvasElement,private big:HTMLCanvasElement){
    const {gesture}=this
    window.addEventListener('resize',()=>gesture.clear())
    window.addEventListener('blur',()=>gesture.clear())
    document.addEventListener('visibilitychange',()=>gesture.clear())
    big.addEventListener('pointerdown',e=>{
      if(!this.full||e.button!==0)return
      e.preventDefault();big.setPointerCapture(e.pointerId)
      gesture.start(e.pointerId,viewport.point(e))
    })
    big.addEventListener('pointermove',e=>{
      const change=gesture.move(e.pointerId,viewport.point(e))
      if(!change)return
      if(change.zoom!==undefined){this.changeZoom(change.zoom);return}
      this.center.x=clamp(this.center.x-change.dx/this.size,LIMIT.left,LIMIT.right)
      this.center.z=clamp(this.center.z-change.dy/this.size,LIMIT.back,LIMIT.front)
      this.render()
    })
    big.addEventListener('pointerup',e=>{
      const point=viewport.point(e)
      if(!gesture.end(e.pointerId,point))return
      const rect=viewport.box(big)
      const u=(point.x-rect.left-rect.width/2)/this.size+this.center.x
      const v=(point.y-rect.top-this.centerY)/this.size+this.center.z
      this.pick({x:u,z:v})
    })
    for(const event of ['pointercancel','lostpointercapture'] as const){
      big.addEventListener(event,e=>gesture.cancel(e.pointerId))
    }
    big.addEventListener('wheel',e=>{
      e.preventDefault();this.changeZoom(e.deltaY>0?.83:1.21)
    },{passive:false})
  }
  onSelect=()=>{}
  pick(v:V2){
    let best=28/this.size
    this.select={type:'pin',index:-1,label:'自定义标记',at:{x:clamp(v.x,LIMIT.left+4,LIMIT.right-4),z:clamp(v.z,LIMIT.back+4,LIMIT.front-4)}}
    const screenX=(v.x-this.center.x)*this.size+this.width*.5,screenY=(v.z-this.center.z)*this.size+this.centerY
    const label=this.labels.find(t=>abs(screenX-t.x)<t.w&&abs(screenY-t.z)<9)
    if(label){
      this.select={type:'place',index:label.i,label:PLACES[label.i].name,at:PINS[label.i]}
      this.render();this.onSelect();return
    }
    for(const j of places){
      const place=PINS[j],d=dist(place,v),n=PLACES[j].name
      if(d<best){this.select={type:'place',index:j,label:n,at:place};best=d}
    }
    for(const [i,j] of JOBS.entries()){
      const d=dist(j,v)
      if(d<best){this.select={type:'job',index:i,label:j.title,at:j};best=d}
    }
    this.render();this.onSelect()
  }
  // Fit all legs between the legend and the information card. The label
  // of the summit, the transfer and the player should all remain visible.
  fitTrip(){
    const {game:g,width:w,height:h,centerY}=this
    const route=this.select?this.preview:g.route
    if(route.length<2||!this.full)return
    const walk=this.select?this.previewWalk:g.walkAfterGate
    let x1=g.p.x,x2=x1,z1=g.p.z,z2=z1
    for(const q of [...route.slice(1),...walk,...(this.select?[this.select.at]:[])]){
      x1=min(x1,q.x);x2=max(x2,q.x);z1=min(z1,q.z);z2=max(z2,q.z)
    }
    const card=document.getElementById('map-box')!
    const sidebar=card.offsetLeft+card.offsetWidth<w*.46
    const bottom=sidebar?h-27:clamp(card.offsetTop-22,h*.49,h-9)
    const top=sidebar?51:min(bottom-80,w<541&&h>372?126:h<422?78:96)
    const left=sidebar?card.offsetLeft+card.offsetWidth+55:min(98,w*.21)
    const right=sidebar?w-100:w-left
    const k=min(max(100,right-left)/max(1,x2-x1),(bottom-top)/max(1,z2-z1))
    const base=this.size/this.zoom
    this.zoom=clamp(k/base,.42,5.15)
    this.center={x:(x1+x2)*.5+(w-right-left)*.5/(base*this.zoom),z:(z1+z2)*.5+(centerY-(top+bottom)*.5)/(base*this.zoom)}
    this.render()
  }
  changeZoom(f:number){this.zoom=clamp(this.zoom*f,.42,11.5);this.render()}
  focus(v:V2,z?:number){this.center={x:v.x,z:v.z};if(z)this.zoom=z;this.render()}
  home(){this.focus({x:242,z:-449},1)}
  small(time:number,yaw:number){
    if(time-this.lastMini<.052)return
    this.lastMini=time
    const c=this.mini.getContext('2d')!,w=this.mini.width
    const game=this.game,p=game.p
    c.setTransform(w/190,0,0,w/190,0,0)
    if(drawInterior(c,game,yaw,time))return
    const zoom=game.heatLevel&&!p.gliding?clamp(2.36-game.currentSpeed*.039,1.312,2.26):p.gliding?.48:game.currentSpeed>12?.716:1.07
    c.fillStyle=bg;c.fillRect(0,0,190,190)
    c.save();c.translate(95,95);c.rotate(-yaw)
    c.drawImage(this.layer,(X-p.x)*zoom,(Z-p.z)*zoom,width*zoom,height*zoom)
    this.points(c,v=>[(v.x-p.x)*zoom,(v.z-p.z)*zoom],true,yaw,zoom)
    c.restore()
    const north=-yaw+1.221
    label(c,'N',95+sin(north)*80,95-cos(north)*80,'#fafdff',11)
  }
  render(){
    if(!this.full)return
    const w=this.width=this.big.clientWidth,h=this.height=this.big.clientHeight
    if(!w||!h)return
    const ratio=min(window.devicePixelRatio||1,2)
    this.big.width=Math.round(w*ratio);this.big.height=Math.round(h*ratio)
    const c=this.big.getContext('2d')!
    c.setTransform(ratio,0,0,ratio,0,0)
    c.fillStyle=bg;c.fillRect(0,0,w,h)
    this.centerY=h/2-clamp((h-175)*.092,12,30)
    this.size=max(.154,min((w-21)/1422,(h-64)/1210))*this.zoom
    const k=this.size,pt=(v:V2):Point=>[(v.x-this.center.x)*k+w/2,(v.z-this.center.z)*k+this.centerY]
    c.drawImage(this.layer,...pt({x:X,z:Z}),width*k,height*k)
    for(const plot of estimatedPlots){
      const selected=this.select?.type==='place'&&PINS[this.select.index]===plot
      if(!selected&&k<1.06)continue
      const [x,y]=pt(plot)
      c.save();c.beginPath();c.arc(x,y,plot.range*k,0,TAU)
      c.fillStyle=selected?'#f4b95336':'#f4b95317';c.fill()
      c.strokeStyle=selected?'#ffd16a':'#ffd16ab5';c.lineWidth=selected?1.85:1.2;c.setLineDash([5,4]);c.stroke()
      c.restore()
    }
    if(!this.select){this.previewTarget=null;this.preview=[];this.previewWalk=[]}
    this.profile()
    this.points(c,pt,false,0,k)
    if(this.select){
      const [x,y]=pt(this.select.at)
      const estimate=this.select.type==='place'&&'plot' in PLACES[this.select.index]
      const r=estimate?8.4:15.5
      c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle='#ffcf4b';c.lineWidth=2.2;c.stroke()
      c.strokeStyle='#fff9b8';c.lineWidth=1;c.beginPath();c.arc(x,y,r+3.4,0,TAU);c.stroke()
      label(c,this.select.label,x,y-r-15,'#ffe5a1',14)
    }
    const len=k>1.21?50:k>.42?100:k>.22?200:500
    c.fillStyle=paper;c.fillRect(17,h-29,len*k,2);c.fillRect(17,h-34,2,7);c.fillRect(16+len*k,h-34,2,7)
    label(c,len+' m',18+len*k/2,h-44,paper,11)
    c.save();c.translate(w-42,h-42);c.rotate(1.221)
    c.fillStyle='#f3b752';line(c,[[0,-16],[6,4],[0,0],[-6,4]],true);c.fill();c.restore()
    label(c,'N',w-21,h-50,paper,11)
  }
  private points(c:Ctx,pt:(p:V2)=>Point,small:boolean,yaw:number,k:number){
    const game=this.game,p=game.p,target=game.target
    const near=(v:V2,r=170)=>!small||dist(p,v)<r
    if(!small){
      for(const [x,z,t] of [[-281,-212,'科创区'],[479,-326,'生 活 区'],[417,-957,'老 和 山'],[157,48,'玉 古 路']] as [number,number,string][]){
        if(k>.39)label(c,t,...pt({x,z}),'#a3c9c4',k>.78?16:12)
      }
      this.labels=[]
      const used:{x:number,z:number,w:number}[]=JOBS.flatMap(job=>{
        const [x,z]=pt(job)
        return k>1.1?[{x,z,w:13},{x,z:z-20,w:job.title.length*6+2}]:[{x,z,w:10}]
      })
      const picked=this.select
      if(picked){
        const [x,z]=pt(picked.at)
        used.push({x,z:z-29,w:7*picked.label.length+4},{x,z,w:18})
      }
      for(const j of places){
        if(k<1.05&&j>26&&![27,28,31,32,33,36,43,44,45,46].includes(j))continue
        if(k<.76&&[1,2,3,5,6,11,17,18,20,21,23,24,25].includes(j))continue
        if(k<.43&&!gatePlaces.includes(j)&&![4,9,27,28,44,45].includes(j))continue
        const v=PLACES[j],[offX,offY]=labelOffset[j]||[0,0],[x,z]=pt(PINS[j])
        const estimate='plot' in v,color=estimate?'#ffd283':game.journal.places.includes(j)?lime:'#caf0ed'
        marker(c,x,z,3.71,color,ink,1.4)
        if(picked?.type==='place'&&picked.index===j)continue
        const size=k<.7?11:13,w=v.name.length*size*.5+4
        const pos=[[x+offX,z+offY+14],[x,z-14],[x+w+4,z],[x-w-4,z]].find(([dx,dz])=>
          dx-w>2&&dx+w<this.width-2&&dz>9&&dz<this.height-10&&!used.some(v=>abs(dx-v.x)<v.w+w&&abs(dz-v.z)<16))
        if(!pos)continue
        const spot={i:j,x:pos[0],z:pos[1],w}
        used.push(spot);this.labels.push(spot)
        label(c,v.name,spot.x,spot.z,estimate?'#ffda90':'#e2efed',size)
      }
    }
    if(game.heatLevel)coverage(c,game,pt,k)
    const preview=!small&&this.select&&!game.active&&!game.parcels&&this.preview.length>1
    const route=preview?this.preview:game.route
    if(route.length>1){
      line(c,[pt(p),...route.slice(1).map(pt)]);c.strokeStyle='#263946';c.lineWidth=small?6:7;c.lineJoin='round';c.stroke()
      if(preview)c.setLineDash([6.6,3.45])
      c.strokeStyle='#ffdb55';c.lineWidth=small?3:3.1;c.stroke()
      c.setLineDash([])
    }
    if(!small){
      const walk=preview?this.previewWalk:game.changeAtGate?game.walkAfterGate:[]
      if(walk.length>1){
        line(c,walk.map(pt));c.strokeStyle=ink;c.lineWidth=6;c.stroke()
        c.setLineDash([2.4,3.3]);c.strokeStyle=lime;c.lineWidth=3.3;c.stroke();c.setLineDash([])
        const [x,z]=pt(walk[0])
        marker(c,x,z,6.6,lime,ink,2)
        label(c,'下车步行',x,z-18,'#93f9d5',12)
        marker(c,...pt(walk[walk.length-1]),5.3,lime,ink,2)
      }
    }
    if(!small||!game.heatLevel)for(let i=0;i<SEALS.length;i++){
      const v=vec(SEALS[i])
      if(near(v)&&!game.journal.seals.includes(i)&&(small||k>1.26))marker(c,...pt(v),small?2.76:3.2,'#ffba3b',ink,1.16)
    }
    if(!small&&k>1.1||small&&!game.heatLevel)for(const v of game.crowd.parked){
      if(v!==p.ride&&near(v))marker(c,...pt(v),small?2.01:3.62,'#e0f1f7',ink,1)
    }
    if(!small||game.active?.job.id==='cats')for(const v of game.crowd.pets){
      if(near(v)&&(k>1.3||small||game.active?.job.id==='cats'))marker(c,...pt(v),3,'#ffa4d1')
    }
    for(const j of JOBS){
      if(!near(j)||small&&(game.active||game.heatLevel))continue
      const [x,y]=pt(j)
      const r=small?6.36:clamp(k*20,6.2,11.83)
      c.save();c.translate(x,y);c.rotate(yaw)
      if(!small&&(preview||game.waypoint)&&k<.58)c.globalAlpha=.46
      marker(c,0,0,r,game.isLocked(j)?'#839195':j.color,'#0c2029',small?1.5:2)
      c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.font=`900 ${small?9:14}px "Microsoft YaHei",sans-serif`
      c.fillText(game.journal.jobs[j.id]?'✓':game.isLocked(j)?'✦':'!',0,.8)
      if(!small&&k>1.1)label(c,j.title,0,-20,j.color,12)
      c.restore()
    }
    if(game.active?.job.id==='race'){
      const at=trackAt(game.active.elapsed/48)
      marker(c,...pt(at),4,'#ff6236')
    }
    if(game.heatLevel)cartMarkers(c,game,pt)
    if(target&&!preview){
      let [x,y]=pt(target)
      if(small&&Math.hypot(x,y)>80){
        const f=80/Math.hypot(x,y);x*=f;y*=f
      }
      marker(c,x,y,7,'#ffcb39','#301e12')
      marker(c,x,y,3.3,'#fff4be',ink,.7)
    }
    c.save();c.translate(...pt(p));c.rotate(p.yaw)
    c.fillStyle=lime;c.strokeStyle=ink;c.lineWidth=2.3
    line(c,[[0,-11],[7.5,8],[0,4],[-7.5,8]],true);c.stroke();c.fill()
    c.restore()
  }
}
