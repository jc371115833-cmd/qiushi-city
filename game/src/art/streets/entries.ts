import * as T from 'three'
import {westGateway} from './westEntry'
import {southGateway} from './southEntry'
import {tiledWall} from '../../world/streets/south'
import {northGateway} from './northEntry'
import {riverGateways} from './bridgeGates'
import {liftGates} from '../../world/streets/entries'
import {Geo,Batch,type P3,textPlate} from '../core/mesh'
import {panels,hillEntry} from '../../world/streets/perimeter'
import {bank} from '../../world/survey'
import {padY} from '../../world/grades'
import {groundY} from '../../world/relief'
import {PI,cos,sin,distance,line} from '../../math'
import type {Surfaces} from '../core/surfaces'

export function campusEntrances(s:Surfaces){
  const parts=new Batch(),group=new T.Group(),letters=new T.Group()
  const g=parts.get(s.plain),steel=parts.get(s.metal),stone=parts.get(s.masonry)
  // Masonry follows the sloping ground at both ends of each bay. The
  // climbing path has a lower foundation with dark steelwork above it.
  for(const {a,b,lo:l,hi:h,style} of panels){
    const lo=l-padY(...a),hi=h-padY(...b)
    if(style==='gate'||tiledWall(a,b))continue
    const d=distance(a,b),n=Math.max(1,Math.ceil(d/4.18)),yaw=-Math.atan2(b[1]-a[1],b[0]-a[0])
    const foundry=a[0]<-189.6&&a[0]>-196.2&&a[1]< -580&&a[1]>-619
    const solid=style==='brick'||foundry,hill=style==='hill'
    const height=solid?2.036:hill?.51:.47
    const beam=(geo:Geo,base:number,top:number,w:number,c:string)=>{
      const [u,v]=bank(a,b,w/2),[q,r]=bank(a,b,-w/2)
      const bottom:P3[]=[[u[0],lo+base,u[1]],[v[0],hi+base,v[1]],[r[0],hi+base,r[1]],[q[0],lo+base,q[1]]]
      const upper:P3[]=bottom.map(([x,y,z])=>[x,y+top-base,z])
      for(let j=0;j<4;j++){
        const k=(j+1)%4
        geo.quad(bottom[j],bottom[k],upper[k],upper[j],c,[0,0,(j%2?w:d)/1.88,(top-base)/1.88])
      }
      geo.quad(upper[0],upper[1],upper[2],upper[3],c)
      if(base>0)geo.quad(bottom[3],bottom[2],bottom[1],bottom[0],c)
    }
    beam(stone,hill?-.62:-.051,height,.282,foundry?'#958b78':hill?'#8d9688':solid?'#c2b9b0':'#aea9a2')
    beam(g,height,height+.098,.363,hill?'#757e73':'#bcb9ae')
    if(foundry){
      const [left,right]=bank(a,b,-.153)
      for(let j=0;j<5;j++){
        const y=.38+j*.391
        beam(g,y-.017,y+.017,.31,'#665f51')
        const q=(j%2?.19:.41)*Math.min(1,d)
        for(let dx=q;dx<d;dx+=.868){
          const [px,pz]=line(left,right,dx/d)
          g.box(px,lo+(hi-lo)*dx/d+y-.175,pz,.029,.345,.037,'#655e54',yaw)
        }
      }
      continue
    }
    if(!solid)for(const y of [1.926,1.741,.71])beam(g,y-.041,y+.041,.074,hill?'#364d45':'#4b5858')
    for(let j=0;j<n;j++){
      const [x,z]=line(a,b,j/n),y=lo+(hi-lo)*j/n
      if(hill){
        g.box(x,y+.934,z,.123,2.43,.115,'#364943',yaw)
        g.box(x,y+2.154,z,.173,.047,.161,'#5c7363',yaw)
      }else{
        g.box(x,y+1.02,z,.378,2.141,.372,'#b4ada3',yaw)
        g.box(x,y+2.116,z,.446,.119,.432,'#d1c8bd',yaw)
        g.box(x,y+1.974,z,.411,.048,.406,'#928f84',yaw)
      }
      if(!solid){
        const bars=Math.ceil(d/n/(hill?.227:.198))
        for(let k=1;k<bars;k++){
          const f=(j+k/bars)/n,[u,v]=line(a,b,f)
          g.box(u,lo+(hi-lo)*f+1.322,v,.04,1.482,.044,hill?'#384d46':'#414f51',yaw)
        }
      }
    }
  }
  for(const [x,z] of hillEntry.posts){
    const y=groundY(x,z)-padY(x,z),yaw=hillEntry.yaw
    stone.box(x,y+.996,z,.387,2.52,.411,'#a29e91',yaw,1.71)
    g.box(x,y+2.281,z,.474,.118,.484,'#b7b3a6',yaw)
  }
  const y0=groundY(hillEntry.center.x,hillEntry.center.z)-padY(hillEntry.center.x,hillEntry.center.z),a=hillEntry.yaw
  for(const k of [-1,1]){
    const bar=(u:number,y:number,d:number,w:number,h:number,l:number,c:string)=>{
      const [x,z]=hillEntry.pos(k*u,d)
      steel.box(x,y0+y,z,w,h,l,c,a)
    }
    const green='#2d443e'
    for(const y of [.385,1.297,1.882])bar(1.302,y,0,1.156,.073,.108,green)
    for(const u of [.764,1.841]){
      bar(u,1.003,0,.108,2.086,.116,green)
      bar(u,2.072,0,.126,.072,.141,'#658071')
    }
    for(let j=1;j<8;j++)bar(.764+j*.1346,1.121,0,.042,1.928,.048,green)
    for(const d of [-1,1]){
      const desc=d<0?(k===1?'老和山门':'求是小路'):(k===1?'返回玉泉':'浙大毅行')
      const plate=textPlate(desc,.952,.336,{bg:green,color:'#fff6d6',border:'#c4d9bb',width:384})
      const [x,z]=hillEntry.pos(k*1.291,d*.082)
      plate.position.set(x,y0+1.612,z)
      plate.rotation.y=a+(d>0?0:PI);letters.add(plate)
    }
    bar(1.29,1.613,0,.977,.357,.135,'#485747')
    bar(.761,.808,0,.123,.173,.129,'#d0bf70')
  }
  westGateway(parts,s,letters)
  southGateway(parts,s,letters)
  northGateway(parts,s,letters)
  riverGateways(parts,s,letters)
  for(const v of liftGates){
    const {x,z,yaw,dir}=v
    const dx=cos(yaw)*dir,dz=-sin(yaw)*dir
    steel.box(x,.623,z,.35,1.15,.501,'#626867',yaw)
    g.box(x,.679,z,.371,.766,.518,'#e5a94a',yaw)
    steel.box(x,1.172,z,.412,.11,.543,'#303b43',yaw)
    const p=(d:number):P3=>[x-d*dx*.082,1.074+d,z-d*dz*.082]
    for(let i=0;i<9;i++)g.rod(p(i*.271),p((i+1)*.271),.069,.069,i%2?'#c94739':'#efefea',6)
  }
  parts.split(group,102)
  const meshes=group.children.flatMap(g=>g.children as T.Mesh[])
  group.add(letters)
  return {group,update(x:number,z:number){
    for(const mesh of meshes){
      const {center:v,radius:r}=mesh.geometry.boundingSphere!
      mesh.visible=(x-v.x)**2+(z-v.z)**2<(141+r)**2
    }
    for(const sign of letters.children)sign.visible=(sign.position.x-x)**2+(sign.position.z-z)**2<81*81
  }}
}
