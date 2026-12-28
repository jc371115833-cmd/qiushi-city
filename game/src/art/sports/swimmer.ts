import * as T from 'three'
import {TAU,cos,sin} from '../../math'
import {Geo,standardMat,type P3} from '../core/mesh'

export const suitColours=['#ffbf25','#14e7df','#ff6152'] as const
const ink='#122843',cobalt='#1e5391',frost='#f1faff'
// Each swimmer has a single palette and one draw call. Rest bones share an
// origin so the pose solver can place the segments directly in lane space.
class Kit {
  g=new Geo()
  bones:T.Bone[]=[]
  weights:number[]=[]
  joints:number[]=[]
  part(draw:(g:Geo)=>void){
    const i=this.bones.length,b=new T.Bone()
    this.bones.push(b)
    draw(this.g)
    while(this.joints.length/4<this.g.pos.length/3){
      this.joints.push(i,0,0,0);this.weights.push(1,0,0,0)
    }
    return b
  }
  skin(material:T.Material){
    const geo=this.g.geometry()
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.joints,4))
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute(this.weights,4))
    const mesh=new T.SkinnedMesh(geo,material)
    mesh.add(...this.bones)
    mesh.bind(new T.Skeleton(this.bones))
    mesh.frustumCulled=false
    mesh.receiveShadow=mesh.castShadow=true
    return mesh
  }
}
// Elliptical sections run along the spine or limb from the proximal joint.
function panels(g:Geo,sections:P3[],paint:(ring:number,x:number,y:number)=>string,n=16){
  for(let j=1;j<sections.length;j++){
    const [z,a,b]=sections[j-1],[v,c,d]=sections[j]
    for(let k=0;k<n;k++){
      const x=cos((k+.5)*TAU/n),y=sin((k+.5)*TAU/n)
      const shade=paint(j,x,y),i=g.pos.length/3
      for(const q of [k,k+1]){
        const X=cos(q*TAU/n),Y=sin(q*TAU/n)
        const normal=new T.Vector3(X*b,Y*a,((a-c)*b*X*X+(b-d)*a*Y*Y)/(v-z)).normalize().toArray()
        g.vert([a*X,b*Y,z],normal,shade,0,0)
        g.vert([c*X,d*Y,v],normal,shade,0,0)
      }
      g.idx.push(i,i+2,i+3,i,i+3,i+1)
    }
  }
}
export function swimmer(id:number,mat:T.Material){
  const kit=new Kit(),trim=suitColours[id],base=[ink,'#123946','#322940'][id]
  const panel=[cobalt,'#177481','#97334b'][id],skin=['#e7aa7b','#ca8960','#efb782'][id]
  const body=kit.part(g=>{
    panels(g,[[-.082,.072,.06],[-.006,.154,.105],[.078,.158,.106],[.164,.134,.093],
      [.266,.146,.102],[.378,.181,.118],[.461,.209,.111],[.502,.198,.093],[.557,.072,.062]],
      (j,x,y)=>j===8?panel:j===3?trim:Math.abs(x)>.78?panel:y>.78&&j>=6?panel:base,20)
    g.ellipsoid(0,0,-.04,.144,.099,.088,base)
    g.rod([0,0,.512],[0,.002,.656],.074,.057,skin,12)
    g.rod([0,0,.534],[0,0,.563],.11,.068,trim,16)
    for(const s of [-1,1]){
      g.rod([.131*s,.096,.445],[0,.121,.369],.013,.011,frost)
      g.rod([.113*s,.099,.399],[0,.122,.321],.009,.007,trim)
      g.rod([.06*s,.093,.369],[0,.121,.247],.008,.005,panel)
    }
  })
  // The crown points along +Z. Roll at the neck lets the goggles clear
  // the surface on a breath without lifting the entire chest.
  const head=kit.part(g=>{
    g.ellipsoid(0,0,0,.092,.106,.125,skin,18,12)
    g.ellipsoid(0,-.043,-.05,.073,.062,.074,skin,14,9)
    g.ellipsoid(0,-.099,-.019,.015,.023,.025,skin)
    for(const s of [-1,1])g.rod([0,-.106,-.057],[s*.021,-.102,-.051],.004,.0026,'#913c34',7)
    g.ellipsoid(0,.015,.036,.099,.11,.106,trim,20,14)
    g.ellipsoid(0,.026,.002,.101,.097,.073,trim,18,12)
    g.ellipsoid(0,.011,.009,.104,.108,.017,base,20,8)
    g.ellipsoid(0,.037,.062,.024,.095,.085,frost,12,10)
    g.ellipsoid(0,.048,.071,.012,.087,.079,panel,10,9)
    g.rod([-.055,-.103,.01],[.055,-.103,.01],.008,.008,ink)
    for(const s of [-1,1]){
      g.ellipsoid(.091*s,.002,-.013,.015,.018,.028,skin)
      g.ellipsoid(.099*s,.019,.05,.009,.033,.022,base)
      g.ellipsoid(.104*s,.019,.05,.007,.022,.014,frost)
      g.rod([.051*s,-.096,.01],[.097*s,-.028,.012],.008,.01,ink)
      g.ellipsoid(.043*s,-.096,.008,.039,.024,.026,ink,14,10)
      g.ellipsoid(.043*s,-.106,.01,.032,.021,.02,'#1680b9',14,9)
      g.ellipsoid(.037*s,-.125,.017,.018,.003,.005,'#b2f9ff')
    }
  })
  const limbs=[-1,1].map(s=>{
    const upper=kit.part(g=>{
      g.ellipsoid(0,0,.018,.076,.074,.089,panel)
      panels(g,[[0,.071,.066],[.091,.065,.063],[.174,.058,.061],[.235,.046,.046],[.253,.045,.045],[.298,.042,.042]],
        (j,x)=>j===4?frost:j===3?trim:x>.54?panel:base,12)
      g.ellipsoid(0,0,.298,.044,.043,.043,base)
    })
    const lower=kit.part(g=>{
      panels(g,[[0,.042,.042],[.063,.049,.048],[.178,.038,.037],[.206,.035,.034],[.242,.031,.03],[.261,.029,.03]],
        j=>j===4?trim:j===3?panel:base,12)
    })
    const hand=kit.part(g=>{
      g.ellipsoid(0,0,.043,.044,.026,.072,skin,10,7)
      g.ellipsoid(-s*.033,-.004,.058,.018,.018,.046,skin)
      for(let j=0;j<4;j++)g.ellipsoid((j-1.5)*.019,0,.117-Math.abs(j-1)*.008,.011,.014,.057,skin,7,5)
    })
    const thigh=kit.part(g=>{
      g.ellipsoid(0,0,.014,.092,.087,.102,base)
      panels(g,[[0,.093,.088],[.104,.09,.095],[.246,.081,.078],[.288,.072,.069],[.372,.056,.055],[.427,.054,.052]],
        (j,x)=>j===3?panel:x*s>.69?trim:base,14)
      g.ellipsoid(0,0,.426,.057,.054,.059,base)
    })
    const calf=kit.part(g=>{
      panels(g,[[0,.054,.052],[.123,.062,.064],[.234,.052,.052],[.335,.035,.036],[.368,.033,.033],[.405,.031,.034]],
        j=>j===4?trim:j===5?panel:base,12)
    })
    const foot=kit.part(g=>{
      g.ellipsoid(0,.007,0,.038,.041,.062,skin)
      g.ellipsoid(0,0,.076,.042,.038,.104,skin)
      g.ellipsoid(0,0,.139,.048,.028,.051,skin)
      for(let j=0;j<5;j++)g.ellipsoid(s*(j-2)*.017,0,.18-j*.005,.012,.018,.036,skin,7,5)
    })
    return {s,upper,lower,hand,thigh,calf,foot}
  })
  return {mesh:kit.skin(mat),body,head,limbs}
}
export type Swimmer=ReturnType<typeof swimmer>

