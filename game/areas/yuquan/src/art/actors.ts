import {canopy} from '../../../../engine/avatar/canopy'
import {reactionFrame} from '../../../../gameplay/reaction'
import {guestRigOf} from '../../../../engine/avatar/guests'
import type {FlightPilot} from '../../../../engine/flight/pilot'
import {freightYard} from './retail/freightYard'
import {onCourse} from '../activities/sports/downhill'
import {cafes} from '../world/streets/highStreet'
import {indoors} from '../world/shelter'
import * as T from 'three'
import {huang} from '../world/streets/yuguShops'
import {store,post,market,inShop,shopFloor} from '../world/streets/service'
import {padY,abovePad} from '../world/grades'
import {walkingSurface} from '../simulation/gestures'
import {groundY,grade} from '../world/relief'
import {medical} from '../world/buildings/clinic'
import {SwimTeam} from './sports/swimTeam'
import {basketball} from './sports/basketball'
import {type City} from './city'
import {type Game,RIVAL_TIME} from '../game'
import {type Ride,type SolidProp} from '../state'
import {paperLesson} from './science/paperLesson'
import {seminarCrowd} from './science/seminarCrowd'
import {readers} from './library/libraryReaders'
import {catchFlower} from './landscape/cherryPetal'
import type {SpringPortrait} from '../client/springPortrait'
import {createPerson,createCat,type Person,type PersonMode} from './people/people'
import {Cockpit} from './vehicles/cockpit'
import {createGliderHarness} from './vehicles/gliderHarness'
import {meetingFriend} from '../activities/study/meetup'
import {vehicleSpecs,type RideKind} from '../simulation/vehicleSpecs'
import {createVehicle,createDistantVehicle,type Vehicle} from './vehicles/vehicles'
import {BoardRide,type BoardPose} from './vehicles/boardRide'
import {Geo,flatMat,shadow,type P3,canvasMap} from './core/mesh'
import {type V2,PI,sin,cos,abs,dist,move,lerp,clamp,max,min,heading,wrap} from '../math'
import {ballRadius} from '../world/sports/athletics'
import {trackAt} from '../content'
import {inFirst,hallPoint,seating} from '../world/dining/refectory'
import {inFourth,sets as fourthSeats,deck as fourthDeck,angle as fourthYaw,at as fAt} from '../world/dining/fourth'
import {ethnic,inEthnic,facing as ethnicYaw,localSeats} from '../world/dining/ethnic'
import {diningTrays,trayItem} from './dining/mealTray'
import {guests as tableGuests} from '../activities/dining/tables'
import {insideYishan,yDeck,yPos,axis,yStalls} from '../world/dining/yishan'
import {dxy,dineYaw,LEVEL,tables,inDiner} from '../world/dining/dining'

