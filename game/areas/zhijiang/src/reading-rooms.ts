import * as T from 'three'
import {Art,painted,pi} from './art'
import {entryYaw,random,roomDepth,type Building} from './campus'
import {readingPlan} from './reading-plan'
import {makePrint} from './bookplate'
import {designs,spines} from './plates'

const oak='#8e5737',ash='#c68854',wood='#583628',ink='#21423b',brass='#c89141',paper='#f1e2ba'
const cloth=['#345c59','#784841','#9d5a41','#303f52','#957851']

// Painted runs of spines on both sides of the stacks. End panels,
// shelf depth and reading desks remain solid in the same room frame.
function stack(a:Art){
  const rand=random(80)
  const rows=[0,1,2].map(()=>painted(768,384,c=>{
    c.fillStyle='#3c2a1e';c.fillRect(0,0,768,384)
    for(let r=0;r<5;r++){
      const y=(r+1)*76-6
      for(let x=0;x<748;){
        const h=48+rand()*21,w=14+rand()*14
        c.fillStyle=cloth[Math.floor(rand()*cloth.length)]
        c.fillRect(x,y-h,w,h)
        c.fillStyle=rand()>.45?'#f6db8d':'#e7dac7'
        c.fillRect(x+2,y-12,w-4,1.5)
        if(rand()<.7)c.fillRect(x+3,y-h+9,w-6,11)
        c.fillStyle='#21180f44';c.fillRect(x,y-h,3,h)
        x+=w+rand()*2
      }
      c.fillStyle='#a47c4e';c.fillRect(0,y,768,6)
    }
  }))
  let n=0
  return (x:number,z:number,w:number,d:number)=>{
    a.box(x,1.43,z,w,2.62,d,wood)
    a.box(x,2.731,z,w+.11,.15,d+.096,ash)
    for(const s of [-1,1]){
      a.panel(x+s*(w/2+.006),1.438,z,d-.18,2.27,rows[n++%3],s*pi/2)
      for(let j=0;j<6;j++)a.box(x+s*(w/2+.037),.31+.452*j,z,.092,.043,d-.04,oak)
      a.box(x,1.424,z+s*(d/2+.013),w*.78,2.1,.048,oak)
      a.box(x,1.823,z+s*(d/2+.047),.69,.31,.036,brass)
      a.box(x,1.817,z+s*(d/2+.067),.624,.26,.018,ink)
    }
  }
}

function table(a:Art,x:number,z:number,w:number,d:number,quiet:boolean){
  const frame=quiet?wood:ink
  a.box(x,.91,z,w,.115,1.43,quiet?ash:'#c59e6b')
  for(const s of [-1,1]){
    for(const j of [-1,1])a.box(x+j*(w/2-.15),.51,z+s*.598,.106,.779,.097,frame)
    for(const j of [-1,1]){
      const u=x+j*w*.235,v=z+s*(d/2-.31)
      a.box(u,.55,v,.666,.097,.61,frame)
      a.box(u,.919,v+s*.253,.65,.648,.102,quiet?oak:'#3a6f63')
      for(const k of [-1,1])a.box(u+k*.247,.359,v,.053,.479,.496,frame)
      if((s===j)===(x>0)){
        a.box(u,.985,z+s*.415,.58,.038,.418,paper)
        a.box(u,1.012,z+s*.415,.019,.021,.401,wood)
        a.box(u+.38,.989,z+s*.272,.033,.019,.348,ink,undefined,-.55)
      }
    }
  }
  if(quiet){
    for(const s of [-1,1]){
      const u=x+s*w*.231
      a.part('post',u,1,z,.298,.078,.298,brass)
      a.part('post',u,1.245,z,.044,.49,.044,brass)
      a.part('orb',u,1.54,z,.562,.255,.341,'#286952')
      a.box(u,1.445,z,.426,.068,.197,'#ffdda1',a.lantern)
    }
  }else{
    for(let i=-2;i<=2;i++)a.box(x+i*.321,1.01,z,.299,.086,.21,cloth[i+2])
    a.part('post',x+.98,1.079,z,.16,.245,.16,'#985846')
    for(let k=0;k<4;k++)a.rod([x+.98,1.171,z],[x+.95+(k-2)*.048,1.358,z+.017*k],.023,cloth[k])
  }
}

