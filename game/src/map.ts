import {roadProfile} from './gradient'
import {radiusOf} from './motion'
import {drawInterior} from './indoorMap'
import {streetRows} from './xixi'
import {gatePlaces} from './directory'
import {rowsOfTea} from './tea'
import {courtOutline,tennis} from './sportSites'
import {estimatedPlots} from './gardenLayout'
import {type Game} from './game'
import {type V2,type Point,PI,TAU,dist,abs,max,min,vec,clamp,cos,sin} from './math'
import {PINS,PLACES,SEALS,SPORTS,LIMIT} from './places'
import {JOBS,trackAt} from './content'
import {enclosure,wallLines,openings} from './perimeter'
import {buildings,roads,plazas,water,greenIslands} from './campus'
import {landscapeY,pathsOnHill} from './relief'
import {villageEdges} from './residence'
import {sites,sculptures,bankShapes} from './survey'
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
  c.strokeStyle='#b47753';c.lineWidth=10;c.beginPath()
  c.moveTo(150,-219);c.arc(238,-178,41,-PI/2,PI/2);c.arc(150,-178,41,PI/2,PI*1.5);c.closePath();c.stroke()
  c.strokeStyle='#7ca198';c.lineWidth=1.23;c.strokeRect(140,-211.6,108,66);c.beginPath();c.arc(194,-178,9.15,0,TAU);c.stroke()
  for(const p of streetRows){line(c,p,true);c.fillStyle='#49636e';c.fill()}
  for(const b of buildings){
    line(c,b.p,true);c.fillStyle=b.campus?'#556d73':'#2a414e';c.fill()
    c.strokeStyle=b.campus?'#768d8d':'#435763';c.lineWidth=1.1;c.stroke()
    c.save();c.translate(0,-2.2)
    line(c,b.p,true);c.fillStyle=b.campus?'#748588':'#3e555d';c.fill()
    if(b.courtyard){
      line(c,b.courtyard as Point[],true);c.fillStyle='#2b4d40';c.fill();c.strokeStyle='#4e6264';c.stroke()
    }
    c.restore()
  }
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
  private previewTarget:typeof this.select=null
  profile(){
    const s=this.select,g=this.game
    if(!s||g.active||g.parcels)return null
    if(s!==this.previewTarget){
      const point=s.type==='place'?PLACES[s.index]:s.at
      const end=g.world.clearSpot(point.x,point.z,1.35)
      this.preview=g.nav.path(g.p,end,radiusOf(g.p)<.701)
      if(!this.preview.length||dist(this.preview[this.preview.length-1],end)>4)this.preview=[]
      this.previewTarget=s
    }
    return this.preview.length?roadProfile(this.preview):null
  }
  full=false
  constructor(private game:Game,private mini:HTMLCanvasElement,private big:HTMLCanvasElement){
    const fingers=new Map<number,V2>()
    let drag=0,lastGap=0
    big.addEventListener('pointerdown',e=>{
      e.preventDefault();big.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,z:e.clientY});drag=0;lastGap=0
    })
    big.addEventListener('pointermove',e=>{
      const v=fingers.get(e.pointerId);if(!v)return
      const dx=e.clientX-v.x,dz=e.clientY-v.z
      v.x=e.clientX;v.z=e.clientY;drag+=abs(dx)+abs(dz)
      if(fingers.size===2){
        const [a,b]=Array.from(fingers.values()),gap=dist(a,b)
        if(lastGap>0)this.changeZoom(gap/lastGap)
        lastGap=gap;drag=100
        return
      }
      this.center.x=clamp(this.center.x-dx/this.size,LIMIT.left,LIMIT.right)
      this.center.z=clamp(this.center.z-dz/this.size,LIMIT.back,LIMIT.front)
      this.render()
    })
    big.addEventListener('pointerup',e=>{
      if(!fingers.has(e.pointerId))return
      fingers.delete(e.pointerId)
      if(drag<8&&fingers.size===0){
        const rect=big.getBoundingClientRect()
        const u=(e.clientX-rect.x-rect.width/2)/this.size+this.center.x
        const v=(e.clientY-rect.y-this.centerY)/this.size+this.center.z
        this.pick({x:u,z:v})
      }
    })
    big.addEventListener('pointercancel',e=>fingers.delete(e.pointerId))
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
  changeZoom(f:number){this.zoom=clamp(this.zoom*f,.78,11.5);this.render()}
  focus(v:V2,z?:number){this.center={x:v.x,z:v.z};if(z)this.zoom=z;this.render()}
  home(){this.focus({x:242,z:-449},1)}
  small(time:number,yaw:number){
    if(time-this.lastMini<.052)return
    this.lastMini=time
    const c=this.mini.getContext('2d')!,w=this.mini.width
    const game=this.game,p=game.p
    c.setTransform(w/190,0,0,w/190,0,0)
    if(drawInterior(c,game,yaw,time))return
    const zoom=(p.gliding?.48:game.currentSpeed>12?.716:1.07)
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
    if(!this.select){this.previewTarget=null;this.preview=[]}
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
    const len=k>.9?50:100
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
    const preview=!small&&this.select&&!game.active&&!game.parcels&&this.preview.length>1
    const route=preview?this.preview:game.route
    if(route.length>1){
      line(c,[pt(p),...route.slice(1).map(pt)]);c.strokeStyle='#263946';c.lineWidth=small?6:7;c.lineJoin='round';c.stroke()
      if(preview)c.setLineDash([6.6,3.45])
      c.strokeStyle='#ffdb55';c.lineWidth=small?3:3.1;c.stroke()
      c.setLineDash([])
    }
    for(let i=0;i<SEALS.length;i++){
      const v=vec(SEALS[i])
      if(near(v)&&!game.journal.seals.includes(i)&&(small||k>1.26))marker(c,...pt(v),small?2.76:3.2,'#ffba3b',ink,1.16)
    }
    if(!small&&k>1.1||small)for(const v of game.crowd.parked){
      if(v!==p.ride&&near(v))marker(c,...pt(v),small?2.01:3.62,'#e0f1f7',ink,1)
    }
    if(!small||game.active?.job.id==='cats')for(const v of game.crowd.pets){
      if(near(v)&&(k>1.3||small||game.active?.job.id==='cats'))marker(c,...pt(v),3,'#ffa4d1')
    }
    for(const [i,j] of JOBS.entries()){
      if(!near(j)||small&&game.active)continue
      const [x,y]=pt(j)
      const r=small?6.36:clamp(k*20,7,11.83)
      c.save();c.translate(x,y);c.rotate(yaw)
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
    for(const t of game.crowd.police){
      const [x,z]=pt(t)
      marker(c,x,z,6.2,'#fa5651','#ffddd2',1.7)
    }
    if(target){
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
