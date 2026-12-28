import * as T from 'three'
import {bio,displayPlinth} from '../../world/buildings/bme'
import {TAU,sin,cos,clamp,type Point} from '../../math'
import {Geo,type P3} from '../core/mesh'
import {contact,type ShopKit,type Zone} from '../retail/shopfront'
import {Front} from '../core/front'

const {u,d,r}=displayPlinth
export function helixBase(f:Front,k:Zone){
  const [x,,z]=f.at(u,0,d)
  contact(f,k,u,.091,d,5.62,5.62)
  for(const [a,b,start,end,c] of [
    [r,r-.101,.075,.184,'#30363c'],[r-.084,r-.174,.184,.659,'#3e504d'],
    [r-.172,r-.17,.659,.714,'#d2b77d'],[r-.134,r-.113,.714,.786,'#647779'],
    [r-.07,r-.126,.786,.824,'#c49357'],[r-.22,r-.256,.824,.854,'#34474b']
  ] as const)k.metal.pole(x,start,z,a,b,end-start,c,48)
  for(const sign of [-1,1]){
    const side=new Front(bio.pt(u-sign*1.48,d+sign*(r-.113)),bio.pt(u+sign*1.48,d+sign*(r-.113)))
    side.box(k.metal,1.48,.444,.022,1.481,.404,.121,'#273937')
    side.panel(k.signs,1.48,.427,.089,1.414,.362,'双 螺 旋',{color:'#ffe2a6',sub:'01   /   DOUBLE HELIX',width:384})
  }
  // Narrow radial inlays keep visitors oriented to the four exits.
  for(let i=0;i<64;i++){
    const a=i*TAU/64,l=i%4?.11:.291
    k.finish.flat(x+sin(a)*(2.29-l*.5),.093,z+cos(a)*(2.29-l*.5),.051,l,'#917556',a)
  }
  for(let i=0;i<2;i++)for(let j=0;j<96;j++){
    const q=2.41+i*.19
    const pt=(j:number):Point=>[x+sin(j*TAU/96)*q,z+cos(j*TAU/96)*q]
    k.finish.stripe(pt(j),pt(j+1),i?.047:.083,.095,'#88694e')
  }
}

// Fictional rotating science exhibit, lit base pairs carry an upward pulse.
// The whole display uses three static geometries and no per-frame allocations.
export function helixDisplay(shops:ShopKit){
  const {x,z}=bio.spot(u,d)
  const stand=new T.Group(),coil=new T.Group(),metal=new Geo(),lamps=new Geo(),glass=new Geo()
  const n=30
  const trace=(v:number,sign:number):P3=>{
    const angle=TAU*v/10.5+sign*Math.PI
    return [cos(angle)*1.097,1.393+v*.267,sin(angle)*1.097]
  }
  for(let i=0;i<=n;i++){
    const a=trace(i,0),b=trace(i,1)
    for(let side=0;side<2;side++){
      const color=side?'#ce8d54':'#278c91',next=trace(i,side)
      metal.ellipsoid(...next,.162,.164,.162,side?'#fdd097':'#89d4cd',10,7)
      if(i!==n)for(let j=0;j<3;j++){
        metal.rod(trace(i+j/3,side),trace(i+(j+1)/3,side),.097,.097,color,8,false)
      }
    }
    const mid:P3=[0,a[1],0]
    lamps.rod(a,mid,.046,.046,i%3?'#8feace':'#ffd18a',6,false)
    lamps.rod(mid,b,.046,.046,i%3?'#ffd18a':'#85d2e6',6,false)
    glass.ellipsoid(...mid,.072,.072,.072,'#fffade',5,4)
  }
  for(const j of [0,1]){
    const a=trace(0,j)
    metal.pole(a[0],.852,a[2],.125,.087,.52,'#8e7249')
  }
  const mat=new T.MeshBasicMaterial({vertexColors:true})
  mat.onBeforeCompile=s=>{
    s.uniforms.pulse=phase
    s.vertexShader='varying float panelY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanelY=position.y;')
    s.fragmentShader='varying float panelY;uniform float pulse;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float layer=fract(panelY*.12-pulse);
      outgoingLight*=.596+exp(-layer*13.)*4.;
      #include <opaque_fragment>`)
  }
  const phase={value:0}
  coil.add(metal.mesh(shops.s.metal),lamps.mesh(mat,false,false),glass.mesh(shops.s.lit,false,false))
  stand.position.set(x,0,z)
  stand.add(coil);shops.root.add(stand)
  return (px:number,pz:number,night:number,dt:number)=>{
    const dist=(px-x)**2+(pz-z)**2
    stand.visible=dist<55**2
    if(!stand.visible)return
    const near=clamp((289-dist)/240)
    coil.rotation.y=(coil.rotation.y+dt*(.132+near*.33))%TAU
    phase.value=(phase.value+dt*(.32+near*.47))%1
    mat.color.setScalar(1+night*.37)
  }
}
