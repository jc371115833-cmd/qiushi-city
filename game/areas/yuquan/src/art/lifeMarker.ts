import {DoubleSide,Group,Mesh,MeshBasicMaterial,OctahedronGeometry,RingGeometry} from 'three'
import {createPerson,type Person} from './people/people'
import {chapter,type Life} from '../activities/campusLife'
import {PHOTOS,PLACES} from '../world/places'
import {groundY} from '../world/relief'
import {dist,heading,move,PI,type V2} from '../math'
import type {Game} from '../game'

// Keep a single non-colliding guide separate from traffic and the mission cast.
export class LifeMarker{
  readonly root=new Group()
  private lamp=new Mesh(new OctahedronGeometry(.16),new MeshBasicMaterial({color:0xffcf52}))
  private ring=new Mesh(new RingGeometry(.66,.71,48),new MeshBasicMaterial({color:0xffdc79,side:DoubleSide,transparent:true,opacity:.9,depthWrite:false}))
  private person?:Person
  private key=''
  private seed=-1
  private yaw=0
  private g:Game
  constructor(game:Game){
    this.g=game
    this.ring.rotation.x=-PI/2
    this.ring.position.y=.055
    this.lamp.scale.y=1.5
    this.root.add(this.ring,this.lamp)
    this.root.visible=false
    this.root.name='校园生活'
  }
  get point(){return this.root.position}
  set(l:Life){
    const id=l.plan==='day'?l.day:l.letter,key=l.plan+'-'+id
    if(key===this.key)return
    this.key=key
    const scene=chapter(l),seed=scene?.seed??-1
    if(this.person&&seed!==this.seed){
      this.root.remove(this.person.root);this.person.dispose();this.person=undefined
    }
    this.seed=seed
    if(!scene){this.root.visible=false;return}
    const spot=PLACES[scene.place]
    this.yaw=spot.yaw
    let pt:V2=move(spot,spot.yaw,1.2,-1.4)
    if(scene.place===0)pt=seed===-1?PHOTOS[0].from:{x:-.45,z:15.7}
    if(l.plan==='letter'&&l.letter==='seats')pt=move(spot,spot.yaw,0,10)
    if(seed<0)this.yaw=scene.place===0?heading(pt,PHOTOS[0]):spot.yaw
    const {x,z}=this.g.world.clearSpot(pt.x,pt.z,1.36)
    this.point.set(x,groundY(x,z),z)
    if(seed>=0&&!this.person){
      this.person=createPerson(seed)
      this.root.add(this.person.root)
    }
  }
  get near(){
    const {p,nav}=this.g
    return p.grounded&&!p.gliding&&!p.ride&&dist(p,this.point)<=4.3&&Math.abs(p.y-this.point.y)<1.5&&nav.clear(p,this.point,.14)
  }
  visit(){
    const pt=this.point
    if(this.seed<0)return this.g.travel(pt,this.yaw)
    for(const offset of [0,1,-1,2,-2,PI]){
      const aim=move(pt,this.yaw+offset,-2.94)
      const at=this.g.world.clearSpot(aim.x,aim.z,.71,pt)
      if(dist(pt,at)>4||dist(pt,at)<1.9||!this.g.nav.clear(at,pt,.18)||Math.abs(groundY(at.x,at.z)-pt.y)>1.25)continue
      return this.g.travel(at,heading(at,pt))
    }
    return false
  }
  animate(t:number,visible:boolean){
    const p=this.g.p,d=dist(p,this.point)
    this.root.visible=visible&&d<100
    if(!this.root.visible)return
    if(this.person){
      this.person.root.rotation.y=PI-heading(this.point,p)
      this.person.pose(d<4?'present':d<18?'wave':'idle',t,1,undefined,this.g.options.weather==='rain')
    }
    this.lamp.position.y=(this.person?2.5:1.3)+Math.sin(t*2.85)*.085
    this.lamp.rotation.y=t*1.38
    this.ring.scale.setScalar(1+Math.sin(t*3.1)*.065)
  }
}
