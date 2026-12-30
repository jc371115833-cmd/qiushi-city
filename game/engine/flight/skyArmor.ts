import * as T from 'three'
import {ArmorAssembly} from './armorAssembly'
import {ArmorGeometry,type P3} from './armorGeometry'

const {sin, cos, PI, abs, min, max} = Math
const {lerp, clamp} = T.MathUtils
const scarlet = 0xdb1725, brass = 0xefa947, claret = 0x810d1e, dark = 0x311522
const carbon = 0x111522, steel = 0x545664, gold = 0xffd37b, glow = 0x59eaff
type Ring = [height:number, radiusX:number, radiusZ:number, z?:number, x?:number]
type XY = [number, number]

// Draft in millimetres. Each removable component, down to the last rivet,
// is batched into one mesh in its own joint space.
class Die extends ArmorGeometry {
  shell(c:number, rows:Ring[], sides=12) {
    let prev:P3[] = []
    for (const [y,rx,rz,z=0,x=0] of rows) {
      const rim:P3[] = []
      for (let j=0;j<sides;j++) {
        const a=(j+.5)*2*PI/sides
        rim.push([x+rx*sin(a), y, z+rz*cos(a)])
      }
      for (let j=0;j<sides;j++) {
        const k=(j+1)%sides
        if (prev.length) this.quad(prev[j],prev[k],rim[k],rim[j],c)
        else this.tri([x,y,z],rim[k],rim[j],c)
      }
      prev=rim
    }
    const [y,,,z=0,x=0]=rows[rows.length-1]
    for (let j=0;j<sides;j++) this.tri([x,y,z],prev[j],prev[(j+1)%sides],c)
  }

  panel(c:number, z:number, depth:number, shape:XY[], s=1) {
    const a = shape.map(([x,y]):P3=>[s*x,y,z])
    const b = shape.map(([x,y]):P3=>[s*x,y,z+depth])
    const edge=new T.Color(c).multiplyScalar(.56)
    for (let i=0;i<a.length;i++) {
      const j=(i+1)%a.length
      this.quad(a[i],a[j],b[j],b[i],edge)
    }
    for (const [i,j,k] of T.ShapeUtils.triangulateShape(a.map(([x,y])=>new T.Vector2(x,y)),[])) {
      this.tri(a[k],a[j],a[i],c)
      this.tri(b[i],b[j],b[k],c)
    }
  }

  hub(x:number,y:number,z:number, r:number, d:number, powered=true) {
    const pt=(k:number):P3=>[x,y,z+d*k*r]
    this.rod(pt(-.38),pt(0),r*.94,r,carbon,20)
    this.rod(pt(0),pt(.12),r,.9*r,steel,20)
    this.rod(pt(.12),pt(.16),.78*r,.78*r,claret,20)
    this.rod(pt(.16),pt(.2),.68*r,.68*r,powered?glow:gold,20)
    this.rod(pt(.20),pt(.28),.49*r,.42*r,carbon,16)
    this.rod(pt(.28),pt(.31),.25*r,.23*r,powered?glow:steel,16)
  }

  nozzle(y:number, r:number) {
    this.pole(0,y,0,r,r*.85,24,carbon,18)
    this.pole(0,y-1,0,r*.84,r*.84,6,steel,18)
    this.pole(0,y-2,0,r*.7,r*.7,6,glow,18)
    this.pole(0,y-3,0,r*.53,r*.53,6,claret,18)
    this.pole(0,y-4,0,r*.35,r*.35,6,glow,18)
  }
}

function joint(parent:T.Object3D,x=0,y=0,z=0) {
  const node=new T.Group()
  node.position.set(x/1000,y/1000,z/1000)
  parent.add(node)
  return node
}