function rack(a:Art,x:number,z:number,w:number,d:number){
  a.box(x,1.318,z,w,2.396,d,wood)
  for(let k=0;k<6;k++){
    const y=.285+k*.419
    a.box(x,y,z,w+.122,.079,d+.146,ash)
    for(let j=0;j<23;j++){
      if(k===5)break
      const u=x+(j-11)*.205,h=.288+.064*Math.sin(k*7+j)
      a.box(u,y+.047+h/2,z+d/2,.181,h,.118,cloth[(k*6+j)%5])
      a.box(u,y+.107,z+d/2+.066,.157,.027,.013,paper)
    }
  }
  a.box(x,2.613,z,w+.18,.224,d+.218,oak)
  for(let j=0;j<6;j++){
    const item=spines[j],u=x+(j-2.5)*.584
    const color=item.key?ink:item.design.ink
    a.box(u,1.457,z+d/2+.144,.554,.784,.097,color)
    for(const h of [1.133,1.771])a.box(u,h,z+d/2+.196,.48,.025,.017,brass)
    a.label(u,1.491,z+d/2+.199,.422,.255,item.design.call,0,true)
  }
  a.label(x,2.175,z+d/2+.071,2.77,.466,'外文馆 · 图版架',0,true)
}

function press(a:Art,x:number,z:number,w:number,d:number){
  a.box(x,.537,z,w-.154,.82,d-.125,wood)
  a.box(x,1.014,z,w,.162,d,ash)
  for(const s of [-1,1]){
    a.box(x+s*.798,1.746,z,.165,1.393,.343,ink)
    a.box(x+s*.798,1.143,z,.273,.15,.693,brass)
    for(let j=0;j<3;j++){
      const u=x+s*1.48
      a.box(u,1.193+j*.084,z+.172,.679,.078,.789,cloth[j+(s===1?1:2)])
      a.box(u,1.193+j*.084,z+.575,.537,.053,.025,paper)
    }
    a.part('post',x+s*1.836,1.276,z-.391,.299,.322,.299,ink)
    a.part('post',x+s*1.836,1.441,z-.391,.313,.042,.313,brass)
  }
  a.box(x,2.332,z,1.89,.17,.382,ink)
  a.box(x,1.82,z,1.32,.113,.804,oak)
  a.box(x,1.734,z,1.18,.061,.77,ink)
  a.box(x,1.156,z,1.38,.091,1.07,ink)
  a.box(x,1.208,z,.569,.024,.762,paper)
  a.part('post',x,2.29,z,.139,.965,.139,brass)
  for(let j=0;j<10;j++)a.part('post',x,1.956+j*.063,z,.174,.028,.174,wood)
  const rim=(n:number)=>[x+Math.cos(n*pi/9)*.46,2.74,z+Math.sin(n*pi/9)*.46]
  for(let i=0;i<18;i++){
    a.rod(rim(i),rim(i+1),.061,ink)
    if(i%6===0)a.rod(rim(i),[x,2.74,z],.039,brass)
  }
  a.rod([x+.473,2.73,z],[x+.473,2.966,z],.077,oak)
  a.label(x,2.329,z+.204,1.379,.23,'月轮印刷台',0,true)
}

