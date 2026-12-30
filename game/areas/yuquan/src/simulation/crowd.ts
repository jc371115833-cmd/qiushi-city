import {yBikes} from '../world/dining/yishan'
import {lap,laneRadius} from '../world/sports/athletics'
import {pingAt,pingYaw} from '../world/sports/pingHall'
import {labRides,flow,foundry} from '../world/buildings/westLabs'
import {dormBays,eastBikes} from '../world/buildings/eastDorms'
import {sevenBays} from '../world/buildings/dormRoutes'
import {officeBays,officeBikes} from '../world/buildings/administration'
import {courtCars,courtBikes,side11,side12} from '../world/buildings/gateHalls'
import {labCars,labBikes,ninth,tenth,control} from '../world/buildings/researchCourt'
import {bio,biocars} from '../world/buildings/bme'
import {eastApproach,southApproach,zigzag,rockWay} from '../world/scenery/hollow'
import {chemistryDrive} from '../world/buildings/hillHalls'
import {lawnBays} from '../world/scenery/lawn'
import {qf,oldRow,metro} from '../world/streets/xixi'
import {sideTurnstiles} from '../world/streets/mainEntrance'
import {xiaoqiao} from '../world/streets/bridges'
import {northEntry} from '../world/streets/north'
import {addAvenueTraffic,addXixiTraffic,driveAvenue} from '../world/streets/yugu'
import type {Weather} from '../environment'
import {PatrolTeam} from './pursuit'
import {EVASION,shouldYield} from '../../../../gameplay/reaction'
import type {Peer,Player,Traffic,Ride,Dispatch} from '../state'
import {groundY} from '../world/relief'
import {reacting} from './gestures'
import {Campus} from '../world/campus'
import {Navigator} from '../navigation/navigation'
import {JOBS,MESS,idleLines} from '../content'
import type {RideKind} from './vehicleSpecs'
import {court} from '../world/buildings/zhiCourt'
import {works,worksRides} from '../world/buildings/instrumentWorks'
import {civilTech,civilRides} from '../world/buildings/civilTech'
import {redHouse} from '../world/buildings/zhiquan'
import {CATS} from '../world/places'
import {type Point,rng,PI,sin,cos,heading,lerp,turn,wrap,move,clamp,abs,max,dist,vec,sample,ease} from '../math'
import {radiusOf,speedOf} from './motion'