function helmet(g:Die) {
  g.shell(dark,[[-12,57,64,24],[9,89,109,20],[115,124,125],[193,104,109],[223,65,68]],16)
  g.shell(scarlet,[[145,116,135],[165,128,141],[210,110,122,-9],[245,63,78,-16],[251,35,49,-15]],16)
  for (const s of [-1,1]) {
    g.rod([98*s,114,9],[132*s,114,9],51,41,scarlet,12)
    g.rod([132*s,114,9],[136*s,114,9],32,28,claret,12)
    g.rod([136*s,114,9],[138*s,114,9],18,17,gold,10)
    g.rod([115*s,130,0],[131*s,223,-78],11,4,steel,6)
    g.panel(scarlet,-66,-38,[[32,184],[96,193],[88,85],[45,35],[28,50]],s)
    g.panel(claret,-99,-19,[[40,162],[84,180],[77,118],[45,83]],s)
    g.box(s*52,138,-121,16,6,5,glow)
    g.rod([30*s,244,53],[24*s,207,114],5,7,claret,6)
    g.rod([24*s,207,114],[13*s,175,136],7,2,claret,6)
    g.rod([64*s,193,113],[97*s,170,90],3,6,gold,6)
    g.rod([87*s,154,-94],[64*s,216,-96],9,5,claret,6)
  }
  g.box(0,99,-123,49,6,7,glow)
  g.shell(brass,[[155,125,139],[163,129,144],[170,128,140]],24)
  for(const s of [-1,1]){
    g.panel(brass,-108,-14,[[20,95],[82,146],[78,120],[28,73]],s)
    g.rod([29*s,239,-60],[26*s,209,-126],6,3,gold,7)
  }
}

function visor(g:Die) {
  // Seamless smoked canopy: sweep both the chin and brow back at the temples.
  const rows=[[8,56,74],[26,85,95],[85,117,105],[141,123,103],[164,115,100]]
  const point=(j:number,t:number,extra=0):P3=>{
    const [y,x,z]=rows[j], a=t*1.44
    return [x*sin(a), y+(1-cos(a))*(j<3?64:14), 49+(z+extra)*cos(a)]
  }
  for (let j=0;j<4;j++) for (let i=-12;i<12;i++) {
    const a=i/12,b=(i+1)/12
    g.quad(point(j,a),point(j,b),point(j+1,b),point(j+1,a),
      j===3?0x293448:j===2?0x101b2c:0x0b101c)
    if (j===3) {
      // One uninterrupted optical band behind the swept canopy.
      g.rod(point(j,a,2),point(j,b,2),3,3,glow,6,false)
      g.rod(point(j+1,a,3),point(j+1,b,3),4,4,gold,6,false)
    }
    if(j===1)g.rod(point(j,a,3),point(j,b,3),4,4,brass,6,false)
  }
  g.panel(brass,90,39,[[-59,12],[-31,-5],[31,-5],[59,12],[33,18],[-33,18]])
}

