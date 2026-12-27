import * as T from 'three'
import {flights} from '../../world/buildings/westCourts'
import {padY} from '../../world/grades'
import {Batch,type P3} from '../core/mesh'
import {type Surfaces} from '../core/surfaces'
import {lerp,rng} from '../../math'

// Every tread is horizontal. The side copings are continuous sloping slabs,
// separate from the grass mesh and from the two horizontal landings.
export function westStairs(s:Surfaces){
  const root=new T.Group(),batch=new Batch(),g=batch.get(s.plain),stone=batch.get(s.masonry)
  const lit=batch.get(s.lit),leaves=batch.get(s.bushes),random=rng(8369)
  for(const [j,f] of flights.entries()){
    const half=f.w*.5,depth=f.span
    const at=(u:number,y:number,t:number):P3=>{
      const [x,z]=f.at(u,t)
      return [x,y,z]
    }
    const slab=(u:number,y:number,t:number,w:number,h:number,d:number,c:string)=>{
      const [x,z]=f.at(u,t)
      g.box(x,y,z,w,h,d,c,f.yaw)
    }
    for(const [i,y] of f.steps.entries()){
      const a=i*depth,l=depth+(i===f.n-1?f.exit:0)
      const [x,z]=f.at(0,a+l/2)
      stone.box(x,y-.244,z,f.w,.488,l+.001,i%3?'#bcb9b2':'#c7c3b9',f.yaw,2.314)
      slab(0,y-.067,a-.013,f.w,.135,.035,i%3?'#8d8a83':'#898681')
      slab(0,y-.012,a-.014,f.w,.034,.071,'#dcd7cf')
      for(const t of [.061,.083])slab(0,y+.002,a+t,f.w-.097,.005,.012,'#656260')
      for(let k=-1;k<=1;k++){
        slab((k+(i%2?.5:0))*f.w*.31,y+.002,a+l*.5,.009,.005,l-.005,'#777574')
      }
      for(const side of [-1,1]){
        const u=side*(half-.143)
        if(i===0||i===f.n-1)slab(u,y+.009,a+.154,.207,.018,.065,'#d2ab58')
      }
    }
    if(f.entry){
      const edge=(u:number):P3=>at(u,padY(...f.at(u,-f.entry))+.043,-f.entry)
      stone.quad(edge(-half),edge(half),at(half,f.base,0),at(-half,f.base,0),'#c4c1b8')
    }
    const levels=[f.base,...f.steps]
    for(const side of [-1,1]){
      const u=side*(half+.171),w=j===0?.351:.243
      for(let i=0;i<f.n;i++){
        const a=depth*i,b=depth*(i+1)+(i===f.n-1?f.exit:0)
        const h=levels[i]+.401,k=levels[i+1]+.401,lo=u-w/2,hi=u+w/2
        const slope=(d:number,c:string,extra=0)=>{
          const A=lo-extra,B=hi+extra
          g.quad(at(A,h+d,a),at(B,h+d,a),at(B,k+d,b),at(A,k+d,b),c)
        }
        for(const [r,t,c] of [[lo,-1,'#9b9388'],[hi,1,'#8a857e']] as const){
          const m=t===1?a:b,n=t===1?b:a,y=t===1?h:k,v=t===1?k:h
          g.quad(at(r,y-.84,m),at(r,v-.84,n),at(r,v,n),at(r,y,m),c)
        }
        slope(.01,i%3?'#dad3c7':'#d0cabb',.013)
        if(i%2===0)slab(u,h+.017,a,w,.01,.021,'#8f8983')
      }
      for(const [t,y] of [[.041,f.base],[f.len+f.exit-.06,f.steps[f.n-1]]]){
        slab(u,y+.171,t,w+.068,.593,.331,'#aaa298')
        slab(u,y+.478,t,w+.093,.048,.369,'#dbd3c7')
      }
      if(j!==0)continue
      for(let i=0;i<27;i++){
        const t=.47+i*.397,[x,z]=f.at(side*(half+.854),t)
        const y=padY(x,z),r=.49+random()*.236
        leaves.ellipsoid(x,y+.403,z,r*.812,r*.865,r,i%4?'#777e43':'#8a8749',7,5)
      }
      for(const t of [.941,7.502]){
        const [x,z]=f.at(side*2.612,t),y=padY(x,z)
        g.pole(x,y-.077,z,.114,.105,.326,'#34353b')
        g.pole(x,y+.21,z,.06,.046,2.363,'#39383a')
        g.pole(x,y+2.546,z,.124,.157,.073,'#4b4844')
        lit.pole(x,y+2.619,z,.119,.151,.266,'#f4ead3')
        g.pole(x,y+2.881,z,.244,.055,.117,'#50504f')
      }
      const start=456.16+side*2.203,end=456.16+side*(side>0?26.632:33.714)
      const count=Math.round(Math.abs(end-start)/1.073)
      for(let i=0;i<count;i++){
        const x=lerp(start,end,(i+.5)/count),z=-446.974,y=padY(x,z)
        const w=Math.abs(end-start)/count
        stone.box(x,y+.097,z,w,.814,.31,'#a7a398',0,1.214)
        g.box(x,y+.522,z,w-.006,.126,.357,i%2?'#bab2a4':'#bcb4a7')
        if(i%5===3||i%9===8){
          const r=.774+random()*.431
          leaves.ellipsoid(x,y+1.023,z-.914,r,r*.724,r*.79,'#7d8d45',8,5)
        }
      }
    }
  }
  batch.finish(root)
  root.userData.surveyed=true
  return root
}