const patrolPaths:Point[][]=[
  [[21,-22],[21,-71],[2,-77],[2,-117],[26,-117],[26,-243],[26,-365],[32,-379],[115,-379],[222,-379],[284,-379],[297,-377],[296,-312],[295,-263],[286,-240],[176,-239],[27,-245],[26,-118],[26,-115],[3,-114],[-5,-76],[-21,-70],[-21,-21]],
  [[-25,-127],[-25,-240],[-22,-336],[-22,-364],[-28,-382],[-20,-399],[-19,-475],[19,-475],[20,-397],[29,-391],[33,-379],[26,-364],[26,-240],[26,-117],[-25,-118]],
  [[26,-117],[160,-117],[282,-115],[308,-136],[391,-141],[452,-139],[456,-172],[462,-180],[457,-274],[452,-272],[390,-267],[316,-246],[286,-238],[173,-239],[26,-245]],
  [[-25,-118],[-126,-118],[-256,-118],[-255,-245],[-256,-378],[-180,-382],[-30,-382],[-22,-365],[-25,-245],[-25,-185]],
  [[25,-246],[98,-242],[216,-238],[287,-238],[319,-248],[394,-268],[459,-272],[460,-212],[461,-180],[470,-172],[468.263,-107],[467.752,-57],[468.73,-8.31],[468,-4],[468,40],[302,36],[75,37],[20,39],[21,0],[21,-70],[6,-80],[5,-115],[26,-117]],
  [[-345,-122],[-346,-224],[-355,-226],[-365,-234],[-368,-245],[-364,-257],[-354,-262],[-347,-264],[-350,-384],[-258,-384],[-254,-243],[-254,-118]]
]
const laneIn=(sideTurnstiles[0]+sideTurnstiles[1])/2,laneOut=-(sideTurnstiles[1]+sideTurnstiles[2])/2
const walkingPaths:Point[][]=[
  [[7,22],[laneIn,8.78],[laneIn,-8.11],[13,-24],[12.71,-53],[14,-77]],
  [[-9,20],[laneOut,7.32],[laneOut,-7],[-14,-26],[-12.35,-48],[-14,-61]],
  [[2,-10],[3.4,-19.77],[11.638,-25.36],[12.833,-29.991],[13.32,-51.146],[12.76,-66.94],[6.022,-71.39],[1,-76],[-5,-97],[-5,-114]],
  [[6.5,-91.03],[6.5,-112],[25,-114.125],[86,-114.128]],
  [[-3,-128],[-3,-222],[-5,-240],[-12,-252],[-17.91,-259],[-19.08,-278],[-19.83,-297],[-7,-326]],
  [[20,-129],[20,-226],[21,-251],[21,-341]],
  [[-20.1,-131],[-19.5,-235],[-19.6,-265],[-18.6,-336]],
  [[3,-416],[3,-437],[16.462,-441.5],[16.462,-464.3],[12,-478],[4,-493]],
  [[49,-338],[6,-338],[-46,-338]],
  [[-18,-468.3],[-6,-467.2],[15,-473],[15,-497]],
  [[42,-378],[105,-378],[219,-378],[292,-378],[381,-383]],
  [[159,-121.5],[236,-120],[284,-123.7],[303,-130.9]],
  [[94,-148],[94,-185],[94,-224]],
  [[293,-335],[294,-284],[295,-247]],
  [[363,-227],[361,-249],[393,-263]],
  [[460,-219],[476,-246],[488,-246]],
  [[442,-52],[445,-112],[449.5,-137],[392,-135]],
  [[-265,-240.5],[-321,-238.5],[-344,-216],[-344,-139]],
  [[-343,-377.3],[-222,-378],[-111,-377.6]],
  [[-89,-238],[-90,-202],[-91,-156]],
  [[49,-130],[72,-130],[94,-145]],
  [[77,-579],[77,-535],[79,-491],[109,-485]],
  [[482,-385],[650,-388.7],[789,-399.3]],
  [[397,-276],[369,-263],[317,-252]],
  // Both walks use the middle scanner lane on the oblique footbridge.
  [[468,25],[444,26],[378,25],[319,24],[301,26],xiaoqiao.pos(0,2.42),[302,-21]],
  [[36,24.59],[115,24.68],[218,24.1],[293,24.7],[300,26.1],xiaoqiao.pos(0,2.42),[303,-48]],
  [[606,-290],[572,-289],[574,-291],[598,-293],[602,-299]],
  [[714,-400],[708,-411],[708,-403],[667,-399],[647,-400],[648,-409]],
  [[338,-269],[373,-262],[385,-260],[412,-270],[452,-271]],
  [qf.pt(68.79,4.17),qf.pt(46.21,3.34),qf.pt(24.79,3.54),qf.pt(6,3.81),qf.pt(-4.41,3.24)],
  [[851.82,-415.4],oldRow.pt(.29,2.82),oldRow.pt(15,2.82),[844.01,-375.63]],
  [[797.3,-393.66],[805.4,-393.52],northEntry.pos(-8.331,-7.22),northEntry.pos(-8.331,3.43),northEntry.pos(-7.63,10.92)],
  [[741.43,-408.8],[777.02,-411.157],[800.946,-413.03],[806.989,-412.61],northEntry.pos(8.196,-6.34),northEntry.pos(8.196,3.52)],
  [[883.16,-578.08],[900.32,-575.81],[917.22,-571.805],[929.89,-575.09],metro.pt(2.66,3.69)]
]
const cars:[RideKind,number,number,number,string?][]=[
  ['scooter',2.68,17.6,-.132],['bike',-6.2,10.8,.02],['board',-3.1,-15.2,.65],
  ['coupe',20.5,-35,-.1],['shuttle',-21,-46,0],['van',41,-107,0],['scooter',27,-106,-.58],
  ['bike',-29,-111.78,-.41],['scooter',32,-173,1.44,'#f4ba50'],['bike',-34,-171,1.4],
  ['van',-53,-235,PI/2],['coupe',-41,-237,-PI/2],['scooter',39,-335,-1.3],
  ['shuttle',35,-392,-1.57],['scooter',26,-448,1.4],['bike',-22,-456,0],
  ['coupe',-64,-486,1.5,'#259fc0'],['scooter',-15,-481.185,PI/2],['bike',3,-413,.34],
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
  private readonly stalls:Ride[]
  readonly patrol:PatrolTeam
  get police(){return this.patrol.cars}
  pets=CATS.map(c=>({...c,angle:PI*.77,run:false,clock:0}))
  random=rng(284)
  constructor(public world:Campus,public nav:Navigator){
    this.patrol=new PatrolTeam(world,nav)
    const rand=this.random
    for(const j of JOBS)this.peers.push(peer(j.x,j.z,j.face,j.name,true))
    const routes=[1,2,3].map(lane=>Array.from({length:96},(_,i)=>lap(i/96,laneRadius(lane)+.303)))
    for(let i=0;i<6;i++){
      const track=routes[i%3],j=16*i,n=peer(track[j].x,track[j].z,i+17,'跑步同学')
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
    for(const ride of [...labCars,...labBikes,...labRides])this.parked.push({...ride})
    stroll('抱图纸的阿梁',92,'老师让我解释泵怎么转。我说，可能也是被早八叫醒的。',[
      flow.pt(-1.76,3.479),flow.pt(1.12,3.645),flow.pt(5.233,5.225),flow.pt(4.722,14.754),flow.pt(9.91,16.44)
    ],2)
    stroll('忘拔钥匙的同学',19,'绕了三圈才发现，停在充电棚里的是室友的车。',[
      foundry.frame.point(17.05,46.889),foundry.frame.point(16.87,39.648),foundry.frame.point(20.47,29.57),foundry.frame.point(20.47,25.361)
    ],1)
    stroll('掐点进门的章同学',83,'教十的钟慢了？我刚对过表。慢的是从被窝里出来的我。',[
      tenth.f.pt(26.41,13.38),tenth.f.pt(18.56,10.241),tenth.f.pt(13.741,11.82),tenth.f.pt(11.791,14.051)
    ],2)
    stroll('赶组会的阿卓',64,'导师说在九楼开会。我在教九找了半天，才发现他说的是曹楼。',[
      ninth.f.pt(16.32,12.302),ninth.f.pt(17.79,9.127),ninth.f.pt(22.159,7.834),ninth.f.pt(27.642,8.068)
    ],1)
    stroll('控制系的学姐',43,'我研究的是自动控制。现在最难控制的，是答辩时间。',[
      control.f.pt(19.869,15.318),control.f.pt(16.263,11.866),control.f.pt(15.686,7.653),control.f.pt(20.313,6.137)
    ],1)
    for(const [u,d,yaw,paint] of biocars)this.parked.push({kind:'coupe',...bio.spot(u,d),yaw,paint})
    stroll('做实验的小卢',87,'那个双螺旋灯能从楼上看到。每次它转一圈，我就多改一版论文。',[
      bio.pt(26.21,12.64),bio.pt(26.21,1.81),bio.pt(26.21,-12.98),bio.pt(22.87,-19.1),
      bio.pt(22.87,-30.15),bio.pt(21.8,-45.99),bio.pt(21.8,-48.93)
    ],3)
    // Parking between the two staircases and on the covered return. Leave
    // both flights and the full width of the through road clear.
    for(const [kind,u,d,yaw,paint] of [
      ['coupe',6.832,-5.561,3.115,'#253139'],['coupe',10.473,-5.577,-.052,'#b4bcc0'],
      ['coupe',-7.68,-5.543,3.032,'#5a6371'],
      ['bike',-19.91,-6.068,2.485,'#e88836'],['bike',-18.764,-5.106,2.641,'#294049'],
      ['bike',-17.785,-4.817,2.438,'#77a6b8'],['scooter',-16.527,-4.048,2.587,'#9c3337']
    ] as const)this.parked.push({kind,x:-251.2+u,z:-435.1-d,yaw,paint})
    // Scooter and cycle parking runs along the fence, leaving the
    // doorway and the route from Xinqiao clear.
    for(let i=0;i<9;i++){
      const p=pingAt(-7.193+.136*cos(i),-5.556-.865*i)
      if(!world.hit(p.x,p.z,.72))this.parked.push({...p,kind:i%3?'bike':'scooter',
        yaw:pingYaw-1.281+.146*sin(i*1.586),paint:['#474d58','#de9e23','#8eb4cf','#efede3'][i%4]})
    }
    for(const [kind,x,z,yaw] of [
      ['bike',-112.63,-549.93,.23],['bike',-111.74,-549.81,.28],['bike',-111.06,-549.72,.33],
      ['scooter',-94.511,-553.09,-2.65],['bike',90.512,-573.871,1.272],['bike',90.153,-574.814,1.17],
      ['scooter',89.903,-587.734,1.205],['coupe',-82.851,-601.582,3.132]
    ] as const)if(!world.hit(x,z,kind==='coupe'?2:.72))this.parked.push({kind,x,z,yaw})
    for(const {park,empty,yaw,paint} of courtCars)if(!empty)this.parked.push({...park,kind:'coupe',yaw,paint})
    for(const bike of courtBikes)this.parked.push({...bike})
    for(const {pt,empty,yaw,paint} of officeBays)if(!empty)this.parked.push({...pt,kind:'coupe',yaw,paint})
    for(const bike of officeBikes)this.parked.push({...bike})
    for(const {pt,yaw,paint} of [...sevenBays,...dormBays])if(paint)this.parked.push({...pt,yaw,paint,kind:'coupe'})
    for(const bike of eastBikes)this.parked.push({...bike})
    for(const e of [side11,side12]){
      const {m,f}=e
      const walk=[f.pt(m-.747,e.approach-.552),f.pt(m-.747,17.24),f.pt(m-.567,5.87),f.pt(m-.651,1.21)]
      if(e===side11){
        walk.push(f.pt(m-.611,-2.3),f.pt(m-.846,-6.773))
        stroll('校史社的小陈',67,'老行政楼？你找对了。教十一侧门进去，展板上还有它的老邻居。',walk,1)
      }else stroll('赶早八的同学',74,'老师说抬头看飞机。我在教十二门口抬了十分钟，才发现他说的是课件。',walk,2)
    }
    const p=court.pt,h=redHouse.pt
    stroll('等风的同学',69,'从红楼拐进来，抬头找到蓝底的 D。往后退几步，正好能把回廊拍全。',
      [p(45.861,42.555),p(45.846,33.121),p(45.58,16.818),p(45.1,9.72),p(44.783,1.592),p(38.537,.412),p(27.32,.125)],2)
    stroll('赶组会的学姐',17,'导师说组会推迟半小时。我在这儿晒了五分钟太阳，半小时就没了。',
      [p(1.62,28.991),p(10.708,28.992),p(10.704,17.171),p(38.26,17.14),p(39.382,8.176),p(39.376,1.51)],1)
    stroll('树下看书的同学',98,'这棵樟树有二十多米高。每回约在树下碰头，朋友都先去找校门口那棵。',
      [h(11.84,3.83),h(26.128,3.885),h(39.146,3.884),h(50.511,3.877)],1)
    for(const ride of civilRides)this.parked.push({...ride})
    const tech=civilTech.pt
    stroll('约错地方的同学',24,'约在科工楼？先问哪条路。上回我在智泉路，室友在崇德路，互相说了三次「我就在楼下」。',
      [tech(16.52,1.329),tech(16.59,4.157),tech(20.928,4.114),tech(27.168,4.086),tech(32.468,2.878),tech(32.772,-9.441)],2)
    for(const ride of worksRides)this.parked.push({...ride})
    const old=works.pt
    stroll('找插座的室友',42,'我就在科工楼。边上有个拱顶的老厂房，楼外有铁楼梯。等会儿，你那边怎么看得见教五？',
      [old(1.407,3.546),old(15.156,3.507),old(15.297,27.41),old(20.11,29.71),old(25.31,27.21),old(31.061,23.126)],1)
    for(const bike of yBikes)this.parked.push({...bike})
    this.stalls=this.parked.map(ride=>({...ride}))
  }
  resetParking(){
    // Keep each vehicle object alive for the renderer. Rebuild the routing
    // index only after all the positions and roof levels are restored.
    this.stalls.forEach((slot,i)=>Object.assign(this.parked[i],{deck:undefined,raised:undefined},slot))
    this.nav.setParking(this.parked)
  }
  update(p:Player,dt:number,send:Dispatch,menu:boolean,buddy:number,approached?:Peer){
    const random=this.random,fast=speedOf(p),rr=radiusOf(p)
    for(let i=0;i<this.peers.length;i++){
      const n=this.peers[i]
      if(reacting(n,dt))continue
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
      else if(d<1.2&&!menu){
        if(approached===n){n.moving=false;n.angle=heading(n,p);continue}
        yaw=heading(p,n)
      }
      else if(dist(n,target)<.94)n.leg=(n.leg+1)%n.route.length
      n.moving=true
      const v=n.panic>0?EVASION.speed:n.running?3.19:1.02+n.seed%6*.104
      n.angle=turn(n.angle,yaw,n.panic>0?16:6.4,dt)
      // The reaction faces the attacker. Turn before accelerating away.
      if(n.panic>0&&abs(wrap(n.angle-yaw))>1.15){n.moving=false;continue}
      const pt=move(n,n.angle,dt*v)
      if(!menu&&d<2&&abs(p.y-groundY(n.x,n.z))<.85&&shouldYield(n,pt,p)){
        n.moving=false
        continue
      }
      n.clock+=dt*clamp(v/(v>2.3?3.5:1.31),.7,1.45)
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
      n.panic=EVASION.seconds
      if(this.random()>.78)send({type:'bubble',x:n.x,y:2.2,z:n.z,text:sample(this.random,MESS)})
    }
  }
  pursuit(p:Player,heat:number,dt:number,hour=12,weather:Weather='sun'){
    return this.patrol.tick(p,heat,dt,this.parked,this.traffic,hour,weather)
  }
}
