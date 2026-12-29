import * as T from 'three'
import {Art,painted,pi} from './art'
import {ground,random} from './campus'
import {grove} from './grove'

// Fork the broad camphor quite low. The sweet gum keeps a long leader
// and a narrower crown. Heights and spreads guide the proportions only.
export function heritageTrees(a:Art,leaves:T.MeshLambertMaterial){
  const autumn=leaves.clone(),rand=random(192)
  for(const tree of grove){
    const {x,z,width,height,spread,stop}=tree
    const evergreen=tree.id==='camphor',y=ground(x,z)
    const bark=evergreen?'#a9906e':'#b4a297',fork=evergreen?3.65:8.9
    const angle=Math.atan2(stop.x-x,stop.z-z)
    const wood=(p:number[],q:number[],d:number)=>a.rod(p,q,d,bark,a.bark,true)
    const point=(t:number,r:number,h:number)=>[x+r*Math.sin(t),y+h,z+r*Math.cos(t)]
    for(let j=0;j<9;j++){
      const t=2*pi*j/9
      wood(point(t,width*.84,-.17),point(t,width*.29,1.21+rand()*.58),width*.37)
    }
    const stem=point(angle,.06,fork)
    wood([x,y-.32,z],stem,width*1.09)
    wood(stem,point(angle,.21,height*.86),width*.66)
    const foliage=(p:number[],size:number,high:boolean)=>{
      const [u,v,w]=p
      const tint=evergreen?high?'#aed670':'#6c9a54':high?'#fffde6':'#f7e4ba'
      for(let j=0;j<7;j++){
        const rotation=new T.Quaternion().setFromEuler(new T.Euler(j>4?pi/2-.48:rand()-.43,j*1.08+u,.51-rand(),'YXZ'))
        a.part('leaf',u+rand()-.5,v+rand()-.4,w+rand()-.5,size*1.23,size,1,tint,evergreen?leaves:autumn,rotation)
      }
    }
    for(let j=0;j<13;j++){
      const ratio=j/13,t=angle+2.4*j
      const start=point(t,0,fork+(height*.71-fork)*ratio)
      const reach=spread*(evergreen?.32:.296)*(1-.5*ratio)
      const level=height*((evergreen?.46:.52)+.31*ratio+.055*rand())
      const elbow=point(t+.23,reach*.47,level-(evergreen?2.8:2.1))
      wood(start,elbow,width*(.37-.17*ratio))
      for(const s of [-1,1]){
        const crown=point(t+s*.39,reach*(.9+rand()*.31),level+rand()*1.18)
        wood(elbow,crown,width*.17)
        foliage(crown,(evergreen?8.95:5.87)*(.82+rand()*.28),j>=7)
      }
    }
    foliage(point(angle,0,height*.855),evergreen?8.38:7.35,true)
    // The plaque faces the viewing spot, within the trunk footprint.
    const [u,v,w]=point(angle,width*.53,1.54)
    a.box(u,v,w,.91,.57,.082,'#704e30',undefined,angle)
    const plaque=painted(384,240,c=>{
      c.fillStyle='#19443f';c.fillRect(0,0,384,240)
      c.strokeStyle=c.fillStyle='#f7e6af';c.lineWidth=4;c.strokeRect(8,8,368,224)
      c.textAlign='center';c.font='bold 79px KaiTi,serif';c.fillText(tree.species,192,100)
      c.font='italic 28px Georgia';c.fillText(tree.latin,192,144,336)
      c.font='bold 33px monospace';c.fillText(tree.number,192,198)
    })
    a.panel(u+Math.sin(angle)*.044,v,w+Math.cos(angle)*.044,.89,.55,plaque,angle)
    for(let j=0;j<76;j++){
      const t=rand()*2*pi,r=width*.54+rand()*1.33
      const [u,,v]=point(t,r,0)
      const q=new T.Quaternion().setFromEuler(new T.Euler(-pi/2,t,0,'YXZ'))
      a.part('leaf',u,ground(u,v)+.029,v,.081,.165,1,j%2?'#b77a2a':'#c99743',a.solid,q)
    }
  }
  let previous=''
  return (climate:string)=>{
    if(climate===previous)return
    previous=climate
    autumn.color.set(climate==='fall'?'#e16031':climate==='spring'?'#9bc851':'#99ab4f').multiplyScalar(1.93)
  }
}