export function readingRoom(parent:Art,b:Building,y:number,h:number){
  const group=new T.Group()
  group.position.set(b.x,y,b.z);group.rotation.y=-entryYaw(b)
  parent.scene.add(group)
  const a=new Art(group,parent.maps),quiet=b.room==='science'
  a.lantern=parent.lantern;a.lit=parent.lit;a.glass=parent.glass
  const w=quiet?b.d:b.w,d=roomDepth(b),level=h/b.levels
  for(const s of [-1,1]){
    a.box(s*(w/2-.155),h/2,0,.31,h,d,'#ffd8cc',a.brick)
    a.box(0,h/2,s*(d/2-.155),w,h,.31,'#ffd8cc',a.brick)
    a.box(s*(w/2-.33),level*.5,0,.061,level,d-.62,'#f3dfbc')
    a.box(0,level*.5,s*(d/2-.33),w-.62,level,.061,'#f2dfc4')
    for(const [v,height] of [[.59,.968],[1.098,.085],[level-.29,.114]]){
      a.box(s*(w/2-.382),v,0,.089,height,d-.62,wood)
      a.box(0,v,s*(d/2-.382),w-.62,height,.089,wood)
    }
    for(let k=-1;k<=1;k++){
      const z=k*d*.253
      a.box(s*(w/2-.399),2.368,z,.029,2.381,2.733,wood)
      a.box(s*(w/2-.421),2.368,z,.029,2.203,2.536,'#9fae9c',a.lit)
      for(const u of [-1,0,1])a.box(s*(w/2-.461),2.368,z+u*.624,.051,2.279,.057,wood)
      a.box(s*(w/2-.464),2.933,z,.05,.056,2.636,wood)
      a.box(s*(w/2-.532),1.162,z,.36,.097,3,oak)
    }
    a.box(s*.815,1.649,d/2-.413,1.622,3.12,.084,wood)
    a.box(s*.82,1.978,d/2-.474,1.411,1.826,.057,'#536758',a.lit)
    a.box(s*.173,1.37,d/2-.508,.079,.482,.078,brass)
  }
  a.label(0,3.354,d/2-.472,2.1,.46,'出口',pi,true)
  a.box(0,.059,0,w,.122,d,quiet?'#a6794c':'#ceb697')
  a.box(0,level-.057,0,w,.119,d,'#e2d8bc')
  for(let j=0;j<5;j++){
    const v=(j-2)*d/5
    a.box(0,level-.173,v,w-.6,.273,.195,quiet?oak:'#ccb499')
    for(let k=-2;k<=2;k++){
      const u=k*w/5
      a.part('post',u,level-.436,v,.049,.698,.049,wood)
      if(quiet){
        a.part('stem',u,level-.826,v,.739,.238,.739,ink)
        a.part('orb',u,level-.947,v,.52,.306,.52,'#fff5ca',a.lantern)
      }else{
        a.box(u,level-.856,v,2.437,.1,.35,ink)
        a.box(u,level-.923,v,2.326,.046,.295,'#fff9dd',a.lantern)
      }
    }
  }
  // The framed prints use exactly the plates the player can borrow.
  for(let i=0;i<3;i++){
    const x=(i-1)*4.83,dsg=designs[i]
    const texture=new T.CanvasTexture(makePrint(dsg,1)())
    texture.colorSpace=T.SRGBColorSpace
    a.box(x,2.46,-d/2+.45,1.921,2.497,.171,wood)
    a.panel(x,2.46,-d/2+.54,1.72,2.293,texture)
  }
  const shelf=quiet?stack(a):undefined
  for(const {u:x,v:z,w,d,kind} of readingPlan(b)){
    if(kind==='table')table(a,x,z,w,d,quiet)
    if(kind==='shelf')shelf!(x,z,w,d)
    if(kind==='press')press(a,x,z,w,d)
    if(kind==='rack')rack(a,x,z,w,d)
    if(kind==='cabinet'){
      a.box(x,.73,z,w,1.24,d,oak)
      for(let i=-3;i<=3;i++)for(const v of [.52,.978]){
        a.box(x+i*.953,v,z+.45,.898,.398,.095,ash)
        a.box(x+i*.953,v,z+.512,.245,.064,.049,brass)
      }
    }
  }
  a.flush()
}