function torso(g:Die) {
  g.shell(carbon,[[27,154,102],[158,153,110],[353,204,122],[500,241,131],[550,179,102]])
  for (let i=0;i<4;i++) {
    const y=58+i*58, w=148+i*7
    g.shell(i===0?steel:scarlet,[[y,w-9,109],[y+32,w+8,126],[y+50,w,118]])
    g.panel(i===2?brass:claret,107,23,[[-83,y+51],[0,y+33],[83,y+51],[61,y+14],[0,y-3],[-61,y+14]])
    g.box(0,y+28,-122,70,24,27,steel)
  }
  g.shell(scarlet,[[283,159,122],[372,217,162],[466,252,155],[525,230,118],[555,112,97]])
  g.shell(claret,[[527,139,105],[563,104,96],[577,91,87]])
  g.pole(0,555,0,84,75,84,carbon,16)
  for (let n=0;n<3;n++) g.pole(0,575+n*15,0,79,78,6,steel,16)
  for (const s of [-1,1]) {
    g.panel(scarlet,61,86,[[8,428],[158,504],[219,475],[187,374],[64,314],[17,340]],s)
    g.panel(claret,137,24,[[0,368],[190,466],[172,419],[0,321]],s)
    g.panel(gold,159,5,[[53,382],[155,436],[138,416],[55,372]],s)
    g.panel(glow,160,6,[[50,365],[134,410],[132,402],[50,356]],s)
    g.panel(brass,83,41,[[111,314],[197,382],[169,317],[138,287]],s)
    for (let i=0;i<3;i++) g.box(s*(145+9*i),467,149,5,16,4,dark)
  }
  // Split gilded breastplate with a faceted, recessed beacon.
  g.panel(carbon,162,12,[[0,438],[59,394],[43,337],[0,302],[-43,337],[-59,394]])
  g.panel(gold,174,4,[[0,430],[51,392],[37,340],[0,310],[-37,340],[-51,392]])
  g.panel(claret,178,3,[[0,422],[44,390],[31,343],[0,318],[-31,343],[-44,390]])
  g.panel(glow,181,6,[[0,407],[31,384],[21,351],[0,331],[-21,351],[-31,384]])
  for(const s of [-1,1]){
    g.panel(brass,137,16,[[8,436],[154,503],[204,481],[147,481],[12,420]],s)
    g.panel(gold,153,3,[[15,432],[153,492],[133,477],[12,424]],s)
    g.rod([72*s,527,104],[184*s,486,141],5,3,brass,6)
  }
  g.panel(dark,-101,-54,[[-113,482],[0,533],[113,482],[109,306],[45,219],[0,200],[-45,219],[-109,306]])
  g.panel(claret,-156,-15,[[-53,481],[0,497],[53,481],[41,295],[0,263],[-41,295]])
  for(let i=0;i<6;i++) g.box(0,448-i*29,-173,55-i*5,14,8,i<4?glow:dark)
}

function turbine(g:Die) {
  g.shell(claret,[[-151,64,57],[-126,76,80],[-59,83,88],[104,79,79],[144,60,54]])
  g.shell(scarlet,[[-67,84,88],[-34,93,89],[56,94,88],[120,82,84],[160,62,62],[170,38,44]])
  g.shell(gold,[[-117,78,82],[-105,80,83]])
  g.hub(0,41,-88,77,-1)
  g.rod([0,41,-91],[0,41,-96],77,76,brass,24)
  g.rod([0,41,-96],[0,41,-99],68,65,carbon,24)
  g.rod([0,41,-99],[0,41,-103],54,51,glow,24)
  g.rod([0,41,-103],[0,41,-106],38,36,claret,20)
  g.rod([0,41,-106],[0,41,-109],19,17,glow,18)
  for (let i=0;i<14;i++) {
    const a=i*PI/7
    g.rod([39*sin(a),41+39*cos(a),-105],[58*sin(a+.22),41+58*cos(a+.22),-102],3,6,steel,5)
  }
  g.nozzle(-165,63)
  for (const s of [-1,1]) {
    g.box(s*34,-56,-84,6,31,6,glow)
    g.box(s*17,133,-74,18,6,9,dark)
  }
}

// A telescoping spar and three separate overlapping flight feathers.
function feather(g:Die,i:number,s:number) {
  const l=755-i*94, w=111-10*i
  g.panel(dark,21,-48,[[0,70],[-47,29],[-37,-148],[-2,-l+61],[32,-l],[w,-156],[65,-29]],s)
  g.panel(scarlet,29,-63,[[12,67],[69,-25],[w-2,-146],[34,-l+26],[11,-l+126],[-5,-182]],s)
  for(const d of [-1,1]) {
    const z=d<0?-34:29
    g.panel(brass,z,d*4,[[18,-118],[w-8,-168],[34,-l+64],[26,-l+198]],s)
    g.panel(glow,z+d*4,d*2,[[34,-193],[43,-196],[35,-l+147]],s)
    g.panel(gold,z,d*5,[[8,-64],[w-12,-138],[w-10,-160],[12,-92]],s)
    g.panel(steel,z,d*4,[[-18,-103],[-9,-181],[8,-l+154],[-18,-l+311]],s)
    g.panel(gold,z,d*5,[[w-12,-224],[w-21,-290],[45,-l+134]],s)
    for(let j=0;j<3;j++) g.box((31+14*j)*s,-141-10*j,z+5*d,7,17,4,steel)
  }
  g.hub(0,0,-31,36,-1,false)
}

