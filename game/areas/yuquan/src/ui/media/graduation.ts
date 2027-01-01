import * as T from 'three'
import {guestRigOf} from '../../../../../engine/avatar/guests'
import {createPerson,createCat,type Person} from '../../art/people/people'
import {type City} from '../../art/city'
import {Batch,Geo,flatMat,shadow,textPlate,type P3} from '../../art/core/mesh'
import {type Game} from '../../game'
import {clamp,PI,TAU,rng,sin,lerp,smooth,sample} from '../../math'
import {download} from '../ui'
import {hallPos,axis} from '../../world/buildings/theatre'
import {groundY} from '../../world/relief'

// The group faces the camera on the inlaid circle in front of the theatre.
const photoD=6.41,mark=hallPos(0,photoD),datum=groundY(mark.x,mark.z)
const gold='#fbca56',gown='#172637',rope='#68472d'
export const SCREEN_TIME=9.8,PHOTO_AT=7.18
function mortarboard(){
  // The underside of the board is the origin, in metres.
  const g=new Geo()
  g.pole(0,-.048,0,.135,.138,.1,gown,18)
  g.pole(0,-.074,0,.138,.138,.015,'#8d4a45',18)
  g.box(0,.013,0,.356,.026,.356,gown,PI/4)
  g.pole(0,.026,0,.017,.017,.012,gold,10)
  g.rod([0,.04,0],[.178,.029,.059],.007,.007,gold,6)
  g.rod([.178,.029,.059],[.177,-.101,.088],.006,.007,gold,6)
  g.pole(.177,-.135,.088,.019,.008,.074,gold,9)
  const hat=g.mesh(flatMat())
  hat.name='毕业学士帽'
  return hat
}
function wearHat(actor:Person,template:T.Mesh){
  const {root,controls:{head,eyes}}=actor
  const guest=guestRigOf(root)
  if(guest){
    // Firefighters and soldiers already wear helmets. Tall costume
    // headpieces also need more clearance than the mortarboard allows.
    let helmet=false
    root.traverseVisible(part=>{
      if(part instanceof T.Mesh&&[part.material].flat().some(m=>m.name.endsWith('_helmet')))helmet=true
    })
    if(helmet||(guest.frame?.crown??0)>.2)return
  }
  const hat=template.clone()
  const hair=root.getObjectByName('Hazumi')?.getObjectByName('HairCrown')
  if(hair instanceof T.Mesh&&hair.geometry.boundingBox){
    const bounds=hair.geometry.boundingBox
    bounds.getCenter(hat.position)
    hat.position.y=bounds.max.y+.01
    hair.add(hat)
    return
  }
  if(guest)guest.faceCenter(hat.position)
  else eyes.getWorldPosition(hat.position)
  head.worldToLocal(hat.position)
  hat.position.y+=(guest?.frame?.crown??.13)+.015
  hat.position.z-=.09
  head.add(hat)
  // Imported rigs have different neck lengths and units. Preserve the
  // fitted size and follow the actual skull throughout the jump.
  guest?.head.attach(hat)
}
function sceneDecoration(city:City){
  const {s}=city,group=new T.Group(),b=new Batch(),v=b.get(s.plain),trim=b.get(s.trim),light=b.get(s.lit)
  const random=rng(4821)
  const panels=['#00586c','#f76843','#ffcc49','#276288','#f0e7cf','#f18e65']
  const bulb=(p:P3,size:number)=>light.ellipsoid(...p,size,size*1.16,size,'#fff0a2',8,5)
  for(const side of [-1,1]){
    const x=side*3.42
    v.pole(x,.14,-.84,.065,.042,3.41,rope,10)
    v.pole(x,.08,-.84,.232,.189,.13,gown)
    v.pole(x,3.54,-.84,.096,.022,.21,gold)
    for(let k=0;k<3;k++){
      const pt:P3=[x+side*(.07+k*.33),1.63+random()*.84,-1.4+random()*.42]
      trim.rod([x,.23,-.84],pt,.008,.006,'#ead8bf',4)
      v.ellipsoid(...pt,.219,.289,.214,panels[k+(side>0?2:0)],14,9)
      v.ellipsoid(pt[0]-.102,pt[1]+.144,pt[2]+.162,.036,.046,.028,'#f3e8d7',6,5)
    }
    const pennant=textPlate(side<0?'求 是':'创 新',.579,1.504,{bg:side<0?'#006781':'#bc462d',color:'#fff9cc',sub:'YUQUAN',width:160,border:'#f6cb79',emissive:.53})
    pennant.position.set(side*2.9,1.691,-1.55);pennant.rotation.y=-side*.13
    group.add(pennant)
    v.box(side*2.9,1.38,-1.64,.054,2.286,.054,rope)
  }
  const string=(t:number,h:number,arc:number,z:number):P3=>[lerp(-3.42,3.42,t),h-arc*4*t*(1-t),z]
  for(const [k,n] of [26,17].entries()){
    const get=(i:number)=>string(i/n,k?3.49:3.36,k?.33:.744,k?-.91:-.81)
    for(let i=0;i<n;i++){
      const p=get(i),q=get(i+1),m=get(i+.5)
      v.rod(p,q,.014,.014,rope,5)
      if(k)trim.tri(get(i+.11),get(i+.89),[m[0]+.059,m[1]-.346,m[2]+.078],panels[(i*5+1)%panels.length])
      else{
        v.pole(p[0],p[1]-.067,p[2],.037,.027,.09,gown,7)
        bulb([p[0],p[1]-.109,p[2]],.06)
      }
    }
  }
  for(let k=0;k<92;k++){
    const u=random()*9-4.5,z=random()*3.7-2.1
    v.flat(u,.144+random()*.006,z,.043+random()*.032,.101,sample(random,panels),random()*TAU)
  }
  b.finish(group)
  return group
}
// Keep the classmates and stage between screenings. Only the centre slot
// borrows the current player's outfit, for the duration of this photo.
export class Graduation{
  readonly root=new T.Group()
  private lamp=new T.SpotLight(0xffedd3,38,16,.88,.45,1.56)
  private cast:(Person|undefined)[]=[]
  private cat=createCat(0)
  private hat=mortarboard()
  private temp=new T.Vector3()
  private path=new T.Vector3()
  private time=0
  private card=''
  private random=rng(667)
  get ready(){return this.card.length>0}
  constructor(private city:City,private game:Game){
    this.root.visible=false
    this.root.position.set(mark.x,datum-.073,mark.z)
    this.root.rotation.y=-axis
    this.root.add(sceneDecoration(city))
    city.scene.add(this.root)
    this.lamp.position.set(-1.866,4.265,3.344);this.lamp.target.position.set(0,1.21,0)
    this.root.add(this.lamp,this.lamp.target)
    // The classmates' baseball caps are baked into their meshes. Pick
    // bareheaded outfits so a second visor never shows under the board.
    this.cast=[9,6,undefined,1,18].map((id,i)=>{
      const foot=shadow(1.02,1.18)
      foot.position.set((i-2)*.931,.152,.09-.098*(i-2)**2)
      this.root.add(foot)
      if(id===undefined)return
      const actor=createPerson(id)
      wearHat(actor,this.hat)
      this.root.add(actor.root)
      return actor
    })
    this.cat.root.position.set(.475,.127,.768)
    this.cat.root.rotation.y=-.28
    this.cat.root.scale.setScalar(1.161)
    const paw=shadow(.84,.78);paw.position.set(.475,.155,.708)
    this.root.add(this.cat.root,paw)
  }
  start(){
    this.finish()
    this.time=0;this.card='';this.random=rng(667)
    const me=this.city.avatar.create()
    wearHat(me,this.hat)
    this.cast[2]=me;this.root.add(me.root)
    this.root.visible=true;this.root.updateMatrixWorld(true)
  }
  finish(){
    this.root.visible=false
    const me=this.cast[2]
    if(!me)return
    this.cast[2]=undefined
    me.root.removeFromParent()
    me.dispose()
  }
  private view(time:number,camera:T.PerspectiveCamera){
    const {root}=this
    if(time<3.6){
      const t=smooth(clamp(time/3.6))
      const from=hallPos(-13+14*t,-22+13*t),target=hallPos(0,24.5-7*t)
      camera.position.set(from.x,datum+25-15*t,from.z)
      camera.lookAt(target.x,datum+14.2-6.2*t,target.z)
      camera.fov=57+Math.max(0,1.31-camera.aspect)*14
    }else{
      const t=clamp((time-3.6)/3.58)
      const z=(5.49-.73*smooth(t))*Math.max(1,1.37/camera.aspect)
      this.path.set(1.68*(1-smooth(t)),.924-.124*t,z).applyMatrix4(root.matrixWorld)
      this.temp.set(0,1.577+.22*(1-t),.04).applyMatrix4(root.matrixWorld)
      camera.position.copy(this.path);camera.lookAt(this.temp)
      camera.fov=48.5+clamp(1.26-camera.aspect)*7
    }
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
  }
  update(t:number,dt:number){
    const old=this.time,g=this.game
    this.time=t
    this.view(t,this.city.camera)
    for(const [i,actor] of this.cast.entries()){
      if(!actor)continue
      const shift=i-2
      const hop=clamp((t-6.847+i*.029)/.7)
      const power=4*hop*(1-hop)
      const jump=power*(i===2?.205:i===0?.181:0)
      actor.root.position.set(shift*.931,.128-.003*shift+jump,.09-.098*shift*shift)
      actor.root.rotation.y=-shift*.115+.022*sin(t+i)
      actor.root.scale.setScalar([.964,1.016,1,.959,.997][i])
      const mode=power>.012&&(i===2||i===0)?'cheer':i===1?'idle':i===4?'dance':'wave'
      actor.pose(mode,t+i*.51,power)
    }
    this.cat.pose(t,false)
    if(old<.12||t<3.6&&this.random()<dt*3.26){
      if(old>=.12||t>=.12){
        g.fx('firework',hallPos((this.random()-.5)*34,19+this.random()*13),datum+17+this.random()*11,3.11)
        g.sfx('firework',.33)
      }
    }
    if(old<3.6&&t>=3.6)g.sfx('ring',.48)
    if(old<6.75&&t>=6.75){
      for(const side of [-1,1]){
        g.fx('confetti',hallPos(2.51*side,photoD+.78),datum+1.55,.92)
      }
    }
  }
  capture(){
    if(this.ready)return
    const {renderer,camera}=this.city
    const w=1600,h=990,ar=camera.aspect
    const size=renderer.getSize(new T.Vector2()),ratio=renderer.getPixelRatio()
    const canvas=document.createElement('canvas')
    canvas.width=w+64;canvas.height=h+191
    const c=canvas.getContext('2d')!
    c.fillStyle='#fff9e9';c.fillRect(0,0,canvas.width,canvas.height)
    try{
      // Keep the whole group in the saved image, including on portrait phones.
      renderer.setPixelRatio(1);renderer.setSize(w,h,false)
      camera.aspect=w/h;this.view(PHOTO_AT,camera)
      this.city.draw();c.drawImage(renderer.domElement,32,32)
    }finally{
      camera.aspect=ar;this.view(this.time,camera)
      renderer.setPixelRatio(ratio);renderer.setSize(size.x,size.y,false)
    }
    const j=this.game.journal
    c.save()
    c.fillStyle='#183345';c.textBaseline='middle';c.font='51px Race, Brush, STKaiti, serif'
    c.fillText('GTA：求是之城',58,h+111,308)
    c.fillStyle='#c75237';c.fillRect(384,h+83,97,54)
    c.fillStyle='#fff8de';c.font='40px Brush, serif';c.fillText('玉泉',392,h+113)
    c.fillStyle='#274c56';c.font='bold 34px "Microsoft YaHei", sans-serif';c.fillText('毕业快乐',519,h+92)
    c.font='800 25px Race, Arial';c.fillText('YUQUAN   /   AFTER CLASS',520,h+136)
    c.textAlign='right';c.fillStyle='#1b3b42';c.font='bold 30px "Microsoft YaHei", sans-serif'
    c.fillText('在玉泉走过 '+j.km.toFixed(1)+' 公里　·　完成 '+Object.keys(j.jobs).length+' 项委托',w+2,h+91)
    c.fillStyle='#647777';c.font='23px "Microsoft YaHei", sans-serif'
    c.fillText('永谦学生活动中心　 /　纪念章 '+j.seals.length+'　 /　校园猫 '+j.cats.length+'　 /　'+this.city.avatar.name,w+2,h+136)
    c.restore()
    this.card=canvas.toDataURL('image/jpeg',.956)
  }
  save(){if(this.card)download(this.card,'求是之城-玉泉毕业合影.jpg')}
}
