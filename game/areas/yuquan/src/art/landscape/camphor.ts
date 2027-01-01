import {treeBranch,type Joint} from './treeBranch'
import type {CamphorRecord} from '../../world/scenery/gardens'
import {TAU,cos,sin,rng} from '../../math'
import {type Geo,type P3} from '../core/mesh'

// Older camphors have low forks. Carry the same cross-section along the
// branch instead of joining straight cylinders at the elbows.
export function camphor(trunk:Geo,lod:number,veteran=false){
  const tips:{p:P3,r:number}[]=[],rand=rng(4239),bark='#9c8e84'
  const twigs=veteran?rng(108):rand
  function stem(joints:Joint[],detail=0){
    if(lod===2&&detail>0||lod===1&&detail>1)return
    const n=lod===2?4:lod===1?detail?4:6:detail>1?4:detail?6:veteran?16:10
    treeBranch(trunk,joints,n,bark,detail,veteran)
  }
  if(veteran)stem([
    [0,-.161,0,.634],[-.013,.162,0,.529],[.018,.537,.009,.464],[.026,.985,.021,.437],
    [.027,1.026,.023,.436],[.024,1.3,.032,.42675],[.031,1.763,.054,.401],
    [.118,2.448,.075,.343],[.312,3.348,.016,.301],[.071,4.517,.233,.249],
    [-.46,5.458,.29,.179],[-.222,6.874,-.261,.122],[-1.07,8.313,-.487,.086],[-1.54,9.598,-.373,.024]
  ])
  else stem([[0,-.054,0,.438],[.016,.316,0,.361],[-.019,1.02,.039,.306],[.048,1.547,.05,.349],[.096,2.183,.053,.248],
    [.326,3.477,-.026,.214],[.071,4.481,.23,.17],[-.499,5.316,-.02,.129],[-.416,6.843,-.133,.097],[-1.07,8.313,-.487,.062],[-1.54,9.598,-.373,.018]])
  if(!lod)for(let j=0;j<8;j++){
    const a=TAU*j/8,w=(veteran?.955:.56)+.117*cos(j*4.35)
    if(veteran)stem([
      [.272*cos(a),.615+.243*sin(j*3.7),.272*sin(a),.182],
      [.43*cos(a),.164,.43*sin(a),.165],
      [w*cos(a+.146),-.034,w*sin(a+.146),.079],
      [1.372*w*cos(a+.247),-.095,1.372*w*sin(a+.247),.039]
    ],2)
    else stem([[.139*cos(a),.639+.296*sin(j*2.27),.139*sin(a),.111],[.327*cos(a),.199,.327*sin(a),.123],[w*cos(a+.146),.017,w*sin(a+.146),.068],[w*cos(a+.146)*1.25,-.016,w*sin(a+.146)*1.25,.031]],2)
  }
  const tip=(p:Joint,r:number)=>tips.push({p:[p[0],p[1],p[2]],r})
  for(let i=0;i<5;i++){
    const a=i*2.395+.21
    const start=veteran?[1.545,2.798,3.03,3.721,4.43][i]:[1.278,1.469,1.83,3.42,4.257][i]
    const scale=(1-i*.078)*(veteran?1.238:1)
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
      const [x,y,z]=q,d=a+twigs()*2.82-1.41
      const joint:Joint=[x+.94*cos(d),y+.591,z+.94*sin(d),.04]
      stem([[x,y,z,.069],joint,[x+1.655*cos(d+.392),y+1.711,z+1.65*sin(d+.392),.014]],2)
      stem([joint,[joint[0]+1.132*cos(d-.636),y+1.456,joint[2]+1.132*sin(d-.636),.012]],2)
    }
  }
  if(veteran){
    // Two low lateral limbs arch over the kerb before turning upwards.
    for(const side of [-1,1]){
      const start:Joint=side<0?[.31,3.348,.016,.172]:[.12,2.448,.075,.199]
      const outer:Joint=[3.935,4.25+side*.193,side*2.77,.101],end:Joint=[6.758,5.716,side*2.595,.046]
      stem([start,[1.227,3.58,side*.958,.174],[2.426,3.866,side*2.223,.158],outer,
        [5.325,4.411,side*2.425,.086],end,[7.392,6.216,side*2.732,.014]])
      stem([outer,[4.25,4.736,side*3.936,.073],[5.548,5.706,side*5.364,.019]],1)
      tip(end,2.227)
      tip([5.548,5.706,side*5.364,.019],2.043)
      tip([4.956,5.828,side*3.297,.019],2.31)
    }
  }
  tips.push({p:[-1.54,9.66,-.39],r:3.182},{p:[.138,8.872,1.717],r:2.847},{p:[1.489,9.256,-1.132],r:2.895})
  return tips
}

// Fit every LOD to an 18 m spread and 20 m height before per-tree scaling.
// Leave the actual bole and limewash line untouched. Changing the shape
// above the fork also keeps game-scale branch clearances predictable.
export function fitAncient(trunk:Geo,crown:Geo,record:CamphorRecord){
  const p=crown.pos
  let l=0,r=0,n=0,s=0,top=0
  for(let i=0;i<p.length;i+=3){
    l=Math.min(l,p[i]);r=Math.max(r,p[i])
    n=Math.min(n,p[i+2]);s=Math.max(s,p[i+2]);top=Math.max(top,p[i+1])
  }
  const stretch=36/(r-l+s-n),rise=(20-3)/(top-3)
  const scale=record.spread/18,dbh=record.diameter/(.8535*scale)
  const trim=record.wall
  const parts=[{pos:trunk.pos,norm:trunk.norm,leaves:false},{pos:p,norm:crown.norm,leaves:true}]
  for(const {pos,norm,leaves} of parts)for(let i=0;i<pos.length;i+=3){
    const y=pos[i+1]
    const bole=1+(dbh-1)*Math.max(0,Math.min(1,(3-y)/1.24))
    const factor=leaves?stretch:bole+(stretch-1)*Math.max(0,Math.min(1,(y-3)*.42))
    pos[i]*=factor;pos[i+2]*=factor
    if(y>3)pos[i+1]=3+(y-3)*rise
    if(trim&&pos[i+2]<-.58){
      const top=pos[i+1]*record.height/20
      const space=(trim.distance-.24)/scale-.58
      // Reserve the eave and window reveal. Above the ridge allow the crown
      // to spread back over the roof without changing the base of the trunk.
      const pruned=-.58+space*Math.tanh((pos[i+2]+.58)/space)
      pos[i+2]=pruned+(pos[i+2]-pruned)*Math.max(0,Math.min(1,(top-trim.top)/2.86))
    }
    const a=norm[i]/factor,b=norm[i+1]/rise,c=norm[i+2]/factor,k=1/Math.hypot(a,b,c)
    norm[i]=a*k;norm[i+1]=b*k;norm[i+2]=c*k
  }
  if(trim){
    // A crown pruned on the wall side grows wider along the façade.
    let depth=0
    for(let i=2;i<p.length;i+=3)depth=Math.min(depth,p[i])
    const width=(36-s*stretch+depth)/((r-l)*stretch)
    for(const {pos,leaves} of parts)for(let i=0;i<pos.length;i+=3){
      const ramp=leaves?1:Math.max(0,Math.min(1,(pos[i+1]-3)*.38))
      pos[i]*=1+(width-1)*ramp
    }
  }
}