function hip(g:Die) {
  g.shell(claret,[[-87,108,80],[-42,175,111],[25,177,108],[56,154,95]])
  g.shell(dark,[[5,193,123],[49,190,122],[64,166,111]])
  for (const s of [-1,1]){
    g.panel(brass,60,51,[[61,25],[175,25],[177,-37],[139,-82],[64,-39]],s)
    g.box(119*s,38,-102,71,42,26,steel)
    g.box(119*s,32,-118,51,13,8,dark)
    g.box(119*s,32,-123,31,6,5,gold)
  }
  g.panel(steel,114,15,[[-63,55],[63,55],[53,3],[0,-22],[-53,3]])
  g.panel(dark,128,8,[[-47,46],[47,46],[30,13],[0,0],[-30,13]])
  g.box(0,22,137,49,10,5,glow)
}

function upper(g:Die,arm:boolean) {
  if(arm) {
    g.shell(carbon,[[-322,53,55],[-123,69,77],[-42,68,72],[47,62,63]])
    g.shell(claret,[[-251,61,69],[-165,79,82],[-124,82,82],[-81,65,73]])
    g.shell(brass,[[-210,76,79],[-127,85,90],[-110,71,81]])
    g.shell(gold,[[-226,69,73],[-218,73,77]])
    g.box(0,-164,-84,39,71,11,claret)
    g.box(0,-164,-91,15,57,5,steel)
  } else {
    g.shell(dark,[[-434,70,67],[-287,77,83],[-81,87,92],[34,71,80]])
    g.shell(claret,[[-362,72,76],[-298,79,83],[-130,92,97],[-64,93,98]])
    g.shell(scarlet,[[-340,73,78],[-297,88,91],[-149,99,104],[-84,91,99]])
    g.panel(brass,74,29,[[-62,-114],[62,-114],[41,-247],[2,-298],[-41,-247]])
    g.panel(scarlet,-77,-26,[[-63,-106],[63,-106],[51,-235],[14,-312],[-34,-288]])
    for (let j=0;j<3;j++) g.box(0,-157-j*26,-104,65-j*6,12,7,brass)
    g.box(0,-238,-104,49,6,8,glow)
  }
}

function hinge(g:Die,s:number,r:number) {
  g.rod([-r,0,0],[r,0,0],r,r,carbon,12)
  const p=(k:number):P3=>[k*r*s,0,0]
  g.rod(p(.96),p(1.15),r,r*.85,steel,12)
  g.rod(p(1.15),p(1.23),r*.74,r*.71,dark,12)
  g.rod(p(1.23),p(1.27),r*.52,r*.49,gold,12)
  g.rod(p(1.27),p(1.34),r*.33,r*.31,claret,8)
}

function forearm(g:Die,s:number) {
  hinge(g,s,52)
  g.shell(dark,[[-279,47,57],[-214,57,61],[-63,63,67],[0,51,53]])
  g.shell(scarlet,[[-230,63,67],[-103,85,85],[-61,81,81],[-28,57,58]])
  g.shell(claret,[[-261,51,56],[-248,63,68],[-219,69,71]])
  g.shell(gold,[[-243,65,69],[-235,66,71]])
  for (const d of [-1,1]) {
    g.panel(claret,d*62,d*22,[[-39,-56],[39,-56],[34,-154],[0,-214],[-34,-154]])
    g.panel(glow,d*85,d*3,[[-13,-98],[13,-98],[7,-145],[0,-174],[-7,-145]])
    g.box(0,-79,d*86,42,6,4,steel)
  }
}