// Do not let a passing van put the lens inside an opaque body. Test the
// oriented box, including its height so roof and glider views stay intact.
function enclosesCamera(cam:T.Vector3,t:V2&{yaw:number,deck?:number},kind:RideKind){
  const x=cam.x-t.x,z=cam.z-t.z
  if(x*x+z*z>13.69)return false
  const spec=vehicleSpecs[kind],s=sin(t.yaw),c=cos(t.yaw)
  if(abs(c*x+s*z)>spec.width*.5+.181||abs(s*x-c*z)>spec.length*.5+.232)return false
  const floor=t.deck??walkingSurface(t.x,t.z)
  return cam.y<floor+spec.height+.178&&cam.y>floor-.31
}
function sit(actor:Person,v:Vehicle,kind:RideKind,clock:number,speed:number,board?:BoardPose){
  const {seat}=vehicleSpecs[kind]
  actor.root.position.set(seat[0],seat[1]-(kind==='board'?0:.78),seat[2])
  actor.root.rotation.set(0,0,0)
  const mode=kind==='bike'?'ride':kind==='scooter'?'scooter':kind==='board'?'board':kind==='coupe'||kind==='fork'?'drive':'sit'
  const phase=kind==='bike'||kind==='scooter'?v:board??v.pedalAngle
  actor.pose(mode,clock,kind==='bike'?clamp(abs(speed)/2):kind==='board'?clamp(.28+abs(speed)/16):1,phase)
}
function mountTo(root:T.Object3D,parent:T.Object3D){
  if(root.parent!==parent)parent.add(root)
}
function aircraft(gold=false){
  const g=new Geo(),root=new T.Group()
  for(const sign of [-1,1]){
    const nose:P3=[0,.41,1.84],tip:P3=[3.24*sign,.21,-1.13],tail:P3=[0,.21,-.64],fold:P3=[1.41*sign,.096,-1.42]
    g.tri(nose,tip,fold,gold?sign>0?'#fff2ac':'#fff8d8':sign>0?'#fff3d2':'#fffce8')
    g.tri(nose,fold,tail,gold?sign>0?'#e29722':'#ffd851':sign>0?'#ff764a':'#ffa945')
    g.tri(nose,tail,[0,-.22,-.56],'#f45d39')
    g.tri([.96*sign,.314,.88],[3.24*sign,.225,-1.13],[2.2*sign,.177,-1.29],gold?'#faac22':'#2a83b1')
    g.rod([0,-.21,.23],[1.45*sign,.22,-.43],.025,.025,'#454a46')
    g.rod([0,0,.75],[.52*sign,-.65,.54],.024,.021,'#5b5e58')
  }
  g.rod([-.52,-.65,.54],[.52,-.65,.54],.031,.031,'#687782')
  root.add(g.mesh(flatMat({side:T.DoubleSide})))
  return root
}
function crate(g:Geo){
  g.box(0,.428,0,.86,.82,.77,'#bf8856')
  g.box(0,.442,0,.123,.842,.78,'#dfb473')
  g.box(.168,.54,.393,.36,.19,.017,'#fdf7e3')
  for(let i=0;i<7;i++)g.box(.091+i*.03,.545,.409,.013+i%2*.011,.106,.015,'#343737')
  g.box(.29,.844,.11,.18,.02,.19,'#fcf1de')
}
function propArt(){
  const result=new Map<SolidProp['kind'],T.BufferGeometry>()
  for(const name of ['ball','box','cone','bin','barrier'] as const){
    const g=new Geo()
    if(name==='ball'){
      const geo=new T.IcosahedronGeometry(ballRadius,2)
      const pts=geo.attributes.position
      const d=new T.IcosahedronGeometry(1,0).attributes.position
      const u=new T.Vector3(),v=new T.Vector3()
      for(let i=0;i<pts.count;i+=3){
        const vertices:P3[]=[]
        u.set(0,0,0)
        for(let j=0;j<3;j++){
          v.fromBufferAttribute(pts,i+j)
          vertices.push([v.x,v.y,v.z]);u.add(v)
        }
        u.normalize()
        let md=0
        for(let k=0;k<d.count;k++)md=max(md,u.dot(v.fromBufferAttribute(d,k)))
        g.tri(vertices[0],vertices[1],vertices[2],md>.97?'#1c2a39':'#fcf3dd')
      }
    }else if(name==='cone'){
      g.box(0,.058,0,.52,.114,.52,'#363b3a')
      g.pole(0,.104,0,.213,.041,.684,'#f0561b',12)
      g.pole(0,.33,0,.161,.133,.119,'#f4f1de',12)
      g.pole(0,.574,0,.097,.075,.098,'#fff1db',12)
    }else if(name==='box')crate(g)
    else if(name==='bin'){
      g.box(0,.516,0,.62,.984,.63,'#367a69')
      g.box(0,1.023,0,.69,.1,.68,'#2d685c')
      g.box(0,.82,.322,.41,.173,.04,'#f3f1dc')
      g.box(0,1.108,0,.21,.06,.24,'#345b58')
      for(const u of [-.28,.28])g.rod([u-.049,.123,-.29],[u+.049,.123,-.29],.119,.119,'#2e353f',10)
    }else{
      for(const u of [-.64,.64]){
        g.box(u,.48,0,.113,.89,.14,'#fa923d')
        g.box(u,.098,0,.34,.159,.74,'#353638')
      }
      g.box(0,.79,0,1.83,.39,.16,'#f78832')
      for(let i=0;i<5;i++){
        const u=-.89+i*.34
        for(const sign of [-1,1]){
          const v=.082*sign
          const pts:P3[]=[[u,.596,v],[u+.156,.596,v],[u+.317,.983,v],[u+.16,.983,v]]
          if(sign<0)pts.reverse()
          g.quad(pts[0],pts[1],pts[2],pts[3],'#fff6d7')
        }
      }
    }
    result.set(name,g.geometry())
  }
  return result
}
function details(p:SolidProp){return p.kind==='ball'?p.radius:p.knocked?p.radius:.012}
function roofGlow(){
  const map=canvasMap(96,96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,48)
    g.addColorStop(0,'#fff5c4');g.addColorStop(.117,'#ffcb77c9')
    g.addColorStop(.36,'#ff942553');g.addColorStop(1,'#ff750000')
    c.fillStyle=g;c.fillRect(0,0,96,96)
  })
  const glow=new T.Sprite(new T.SpriteMaterial({
    map,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false
  }))
  glow.scale.set(1.89,1.49,1)
  return glow
}
export class Actors {
  root=new T.Group()
  hero:Person
  private avatarRevision:number
  private flower?:ReturnType<typeof catchFlower>
  private heroShade=shadow(1.26,1.02)
  private guestLoaded=false
  private readonly face=new T.Vector3()
  // Frame from the visible pilot's eyes. The hidden driver is the same height
  // for a whole family of different student and uniform meshes.
  private readonly framing:{height:number,mini:boolean,frame?:{crown:number}}={height:1.47,mini:false}
  selfieFrame(){
    const root=this.hero.root
    const guest=this.city.avatar.guest===undefined?undefined:guestRigOf(root)
    if(!guest)return
    const eye=guest.faceCenter(this.face).y-root.position.y
    this.framing.height=guest.mini?clamp(eye,.79,1.33):clamp(guest.frame?eye:eye-.048,1.15,1.95)
    this.framing.mini=guest.mini
    this.framing.frame=guest.frame
    return this.framing
  }
  private forest?:ReturnType<typeof canopy>
  flight?:FlightPilot
  private glider=aircraft()
  private goldGlider=aircraft(true)
  private harness?:ReturnType<typeof createGliderHarness>
  cab?:Cockpit
  private swimmers?:SwimTeam
  private ball=basketball()
  private yard=freightYard()
  private bodies=new Map<Ride,{v:Vehicle,shade:T.Mesh}>()
  private library=readers()
  private classRoom=seminarCrowd()
  private paper=paperLesson()
  private dining=new T.Group()
  private meals=diningTrays()
  private guests:{person:Person,sitting:boolean,shift:number}[]=[]
  private walkers:Person[]
  private visitors=new Map<number,NonNullable<ReturnType<City['avatar']['visitor']>>>()
  private walkersShade:T.Mesh[]
  private cats:ReturnType<typeof createCat>[]
  private patrols:{v:Vehicle,driver:Person,shade:T.Mesh,glow:T.Sprite}[]=[]
  private moving:{v:Vehicle,driver:Person,shade:T.Mesh}[]=[]
  private passengers:Person[]=[]
  private props=new Map<string,T.InstancedMesh>()
  private holder=new T.Object3D()
  private keeper:T.Group
  private rival:Vehicle
  private racer:Person
  private echo?:{v:Vehicle,actor:Person}
  private ghost:T.Group
  private lights=new T.SpotLight(0xfff2cc,0,32,.49,.61,1.63)
  private shapes=new T.Group()
  private planes:T.Group[]=[]
  private activeRide:Ride|null=null
  private readonly board=new BoardRide()
  constructor(private city:City,private game:Game){
    this.avatarRevision=city.avatar.revision
    this.hero=city.avatar.create()
    this.root.add(this.hero.root,this.glider,this.goldGlider,this.heroShade,this.shapes,this.lights,this.lights.target)
    this.root.add(this.dining,this.meals.root,this.ball.root,this.library.root,this.classRoom.root,this.paper.root)
    this.dining.visible=false
    const diner=(u:number,d:number,y:number,yaw:number,sitting:boolean,first=false,third=false,at?:{x:number,z:number})=>{
      const [x,z]=hallPoint(u,d)
      const person=createPerson(this.guests.length*19+4),pos=at??(first?{x,z}:third?yPos(u,d):dxy(u,d))
      person.root.scale.setScalar(.966)
      person.root.position.set(pos.x,padY(pos.x,pos.z)+y,pos.z);person.root.rotation.y=PI-yaw
      this.dining.add(person.root)
      this.guests.push({person,sitting,shift:u*.31+d*.72})
      person.pose(sitting?'bench':'idle',1)
    }
    for(const v of [20.8,25.5,29.33])diner(v,13.25,.081,dineYaw+PI,false)
    for(const i of [1,4,7,10,13,14,16,20,24,25,30,38,42,47,58,66]){
      const t=tables[i],a=i%2?1:-1
      if(t)diner(t.u+.926*a,t.d+.47,t.y+(t.booth?-.087:-.135),dineYaw-PI/2*a,true)
    }
    for(const u of [8.61,16.05,24.22,31.81])diner(u,16.46,.08,PI+.045,false,true)
    for(const [i,t] of seating.entries()){
      if(i%3===1||i%5===0)continue
      const a=i%2===0?1:-1
      diner(t.u+.51*a,t.d+.831*a,-.047,a>0?PI+.034:.034,true,true)
    }
    for(const [i,at] of [store.spot(9.305,-4.033),store.spot(3.18,-4.286),post.spot(16.64,-4.938),post.spot(17.764,-4.922),huang.spot(78.96,-5.032),market.spot(26.028,-5.113),...cafes.map(({f,u})=>f.spot(u-.626,-4.538))].entries()){
      const person=createPerson([82,35,57,27,69,22,36,83][i])
      const outer=i>=6?cafes[i-6].f.spot(cafes[i-6].u,-2.475):i===5?market.spot(26.4,0):i===4?huang.spot(78.56,-1.16):(i<2?store:post).spot(i<2?(i===0?9.26:3.242):16.323,.01)
      person.root.position.set(at.x,padY(at.x,at.z)+shopFloor(at.x,at.z)+.025,at.z)
      person.root.rotation.y=PI-heading(at,outer)
      this.dining.add(person.root)
      this.guests.push({person,sitting:false,shift:i*1.491})
      person.pose('idle',1)
    }
    for(const [u,d,seed,dir] of [[2.465,-12.667,39,0],[.911,-5.811,61,1],[9.602,-6.411,12,-1]]){
      const person=createPerson(seed),at=medical.spot(u,d)
      const target=medical.spot(u+dir,d+(dir?0:1))
      person.root.position.set(at.x,padY(at.x,at.z)+(dir?.061:.174),at.z)
      person.root.rotation.y=PI-heading(at,target)
      this.dining.add(person.root)
      this.guests.push({person,sitting:!!dir,shift:seed*.183})
      person.pose(dir?'bench':'idle',1)
    }
    for(const v of [6.868,11.681,16.713])diner(v,13.441,.078,dineYaw+PI,false)
    diner(47.141,9.453,-.114,dineYaw-PI/2,true)
    for(const t of yStalls)diner(t.u-.319,25.266,t.upper?yDeck+.071:.071,axis+PI,false,false,true)
    for(const seat of tableGuests){
      diner(seat.x,seat.z,seat.y-padY(seat.x,seat.z)-.182,seat.yaw,true,false,true,seat)
    }
    for(const i of [1,6,16,19]){
      const {u,d}=localSeats[i]
      diner(u,d,-.182,ethnicYaw,true,false,false,ethnic.spot(u+.355,-d+.647))
    }
    for(const u of [13.78,19.2])diner(u,13.7,.074,ethnicYaw+PI,false,false,false,ethnic.spot(u,-13.751))
    for(const [i,t] of fourthSeats.entries()){
      if((i*53+11)%23>2)continue
      const s=i%2?1:-1,u=t.u+s*.647,d=t.d+(i%3?.354:-.354)
      diner(u,d,(t.upper?fourthDeck:0)-.182,fourthYaw-s*PI/2,true,false,false,fAt(u,d))
    }
    for(const [u,y] of [[10.033,0],[23.937,0],[34.226,0],[13.522,fourthDeck],[27.404,fourthDeck]])
      diner(u,21.024,y+.074,fourthYaw+PI,false,false,false,fAt(u,21.024))
    this.walkers=game.crowd.peers.map(n=>{
      const k=createPerson(n.seed)
      k.root.scale.setScalar(.917+(n.seed%6)*.019)
      k.root.visible=false;this.root.add(k.root)
      return k
    })
    this.walkersShade=this.walkers.map(()=>{const m=shadow(1.16,1);this.root.add(m);return m})
    this.cats=game.crowd.pets.map((_,i)=>{
      const cat=createCat(i)
      cat.root.scale.setScalar(1.25)
      cat.root.add(shadow(.54,.97))
      this.root.add(cat.root)
      return cat
    })
    for(const t of game.crowd.traffic){
      const v=createVehicle(t.kind,t.paint),driver=createPerson(4+this.moving.length),shade=t.urban&&t.kind!=='scooter'?shadow(2.89,5.37):shadow(1.45,2.34)
      driver.root.scale.setScalar(.96);v.root.add(driver.root,shade)
      this.moving.push({v,driver,shade});this.root.add(v.root)
    }
    for(let j=0;j<3;j++){
      const v=createVehicle('patrol'),driver=createPerson(9+j),shade=shadow(2.6,4.02)
      const glow=roofGlow()
      v.root.add(driver.root,shade,glow)
      this.patrols.push({v,driver,shade,glow});this.root.add(v.root)
    }
    for(let j=0;j<4;j++){
      const n=createPerson([4,6,1,8][j])
      n.root.scale.setScalar(.94)
      this.passengers.push(n)
    }
    const geometries=propArt()
    for(const [name,geometry] of geometries){
      const n=game.park.things.filter(s=>s.kind===name).length
      const mesh=new T.InstancedMesh(geometry,city.s.plain,n)
      mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      this.props.set(name,mesh);this.shapes.add(mesh)
    }
    const keeper=new T.Group()
    const cube=new T.Mesh(geometries.get('box'),city.s.plain);cube.scale.set(2.43,2.13,2.4);cube.castShadow=true
    keeper.add(cube);this.keeper=keeper;keeper.rotation.y=-PI/2
    this.rival=createVehicle('bike','#ff6638')
    this.racer=createPerson(8)
    this.rival.root.add(this.racer.root)
    this.ghost=createDistantVehicle('board')
    this.ghost.traverse(m=>{if(m instanceof T.Mesh)m.material=new T.MeshBasicMaterial({color:0x42fff8,transparent:true,opacity:.42})})
    const ghostMan=createPerson(0,true)
    ghostMan.pose('board',1.1)
    ghostMan.root.position.y=.12
    ghostMan.root.traverse(m=>{if(m instanceof T.Mesh)m.material=new T.MeshBasicMaterial({color:0x7efff1,transparent:true,opacity:.34,depthWrite:false})})
    this.ghost.add(ghostMan.root)
    this.root.add(keeper,this.rival.root,this.ghost)
    this.root.add(this.yard.root)
    this.city.lamps.attach(this.root)
    this.city.scene.add(this.root)
  }
  private body(r:Ride){
    let body=this.bodies.get(r)
    if(!body){
      const spec=vehicleSpecs[r.kind],v=createVehicle(r.kind,r.paint)
      const shade=shadow(spec.width*1.35+.39,spec.length*1.35)
      this.city.lamps.attach(v.root)
      this.root.add(v.root,shade)
      body={v,shade}
      this.bodies.set(r,body)
    }
    return body
  }
  update(time:number,menu=false,hideAvatar=false,inside=false,portrait?:SpringPortrait|null,dt=0){
    const {game,city}=this,{p,crowd,active}=game,cam=city.camera.position,night=city.sky.night>.38
    const light=game.options.quality==='light'
    city.avatar.prepare((!light||city.avatar.usesHazumi||city.avatar.guest!==undefined)&&location.protocol!=='file:','selected')
    this.flight?.restore()
    if(this.avatarRevision!==city.avatar.revision&&!city.avatar.waitingForOutfit){
      this.cab?.leave()
      this.flight?.invalidate()
      this.guestLoaded=false
      this.forest?.dispose();this.forest=undefined
      this.hero.root.removeFromParent()
      this.hero.dispose()
      this.avatarRevision=city.avatar.revision
      this.hero=city.avatar.create()
      this.city.lamps.attach(this.hero.root)
    }
    const rain=!menu&&!portrait&&(game.aerial?.weather??game.options.weather)==='rain'
    const outside=(x:number,z:number,y:number)=>!indoors({x,z,y})&&game.world.ceiling(x,z,y+1.86,y+7)===Infinity
    if(!menu&&game.swim&&!this.swimmers){
      this.swimmers=new SwimTeam()
      city.lamps.attach(this.swimmers.root)
      this.root.add(this.swimmers.root)
    }
    this.swimmers?.update(menu?null:game.swim,time)
    const round=menu?null:game.hoops
    city.nets(round)
    this.yard.update(p,active?.cargo,time)
    const hero=this.hero,five=active?.meetup?.greeting
    const h=hero.root
    if(h.userData.appearance?.natural){
      // A direct campus link can start rendering before its GLB arrives.
      // Build the reveal mask and the leaf-light pass on the visible mesh.
      if(!this.guestLoaded&&guestRigOf(h)){
        this.guestLoaded=true
        this.flight?.invalidate()
      }
      if(city.avatar.guest===undefined||this.guestLoaded)this.forest??=canopy(h)
      if(this.forest)this.forest.density.value=night||rain||inside||!outside(p.x,p.z,p.y)?0:portrait?.77:.31
    }
    if(!inside||!p.ride)this.cab?.leave()
    const covered=this.flight?.prepare(h,menu)
    h.visible=(!hideAvatar||inside)&&!covered
    const catchIt=h.visible&&portrait?.pose.mode==='petal'
    if(catchIt)this.flower??=catchFlower()
    this.flower?.(catchIt?hero.rightHand:null,time)
    this.glider.visible=p.gliding&&!game.suit?.active&&!hideAvatar&&!game.seminar.gold
    this.goldGlider.visible=p.gliding&&!game.suit?.active&&!hideAvatar&&game.seminar.gold
    const floor=p.grounded?p.y:walkingSurface(p.x,p.z)
    this.heroShade.visible=!hideAvatar&&!p.ride&&p.y-floor<2.3
    this.heroShade.position.set(p.x,floor+.119,p.z)
    this.heroShade.rotation.set(-PI/2-grade(p.x,p.z,0),0,grade(p.x,p.z,PI/2),'ZXY')
    if(!p.ride){
      mountTo(h,this.root)
      const bench=p.action==='bench'
      h.position.set(p.x,p.y+(game.seminar.seated?-.354:game.books.reading?-.321:bench?-.196:.076),p.z)
      h.rotation.set(0,PI-p.yaw,0)
      let mode:PersonMode=menu?'idle':game.seminar.round?.phase==='ready'?'present':game.seminar.seated?'listen':game.books.reading?'read':p.gliding?'glide':!p.grounded?'jump':p.action!=='none'?p.action:p.speed>2.6?'run':p.speed>.24?'walk':'idle'
      if(bench&&game.canteen.eating)mode='dine'
      const held=!menu&&(mode==='idle'||mode==='walk'||mode==='run')?
        game.rc.run||game.aerial?12:game.canteen.carrying?trayItem+game.canteen.order:game.books.active?9+game.books.chapter:game.parcels?.index?2+game.parcels.index:game.teaActive?(game.drink>2?game.drink+3:game.drink):-1:-1
      const umbrella=!game.suit?.active&&held<12&&(held<3||held>=6)&&rain&&(mode==='idle'||mode==='walk'||mode==='wave')&&outside(p.x,p.z,p.y)
      if(game.suit?.active)hero.pose('idle',time)
      else if(portrait){
        h.rotation.y=PI-heading(p,city.camera.position)
        hero.pose(portrait.pose.mode,time)
      }else if(game.aerial){
        h.rotation.y=PI-heading(p,game.aerial)
        hero.pose('idle',time,1,undefined,false,12)
      }else if(five){
        if(five.walking)hero.pose('walk',p.clock,clamp(five.stride*1.35,.32,1))
        else hero.pose('five',p.clock,five.extension)
      }else if(round&&!round.end){
        h.position.y+=round.reach
        hero.pose('hoop',p.clock,round.effort,round.extension)
      }else if(!menu&&game.interaction.action){
        const {angle,kind,time:phase,lift}=game.interaction.action
        h.rotation.y=PI-angle
        if(hero.stride){
          hero.stride(0,dt,game.interaction.action)
        }else{
          h.position.y+=lift
          hero.pose(kind,phase)
        }
      }else if(hero.stride&&!umbrella&&held<0&&(mode==='idle'||mode==='walk'||mode==='run')){
        hero.stride(menu?0:p.speed,dt)
      }else hero.pose(mode,menu?time:p.clock,p.speed>0&&mode==='walk'?clamp(p.speed*.65,.37,1):1,undefined,umbrella,held)
      if(p.gliding&&!game.suit?.active){
        this.glider.position.set(p.x,p.y+2.11,p.z)
        this.glider.rotation.set(-p.tilt,PI-p.yaw,-p.lean,'YXZ')
        this.goldGlider.position.copy(this.glider.position);this.goldGlider.quaternion.copy(this.glider.quaternion)
        h.rotation.z=-p.lean*.75
      }
    }
    if(!portrait&&!menu&&!p.ride&&h.visible&&(this.glider.visible||this.goldGlider.visible)){
      if(!this.harness){
        this.harness=createGliderHarness()
        this.root.add(this.harness.mesh)
      }
      this.harness.mesh.visible=true
      this.harness.fit(hero,this.glider)
    }else if(this.harness)this.harness.mesh.visible=false
    this.ball.update(round,h)
    this.flight?.update(hero,time,p,game.clock,city.camera,hideAvatar)
    if(this.activeRide?.kind==='board'&&this.activeRide!==p.ride){
      const mesh=this.bodies.get(this.activeRide)?.v.boardMesh
      if(mesh)mesh.rotation.y=mesh.position.y=0
      this.board.reset()
    }
    for(const [ride,body] of this.bodies)if(!crowd.parked.includes(ride)){
      body.v.root.removeFromParent();body.shade.removeFromParent();this.bodies.delete(ride)
    }
    for(const r of crowd.parked){
      const driver=p.ride===r,d=dist(cam,r)
      const visible=driver||d<(light?65:119)&&(!active?.descent||!onCourse(r,1.3))&&!enclosesCamera(cam,r,r.kind)
      if(!visible&&!this.bodies.has(r))continue
      const {v,shade}=this.body(r)
      v.root.visible=visible&&!(driver&&hideAvatar&&!inside)
      shade.visible=v.root.visible&&d<48&&(!driver||p.y-floor<2)
      if(!visible)continue
      if(driver){r.x=p.x;r.z=p.z;r.yaw=p.yaw}
      const ry=driver?floor:r.deck??walkingSurface(r.x,r.z)
      v.root.position.set(r.x,(driver?p.y:ry)+.072,r.z)
      const bank=driver&&!p.grounded?0:grade(r.x,r.z,r.yaw+PI/2,.879)
      v.root.rotation.set(driver?-p.tilt:-grade(r.x,r.z,r.yaw),PI-r.yaw,(driver?p.lean:0)-bank,'YXZ')
      shade.position.set(r.x,ry+.116,r.z);shade.rotation.set(-PI/2-grade(r.x,r.z,r.yaw),PI-r.yaw,-bank,'YZX')
      if(driver){
        mountTo(h,v.root)
        v.update(time,p.speed,p.steer,p.braking,night,rain,active?.cargo?.lift??game.fork.lift,p.cadence??0)
        if(inside){
          this.cab??=new Cockpit()
          this.cab.update(v,hero,game,time)
        }
        if(v.boardMesh){
          this.board.update(p,p.y-floor,active?.descent?.side)
          v.boardMesh.rotation.y=this.board.spin
          v.boardMesh.position.y=-this.board.drop
        }
        sit(hero,v,r.kind,time,p.speed,v.boardMesh?this.board:undefined)
      }else if(this.activeRide===r)v.update(time,0,0,false,false)
    }
    this.activeRide=p.ride
    for(let j=0;j<this.passengers.length;j++){
      const rider=this.passengers[j]
      const waiting=active?.job.id==='finale'&&active.index===j
      rider.root.visible=!!(active?.job.id==='finale'&&p.ride&&active.index>=j)
      const visiting=j===2&&(active?.meetup&&active.index>0||!active&&game.journal.jobs.meetup&&dist(p,meetingFriend)<32)
      if(j===2)rider.root.scale.setScalar(visiting?1:.94)
      if(visiting){
        mountTo(rider.root,this.root)
        rider.root.visible=dist(cam,meetingFriend)<51
        rider.root.position.set(meetingFriend.x,meetingFriend.y+.076,meetingFriend.z)
        rider.root.rotation.y=five?-PI/2:PI-heading(rider.root.position,p)
        if(five)rider.pose('five',time,five.extension)
        else rider.pose(active?'wave':'idle',time)
      }else if(waiting&&active){
        const pt=active.job.goals[j]
        mountTo(rider.root,this.root)
        rider.root.visible=dist(cam,pt)<106
        rider.root.position.set(pt.x+[4.6,3.8,-4.1,4.6][j],.084,pt.z+1.15)
        rider.root.position.y+=groundY(rider.root.position.x,rider.root.position.z)
        rider.root.rotation.y=PI-heading(rider.root.position,p)
        rider.pose('wave',time+j)
      }else if(rider.root.visible&&p.ride){
        mountTo(rider.root,this.body(p.ride).v.root)
        rider.root.rotation.y=0
        rider.root.position.set((j%2-.5)*.9,.14,.554-Math.floor(j/2)*.786)
        rider.pose('bench',time)
      }
    }
    this.lights.visible=night&&!!p.ride||!!portrait&&!hideAvatar
    if(portrait&&this.lights.visible){
      // Soft on-axis fill for portraits backlit by the evening sky. Reuse
      // the headlamp so there is no second spotlight in the moving world.
      const at=move(p,heading(p,cam),3.48,.58)
      this.lights.position.set(at.x,p.y+2.586,at.z)
      this.lights.target.position.set(p.x,p.y+1.468,p.z)
      this.lights.intensity=1.71+city.sky.night*5.37
    }else if(this.lights.visible){
      const at=move(p,p.yaw,(p.ride?vehicleSpecs[p.ride.kind].length:1)*.51)
      const target=move(p,p.yaw,12)
      this.lights.position.set(at.x,p.y+1.05,at.z)
      this.lights.target.position.set(target.x,p.grounded?groundY(target.x,target.z):p.y,target.z)
      this.lights.intensity=night?80:0
    }
    this.library.update(cam,time,light)
    this.classRoom.update(cam,time,light,game.seminar.round)
    this.paper.update(game.seminar.round,time,hero.rightHand,this.classRoom.hand)
    this.dining.visible=inFourth(cam,11)||inEthnic(cam,9)||insideYishan(cam,17)||!!inShop(cam.x,cam.z,25)||inDiner(cam.x,cam.z,22)||inFirst(cam.x,cam.z,21)
    this.meals.update(cam,game.canteen,light,insideYishan(cam,17))
    if(this.dining.visible){
      for(const guest of this.guests){
        const {person,sitting,shift}=guest
        const near=person.root.position.distanceToSquared(cam)
        person.root.visible=near>.68&&near<(light?324:865)&&((abovePad(cam)<LEVEL)===(abovePad(person.root.position)<3))
        if(person.root.visible)person.pose(sitting?'bench':sin(time*.86+shift)>.73?'wave':'idle',time+shift)
      }
    }
    // A bounded close-up cast. Spread new skeletons over frames and leave a
    // gap between entry/exit thresholds to avoid rebuilding on camera bob.
    city.visitorView.candidates.length=0
    let added=false
    for(let i=0;i<this.walkers.length;i++){
      const n=crowd.peers[i],u=this.walkers[i],d=dist(cam,n)
      const visible=d>.46&&d<(light?47:82)&&(!active?.descent||!onCourse(n))&&(!n.npc||!active)&&(!menu||d>6.4)&&(!menu||n.z<2||abs(n.x)>9)
      u.root.visible=visible
      this.walkersShade[i].visible=visible&&d<38
      let visitor=this.visitors.get(i)
      if(visitor&&(light||rain||d>17)){
        visitor.release()
        this.visitors.delete(i)
        visitor=undefined
      }
      if(!visible)continue
      const foot=walkingSurface(n.x,n.z)
      if(!visitor&&!added&&!light&&!rain&&d<12&&this.visitors.size<6){
        visitor=city.avatar.visitor(u)
        if(visitor){this.visitors.set(i,visitor);added=true}
      }
      const speed=visitor&&n.moving&&dt>0?min(6,dist(u.root.position,n)/dt):0
      u.root.position.set(n.x,foot+.072,n.z)
      this.walkersShade[i].position.set(n.x,foot+.109,n.z)
      this.walkersShade[i].rotation.set(-PI/2-grade(n.x,n.z,0),0,grade(n.x,n.z,PI/2),'ZXY')
      u.root.rotation.set(0,PI-n.angle,0,'YXZ')
      if(n.reaction){
        const {kind,time:t}=n.reaction
        if(kind==='fall'){
          const {down,lift}=reactionFrame(n.reaction)
          u.root.rotation.x=-1.46*down
          u.root.position.y+=.158*down+lift
        }
        const reaction={kind:kind==='wave'?'wave':'hit',time:kind==='fall'?min(.27,t):t} as const
        if(visitor)visitor.step(0,dt,reaction)
        else u.pose(reaction.kind,reaction.time)
        continue
      }
      const mode:PersonMode=menu&&n.npc?'idle':n.talk>0||n.npc&&d<9?'wave':n.panic>0?'panic':!n.moving?'idle':n.running?'run':'walk'
      if(visitor){
        // Leave falls and other reactions above out of the upright bound.
        visitor.step(speed,dt,mode==='wave'?{kind:'wave',time:n.clock%1.8}:undefined)
        // A cockpit mirror samples the previous main pass's shadow map.
        if(!inside)city.visitorView.candidates.push(u.root)
      }else u.pose(mode,n.npc?time:n.clock,1,undefined,rain&&mode!=='panic'&&mode!=='run'&&outside(n.x,n.z,foot))
    }
    for(let i=0;i<this.cats.length;i++){
      const c=this.cats[i],v=crowd.pets[i]
      c.root.visible=dist(cam,v)<52&&(!active?.descent||!onCourse(v))
      if(!c.root.visible)continue
      c.root.position.set(v.x,.084+walkingSurface(v.x,v.z),v.z)
      c.root.rotation.y=PI-v.angle;c.pose(time,v.run)
    }
    this.moving.forEach(({v,driver},i)=>{
      const t=crowd.traffic[i]
      v.root.visible=dist(cam,t)<(light?61:105)&&(!active?.descent||!onCourse(t,1.9))&&(!menu||dist(t,p)>11)&&!enclosesCamera(cam,t,t.kind)
      if(!v.root.visible)return
      v.root.position.set(t.x,groundY(t.x,t.z)+.063,t.z);v.root.rotation.set(-grade(t.x,t.z,t.yaw),PI-t.yaw,-grade(t.x,t.z,t.yaw+PI/2),'YXZ')
      v.update(time,t.speed,0,!t.speed,night,rain)
      sit(driver,v,t.kind,time,t.speed)
    })
    this.city.lamps.patrol(crowd.police,time)
    this.patrols.forEach(({v,driver,glow},i)=>{
      const t=crowd.police[i]
      v.root.visible=!!t&&!enclosesCamera(cam,t,'patrol')
      if(!t||!v.root.visible)return
      v.root.position.set(t.x,groundY(t.x,t.z)+.064,t.z);v.root.rotation.set(-grade(t.x,t.z,t.yaw),PI-t.yaw,-grade(t.x,t.z,t.yaw+PI/2),'YXZ')
      const tick=time+i*.153
      glow.position.set(Math.floor(tick*5)%2?.357:-.357,2.188,.54)
      glow.material.opacity=(.438+.51*city.sky.night)*(.55+.45*Math.abs(Math.sin(tick*5*PI)))
      v.update(tick,t.v,t.steer,t.braking,true,rain);sit(driver,v,'patrol',time,t.v)
    })
    const match=active?.job.id==='football'
    this.keeper.visible=match
    if(match){
      const {x,z}=game.park.keeper
      this.keeper.position.set(x,groundY(x,z)+.072,z)
    }
    this.rival.root.visible=active?.job.id==='race'
    const best=active?.climb?.best
    if(this.echo)this.echo.v.root.visible=false
    if(active&&best&&active.countdown===0&&active.elapsed*10<best.trail.length-1){
      const t=active.elapsed*10,i=Math.floor(t),a=best.trail[i],b=best.trail[i+1],k=t-i
      const x=lerp(a[0],b[0],k),z=lerp(a[2],b[2],k),yaw=a[3]+wrap(b[3]-a[3])*k
      const delta=dist({x,z},p)
      if(delta>1.49&&delta<72&&dist(cam,{x,z})>1.91){
        if(!this.echo){
          const v=createVehicle('bike'),actor=city.avatar.create(true)
          v.root.add(actor.root)
          const paint=new T.MeshBasicMaterial({color:0x5fffea,opacity:.39,depthWrite:false,transparent:true})
          v.root.traverse(m=>{if(m instanceof T.Mesh){m.material=paint;m.castShadow=m.receiveShadow=false}})
          this.root.add(v.root)
          this.echo={v,actor}
        }
        const {v,actor}=this.echo,speed=Math.hypot(a[0]-b[0],a[2]-b[2])*10
        v.root.visible=true
        v.root.position.set(x,groundY(x,z)+.075,z)
        v.root.rotation.set(-grade(x,z,yaw),PI-yaw,0,'YXZ')
        v.update(active.elapsed,speed,0,false,false);sit(actor,v,'bike',active.elapsed,speed)
      }
    }
    const list=active?.descent?game.journal.hillLap:game.journal.lap
    this.ghost.visible=(this.rival.root.visible||!!active?.descent)&&list.length>1
    if(active&&this.rival.root.visible){
      const p=trackAt(active.elapsed/RIVAL_TIME),offset=move(p,p.yaw,0,1.78)
      this.rival.root.position.set(offset.x,groundY(offset.x,offset.z)+.062,offset.z)
      this.rival.root.rotation.y=PI-p.yaw
      this.rival.update(time,active.countdown?0:9.1,0,false,night)
      sit(this.racer,this.rival,'bike',time,9.1)
    }
    if(this.ghost.visible&&active){
      const i=min(list.length-1,Math.floor(active.elapsed*10)),a=list[i],b=list[min(i+1,list.length-1)],k=active.elapsed*10%1
      const x=lerp(a[0],b[0],k),z=lerp(a[2],b[2],k),yaw=a[3]+wrap(b[3]-a[3])*k
      this.ghost.position.set(x,.09+Math.max(groundY(x,z),lerp(a[1],b[1],k)),z)
      this.ghost.rotation.set(-grade(x,z,yaw),PI-yaw,0,'YXZ')
      if(dist(this.ghost.position,game.p)<1.63||active.elapsed*10>=list.length)this.ghost.visible=false
    }
    const temp=this.holder
    for(const mesh of this.props.values())mesh.count=0
    for(const v of game.park.things){
      if(dist(v,cam)>(light?64:112)||active?.descent&&onCourse(v,.45))continue
      const m=this.props.get(v.kind)!
      temp.position.set(v.x,.085+groundY(v.x,v.z)+v.y+details(v),v.z)
      temp.rotation.set(v.rot,PI-v.yaw,0,'YXZ');temp.updateMatrix()
      m.setMatrixAt(m.count++,temp.matrix)
    }
    for(const mesh of this.props.values())mesh.instanceMatrix.needsUpdate=true
    while(this.planes.length<game.park.planes.length){
      const k=new T.Group();k.add(this.glider.children[0].clone(),this.goldGlider.children[0].clone());k.scale.setScalar(.119);this.root.add(k);this.planes.push(k)
    }
    for(let i=0;i<this.planes.length;i++){
      const m=this.planes[i],v=game.park.planes[i]
      m.visible=!!v
      if(v){m.children[0].visible=!game.seminar.gold;m.children[1].visible=game.seminar.gold;m.position.set(v.x,v.y,v.z);m.rotation.set(-.04,Math.atan2(v.vx,v.vz),.24*sin(v.life*3),'YXZ')}
    }
  }
}
