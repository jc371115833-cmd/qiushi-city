import * as T from 'three'
import {TAU,cos,sin,rng} from '../../math'
import {type Geo,tint,type P3} from '../core/mesh'

type Joint=[number,number,number,number] // position and radius
// Older camphors have low forks. Carry the same cross-section along the
// branch instead of joining straight cylinders at the elbows.
export function camphor(trunk:Geo,lod:number){
  const tips:{p:P3,r:number}[]=[],rand=rng(4239),bark='#9c8e84'
  function stem(joints:Joint[],detail=0){
    if(lod===2&&detail>0||lod===1&&detail>1)return
    const n=lod===2?4:lod===1?detail?4:6:detail>1?4:detail?6:10
    const right=new T.Vector3(1,0,0),up=new T.Vector3(),cross=new T.Vector3()
    let height=0
    for(let j=0;j<joints.length;j++){
      const a=joints[Math.max(0,j-1)],b=joints[Math.min(joints.length-1,j+1)]
      const [x,y,z,r]=joints[j]
      height+=Math.hypot(x-a[0],y-a[1],z-a[2])
      up.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      cross.crossVectors(up,right).normalize();right.crossVectors(cross,up).normalize()
      const i=trunk.pos.length/3
      for(let k=0;k<=n;k++){
        const angle=TAU*k/n,cs=cos(angle),sn=sin(angle)
        const dx=cs*right.x+sn*cross.x,dy=cs*right.y+sn*cross.y,dz=cs*right.z+sn*cross.z
        const rad=r*(1+.075*sin(3*angle+height*.85)+.041*cos(angle*4))
        const color=tint(bark,.83+.093*cos(angle*5)+.103*Math.min(height,1))
        trunk.vert([x+dx*rad,y+dy*rad,z+dz*rad],[dx,dy,dz],color,k/n*(detail?.74:1.392),height*.69)
        if(j>0&&k<n){
          const l=i+k,m=l-n-1
          trunk.idx.push(m,m+1,l+1,m,l+1,l)
        }
      }
    }
  }
  stem([[0,-.054,0,.438],[.016,.316,0,.361],[-.019,1.02,.039,.306],[.048,1.547,.05,.349],[.096,2.183,.053,.248],
    [.326,3.477,-.026,.214],[.071,4.481,.23,.17],[-.499,5.316,-.02,.129],[-.416,6.843,-.133,.097],[-1.07,8.313,-.487,.062],[-1.54,9.598,-.373,.018]])
  if(!lod)for(let j=0;j<8;j++){
    const a=TAU*j/8,w=.56+.117*cos(j*4.35)
    stem([[.139*cos(a),.639+.296*sin(j*2.27),.139*sin(a),.111],[.327*cos(a),.199,.327*sin(a),.123],[w*cos(a+.146),.017,w*sin(a+.146),.068],[w*cos(a+.146)*1.25,-.016,w*sin(a+.146)*1.25,.031]],2)
  }
  const tip=(p:Joint,r:number)=>tips.push({p:[p[0],p[1],p[2]],r})
  for(let i=0;i<5;i++){
    const a=i*2.395+.21,start=[1.278,1.469,1.83,3.42,4.257][i],scale=1-i*.078
    const point=(d:number,h:number,turn:number,r:number):Joint=>[cos(a+turn)*d,h,sin(a+turn)*d,r*scale]
    const sign=i%2?-1:1,L=6.496-.374*i+.962*rand(),H=6.647+i*.622+rand()
    const f:Joint=[i<3?.04:.22,start,.044,.236*scale],elbow=point(.78,start+.976,sign*.173,.201)
    const split=point(1.126+rand()*.6,start+1.834,-sign*.089,.179),bend=point(L*.549,start+2.86,-sign*.37,.136)
    const fork=point(L*.744,H-1.764,-sign*.317,.087),end=point(L,H,-sign*.212,.022)
    stem(lod===2?[f,split,bend,end]:[f,elbow,split,
      point(2.231,start+2.44,-sign*.164,.153),bend,fork,point(L*.92,H-1.114,-sign*.173,.063),end])
    tip(end,2.945+.383*rand())
    const t1=point(L+.62,H-.117,-sign*.702,.015)
    stem([fork,point(L*.912,H-1.115,-sign*.534,.068),t1],1)
    tip(t1,2.367+.593*rand())
    const mid=point(L*.559,H-2.083,sign*.292,.118)
    const t2=point(L*.832,H+.658,sign*.619,.024)
    stem([split,point(2.232,start+2.38,sign*.25,.134),mid,
      point(L*.64,H-1.15,sign*.456,.091),point(L*.794,H-.55,sign*.467,.059),t2],1)
    tip(t2,2.988+.288*rand())
    const t3=point(L*.578,H+1.01,sign*.183,.026)
    stem([mid,point(L*.515,H-.999,sign*.109,.065),t3],1)
    tip(t3,2.416+.337*rand())
    const t4=point(L*.612,H+.135,-sign*.41,.023)
    stem([bend,point(L*.58,H-1.098,-sign*.564,.073),t4],1)
    tip(t4,2.584)
    if(lod===0)for(const q of [bend,fork,mid]){
      const [x,y,z]=q,d=a+rand()*2.82-1.41
      const joint:Joint=[x+.94*cos(d),y+.591,z+.94*sin(d),.04]
      stem([[x,y,z,.069],joint,[x+1.655*cos(d+.392),y+1.711,z+1.65*sin(d+.392),.014]],2)
      stem([joint,[joint[0]+1.132*cos(d-.636),y+1.456,joint[2]+1.132*sin(d-.636),.012]],2)
    }
  }
  tips.push({p:[-1.54,9.66,-.39],r:3.182},{p:[.138,8.872,1.717],r:2.847},{p:[1.489,9.256,-1.132],r:2.895})
  return tips
}
