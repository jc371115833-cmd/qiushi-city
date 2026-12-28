import * as T from 'three'
import {ballRadius,northGoal} from '../world/sports/athletics'
import {insidePing} from '../world/sports/pingHall'
import {insideTheatre} from '../world/buildings/theatre'
import {insideScience} from '../world/buildings/scienceHall'
import {insideLibrary,libPoint,localLibrary,flights,levels,treadHeight} from '../world/buildings/library'
import {padY} from '../world/grades'
import {grade,groundY} from '../world/relief'
import {type Game} from '../game'
import {type City} from './city'
import {type Event,type FXType} from '../state'
import {type V2,PI,TAU,cos,sin,abs,hypot,move,dist,heading,rng,min,max,clamp,sample} from '../math'
import {SEALS} from '../world/places'
import {Geo,canvasMap,basicMat} from './core/mesh'
import {JOBS} from '../content'
import {RaceFlags} from './sports/raceFlags'
import {RollPages} from './sports/rollPages'
import {Sparks} from './theatre/sparks'
import {inFirst} from '../world/dining/refectory'
import {inFourth} from '../world/dining/fourth'
import {inEthnic} from '../world/dining/ethnic'
import {insideYishan} from '../world/dining/yishan'
import {inDiner} from '../world/dining/dining'