// The pool is opaque and already shades the tiles below the surface. Trace
// submerged vertices back to the interface using water's refractive index.
// A small depth bias keeps nearer limbs in front of deeper ones.
export function swimMaterial(level:{value:number}){
  const m=standardMat({roughness:.324,metalness:.061})
  m.onBeforeCompile=shader=>{
    shader.uniforms.waterLine=level
    shader.vertexShader='uniform float waterLine; varying float vDepth;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`#include <project_vertex>
      vec3 point=(modelMatrix*vec4(transformed,1.)).xyz;
      vDepth=waterLine-point.y;
      if(vDepth>-.01){
        vec3 ray=refract(normalize(point-cameraPosition),vec3(0.,1.,0.),.7519);
        point.xz-=ray.xz*max(0.,vDepth)/max(.5,-ray.y);
        point.y=waterLine+.01/(1.+max(0.,vDepth)*5.);
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`)
    shader.fragmentShader='varying float vDepth;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      float wet=smoothstep(-.012,.034,vDepth);
      vec3 tint=vec3(.019,.189,.254)+outgoingLight*vec3(.27,.62,.76);
      outgoingLight=mix(outgoingLight,tint,wet*(.52+.471*smoothstep(.024,.47,vDepth)));
      #include <opaque_fragment>`)
  }
  return m
}
