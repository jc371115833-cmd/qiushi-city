import {eastApproach,southApproach,zigzag,rockWay} from './hollow'
import {chemistryDrive} from './hillHalls'
import {lawnBays} from './lawn'
import {qf,oldRow,metro} from './xixi'
import {northEntry} from './north'
import {addAvenueTraffic,addXixiTraffic,driveAvenue} from './yugu'
import type {Peer,Player,Traffic,Patrol,Ride,Dispatch} from './state'
import {groundY} from './relief'
import {Campus,roads} from './campus'
import {Navigator} from './navigation'
import {JOBS,MESS,idleLines,rides} from './content'
import type {RideKind} from './art/vehicles'
import {PLACES,CATS} from './places'
import {type V2,type Point,rng,PI,TAU,chain,sin,cos,hypot,heading,lerp,turn,wrap,move,clamp,abs,max,min,dist,vec,point,sample,xy,ease} from './math'
import {radiusOf,speedOf} from './motion'

const patrolPaths:Point[][]=[
  [[21,-22],[21,-71],[2,-77],[2,-117],[26,-117],[26,-243],[26,-365],[32,-379],[115,-379],[222,-379],[284,-379],[297,-377],[296,-312],[295,-263],[286,-240],[176,-239],[27,-245],[26,-118],[26,-115],[3,-114],[-5,-76],[-21,-70],[-21,-21]],
  [[-25,-127],[-25,-240],[-22,-336],[-22,-364],[-28,-382],[-20,-399],[-19,-475],[19,-475],[20,-397],[29,-391],[33,-379],[26,-364],[26,-240],[26,-117],[-25,-118]],
  [[26,-117],[160,-117],[282,-115],[308,-136],[391,-141],[452,-139],[456,-172],[462,-180],[457,-274],[452,-272],[390,-267],[316,-246],[286,-238],[173,-239],[26,-245]],
  [[-25,-118],[-126,-118],[-256,-118],[-255,-245],[-256,-378],[-180,-382],[-30,-382],[-22,-365],[-25,-245],[-25,-185]],
  [[25,-246],[98,-242],[216,-238],[287,-238],[319,-248],[394,-268],[459,-272],[460,-212],[461,-180],[470,-172],[468.263,-107],[467.752,-57],[468.73,-8.31],[468,-4],[468,40],[302,36],[75,37],[20,39],[21,0],[21,-70],[6,-80],[5,-115],[26,-117]],
  [[-345,-122],[-346,-224],[-355,-226],[-365,-234],[-368,-245],[-364,-257],[-354,-262],[-347,-264],[-350,-384],[-258,-384],[-254,-243],[-254,-118]]
]
const walkingPaths:Point[][]=[
  [[7,22],[7,10],[5,-9],[13,-24],[14,-54],[14,-77]],
  [[-9,20],[-11,12],[-10,-7],[-14,-26],[-14,-61]],
  [[2,-10],[2,-27],[1,-76],[-5,-97],[-5,-114]],
  [[21,-90],[24,-112],[35,-123],[86,-123]],
  [[-3,-128],[-3,-222],[-5,-240],[-12,-252],[-17.91,-259],[-19.08,-278],[-19.63,-297],[-7,-326]],
  [[20,-129],[20,-226],[21,-251],[21,-341]],
  [[-20,-131],[-19,-235],[-18,-265],[-17,-336]],
  [[3,-416],[3,-437],[11,-440],[15,-462],[12,-478],[4,-493]],
  [[49,-338],[6,-338],[-46,-338]],
  [[-18,-468],[-6,-467],[15,-473],[15,-497]],
  [[42,-378],[105,-378],[219,-378],[292,-378],[381,-383]],
  [[159,-122],[236,-122],[284,-124],[303,-131]],
  [[94,-148],[94,-185],[94,-224]],
  [[293,-335],[294,-284],[295,-247]],
  [[363,-227],[361,-249],[393,-263]],
  [[460,-219],[476,-246],[488,-246]],
  [[442,-52],[445,-112],[448,-137],[392,-135]],
  [[-265,-240],[-321,-238],[-342,-216],[-343,-139]],
  [[-343,-377],[-222,-377],[-111,-376]],
  [[-89,-238],[-90,-202],[-91,-156]],
  [[49,-130],[72,-130],[94,-145]],
  [[77,-579],[77,-535],[79,-491],[109,-485]],
  [[482,-383],[650,-387],[789,-399]],
  [[397,-276],[369,-263],[317,-252]],
  [[468,25],[444,26],[378,25],[319,24],[301,26],[301,10],[302,-21]],
  [[36,25],[115,25],[218,24],[293,24],[300,26],[301,8],[303,-48]],
  [[606,-290],[572,-289],[574,-291],[598,-293],[602,-299]],
  [[714,-400],[708,-411],[708,-403],[667,-399],[647,-400],[648,-409]],
  [[338,-269],[373,-262],[385,-260],[412,-270],[452,-271]],
  [qf.pt(68.79,4.17),qf.pt(46.21,3.34),qf.pt(24.79,3.54),qf.pt(6,3.81),qf.pt(-4.41,3.24)],
  [[851.82,-415.4],oldRow.pt(.29,1.93),oldRow.pt(15,1.93),[844.01,-375.63]],
  [[797.3,-393.66],[805.4,-393.52],northEntry.pos(-8.331,-7.22),northEntry.pos(-8.331,3.43),northEntry.pos(-7.63,10.92)],
  [[741.43,-408.8],[777.02,-411.157],[800.946,-413.03],[806.989,-412.61],northEntry.pos(8.196,-6.34),northEntry.pos(8.196,3.52)],
  [[883.16,-578.08],[900.32,-575.81],[917.22,-571.805],[929.89,-575.09],metro.pt(2.66,3.69)]
]
const cars:[RideKind,number,number,number,string?][]=[
  ['scooter',2.68,17.6,-.132],['bike',-6.2,10.8,.02],['board',-3.1,-15.2,.65],
  ['coupe',20.5,-35,-.1],['shuttle',-21,-46,0],['van',41,-107,0],['scooter',27,-106,-.58],
  ['bike',-29,-107,-.41],['scooter',32,-173,1.44,'#f4ba50'],['bike',-34,-171,1.4],
  ['van',-53,-235,PI/2],['coupe',-41,-237,-PI/2],['scooter',39,-335,-1.3],
  ['shuttle',35,-392,-1.57],['scooter',26,-448,1.4],['bike',-22,-456,0],
  ['coupe',-64,-486,1.5,'#259fc0'],['scooter',-15,-484,0],['bike',3,-413,.34],
  ['scooter',-59,-574,-1.6],['patrol',66,-489,-PI/2],
  ['board',127,-125,PI/2],['bike',141,-128,.78],['coupe',262,-123,PI/2,'#f0c33f'],
  ['scooter',294,-349,0],['shuttle',294,-276,PI],['board',302,-265,0],
  ['scooter',376,-228,1.27],['bike',340,-246,.3],['scooter',386,-168,0,'#b381d7'],
  ['van',459,-230,0],['bike',488,-237,.6],['scooter',481,-267,-PI/2],
  ['coupe',468,-88,0],['scooter',479,4,0],['bike',551,-392,0],
  ['bike',-396.521,-381.467,1.687],['scooter',-419.043,-382.482,-.309],
  ['coupe',-416.757,-392.767,3.122,'#c1c6ca'],['coupe',-413.967,-430.699,.027,'#23558d'],
  ['coupe',777,-391,PI/2,'#60cbc6'],['scooter',-375,-371,1.57],
  ['shuttle',-347,-184,0],['scooter',-268,-240,.3],['bike',-102,-126,0],
  ['van',-249,-330,0],['patrol',297,-10,0],['scooter',42,28,1.57],
  ['bike',85,-475,0],['coupe',-48,50,1.53,'#74929f'],['patrol',452,-352,0],
  ['scooter',846.21,-414.83,.074],['bike',798.29,-412.18,-1.27],
  ['scooter',881.27,-549.713,-1.174,'#d48957'],['bike',926.557,-574.678,1.051],
  ['coupe',595.74,-389.551,PI/2+.019,'#d8dad5'],['van',605.451,-389.777,PI/2+.018,'#dccbb5'],
  ['coupe',623.358,-390.013,PI/2+.02,'#344556'],['coupe',645.574,-390.453,PI/2+.025,'#e8e8dd'],
  ['coupe',665.273,-391.067,PI/2+.042,'#344c60'],['van',677.04,-391.561,PI/2+.043,'#bbc1c4'],
  ['coupe',697.244,-392.407,PI/2+.041,'#a53323'],['scooter',692.714,-356.676,3.217,'#d2cbcc']
]
for(const side of [-1,1]){
  const shades=['#deddd7','#434951','#1f2b33','#a7aba9','#e7eae8','#364552','#1e2227','#e4e3db']
  for(const [i,z] of lawnBays.entries()){
    if((side<0?[0,4,7,11]:[1,3,5,6,9,12]).includes(i))continue
    const x=side*29.058+.098*sin(i*4.35)
    cars.push([i===2&&side===1||i===10&&side===-1?'van':'coupe',x,z+.084*cos(i),side>0?.018:PI-.02,shades[(i*3+side+1)%shades.length]])
  }
}
function peer(x:number,z:number,seed:number,name:string,npc=false):Peer{
  return {x,z,seed,name,angle:0,clock:seed*.72,panic:0,moving:false,running:false,talk:0,route:[],leg:0,npc}
}
export class Crowd{
  peers:Peer[]=[]
  traffic:Traffic[]=[]
  parked:Ride[]=[]
  police:Patrol[]=[]
  pets=CATS.map(c=>({...c,angle:PI*.77,run:false,clock:0}))
  random=rng(284)
  constructor(public world:Campus,public nav:Navigator){
    const rand=this.random
    for(const j of JOBS)this.peers.push(peer(j.x,j.z,j.face,j.name,true))
    const track=Array.from({length:48},(_,i)=>{
      const a=i*TAU/48
      return xy(194+78*sin(a),-178.6+39*cos(a))
    })
    for(let i=0;i<6;i++){
      const j=8*i,n=peer(track[j].x,track[j].z,i+17,'跑步同学')
      n.route=track;n.leg=j+1;n.running=true;this.peers.push(n)
    }
    for(let k=0;k<walkingPaths.length;k++){
      const path=walkingPaths[k].map(vec)
      const route=path.concat(path.slice(1,-1).reverse())
      const count=k<4?4:k<10?6:4
      for(let i=0;i<count;i++){
        const t=(i+rand()*.78)/count*(route.length),j=Math.floor(t),a=route[j],b=route[(j+1)%route.length]
        const p=world.clearSpot(lerp(a.x,b.x,t-j)+rand()*1.6-.8,lerp(a.z,b.z,t-j)+rand()*1.6-.8)
        const seed=Math.floor(rand()*288)
        const n=peer(p.x,p.z,seed,idleLines[seed%idleLines.length][0])
        n.route=route;n.leg=(j+1)%route.length;n.angle=heading(a,b);n.running=rand()<.15
        this.peers.push(n)
      }
    }
    for(const [kind,x,z,yaw,paint] of cars){
      const p=world.clearSpot(x,z,kind==='bike'||kind==='scooter'||kind==='board'?.6:1.95)
      this.parked.push({kind,...p,yaw,paint})
    }
    for(let i=0;i<16;i++){
      const idx=i%patrolPaths.length,path=patrolPaths[idx].map(vec)
      if(i%3===0)path.reverse()
      const j=i===0?0:Math.floor(rand()*path.length),p=path[j],t=(j+1)%path.length
      const kind=sample(rand,['bike','bike','scooter','scooter','van','shuttle'] as const)
      this.traffic.push({...p,kind,yaw:heading(p,path[t]),route:path,leg:t,speed:2,pause:0,clock:rand()*4})
    }
    addAvenueTraffic(this.traffic)
    addXixiTraffic(this.traffic)
    const stroll=(name:string,seed:number,line:string,path:Point[],start:number)=>{
      const pts=path.map(vec),n=peer(pts[start].x,pts[start].z,seed,name)
      n.line=line;n.route=pts.concat(pts.slice(1,-1).reverse())
      n.leg=start+1;n.angle=heading(n,n.route[n.leg])
      this.peers.push(n)
    }
    stroll('拍倒影的同学',12,'拍教七要站在桥南边。风一停，水里就还有一座教七。',[...southApproach.slice(3,-1),...zigzag,...eastApproach.slice(1)],4)
    stroll('赶课的阿晴',58,'教七的课，老师还没点名，我先在楼梯上刷完了今日运动。',[[73.49,-578.93],[66,-577.13],[61.52,-580.62],[51.41,-583.54],[45,-592.5],[35.5,-601.4],[24.3,-602.2]],1)
    stroll('观鸟社员',75,'在坡上看小鸟看了半天。下坡才发现，我盯的是树上挂着的一只手套。',rockWay,5)
    stroll('化学系师姐',38,'教八门口等你好久了，实验报告交了吗？别看我，我也没交。',chemistryDrive,3)
    stroll('散步的学长',14,'这条路顺着图书馆后面走。哪头是教七？有外楼梯那头。',[[-77,-567],[-54,-566.61],[-36,-566.34],[-6,-566.47],[62,-566.7],[78,-566.92]],2)
    for(const [kind,x,z,yaw] of [
      ['bike',-112.63,-549.93,.23],['bike',-111.74,-549.81,.28],['bike',-111.06,-549.72,.33],
      ['scooter',-94.511,-553.09,-2.65],['bike',90.512,-573.871,1.272],['bike',90.153,-574.814,1.17],
      ['scooter',89.903,-587.734,1.205],['coupe',-82.851,-601.582,3.132]
    ] as const)if(!world.hit(x,z,kind==='coupe'?2:.72))this.parked.push({kind,x,z,yaw})
  }
  update(p:Player,dt:number,send:Dispatch,menu:boolean,buddy:number){
    const random=this.random,fast=speedOf(p),rr=radiusOf(p)
    for(let i=0;i<this.peers.length;i++){
      const n=this.peers[i]
      const d=dist(n,p)
      if(n.npc){
        if(d<12)n.angle=turn(n.angle,heading(n,p),5,dt)
        n.clock+=dt
        continue
      }
      n.talk=max(0,n.talk-dt);n.panic=max(0,n.panic-dt)
      if(n.talk>0){n.angle=turn(n.angle,heading(n,p),6,dt);n.moving=false;n.clock+=dt;continue}
      if(d<rr+2.7&&p.y-groundY(p.x,p.z)<2&&fast>6.7&&!menu&&n.panic<=0){
        n.panic=.72+random()*.55
        if(random()>.42)send({type:'bubble',x:n.x,y:2.16,z:n.z,text:sample(random,MESS)})
      }
      const target=n.route[n.leg]
      if(!target)continue
      let yaw=heading(n,target)
      if(n.panic>0)yaw=heading(p,n)+.29
      else if(d<1.2&&!menu)yaw=heading(p,n)
      else if(dist(n,target)<.94)n.leg=(n.leg+1)%n.route.length
      n.moving=true
      const v=n.panic>0?5.2:n.running?3.19:1.02+n.seed%6*.104
      n.clock+=dt*clamp(v/(v>2.3?3.5:1.31),.7,1.45)
      n.angle=turn(n.angle,yaw,6.4,dt)
      const pt=move(n,n.angle,dt*v)
      const hit=this.world.hit(pt.x,pt.z,.26,undefined,1.7)
      if(hit){
        pt.x+=hit.nx*hit.d;pt.z+=hit.nz*hit.d
        if(abs(hit.nx*sin(n.angle)-hit.nz*cos(n.angle))>.61)n.leg=(n.leg+1)%n.route.length
      }
      n.x=pt.x;n.z=pt.z
    }
    for(const t of this.traffic){
      t.clock+=dt;t.pause=max(0,t.pause-dt)
      if(t.urban){driveAvenue(t,p,this.traffic,dt);continue}
      const target=t.route[t.leg],d=dist(t,p)
      const angle=heading(t,target),err=abs(wrap(angle-t.yaw))
      if(dist(t,target)<2.34)t.leg=(t.leg+1)%t.route.length
      const pass=d<4.6&&abs(wrap(heading(t,p)-t.yaw))<1.24&&p.y-groundY(p.x,p.z)<2
      const top=(t.kind==='bike'?5.66:t.kind==='scooter'?7.8:6.81)*clamp(1.1-err,.38,1)
      t.speed=ease(t.speed,t.pause||pass?0:top,pass?6:3,dt)
      t.yaw=turn(t.yaw,angle,4.5,dt)
      const pt=move(t,t.yaw,t.speed*dt)
      const hit=this.world.hit(pt.x,pt.z,t.kind==='bike'||t.kind==='scooter'?.33:.87)
      if(hit){
        pt.x+=hit.nx*(hit.d+.002);pt.z+=hit.nz*(hit.d+.002)
        if(abs(hit.nx*sin(t.yaw)-hit.nz*cos(t.yaw))>.65&&t.speed>1){
          const route=this.nav.street(t,target)
          if(route.length>2&&t.route.length<90)t.route.splice(t.leg,0,...route.slice(1,-1))
          else t.leg=(t.leg+1)%t.route.length
        }
      }
      t.x=pt.x;t.z=pt.z
    }
    for(let i=0;i<this.pets.length;i++){
      const cat=this.pets[i]
      cat.clock+=dt
      const d=dist(cat,p)
      if(i===buddy&&!menu&&p.y-groundY(p.x,p.z)<3&&d>2.11){
        if(d>35){
          const back=move(p,p.yaw,-4.15,1.6)
          Object.assign(cat,this.world.clearSpot(back.x,back.z,.23))
        }
        cat.angle=turn(cat.angle,heading(cat,p),8,dt)
        const next=move(cat,cat.angle,clamp(d*2,2.3,10)*dt)
        if(!this.world.hit(next.x,next.z,.19,undefined,.4))Object.assign(cat,next)
        cat.run=true
      }else{
        cat.run=false
        if(d<6)cat.angle=turn(cat.angle,heading(cat,p),4.4,dt)
        else cat.angle+=sin(i*11+cat.clock*.71)*dt*.148
      }
    }
  }
  provoke(p:Player,send:Dispatch){
    for(const n of this.peers)if(!n.npc&&dist(n,p)<9&&n.panic===0){
      n.panic=.92
      if(this.random()>.78)send({type:'bubble',x:n.x,y:2.2,z:n.z,text:sample(this.random,MESS)})
    }
  }
  pursuit(p:Player,heat:number,dt:number){
    const count=heat>68?3:heat>34?2:heat>0?1:0
    if(this.police.length>count)this.police.length=count
    if(!count)return {near:false,seen:false,closest:Infinity}
    if(this.police.length<count){
      const id=this.police.length,angle=p.yaw+PI+(id===0?.49:id===1?-1.7:2.3)
      const raw=move(p,angle,24+id*6)
      const u=this.world.clearSpot(raw.x,raw.z,1.51)
      this.police.push({...u,yaw:heading(u,p),id,v:1.6,target:[],refresh:0,stuck:0})
    }
    let near=false,seen=false,closest=Infinity
    for(const car of this.police){
      const d=dist(car,p)
      closest=min(closest,d)
      const visible=d<33&&this.nav.clear(car,p,.38)&&p.y-groundY(p.x,p.z)<4
      if(visible)seen=true
      if(d<3.45+radiusOf(p)&&visible)near=true
      car.refresh-=dt
      if(visible&&d<23)car.target=[]
      else if(car.refresh<=0&&d<121){
        const pos=move(p,p.yaw,min(8,speedOf(p)*.47),car.id===0?0:car.id===1?3:-3)
        car.target=this.nav.street(car,pos).slice(1)
        car.refresh=.52+car.id*.12
      }
      while(car.target.length&&dist(car,car.target[0])<2.1)car.target.shift()
      const target=car.target[0]||p
      const angle=heading(car,target)
      car.yaw=turn(car.yaw,angle,5.8,dt)
      const turnPenalty=clamp(1-abs(wrap(car.yaw-angle))*.55,.24,1)
      const desired=min(d*2.4,clamp(speedOf(p)*.88+4.8,7.82,13+heat*.078))*turnPenalty
      car.v=ease(car.v,desired,2.4,dt)
      const pos=move(car,car.yaw,car.v*dt)
      for(const other of this.police)if(other!==car&&dist(other,pos)<2.07){
        const a=heading(other,pos)
        pos.x+=sin(a)*dt*4;pos.z-=cos(a)*dt*4
      }
      const hit=this.world.hit(pos.x,pos.z,.88)
      if(hit){
        pos.x+=hit.nx*(hit.d+.005);pos.z+=hit.nz*(hit.d+.005)
        car.stuck+=dt
        if(car.stuck>.54){car.refresh=0;car.stuck=0}
      }else car.stuck=0
      car.x=pos.x;car.z=pos.z
    }
    return {near,seen,closest}
  }
}
