import {Geo,type P3} from '../core/mesh'
import {treeBranch,type Joint} from './treeBranch'
import {spray} from './foliage'
import {cos,sin,PI,rng,TAU,lerp,clamp} from '../../math'

export function cherryBoughs(variant:number,close:boolean){
  const wood=new Geo(),flowers=new Geo(),roll=rng(4934+362*variant)
  const bark='#aba098'
  const flare=(a:number,d:number,y:number,r:number):Joint=>[d*cos(a),y,d*sin(a),r]
  // A fluted foot, pale lime wash and a low asymmetric fork.
  const offset=.167*variant-.12
  const trunk:Joint[]=[
    [.02,-.272,0,.433],[0,.085,0,.361],[-.021,.43,0,.32],
    [.006,.978,.021,.303],[.01,1.035,.023,.304],[.027,1.527,.066,.312],
    [0,1.863,.12,.351],[offset,2.287,.14,.269],[offset*2,2.75,.12,.201],
    [offset+.061,3.488,.312,.138],[.04,3.85,.464,.074]
  ]
  treeBranch(wood,trunk,close?16:7,bark,0,true)
  if(close)for(let i=0;i<8;i++){
    const a=i*TAU/8+.2*sin(i*2.71+variant)
    treeBranch(wood,[flare(a,.199,.378+.124*sin(i),.103),flare(a,.339,.068,.099),
      flare(a+.127,.61,-.029,.08),flare(a+.361,.782,-.165,.04)],6,bark,1,true)
  }
  const clusters:{p:P3,r:number,axis:number}[]=[]
  function reach(a:Joint,angle:number,d:number,height:number,width:number):Joint{
    return [a[0]+d*cos(angle),a[1]+height,a[2]+d*sin(angle),width]
  }
  function bud(q:Joint,r:number,axis:number){
    clusters.push({p:[q[0],q[1],q[2]],r,axis})
  }
  const span=[7.536,6.428,6.185,6.047,5.381,4.388,3.25,1.442]
  const heights=[5.057,5.235,6.31,6.93,7.677,8.611,9.794,10.524]
  for(let i=0;i<8;i++){
    const start=trunk[6+Math.floor(i/2)]
    const radius=span[i]*(.893+roll()*.199)
    const dy=heights[i]+(roll()-.5)*.951-start[1]
    const a=-PI/2+2.394*i+.396*(roll()-.5)+variant*.063
    const weight=lerp(.162,.078,i/7),arm:Joint[]=[reach(start,a,.05,-.021,weight*1.03)]
    const curve=roll()-.5
    for(let k=1;k<=6;k++){
      const t=k/6,angle=a+curve*(t-.5)*.68+.195*(roll()-.5)
      const bend=.516+.222*sin(i*4.731+variant)
      const side=radius*(t*bend+(1-bend)*t*t)
      const height=dy*(1-(1-t)**(1.238+.151*cos(i*3.7)))+.39*(roll()-.5)
      const joint=reach(start,angle,side,height,weight*(1-.936*t))
      arm.push(joint)
      if(k>3)bud(joint,1.35,angle)
    }
    treeBranch(wood,arm,close?9:5,bark,1)
    // Each spur emerges from a real joint along the leader. The small
    // twigs fork again, carrying a spray at every tip and at the crotch.
    for(let k=2;k<=5;k++){
      const from=arm[k],sign=k%2?1:-1
      const angle=a+sign*(.536+.883*roll())
      const d=(.81+.42*roll())*(2.941-k*.21)
      const h=.817+1.597*roll()
      const limb:Joint[]=[from]
      for(let j=1;j<=3;j++){
        const q=reach(from,angle+(roll()-.5)*.452,d*j/3,h*(j/3)**.98,.055-.0165*j)
        limb.push(q)
        if(j>=2)bud(q,1.417,angle)
      }
      limb[0]=[from[0],from[1],from[2],.052]
      treeBranch(wood,limb,close?5:3,bark,1)
      for(let j=0;j<4;j++){
        const from=limb[1+Math.floor(j*.73)]
        const side=angle+(j%2?1:-1)*(.617+roll()*.864)
        const tip=reach(from,side,.7+.75*roll(),.044+roll()*1.191,.005)
        if(close){
          const node=reach(from,side+.165,Math.hypot(tip[0]-from[0],tip[2]-from[2])*.467,(tip[1]-from[1])*.357,.015)
          wood.rod([from[0],from[1],from[2]],[node[0],node[1],node[2]],.027,.015,bark,4,false,.618)
          wood.rod([node[0],node[1],node[2]],[tip[0],tip[1],tip[2]],.016,.005,bark,3,false,.618)
        }
        bud(tip,.916+.471*roll(),side)
      }
    }
  }
  const seed=rng(239+variant*11)
  for(const {p:[x,y,z],r,axis} of clusters){
    // Centre and palette are independent of detail distance.
    for(let j=0;j<4;j++){
      const theta=axis+seed()*1.12+2.399*j,side=j?.42*r:0
      const h=y+(seed()-.5)*(j?.86:0),u=x+cos(theta)*side,v=z+sin(theta)*side
      const a=theta+PI*.5,tilt=seed()*2.742-1.371
      const size=r*(.497+.356*seed())*(close?.939:1.134),dy=sin(tilt)*size
      const depth=clamp((h-2)/8.15)
      const value=(.726+.453*seed())*(.829+.243*depth)
      const tile=seed()<.548?0:1
      if(j>(close?2:1))continue
      const nx=u*.112,nz=v*.112,ny=.614+.4*depth,n=Math.hypot(nx,ny,nz)
      spray(flowers,{center:[u,h,v],right:[size*cos(a),0,size*sin(a)],
        up:[-dy*sin(a),cos(tilt)*size,dy*cos(a)],normal:[nx/n,ny/n,nz/n],base:'#ffffff',
        brightness:value,tile,bend:close&&j<3?j%2?.371:-.394:0})
    }
  }
  return {wood:wood.geometry(),flowers:flowers.geometry()}
}