type Particle={x:number,y:number,z:number,vx:number,vy:number,vz:number,angle:number,color:T.Color,lifetime:number,t:number,size:number,gravity:number,drag:number,kind:FXType}
const colors=['#fff9cd','#ffd04a','#ff5935','#fff9ef','#7af2d5','#ff87bd','#70bcff']
function ring(color:string,r:number,width:number,segments=64){
  const g=new T.RingGeometry(r-width,r,segments)
  const m=new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false})
  const obj=new T.Mesh(g,m)
  return obj
}
function gates(){
  const root=new T.Group(),halo=new T.Group(),arch=new T.Group()
  for(let i=0;i<2;i++){
    const k=ring(i?'#fecc31':'#ffffff',i?1:.89,i?.065:.021,72)
    halo.add(k)
  }
  const stripe=canvasMap(16,128,c=>{
    const v=c.createLinearGradient(0,0,0,128)
    v.addColorStop(0,'rgba(255,234,91,0)');v.addColorStop(.68,'rgba(255,213,56,.28)');v.addColorStop(1,'rgba(255,195,45,.61)')
    c.fillStyle=v;c.fillRect(0,0,16,128)
  })
  const cylinder=new T.Mesh(new T.CylinderGeometry(1,1,1,56,1,true),new T.MeshBasicMaterial({map:stripe,transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false}))
  cylinder.position.y=.5
  const floor=ring('#ffda3a',1,.046)
  floor.rotation.x=-PI/2
  arch.add(cylinder,floor)
  const outer=ring('#fffbd5',.9,.016);outer.rotation.x=-PI/2;arch.add(outer)
  root.add(arch,halo)
  return {root,halo,arch}
}
function trail(){
  const g=new Geo()
  for(const s of [1,-1]){
    g.quad([.439*s,0,-.089],[0,0,.313],[0,0,.008],[.439*s,0,-.394],'#654711')
    g.quad([.399*s,.002,-.101],[0,.002,.269],[0,.002,.054],[.399*s,.002,-.31],'#ffda46')
    g.quad([.399*s,.003,-.101],[0,.003,.269],[0,.003,.225],[.399*s,.003,-.145],'#fff7be')
  }
  return new T.InstancedMesh(g.geometry(),basicMat({side:T.DoubleSide,transparent:true,opacity:.92,depthWrite:false}),60)
}
function token(){
  const root=new T.Group(),g=new Geo()
  g.pole(0,-.065,0,.421,.421,.131,'#cf6e1c',12)
  g.pole(0,-.073,0,.384,.384,.154,'#ffcd42',12)
  const medal=g.mesh(basicMat(),false)
  medal.rotation.x=PI/2;root.add(medal)
  const map=canvasMap(128,128,c=>{
    c.strokeStyle='#fff2b2';c.lineWidth=5;c.beginPath();c.arc(64,64,60,0,TAU);c.stroke()
    c.fillStyle='#71371b';c.font='96px Brush';c.textBaseline='middle';c.textAlign='center';c.fillText('求',64,66)
  })
  const face=new T.Mesh(new T.PlaneGeometry(.721,.721),new T.MeshBasicMaterial({map,alphaTest:.27}))
  face.position.z=.086
  const back=face.clone();back.position.z=-.086;back.rotation.y=PI
  root.add(face,back)
  return root
}
export class Effects{
  readonly group=new T.Group()
  private sparks=new Sparks()
  private marks=token()
  private stamps=SEALS.map(()=>this.marks.clone())
  private gate=gates()
  private sheets?:RollPages
  private pennants?:RaceFlags
  private waves=[ring('#ffee80',1,.023),ring('#b8fff1',1,.014)]
  private echo=0
  private path=trail()
  private particles:Particle[]=[]
  private deck=new T.InstancedMesh(new T.BoxGeometry(1,1,.32),new T.MeshBasicMaterial({transparent:true,opacity:.97}),960)
  private random=rng(392)
  private tmp=new T.Object3D()
  private glows=JOBS.map(job=>{
    const obj=ring(job.color,1.14,.066,48)
    obj.rotation.x=-PI/2;obj.position.set(job.x,groundY(job.x,job.z)+.14,job.z);return obj
  })
  private skidLength=386
  private skid=new T.InstancedMesh(new T.PlaneGeometry(.147,.61).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x201e1b,opacity:.39,transparent:true,depthWrite:false}),this.skidLength)
  private index=0
  private driftTime=0
  private leafTime=0
  private nextBoost=0
  private aimTrail=new T.InstancedMesh(new T.SphereGeometry(.1,6,4),new T.MeshBasicMaterial({color:'#ffdf48'}),24)
  constructor(private city:City,private game:Game){
    this.group.add(...this.stamps,...this.glows,this.sparks.obj,this.gate.root,this.path,this.deck,this.skid,this.aimTrail,...this.waves)
    this.deck.count=this.path.count=this.skid.count=this.aimTrail.count=0
    this.deck.frustumCulled=this.path.frustumCulled=this.skid.frustumCulled=this.aimTrail.frustumCulled=false
    this.city.scene.add(this.group)
  }
  emit({x,y,z,size,kind}:Extract<Event,{type:'fx'}>){
    if(kind==='wave'){
      this.echo=.69
      for(const w of this.waves){w.position.set(x,y,z);w.rotation.x=-PI*.5}
      return
    }
    const random=this.random,fire=kind==='firework',hearts=kind==='heart',smoke=kind==='smoke'||kind==='dust',leaf=kind==='leaf'
    const miniature=!!this.game.rc.run&&(kind==='dust'||kind==='spark')
    const n=fire?130:leaf?1:hearts?12:smoke?6:Math.round(14*size)
    const family=sample(random,colors)
    for(let i=0;i<n;i++){
      const a=TAU*random(),theta=Math.acos(random()*2-1)
      const v=(.38+random())*(miniature?.778:fire?12.6:leaf?.42:hearts?.88:smoke?1.55:1.94*size)
      const t=(.61+random()*.79)*(miniature?.31:fire?1.84:leaf?4.86:smoke?.47:kind==='spark'?.42:1.09)
      const color=fire?i%6===0?'#ffffdf':family:kind==='heart'?'#ff6685':leaf?sample(random,['#989c44','#caa442','#849747','#cf943b']):smoke?'#d5d2bd':kind==='spark'?'#ffcb46':kind==='paper'?'#fef6e5':sample(random,colors)
      const bright=fire?2:1
      this.particles.push({x,y,z,vx:cos(a)*v*sin(theta),vy:miniature?.179+random()*(smoke?.44:1.5):fire?cos(theta)*v:leaf?-.51:hearts?1.4:smoke?random()*1.8:1+random()*4.6,
        vz:sin(a)*v*sin(theta),angle:a,color:new T.Color(color).multiplyScalar(bright),lifetime:t,t,size:(.62+random()*.7)*(miniature?.022:fire?.53:leaf?.093:smoke?.156:.11),
        gravity:fire?3.3:leaf?.17:hearts?.32:smoke?.25:7.15,drag:fire?.36:leaf?.02:1.12,kind})
    }
    if(this.particles.length>958)this.particles.splice(0,this.particles.length-958)
  }
  private marksOnFloor(time:number,quiet:boolean){
    const {game}=this,{p,active}=game,g=game.goal,cam=this.city.camera.position
    for(let i=0;i<SEALS.length;i++){
      const [x,z]=SEALS[i],obj=this.stamps[i]
      obj.visible=!active?.descent&&!game.journal.seals.includes(i)&&hypot(cam.x-x,cam.z-z)<58
      if(obj.visible){
        obj.position.set(x,groundY(x,z)+1.21+.115*sin(3*time+i),z)
        obj.rotation.y=time*1.7+i
        obj.rotation.z=.15
      }
    }
    for(const [i,mesh] of this.glows.entries()){
      mesh.visible=!active&&dist(JOBS[i],p)<44
      mesh.material.opacity=game.isLocked(JOBS[i])?.26:.75+.21*sin(time*3)
    }
    this.gate.root.visible=!!g&&!active?.meetup&&!active?.climb&&!active?.cargo&&!active?.descent&&active?.job.id!=='football'&&active?.job.id!=='escape'&&g.kind!=='pet'
    if(g){
      this.gate.halo.visible=g.kind==='air'
      this.gate.arch.visible=g.kind!=='air'
      this.gate.root.position.set(g.x,(g.y??groundY(g.x,g.z))+.141,g.z)
      const r=g.kind==='photo'?4:min(6.6,g.r*.84)
      this.gate.arch.scale.set(r,2.85+.31*sin(time*3.1),r)
      this.gate.halo.scale.setScalar(g.r)
    }
    const temp=this.tmp
    let n=0
    if(game.options.assist&&game.books.available&&!quiet){
      const leg=game.books.leg
      if(leg&&!game.books.reading&&leg.length>2.36&&!game.books.near(game.books.target!)){
        let a:V2=p,station=0
        for(const waypoint of leg.path){
          const b=libPoint(waypoint.u,waypoint.d),len=dist(a,b),yaw=heading(a,b)
          if(station>20||n>=56)break
          for(let t=len-.32;t>0&&n<56;t-=1.362){
            const s=station+t
            if(s<1.17||s>20)continue
            const spot=move(a,yaw,t),{u,d}=localLibrary(spot)
            let h=levels[leg.level] as number
            if(leg.level===1&&d<3.25)h=levels[0]
            for(const stair of flights){
              if(leg.level!==stair.bottom&&leg.level!==stair.top)continue
              if(abs(u-stair.u)<stair.w*.5&&d>min(stair.from,stair.to)&&d<max(stair.from,stair.to))h=treadHeight(stair,d)
            }
            temp.position.set(spot.x,padY(spot.x,spot.z)+h+.049,spot.z)
            temp.rotation.set(0,PI-yaw,0)
            const k=.454*(1+.127*sin(s*1.401-time*5))
            temp.scale.set(k,1,k*.94);temp.updateMatrix();this.path.setMatrixAt(n++,temp.matrix)
          }
          station+=len;a=b
        }
      }
    }else if(game.options.assist&&!p.gliding&&!active?.descent&&!quiet&&game.route.length>1){
      let a:V2=p,station=0
      const spacing=game.p.ride?5.2:3.85
      for(let i=1;i<game.route.length&&n<56;i++){
        const b=game.route[i],d=dist(a,b)
        if(station>68)break
        const yaw=heading(a,b)
        // Measure back from the next vertex. The marks stay fixed to
        // the pavement as the front wheel advances into a new segment.
        for(let t=d-1.47;t>=.45&&n<56;t-=spacing){
          const s=station+t
          if(s<3.16||s>68)continue
          if(active?.climb&&active.climb.course.flags.some(f=>f.s-active.climb!.s-s<10&&f.s-active.climb!.s-s> -1.4))continue
          const u=move(a,yaw,t)
          const slope=grade(u.x,u.z,yaw),bank=grade(u.x,u.z,yaw+PI/2)
          temp.position.set(u.x,groundY(u.x,u.z)+.132,u.z)
          temp.rotation.set(-slope,PI-yaw,-bank,'YXZ')
          const k=(p.ride?1.58:1.18)*(1+.118*sin(s*.41-time*4.38))*clamp((68-s)/12)
          temp.scale.set(k,1,k*1.26);temp.updateMatrix();this.path.setMatrixAt(n++,temp.matrix)
        }
        a=b;station+=d
      }
    }
    this.path.count=n;this.path.instanceMatrix.needsUpdate=true
  }
  update(time:number,dt:number,quiet:boolean,camYaw:number){
    const game=this.game,p=game.p,tmp=this.tmp
    if(this.echo>0)this.echo-=dt
    for(const [i,w] of this.waves.entries()){
      const u=clamp((.69-this.echo-i*.116)/.561)
      w.visible=!quiet&&u>0&&u<1
      if(!w.visible)continue
      w.scale.setScalar(.55+12*u*(2-u))
      w.material.opacity=(1-u)*.848
    }
    for(const obj of [this.gate.root,this.path,...this.glows,...this.stamps])obj.visible=!quiet
    if(!quiet)this.marksOnFloor(time,quiet)
    const climb=!quiet&&game.active?.climb
    if(climb){
      if(!this.pennants){this.pennants=new RaceFlags();this.group.add(this.pennants.root)}
      this.pennants.update(climb,this.city.camera.position,time)
    }
    if(this.pennants)this.pennants.root.visible=!!climb
    const descent=!quiet&&game.active?.descent
    if(descent){
      if(!this.sheets){this.sheets=new RollPages();this.group.add(this.sheets.root)}
      this.sheets.update(descent,this.city.camera.position,time)
    }
    if(this.sheets)this.sheets.root.visible=!!descent
    if(p.sliding&&time-this.driftTime>.023&&abs(p.steer)>.15){
      this.driftTime=time
      for(const side of p.ride&&['bike','scooter'].includes(p.ride.kind)?[0]:[-.7,.7]){
        const at=move(p,p.yaw,-1.25,side)
        tmp.position.set(at.x,groundY(at.x,at.z)+.099,at.z);tmp.rotation.set(grade(at.x,at.z,p.yaw),-p.yaw,0,'YXZ');tmp.scale.setScalar(1);tmp.updateMatrix()
        this.skid.setMatrixAt(this.index,tmp.matrix)
        this.index=(this.index+1)%this.skidLength
        this.skid.count=min(this.skidLength,this.skid.count+1)
        this.skid.instanceMatrix.needsUpdate=true
        this.emit({type:'fx',kind:'smoke',...at,y:groundY(at.x,at.z)+.14,size:.67})
      }
    }
    if(p.boosting&&time-this.nextBoost>.074){
      const a=move(p,p.yaw,-1.08)
      this.nextBoost=time
      this.emit({type:'fx',kind:'spark',...a,y:p.y+.34,size:.18})
    }
    if(!quiet&&!inFourth(p,1)&&!inEthnic(p,1)&&!insideYishan(p,1)&&!insidePing(p,2)&&!insideTheatre(p,3)&&!insideLibrary(p,5)&&!insideScience(p,5)&&time-this.leafTime>.21&&p.y-groundY(p.x,p.z)<9&&!inDiner(p.x,p.z)&&!inFirst(p.x,p.z)){
      this.leafTime=time
      const t=this.random()*TAU,r=this.random()*16
      this.emit({type:'fx',kind:'leaf',x:p.x+r*cos(t),y:groundY(p.x,p.z)+4.8+this.random()*3.3,z:p.z+r*sin(t),size:.2})
    }
    let k=0
    for(const q of this.particles){
      q.t-=dt
      if(q.t<=0)continue
      q.vy-=dt*q.gravity;q.vx*=1-q.drag*dt;q.vz*=1-q.drag*dt
      q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt
      const floor=groundY(q.x,q.z)+.14
      if(q.y<floor){q.y=floor;q.vy=abs(q.vy)*.32}
      if(q.kind==='firework'){this.sparks.add(q);continue}
      if(k>=this.deck.instanceMatrix.count)continue
      tmp.position.set(q.x,q.y,q.z);tmp.rotation.set(q.angle+q.t*4,q.angle,q.t*5)
      // With a bumper-height lens a chip crossing the eye can cover the car.
      const fade=game.rc.run?clamp((this.city.camera.position.distanceTo(tmp.position)-.47)*1.7):1
      const s=q.size*clamp(q.t*3)*fade
      tmp.scale.set(s,s*.68,s);tmp.updateMatrix()
      this.deck.setMatrixAt(k,tmp.matrix);this.deck.setColorAt(k,q.color);k++
    }
    this.sparks.publish()
    this.particles=this.particles.filter(q=>q.t>0)
    this.deck.count=k;this.deck.instanceMatrix.needsUpdate=true
    if(this.deck.instanceColor)this.deck.instanceColor.needsUpdate=true
    this.aimTrail.count=0
    if(!quiet&&game.park.nearBall(p)&&!p.ride){
      const b=game.park.ball,f=game.park.charge
      let yaw=camYaw
      if(game.active?.job.id==='football'){
        const target=heading(b,northGoal)
        const diff=Math.atan2(sin(target-yaw),cos(target-yaw))
        if(abs(diff)<.38)yaw+=diff*.47
      }
      for(let i=0;i<17;i++){
        const d=(i+1)*.8,t=d/(18.1+12*f),v=move(b,yaw,d)
        tmp.position.set(v.x,groundY(v.x,v.z)+max(ballRadius,.168+ballRadius+(3.1+4.4*f)*t-6.4*t*t),v.z)
        tmp.scale.setScalar(1-i/24);tmp.updateMatrix();this.aimTrail.setMatrixAt(i,tmp.matrix)
      }
      this.aimTrail.count=17;this.aimTrail.instanceMatrix.needsUpdate=true
    }
  }
}