function hand(g:Die,s:number) {
  g.shell(carbon,[[-93,46,33,10],[-71,57,43,6],[-23,56,43],[5,37,34]])
  g.shell(scarlet,[[-77,55,42],[-59,60,46],[-27,54,43]])
  for (let i=0;i<4;i++) {
    const x=(i-1.5)*25, y=-105+abs(i-1.4)*6
    g.rod([x,-66,24],[x,y,13],13,12,steel,7)
    g.rod([x,y,14],[x,y,-22],13,11,claret,7)
    g.rod([x,y,-22],[x,-70,-32],11,9,carbon,7)
    g.box(x,y+4,24,16,19,8,scarlet)
  }
  g.rod([-44*s,-40,-8],[-52*s,-88,-36],18,15,claret,8)
  g.nozzle(-118,37)
}

function shin(g:Die,s:number) {
  hinge(g,s,64)
  g.shell(claret,[[-404,63,63],[-329,63,71],[-127,88,88],[-65,73,71],[10,57,60]])
  g.shell(scarlet,[[-355,65,68],[-305,72,79],[-152,96,97,-9],[-92,95,96,-6],[-54,73,75]])
  g.panel(brass,50,44,[[-69,-53],[0,-92],[69,-53],[43,-238],[0,-324],[-43,-238]])
  g.panel(scarlet,41,69,[[-49,63],[51,63],[73,-4],[52,-73],[0,-104],[-54,-73],[-74,-4]])
  g.panel(claret,110,4,[[-60,-9],[0,-37],[60,-9],[37,-51],[0,-68],[-37,-51]])
  g.panel(gold,114,4,[[-30,-35],[0,-50],[30,-35],[0,-60]])
  g.panel(claret,-72,-31,[[-59,-91],[59,-91],[36,-207],[0,-327],[-36,-207]])
  g.panel(brass,-103,-6,[[-36,-107],[36,-107],[21,-211],[0,-274],[-21,-211]])
  g.box(0,-174,-110,14,89,4,glow)
  for (const side of [-1,1]) {
    g.rod([61*side,-208,-60],[49*side,-338,-51],12,9,carbon,8)
    g.rod([49*side,-338,-51],[45*side,-370,-51],7,7,steel,8)
  }
  g.shell(claret,[[-384,66,67],[-368,78,80],[-341,72,74]])
}

function boot(g:Die) {
  g.shell(dark,[[-112,79,163,53],[-94,85,176,54],[-63,78,171,51],[-25,70,116,16],[16,62,73]])
  g.shell(brass,[[-87,85,176,53],[-72,83,175,55],[-50,76,157,47],[-12,71,99,25],[14,68,76,4]])
  g.shell(scarlet,[[-69,75,116,113],[-42,70,101,122],[-24,53,77,126]])
  g.box(0,-63,-110,73,27,15,claret)
  g.box(0,-63,-119,52,9,4,glow)
  for (let j=0;j<3;j++) g.box(0,-108,105+j*37,103,12,18,steel)
  g.nozzle(-112,56)
}

function sideRig(base:T.Group,chest:T.Group,s:number) {
  const thigh=joint(base,108*s), knee=joint(thigh,0,-435), ankle=joint(knee,0,-406)
  const arm=joint(chest,257*s,458), elbow=joint(arm,0,-308), wrist=joint(elbow,0,-265)
  const pack=joint(chest,129*s,383,-202), wing=joint(chest,220*s,462,-217)
  const feathers=[0,1,2].map(i=>joint(wing,54*s,30-i*61,-i*62))
  const palm=joint(wrist,0,-126)
  palm.rotation.x=PI/2
  return {s,thigh,knee,ankle,arm,elbow,wrist,palm,pack,wing,feathers}
}

