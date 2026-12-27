import type {Group} from 'three'
import {MarchingCubes} from 'three/examples/jsm/objects/MarchingCubes.js'
import {Batch,textPlate,shadow,tint,type P3} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {optics,pine} from '../../world/scenery/gardenLayout'
import {PI,rng,sin,cos,max,min,clamp} from '../../math'

// A porous garden stone with open arches. The holes run through the mesh so
// the lawn remains visible from opposite sides and the shade follows the sun.
function limestone(s:Surfaces,b:Batch){
  const count=38,field=new MarchingCubes(count,s.stone,false,false,12500)
  const rock=b.get(s.stone)
  field.isolation=0
  const parts=[
    [0,-.588,.01,.662,.21,.265],[-.233,-.312,.024,.361,.36,.222],
    [-.37,.086,-.022,.271,.381,.237],[.193,-.165,.012,.229,.478,.209],
    [.33,.242,.016,.219,.251,.229],[.033,.294,.019,.455,.258,.165],
    [-.16,.552,0,.295,.239,.184],[-.331,.65,.014,.18,.193,.117],
    [.571,.343,.015,.162,.142,.142],[-.627,.156,-.045,.172,.188,.137],
    [.5,-.548,.047,.134,.343,.126],[.125,.614,-.032,.087,.124,.084]
  ]
  const holes=[[-.093,-.002,.145,.19],[.04,-.37,.112,.104],[.399,.257,.114,.14],[-.206,.591,.092,.13],[-.539,.047,.081,.086],[-.357,-.304,.102,.053]]
  for(let k=1;k<count-1;k++)for(let j=1;j<count-1;j++)for(let i=1;i<count-1;i++){
    const x=2*i/count-1,y=2*j/count-1,z=2*k/count-1
    let f=-1
    const warp=.069*sin(13*x+11*y+4*z)+.143*cos(11*z-6.8*y)+.085*cos(x*21-y*15+z*13)+.061*sin(38*x+27*z)*cos(33*y)
    for(const [u,v,w,a,h,d] of parts){
      const p=1-((x-u)/a)**2-((y-v)/h)**2-((z-w)/d)**2
      f=max(f,p)+.108*clamp(1-Math.abs(f-p)*2)**2
    }
    for(const [u,v,a,d] of holes)f=min(f,((x-u+z*.175)/a)**2+((y-v)/d)**2-1)
    field.setCell(i,j,k,f+warp)
  }
  field.update()
  const pos=field.positionArray,n=field.normalArray
  const first=rock.pos.length/3
  for(let i=0;i<field.count;i++){
    const x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2]
    const normal:P3=[-n[3*i+2],n[3*i+1],n[3*i]]
    const scale=1/(Math.hypot(...normal)||1)
    const v=.66+.16*sin(x*9+y*4+z*11)+.164*cos(y*19+z*5)+.12*normal[1]*scale
    const color=y<-.37&&v<.598?'#757959':'#a79481'
    rock.vert([optics.x-2.18*z,2.014+1.985*y,optics.z+2.166*x],normal.map(c=>c*scale) as P3,tint(color,v),3.6*x+z,3.61*y+z*.641)
    rock.idx.push(first+i)
  }
  field.geometry.dispose()
}
function crown(s:Surfaces,b:Batch){
  const bark=b.get(s.bark),g=b.get(s.bushes),r=rng(9321)
  const {x,z}=pine
  const point=(h:number):P3=>[x+.37*sin(h*1.33)-h*.24,h,z+.145*h+.2*cos(h*1.91)]
  for(let i=0;i<8;i++){
    const a=point(.674*i),q=point(.674*(i+1))
    bark.rod(a,q,.3-i*.031,.26-i*.031,'#725b48',8,false,1.24)
    if(i<2)continue
    const yaw=i*2.39
    for(const j of [0,1]){
      const t=yaw+PI*j+.12*r(),len=3.45-i*.31+.99*r()
      const elbow:P3=[a[0]+.5*cos(t)*len,a[1]+.15+r()*.66,a[2]+.5*sin(t)*len]
      bark.rod(a,elbow,.146-i*.012,.078,'#6a5041',8,true,.98)
      for(let k=0;k<3;k++){
        const v=t-.71+k*.74
        const end:P3=[elbow[0]+.58*cos(v)*len,elbow[1]+.3+.57*r(),elbow[2]+.58*sin(v)*len]
        bark.rod(elbow,end,.071,.026,'#584335',6,true,1.11)
        for(let h=0;h<5;h++){
          const u=r()*6.28
          g.ellipsoid(end[0]+cos(u)*.42,end[1]+r()*.28,end[2]+sin(u)*.42,.591+r()*.43,.28+r()*.282,.505+r()*.461,tint('#416840',.53+r()*.98),7,5)
        }
      }
    }
  }
}
export function opticalGarden(s:Surfaces,root:Group,b:Batch){
  const {x,z}=optics
  limestone(s,b);crown(s,b)
  const g=b.get(s.stone),leaves=b.get(s.bushes)
  const pad=shadow(6,5.8);pad.position.set(x,.047,z);root.add(pad)
  g.pole(x,.023,z,1.8,1.63,.28,'#938071',13,1.3)
  g.pole(x,.243,z,1.62,1.49,.237,'#564d42',13,1.68)
  g.box(x-1.35,.413,z-.051,.294,.727,1.854,'#645247',0,1.48)
  const sign=textPlate('求是之光',1.774,.64,{font:'Brush',color:'#e5b768',sub:'光学仪器专业创办五十周年纪念    2002'})
  sign.position.set(x-1.506,.416,z-.051);sign.rotation.y=-PI*.5;root.add(sign)
  const r=rng(36)
  for(let i=0;i<39;i++){
    const a=-1.83+i*.102,d=2+.66*r()
    const u=x+cos(a)*d,v=z+sin(a)*d
    leaves.ellipsoid(u,.16,v,.34+r()*.32,.17+r()*.41,.35,tint('#779a43',.61+.68*r()),7,4)
  }
}
