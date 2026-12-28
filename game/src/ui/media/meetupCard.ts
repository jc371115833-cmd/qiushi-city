import * as T from 'three'
import type {City} from '../../art/city'
import type {Game} from '../../game'
import type {Result} from '../../state'
import {createPerson} from '../../art/people/people'
import {civilTech} from '../../world/buildings/civilTech'
import {works} from '../../world/buildings/instrumentWorks'
import {meetingFriend} from '../../activities/study/meetup'
import {groundY} from '../../world/relief'
import {duration} from '../../format'
import {heading,PI,rng,type V2} from '../../math'

type Paper=CanvasRenderingContext2D
const navy='#203842',red='#d25138',jade='#187768',cream='#fffae9'

function caption(c:Paper,x:number,y:number,color:string,label:string){
  c.fillStyle=color
  c.beginPath();c.roundRect(x,y,32+label.length*23,43,6);c.fill()
  c.fillStyle='#fffdf5';c.font='bold 22px "Microsoft YaHei",sans-serif'
  c.fillText(label,x+16,y+29)
}
function decorate(c:Paper,result:Result){
  const roll=rng(302)
  c.save()
  c.fillStyle=navy
  c.font='93px Brush,STKaiti,serif'
  c.fillText('我就在楼下',77,143)
  c.lineWidth=9;c.lineCap='round';c.strokeStyle='#f2b940'
  c.beginPath();c.moveTo(89,166);c.quadraticCurveTo(263,151,524,157);c.stroke()
  c.fillStyle=jade;c.font='bold 26px "Microsoft YaHei",sans-serif'
  c.textAlign='right';c.fillText('玉泉校区   /   科工楼 302',1660,97)
  c.fillStyle=navy;c.font='bold 23px "Microsoft YaHei",sans-serif'
  c.fillText('碰头用时  '+duration(result.time,true)+'      位置共享  '+(result.calls||0)+' 次',1660,143)
  c.textAlign='left'
  caption(c,92,214,jade,'阿照 · 土木科技楼')
  caption(c,92,649,red,'麦芽 · 老光仪厂')
  c.translate(1479,1009);c.rotate(-.049)
  c.fillStyle='#ffd45c'
  c.beginPath();c.moveTo(-198,-39);c.lineTo(172,-39);c.lineTo(165,-21);c.lineTo(178,32);c.lineTo(-202,32);c.closePath();c.fill()
  c.font='45px Brush,serif';c.fillStyle=navy;c.fillText('下次请发定位！',-157,12)
  c.restore()
  c.font='bold 32px "Microsoft YaHei",sans-serif';c.fillStyle=navy
  c.fillText('智泉路',83,1137)
  c.fillText('崇德路',445,1137)
  c.strokeStyle=jade;c.lineWidth=4;c.lineCap='round';c.setLineDash([3,11])
  c.beginPath();c.moveTo(203,1125);c.bezierCurveTo(277,1167,320,1071,424,1125);c.stroke();c.setLineDash([])
  c.fillStyle=red
  c.beginPath();c.moveTo(288,1098);c.lineTo(342,1077);c.lineTo(324,1138);c.lineTo(315,1117);c.fill()
  c.strokeStyle=cream;c.lineWidth=3;c.beginPath();c.moveTo(340,1078);c.lineTo(314,1117);c.stroke()
  c.textAlign='right';c.fillStyle=navy;c.font='50px Race,Brush,serif'
  c.fillText('GTA：求是之城',1560,1143)
  c.fillStyle=red;c.fillRect(1578,1101,85,47)
  c.fillStyle=cream;c.font='34px Brush,serif';c.fillText('玉泉',1655,1137)
  for(let i=0;i<11563;i++){
    c.fillStyle=roll()>.5?'#543d1f0d':'#fff6ce21'
    c.fillRect(roll()*1740,roll()*1220,1+roll()*2.4,1+roll()*1.4)
  }
}

// Three stills from the running game. Use a separate cast so the real
// pedestrians, outfit, parked rides and the player's upstairs pose survive.
export function meetupCard(city:City,g:Game,hidden:T.Group[],result:Result,now:number){
  const {camera,renderer,scene}=city
  const paper=document.createElement('canvas'),c=paper.getContext('2d')!
  paper.width=1740;paper.height=1220
  c.fillStyle=cream;c.fillRect(0,0,paper.width,paper.height)
  const initial=camera.clone(),size=renderer.getSize(new T.Vector2()),ratio=renderer.getPixelRatio()
  const poses=[createPerson(6),createPerson(0,true,g.journal.outfit),createPerson(1)]
  const stage=new T.Group(),shown=hidden.map(v=>v.visible)
  for(const actor of poses)stage.add(actor.root)
  scene.add(stage)
  const pose=(i:number,p:V2,facing:V2,wave:boolean,y=groundY(p.x,p.z))=>{
    const actor=poses[i]
    actor.root.visible=true
    actor.root.position.set(p.x,y+.063,p.z)
    actor.root.rotation.y=PI-heading(p,facing)
    actor.pose(wave?'wave':'idle',i+.618)
  }
  const print=(x:number,y:number,w:number,h:number,eye:V2,ey:number,at:V2,ty:number,fov:number)=>{
    renderer.setSize(w,h,false)
    camera.aspect=w/h;camera.fov=fov
    camera.position.set(eye.x,ey,eye.z);camera.lookAt(at.x,ty,at.z)
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
    city.update(10.61,now,0,false,'sun',false,now,'high')
    city.puddles(now)
    const {hemi}=city.sky,ambient=hemi.intensity
    try{
      // Bounce light into the recessed balcony without changing the live sky.
      hemi.intensity*=w>800?1.93:1.22
      city.draw('high')
      c.drawImage(renderer.domElement,x,y,w,h)
    }finally{hemi.intensity=ambient}
    for(const p of poses)p.root.visible=false
  }
  try{
    for(const obj of hidden)obj.visible=false
    for(const p of poses)p.root.visible=false
    renderer.setPixelRatio(1)
    const a=civilTech.spot(13.926,11.956),b=works.spot(29.422,31.176)
    const front=civilTech.spot(12.759,8.585)
    pose(0,front,a,true)
    print(76,198,548,408,a,groundY(a.x,a.z)+1.316,civilTech.spot(13.811,3.178),groundY(front.x,front.z)+2.837,53)
    const gate=works.spot(30.446,28.115)
    pose(2,gate,b,true)
    print(76,633,548,408,b,groundY(b.x,b.z)+1.189,works.spot(28.145,17.489),groundY(gate.x,gate.z)+3.317,54)
    const eye=works.spot(9.38,4.097),sill=meetingFriend.y
    for(let j=0;j<3;j++)pose(j,works.spot(9.233+(j-1)*.78,j===1?1.237:1.076),eye,j!==1,sill)
    print(650,198,1014,843,eye,sill+2.104,works.spot(9.172,1.088),sill+1.338,43.4)
    decorate(c,result)
    return paper.toDataURL('image/jpeg',.953)
  }finally{
    scene.remove(stage)
    for(const actor of poses)actor.dispose()
    hidden.forEach((item,i)=>item.visible=shown[i])
    camera.copy(initial);camera.updateMatrixWorld(true)
    renderer.setPixelRatio(ratio);renderer.setSize(size.x,size.y,false)
    city.update(g.overrideHour??g.hour,now,0,false,g.options.weather,g.spray>0,g.crowd.traffic.at(-1)?.clock,g.options.quality,g.p)
    city.puddles(now)
    city.draw()
  }
}