export class SkyArmor {
  readonly root = new T.Group()
  private readonly base=joint(this.root)
  private readonly chest=joint(this.base)
  private readonly head=joint(this.chest,0,626)
  private readonly sides=[sideRig(this.base,this.chest,-1),sideRig(this.base,this.chest,1)]
  // Centre of the front face of the recessed, six-sided crystal.
  readonly crystal=joint(this.chest,0,369,187)
  readonly right=this.sides[0].palm
  readonly left=this.sides[1].palm
  readonly jets:T.Object3D[]=[
    ...this.sides.map(({ankle})=>joint(ankle,0,-118)),
    ...this.sides.map(({pack})=>joint(pack,0,-171)),
  ]
  private readonly pieces:{mesh:T.Mesh,start:number,from:T.Vector3,spin:number}[]=[]
  private readonly assembly=new ArmorAssembly()
  private readonly footLevel={value:0}
  private readonly alloy=new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,metalness:.47,roughness:.29,
  })
  private readonly light={value:1}
  private phase=0
  private previous=0

  constructor() {
    this.root.name='Lingxiao'
    this.root.add(this.assembly.root)
    this.base.scale.setScalar(1.027)
    // All panels still share one material. Use the linear vertex colour
    // to distinguish brass, clear-coated paint, rubber, and the light pipes.
    this.alloy.onBeforeCompile=shader=>{
      shader.uniforms.lingxiaoLight=this.light
      shader.uniforms.sweepY=this.assembly.height
      shader.uniforms.bootY=this.footLevel
      shader.vertexShader='uniform float bootY; varying float altitude;\n'+shader.vertexShader.replace(
        '#include <project_vertex>',`
        #include <project_vertex>
        altitude=(modelMatrix*vec4(transformed,1.)).y-bootY;`)
      shader.fragmentShader=`
        uniform float lingxiaoLight,sweepY;
        varying float altitude;
      `+shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float lacquer=smoothstep(.07,.18,vColor.r-vColor.b);
        float gilded=step(.15,vColor.g)*lacquer;
        roughnessFactor=mix(.46,mix(.237,.294,gilded),lacquer);
        `).replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        if(vColor.b > .995 && vColor.r < .19)
          totalEmissiveRadiance+=lingxiaoLight*vec3(.105,.86,1.35);
        `).replace('#include <opaque_fragment>',`
        // A broad sky reflection over a dark horizon. Keep the moving
        // glint on the clear coat in the same space as the view normal.
        vec3 R=reflect(-geometryViewDir,normal);
        float up=dot(R,viewMatrix[1].xyz);
        float horizon=smoothstep(-.25,.19,up);
        float edge=pow(1.-saturate(dot(normal,geometryViewDir)),3.);
        float bank=1.-smoothstep(.01,.26,abs(up-.49));
        float streak=pow(saturate(dot(R,normalize(vec3(.67,.46,.55)))),36.);
        vec3 metal=mix(vec3(.85,.90,1.),vec3(1.,.69,.26),gilded);
        outgoingLight+=lacquer*(vColor.rgb*(.075+.21*horizon+.12*bank)+
          metal*(.112*edge+.032*bank+.25*streak));
        if(sweepY<2.){
          float sweep=abs(altitude-sweepY);
          float tint=1.-smoothstep(.0,.15,sweep);
          outgoingLight+=vec3(1.,.33,.032)*(tint*.67+.95*(1.-smoothstep(.0,.02,sweep)))*
            (1.-smoothstep(1.89,2.,sweepY));
        }
        #include <opaque_fragment>`)
    }
    this.part(this.base,.16,[0,1,-3],hip)
    this.part(this.chest,.19,[0,1.35,2.55],torso)
    this.part(this.head,.438,[0,1.36,-.55],helmet)
    this.part(this.head,.554,[0,.38,.56],visor)
    for(const {s,thigh,knee,ankle,arm,elbow,wrist,pack,wing,feathers} of this.sides) {
      const delay=s*.028
      this.part(ankle,.018+delay*.4,[s*1.5,.38,1.15],boot)
      this.part(knee,.07+delay,[s*1.73,.57,1.72],g=>shin(g,s))
      this.part(thigh,.125+delay,[s*1.6,.97,-1.2],g=>upper(g,false))
      this.part(arm,.277+delay,[s*2.1,1.47,.6],g=>upper(g,true))
      this.part(arm,.393+delay,[s*1.95,1.9,-1.15],g=>{
        g.shell(claret,[[-109,104,114],[-18,117,121],[48,97,98],[76,65,80]])
        g.shell(scarlet,[[-84,116,129],[-5,127,137],[69,99,114],[95,65,77]])
        for (const d of [-1,1]) {
          g.panel(brass,d*104,d*31,[[-67,27],[22,49],[88,-36],[74,-67],[-51,-20]],s)
          g.panel(claret,d*135,d*3,[[-31,17],[14,28],[53,-21],[9,2]],s)
        }
        g.rod([112*s,0,0],[129*s,0,0],59,54,brass,16)
        g.rod([129*s,0,0],[134*s,0,0],33,30,steel,10)
      })
      this.part(elbow,.275+delay,[s*1.78,.8,1.77],g=>forearm(g,s))
      this.part(wrist,.263+delay,[s*1.6,.4,1.68],g=>hand(g,s))
      this.part(pack,.26+delay,[s*1.64,1,-1.6],turbine)
      this.part(wing,.42+delay,[s*1.7,1.3,-1.46],g=>{
        g.rod([-53*s,0,73],[54*s,30,-130],59,41,claret,10)
        g.rod([54*s,30,-120],[54*s,-95,-120],44,36,steel,10)
        g.hub(54*s,21,-168,49,-1,false)
        g.panel(claret,-161,-12,[[25,-17],[83,-17],[76,-83],[52,-113],[32,-84]],s)
        for(let i=0;i<3;i++) g.box(54*s,-47-i*15,-175,32-5*i,6,4,i?steel:glow)
      })
      feathers.forEach((node,i)=>this.part(node,.45+i*.037+delay,[s*(1.38+i*.23),.86+i*.14,-1.28-i*.27],
        g=>feather(g,i,s)))
    }
    this.update(0,0,0,0,0,0,0,0)
  }

  private part(node:T.Group,start:number,from:P3,draw:(g:Die)=>void) {
    const g=new Die()
    draw(g)
    const mesh=g.mesh(this.alloy)
    mesh.geometry.scale(.001,.001,.001)
    node.add(mesh)
    this.pieces.push({mesh,start,from:new T.Vector3(...from),spin:from[0]<0?-1:1})
  }

  update(time:number,fit:number,flight:number,boost:number,aim:number,pitch:number,land:number,speed:number,
    chestAim=false,recoil=0) {
    const dt=clamp(time-this.previous,0,.1)
    this.previous=time
    this.footLevel.value=this.root.position.y
    this.assembly.update(fit)
    this.root.visible=fit>0
    if(!this.root.visible) return
    const walk=clamp(abs(speed)/3,0,1)*(1-flight)*(1-land)
    this.phase=(this.phase+dt*(5+min(11,abs(speed)*1.15)))%(2*PI)
    this.light.value=1.24+.13*sin(5*time)+boost*.98+aim*.33+3*sin(fit*PI)
    for(const {mesh,start,from,spin} of this.pieces) {
      const t=clamp((fit-start)/.37,0,1), distance=(1-t)**2.45
      mesh.visible=t>0
      mesh.position.copy(from).multiplyScalar(distance)
      mesh.position.y+=.22*sin(t*2*PI)*distance
      mesh.rotation.set(distance*.98,distance*spin*2.1,spin*distance*.62)
      mesh.scale.setScalar(min(1,t*3))
    }
    const brace=chestAim?aim:0
    // Bring the breastplate upright in flight, then sight the crystal along
    // the camera pitch. The hips and legs keep their ground contact.
    const lean=flight*lerp(1.31+.22*boost+.82*pitch,.13+.53*pitch,brace)
    const breathe=sin(time*2.4)*(1-flight)
    this.base.rotation.x=lean
    const bend=lerp(.11*walk+.55*land+.012*breathe,clamp(pitch-lean,-.68,.77)-.11*recoil,brace)
    this.chest.rotation.set(bend,.09*walk*sin(this.phase)*(1-aim)-.07*brace,0)
    this.head.rotation.x=lerp(-bend*.81-(1.25+.2*boost)*flight+pitch*(.18*flight+.6*aim*(1-flight)),
      .34*pitch-.72*(lean+bend)+.055,brace)
    let support=0
    for (const {s,thigh,knee,ankle,arm,elbow,wrist,pack,wing,feathers} of this.sides) {
      const step=s*sin(this.phase)*walk, lift=max(0,s*cos(this.phase))*walk
      const front=s>0
      thigh.rotation.set(-.58*step-.27*lift-.09*walk-.15*flight*(1-boost)
        -(front?1.484:.06)*land,0,s*(.037+.13*land+.045*flight))
      knee.rotation.x=.065+.69*lift+.19*walk+land*(front?1.569:1.845)+flight*(.04+.2*(1-boost))
      ankle.rotation.x=-(thigh.rotation.x+knee.rotation.x)*(1-flight)
        +(front?0:.98*land)+.28*lift-.08*flight
      // Solve the lower of the two boot contacts before leaning the frame.
      // The rear foot rolls onto its toe during a one-knee touchdown.
      const cx=cos(thigh.rotation.x), sx=sin(thigh.rotation.x), cy=cx*cos(thigh.rotation.z)
      const k=knee.rotation.x, a=k+ankle.rotation.x
      const ankleDrop=.435*cy+.406*(cy*cos(k)-sx*sin(k))
      const tilt=cy*sin(a)+sx*cos(a)
      const sole=.115*(cy*cos(a)-sx*sin(a))+.062*abs(cx*sin(thigh.rotation.z))
      support=max(support,ankleDrop+sole+max(.206*tilt,-.087*tilt))
      const shot=front||chestAim?0:aim
      const reach=front?land:0
      const swing=.62*step+.26+.23*flight-.18*boost+.42*land
      const flex=-.36-.35*walk-.12*step-.08*land+.28*flight
      const cannon=-PI/2+pitch-lean-bend
      arm.rotation.set(lerp(lerp(swing-.78*reach,cannon+.07,shot),.46+.29*recoil-bend*.5,brace),0,
        s*lerp((.18+.13*flight+.1*land+.017*breathe)*(1-shot),.56+.17*flight+.23*recoil,brace))
      elbow.rotation.x=lerp(lerp(flex,-.07,shot),-.61+.33*recoil,brace)
      wrist.rotation.x=.06*(1-shot)
      pack.rotation.x=.28-.24*flight
      wing.rotation.y=s*(.22+.19*flight)
      feathers.forEach((node,i)=>{
        const open=.29-i*.115+flight*(1.40-i*.31-boost*.19)+brace*(.32-.06*i)*(1-flight)
        const flare=1-T.MathUtils.smoothstep(Math.abs(fit-.815),.0,.18)
        node.rotation.z=s*(open+.43*(1-fit)+flare*(.83-i*.24)+.01*sin(time*3+i*.4))
        node.rotation.x=.11-.54*flight
      })
    }
    this.base.position.y=1.027*lerp(support,.957,flight)
  }

  dispose() {
    this.root.removeFromParent()
    for(const {mesh} of this.pieces) mesh.geometry.dispose()
    this.assembly.dispose()
    this.alloy.dispose()
  }
}
