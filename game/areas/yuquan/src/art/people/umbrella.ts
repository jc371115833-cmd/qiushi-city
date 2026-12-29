import * as T from 'three'
import {clamp,cos,sin,TAU} from '../../math'
import {Geo,tint,flatMat,type P3} from '../core/mesh'

const cloth=['#233f68','#de634e','#cfbd9f','#463744','#1a5d60','#f3ad32','#6c93b8','#c8c7b8','#b54855']
const stock=new Map<number,T.Mesh>()
const frame='#313744'
const shell=flatMat({side:T.DoubleSide})
function make(index:number){
  const g=new Geo()
  const n=8,base=cloth[index]
  const point=(panel:number,t:number,r:number):P3=>{
    const a=(panel+t)*TAU/n,crease=sin(t*Math.PI)*r
    const span=.64*r*(1-.081*crease)
    return [span*cos(a),.894-r*r*.28+.033*crease,span*sin(a)]
  }
  for(let j=0;j<n;j++){
    const c=tint(base,1-(j%2)*.066)
    for(let k=0;k<4;k++){
      const f=k/4,q=(k+1)/4
      const p=(t:number,r:number)=>point(j,t,r)
      g.tri(p(f,0),p(q,.25),p(f,.25),c)
      for(const [a,b] of [[.25,.5],[.5,.75],[.75,.965],[.965,1]]){
        g.quad(p(f,a),p(q,a),p(q,b),p(f,b),b===1?'#ebe0bf':c)
      }
    }
    const low=point(j,0,.72);low[1]-=.014
    g.rod([0,.527,0],low,.0042,.006,frame,4,false)
    g.rod(low,point(j,0,1.017),.006,.004,frame,4,false)
    g.rod([0,.878,0],low,.007,.006,frame,4,false)
  }
  g.pole(0,-.082,0,.01,.009,.984,'#898d90',7)
  g.pole(0,.895,0,.016,.012,.045,frame,7)
  g.pole(0,.504,0,.018,.02,.046,frame,7)
  g.pole(0,-.117,0,.018,.017,.183,'#654837',7)
  for(let i=0;i<8;i++){
    const bend=(a:number):P3=>[0,-.117-.04*sin(a),.04*(cos(a)-1)]
    g.rod(bend(i*Math.PI/8),bend((i+1)*Math.PI/8),.013,.013,'#654837',6)
  }
  return g.mesh(shell)
}

// Attach the shaft to the current grip. The canopy stays upright as the wrist turns.
export function openUmbrella(mesh:T.SkinnedMesh,hand:T.Bone,seed:number){
  const ix=Math.abs(seed*17+5)%cloth.length
  const master=stock.get(ix)||make(ix)
  stock.set(ix,master)
  const brolly=master.clone()
  brolly.name='雨伞'
  mesh.add(brolly)
  const grip=new T.Vector3()
  let opened=-1
  return (t:number,show:boolean)=>{
    brolly.visible=show
    if(!show){opened=-1;return}
    if(opened<0||t<opened)opened=t
    const k=clamp((t-opened)*3.5)
    brolly.scale.set(.07+.93*k*(2-k),1,.07+.93*k*(2-k))
    grip.set(.016,-.066,.014)
    let obj:T.Object3D|null=hand
    while(obj&&obj!==mesh){
      obj.updateMatrix()
      grip.applyMatrix4(obj.matrix)
      obj=obj.parent
    }
    brolly.position.copy(grip)
    brolly.rotation.set(-.217+.034*sin(t*1.82+seed),.42*sin(seed),.157+.035*sin(2.23*t+seed),'ZXY')
  }
}
