import {TAU,cos,sin,type Point} from '../../math'
import {bowls,jade,lily,pond} from '../../world/scenery/jadePond'
import {type Geo,type P3,tint} from '../core/mesh'

const {x,z}=jade
const chalk='#bebbb2',stone='#a5a399',shade='#837f75'
type Row=[y:number,radius:number,color:string,flute?:number]

// Profile from foot up to the lip and back down the inside of a bowl.
// Four facets per flute give each rib a raised centre and a shaded groove.
function turned(g:Geo,rows:Row[],n=32,relief=false){
  function at([y,r,,amp=0]:Row,i:number):P3{
    const a=TAU*i/n,d=r+amp*[0,.74,1,.74][i%4]
    return [x+d*sin(a),y,z+d*cos(a)]
  }
  for(let j=1;j<rows.length;j++){
    const lo=rows[j-1],hi=rows[j],r=hi[1]
    for(let i=0;i<n;i++){
      const c=relief&&hi[3]?tint(hi[2],i%4===0||i%4===3?.884:1.036):hi[2]
      g.quad(at(lo,i),at(lo,i+1),at(hi,i+1),at(hi,i),c,
        [i*TAU*r/n,lo[0],(i+1)*TAU*r/n,hi[0]])
    }
  }
}

// Each scroll is a vertical stone slab with a bevel on both faces.
// The carved coil lies in the radial plane, visible between adjacent tips.
function scroll(g:Geo,detail:Geo,a:number){
  const dx=sin(a),dz=cos(a)
  const at=(r:number,y:number,t:number):P3=>[x+dx*r+dz*t,y,z+dz*r-dx*t]
  const edge:Point[]=[
    [.201,lily.top],[.664,lily.top],[.811,.517],[.951,.609],[1.053,.765],[1.103,.968],
    [lily.scroll,1.194],[1.047,1.204],[1.009,1.066],[.96,1.147],[.875,1.241],[.753,1.293],
    [.663,lily.crown],[.54,1.289],[.442,1.244],[.356,1.158],[.326,1.065],[.277,.819]
  ]
  for(let i=0;i<edge.length;i++){
    const [u,h]=edge[i],[v,k]=edge[(i+1)%edge.length]
    g.quad(at(u,h,.092),at(v,k,.092),at(v,k,-.092),at(u,h,-.092),h<.66?shade:chalk,[u,h,v,k])
    for(const sign of [-1,1]){
      const outer=(r:number,y:number)=>at(r,y,sign*.092)
      const face=(r:number,y:number)=>at(.619+(r-.619)*.947,.831+(y-.831)*.953,sign*.114)
      const f=face(u,h),b=face(v,k)
      detail.quad(outer(u,h),outer(v,k),b,f,sign<0?'#d4d0c5':chalk)
      detail.tri(at(.619,.831,sign*.114),sign>0?b:f,sign>0?f:b,stone)
    }
  }
  for(const sign of [-1,1]){
    function coil(t:number,offset:number,d:number){
      const a=TAU*(.099-1.538*t),r=.338-.317*t+offset
      return at(.679+cos(a)*r,.951+sin(a)*r,sign*d)
    }
    for(let j=0;j<36;j++){
      const t=j/36,u=(j+1)/36
      detail.quad(coil(t,-.016,.115),coil(u,-.016,.115),coil(u,-.007,.129),coil(t,-.007,.129),'#6b6c63')
      detail.quad(coil(t,.018,.115),coil(t,-.007,.129),coil(u,-.007,.129),coil(u,.018,.115),chalk)
    }
  }
  detail.ellipsoid(...at(1.073,.546,0),.076,.074,.076,chalk,9,5)
}

export function jadeStone(g:Geo,detail:Geo,water:Geo){
  turned(g,[
    [pond.bed,lily.base,shade],[.388,lily.base,'#686860'],[.403,1.201,shade],
    [.418,lily.base,stone],[.448,lily.base,stone],[lily.top,1.217,chalk],
    [lily.top,.292,stone],[1.206,.219,shade],[1.259,.177,stone],[1.411,.177,stone],
    [1.445,.214,chalk],[1.492,.214,stone],[1.54,.171,stone],
    [2.019,.151,shade],[2.08,.152,stone],[2.12,.124,chalk],[2.218,.128,stone],
    [2.269,.162,chalk],[2.775,.096,stone],[2.813,.135,stone],[2.856,.134,chalk],
    [2.874,.094,shade],[2.898,.115,chalk],[3.013,.104,shade],
    [3.199,.082,stone],[3.232,.119,stone],[3.274,.103,chalk],[3.3,.057,shade],
    [3.366,.052,chalk],[lily.finial,.016,chalk]
  ])
  detail.ellipsoid(x,3.058,z,.173,.156,.173,stone,18,10)
  for(let i=0;i<6;i++)scroll(g,detail,i*TAU/6)
  for(const {y,r,h,flutes} of bowls){
    turned(g,[
      [y,r*.18,shade],[y+h*.086,r*.463,stone,r*.014],[y+h*.234,r*.712,stone,r*.028],
      [y+h*.503,r*.914,stone,r*.032],[y+h*.72,r*.978,stone,r*.016],
      [y+h*.75,r*1.003,shade],[y+h*.808,r,stone],[y+h*.936,r*.979,stone],
      [y+h,r*.927,chalk],[y+h*.99,r*.901,stone],[y+h*.847,r*.858,shade]
    ],flutes*4,true)
    water.disk(x,y+h*.929,z,r*.893,'#415344',flutes*2)
    // Raised scallops running around the narrow band below the rim.
    for(let i=0;i<flutes;i++){
      const at=(step:number,d:number,t:number):P3=>{
        const a=TAU*(i+step)/flutes
        return [x+r*d*sin(a),y+h*t,z+r*d*cos(a)]
      }
      for(const side of [-1,1]){
        detail.quad(at(.5,1.018,.762),at(.5+side*.5,.99,.949),at(.5+side*.5,.973,.99),at(.5,1.011,.851),chalk)
        detail.quad(at(.5,1.018,.762),at(.5+side*.5,.99,.949),at(.5+side*.5,.985,.898),at(.5,1.002,.724),shade)
      }
    }
  }
}
