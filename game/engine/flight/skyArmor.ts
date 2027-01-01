import * as T from 'three'
import {ArmorAssembly} from './armorAssembly'
import {NanoFit} from './nanoFit'
import {ArmorGeometry,type P3} from './armorGeometry'

const {sin, cos, PI, abs, min, max} = Math
const {lerp, clamp} = T.MathUtils
const scarlet = 0xdb1725, brass = 0xefa947, claret = 0x810d1e, dark = 0x242d3f
const carbon = 0x111522, steel = 0x545664, gold = 0xffd37b, glow = 0x59eaff
const copper = 0xc07347, amber = 0xff8627, satin = 0x99a8bd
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
      if(prev.length)this.loft(prev,rim,c)
      else for(let j=0;j<sides;j++)this.tri([x,y,z],rim[(j+1)%sides],rim[j],c)
      prev=rim
    }
    const [y,,,z=0,x=0]=rows[rows.length-1]
    for (let j=0;j<sides;j++) this.tri([x,y,z],prev[j],prev[(j+1)%sides],c)
  }

  panel(c:number, z:number, depth:number, shape:XY[], s=1) {
    const a = shape.map(([x,y]):P3=>[s*x,y,z])
    const b = shape.map(([x,y]):P3=>[s*x,y,z+depth])
    const edge=new T.Color(c===brass||c===gold?steel:c).multiplyScalar(.56)
    for (let i=0;i<a.length;i++) {
      const j=(i+1)%a.length
      this.quad(a[i],a[j],b[j],b[i],edge)
    }
    for (const [i,j,k] of T.ShapeUtils.triangulateShape(a.map(([x,y])=>new T.Vector2(x,y)),[])) {
      this.tri(a[k],a[j],a[i],c)
      this.tri(b[i],b[j],b[k],c)
    }
  }

  // Convex stamping with a dark return, rounded lip and shallow crowned face.
  plate(c:number, z:number, depth:number, shape:XY[], s=1, rake=0) {
    const cx=shape.reduce((v,p)=>v+p[0],0)/shape.length
    const cy=shape.reduce((v,p)=>v+p[1],0)/shape.length
    const ring=(k:number,t:number)=>shape.map(([x,y]):P3=>{
      const u=lerp(cx,x,k)
      return [s*u,lerp(cy,y,k),z+depth*t+rake*(cx-u)]
    })
    let row=ring(.96,0)
    for(const [k,t,paint] of [[1,.58,carbon],[.985,.76,claret],[.906,.956,c],[.56,1,c]]) {
      const next=ring(k,t)
      for(let i=0;i<shape.length;i++) {
        const j=(i+1)%shape.length
        this.quad(row[i],row[j],next[j],next[i],paint)
      }
      row=next
    }
    for(let i=2;i<row.length;i++)this.tri(row[0],row[i-1],row[i],c)
  }

  // Turn concentric bearing surfaces in the cuff or shoulder's local plane.
  bearing(x:number,y:number,z:number,r:number,d:number,side=false) {
    const p=(u:number,v:number,h:number):P3=>side?[x+d*h*r,y+u*r,z+v*r]:[x+u*r,y+v*r,z+d*h*r]
    const spoke=(i:number,a:number,h:number)=>p(a*cos(i*PI/16),a*sin(i*PI/16),h)
    let radius=1,height=-.48
    for(const [k,t,paint] of [
      [1,-.16,carbon],[.93,-.06,side?scarlet:steel],[.82,-.04,side?brass:satin],
      [.80,-.12,carbon],[.695,-.12,copper],[.65,-.005,steel],
      [.59,.036,gold],[.535,.036,side?glow:satin],[.49,-.014,steel],
      [.39,-.017,carbon],[.36,.004,satin],[.32,.012,side?glow:steel],
    ]) {
      for(let i=0;i<32;i++)
        this.quad(spoke(i,radius,height),spoke(i+1,radius,height),spoke(i+1,k,t),spoke(i,k,t),paint)
      radius=k
      height=t
    }
    for(let i=0;i<32;i++)this.tri(spoke(i,radius,height),spoke(i+1,radius,height),p(0,0,height),side?satin:carbon)
    for(let i=0;i<16;i++){
      const a=i*PI/8
      const at=(radius:number,h:number)=>p(cos(a)*radius,sin(a)*radius,h)
      this.rod(at(.738,-.122),at(.738,-.089),r*.043,r*.031,i%4?steel:amber,6)
      if(i%2===0)this.rod(at(.879,-.068),at(.879,-.037),r*.036,r*.03,carbon,6)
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
    g.rod([98*s,114,9],[126*s,114,9],54,48,carbon,20)
    g.bearing(138*s,114,9,47,s,true)
    g.rod([115*s,130,0],[121*s,187,-52],11,5,steel,6)
    g.plate(scarlet,-66,-45,[[32,184],[96,193],[88,85],[45,35],[28,50]],s,-.3)
    g.plate(claret,-99,-21,[[40,162],[84,180],[77,118],[45,83]],s,-.3)
    g.box(s*52,138,-121,16,6,5,glow)
    g.rod([30*s,244,53],[24*s,207,114],5,7,claret,6)
    g.rod([24*s,207,114],[13*s,175,136],7,2,claret,6)
    g.rod([64*s,193,113],[97*s,170,90],3,6,gold,6)
    g.rod([87*s,154,-94],[64*s,216,-96],9,5,claret,6)
  }
  g.plate(steel,-96,-23,[[-46,158],[46,158],[30,56],[0,40],[-30,56]])
  for(let i=0;i<4;i++)g.box(0,83+i*14,-122,39+i*2,6,7,i===2?glow:carbon)
  g.shell(brass,[[155,125,139],[163,129,144],[170,128,140]],24)
  for(const s of [-1,1]){
    g.panel(brass,-108,-14,[[20,95],[82,146],[78,120],[28,73]],s)
    g.rod([29*s,239,-60],[26*s,209,-126],6,3,gold,7)
  }
}

function visor(g:Die) {
  // Smoked, wraparound optical strip over an articulated chin guard.
  const rows=[
    [4,55,66,62],[16,81,76,62],[65,110,90,47],[92,117,102,27],
    [102,121,106,28],[143,124,104,18],[151,121,103,15],
  ]
  const point=(j:number,t:number,extra=0):P3=>{
    const [y,x,z,lift]=rows[j], a=t*1.44
    return [x*sin(a),y+(1-cos(a))*lift,49+(z+extra)*cos(a)]
  }
  for(let j=0;j<rows.length-1;j++){
    const ring=(row:number)=>Array.from({length:25},(_,i)=>point(row,(i-12)/12))
    g.loft(ring(j),ring(j+1),[claret,brass,scarlet,carbon,0x0b1323,steel][j])
  }
  for(const s of [-1,1]){
    for(let i=0;i<11;i++){
      const a=s*i/12,b=s*(i+1)/12
      const eye=(t:number):P3=>{
        const [x,y,z]=point(4,t,3)
        return [x,y+12+10*abs(t),z]
      }
      g.rod(eye(a),eye(b),i>8?2:4,i===10?.7:4,glow,6,false)
    }
    g.rod([s*40,8,122],[s*68,59,128],8,11,steel,8)
    g.rod([s*68,59,128],[s*109,112,98],11,6,brass,8)
    g.rod([s*49,20,124],[s*94,73,98],5,4,carbon,8)
    g.rod([s*92,74,99],[s*112,108,76],5,4,copper,8)
  }
  g.plate(scarlet,109,34,[[-45,62],[0,80],[45,62],[28,7],[0,-4],[-28,7]])
  for(let i=0;i<3;i++)g.box(0,24+i*9,144,31+i*6,4,3,steel)
}

function torso(g:Die) {
  g.shell(carbon,[[22,149,99],[162,134,104],[351,203,130],[492,231,126],[540,178,94]],20)
  g.shell(dark,[[271,156,118],[357,210,141],[446,231,139],[511,200,122],[544,104,94]],20)
  g.pole(0,521,0,84,73,116,carbon,20)
  for(let i=0;i<6;i++)g.pole(0,545+i*14,0,83-i,81-i,6,steel,20)
  for(const s of [-1,1]) {
    // Copper return lines beside the carbon neck bellows and clavicle rails.
    for(const d of [-1,1]) {
      g.rod([s*67,620,d*58],[s*90,555,d*85],10,12,carbon,10)
      g.rod([s*90,555,d*85],[s*159,508,d*92],12,10,carbon,10)
      g.rod([s*54,617,d*61],[s*63,542,d*97],5,6,copper,8)
      g.rod([s*63,542,d*97],[s*114,504,d*122],6,6,copper,8)
      for(let j=0;j<6;j++){
        const x=67+3.52*j, y=618-j*10,z=59+j*4.16
        g.rod([s*x,y,d*z],[s*(x+1.45),y-4,d*(z+1.67)],12,12,steel,10)
      }
      g.rod([s*99,554,d*73],[s*197,515,d*78],17,20,brass,10)
      g.rod([s*120,524,d*92],[s*183,509,d*99],6,6,satin,8)
    }
    g.rod([s*114,69,67],[s*157,289,95],15,17,steel,10)
    g.rod([s*103,80,87],[s*146,298,107],6,7,copper,8)
    g.rod([s*82,72,-88],[s*149,303,-100],8,10,copper,8)
    g.plate(scarlet,115,29,[[12,435],[11,495],[36,531],[164,539],[191,509],[77,487]],s,.13)
    g.plate(claret,89,41,[[138,508],[184,529],[213,504],[220,429],[179,381],[144,441]],s,.35)
    g.plate(scarlet,117,55,[[17,463],[66,494],[156,516],[205,477],
      [226,408],[192,348],[128,318],[50,331],[18,382]],s,.153)
    // Recessed horizontal keyways, with an amber latch below the inert slot.
    for(let j=0;j<2;j++){
      const x=146+j*20,y=460-j*58
      const point=(u:number,v:number,h:number):P3=>[s*(x+u),y+v,174-.153*(x+u-122)+h]
      g.rod(point(-18,-6,0),point(18,6,0),5,5,steel,6)
      g.rod(point(-14,-4.5,4),point(14,4.5,4),2.8,2.8,j?amber:carbon,6)
    }
    g.plate(brass,98,47,[[69,290],[127,297],[199,345],[184,300],[146,237],[105,218]],s,.27)
    g.rod([s*118,301,152],[s*172,331,139],5,4,carbon,6)
    g.rod([s*126,305,156],[s*146,316,151],3.4,3.4,amber,6)
    g.plate(brass,124,38,[[16,332],[86,312],[99,288],[65,239],[16,264]],s,.06)
    g.rod([s*51,502,151],[s*67,507,149],3,3,steel,6)
    g.plate(scarlet,-92,-49,[[22,467],[72,521],[174,523],[219,472],[177,323],[54,265],[32,304]],s,-.11)
    g.rod([s*40,443,-149],[s*51,269,-143],8,8,copper,8)
  }
  // Overlapping abdominal shields and the spine between the boosters.
  for (let i=0;i<4;i++) {
    const y=69+i*55, w=112+i*7
    const waist=152+i*i*3.4
    g.shell(i%2?steel:claret,[[y,waist-7,102],[y+9,waist+4,107],
      [y+36,waist+6,110],[y+44,waist-2,107]],20)
    g.plate(i===0?claret:scarlet,98+i*6,34,[[-w+28,y+56],[w-28,y+56],[w,y+32],
      [w-31,y-3],[42,y-19],[-42,y-19],[-w+31,y-3],[-w,y+32]])
    g.plate(brass,-89-i*6,-31,[[-w,y+44],[w,y+44],[w-22,y+3],[0,y-14],[-w+22,y+3]])
    g.box(0,y+15,-129-i*6,49,31,20,steel)
    g.box(0,y+17,-140-i*6,38,7,4,i%2?amber:carbon)
    for(const s of [-1,1]){
      g.rod([s*(waist+4),y+21,-31],[s*(waist+4),y+21,27],5,5,carbon,6)
      g.rod([s*(waist+8),y+21,-7],[s*(waist+8),y+21,12],2,2,amber,6)
      g.box(s*(w-29),y+27,132+i*6,13,4,4,steel)
      g.box(s*(w-29),y+27,134+i*6,7,2,2,amber)
    }
  }
  g.plate(steel,128,34,[[-20,510],[20,510],[21,373],[-21,373]])
  for(let j=0;j<4;j++)g.box(0,447+j*14,164,25,7,4,carbon)
  g.panel(carbon,157,21,[[0,438],[59,394],[43,337],[0,302],[-43,337],[-59,394]])
  g.panel(gold,178,2,[[0,430],[51,392],[37,340],[0,310],[-37,340],[-51,392]])
  g.panel(dark,180,3,[[0,422],[44,390],[31,343],[0,318],[-31,343],[-44,390]])
  g.panel(glow,183,4,[[0,407],[31,384],[21,351],[0,331],[-21,351],[-31,384]])
  g.plate(steel,-119,-42,[[-44,473],[0,523],[44,473],[33,301],[0,269],[-33,301]])
  for(let i=0;i<7;i++) g.box(0,451-i*25,-165,51-i*3,11,8,i<4?glow:carbon)
}

function turbine(g:Die) {
  g.shell(claret,[[-151,64,57],[-126,76,80],[-59,83,88],[104,79,79],[144,60,54]])
  g.shell(scarlet,[[-67,84,88],[-34,93,89],[56,94,88],[120,82,84],[160,62,62],[170,38,44]])
  g.shell(gold,[[-117,78,82],[-105,80,83]])
  g.rod([0,41,-63],[0,41,-92],78,78,steel,24)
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
    g.rod([s*41,-39,-78],[s*39,-100,-74],9,8,copper,8)
    g.box(s*32,-57,-84,8,29,8,dark)
    g.box(s*32,-57,-90,4,17,4,amber)
    g.box(s*17,133,-74,18,6,9,dark)
  }
}

// A telescoping spar and three separate overlapping flight feathers.
function feather(g:Die,i:number,s:number) {
  const l=755-i*94, w=111-10*i
  g.panel(dark,21,-48,[[0,31],[-47,12],[-37,-148],[-2,-l+61],[32,-l],[w,-156],[65,-29]],s)
  g.panel(scarlet,29,-63,[[12,28],[69,-25],[w-2,-146],[34,-l+26],[11,-l+126],[-5,-182]],s)
  for(const d of [-1,1]) {
    const z=d<0?-34:29
    g.plate(brass,z,d*12,[[18,-118],[w-8,-168],[34,-l+64],[26,-l+198]],s)
    g.panel(steel,z+d*12,d*2,[[31,-183],[54,-195],[35,-l+125]],s)
    g.panel(glow,z+d*14,d*2,[[34,-198],[46,-201],[35,-l+190]],s)
    g.panel(gold,z,d*5,[[8,-64],[w-12,-138],[w-10,-160],[12,-92]],s)
    g.panel(steel,z,d*4,[[-18,-103],[-9,-181],[8,-l+154],[-18,-l+311]],s)
    g.panel(gold,z,d*5,[[w-12,-224],[w-21,-290],[45,-l+134]],s)
    for(let j=0;j<3;j++) g.box((31+14*j)*s,-141-10*j,z+12*d,7,17,4,j===2?amber:steel)
  }
  g.hub(0,0,-31,36,-1,false)
}

function hip(g:Die) {
  g.shell(claret,[[-87,108,80],[-42,175,111],[25,177,108],[56,154,95]])
  g.shell(dark,[[5,193,123],[49,190,122],[64,166,111]])
  for (const s of [-1,1]){
    g.plate(brass,65,61,[[61,31],[160,27],[180,-12],[139,-67],[64,-39]],s,.28)
    g.plate(brass,-78,-37,[[42,15],[166,15],[167,-35],[104,-63],[66,-49]],s,-.15)
    g.rod([s*70,42,120],[s*149,39,89],5,5,steel,6)
    g.rod([s*103,42,111],[s*134,40,99],3,3,amber,6)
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
    g.shell(brass,[[-213,76,79],[-127,85,90],[-110,71,81]])
    g.plate(scarlet,68,25,[[-47,-117],[47,-117],[43,-182],[16,-233],[-17,-233],[-43,-182]])
    g.box(0,-142,94,31,6,4,steel)
    g.box(0,-142,97,19,3,4,amber)
    g.shell(gold,[[-226,69,73],[-218,73,77]])
    g.box(0,-164,-84,39,71,11,claret)
    g.box(0,-164,-91,15,57,5,steel)
  } else {
    g.shell(dark,[[-434,70,67],[-287,77,83],[-81,87,92],[34,71,80]])
    g.shell(claret,[[-362,72,76],[-298,79,83],[-130,92,97],[-64,93,98]])
    g.shell(scarlet,[[-340,73,78],[-297,88,91],[-149,99,104],[-84,91,99]])
    g.plate(brass,74,42,[[-67,-114],[67,-114],[49,-243],[2,-299],[-49,-243]])
    g.plate(scarlet,-77,-37,[[-63,-106],[63,-106],[51,-235],[14,-312],[-34,-288]])
    g.box(0,-147,116,61,8,5,steel)
    g.box(0,-147,119,24,4,3,amber)
    for (let j=0;j<3;j++) g.box(0,-157-j*26,-116,65-j*6,12,7,steel)
    g.box(0,-238,-116,49,6,8,glow)
    for(const s of [-1,1]){
      g.rod([59*s,-131,84],[43*s,-287,84],6,6,steel,7)
      g.rod([50*s,-298,-59],[38*s,-398,-55],8,6,copper,8)
      g.rod([50*s,-298,59],[41*s,-385,59],8,7,steel,8)
    }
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
  g.shell(scarlet,[[-182,67,68],[-103,85,85],[-61,81,81],[-28,57,58]])
  g.shell(claret,[[-192,58,62],[-183,69,71],[-172,71,71]])
  for (const d of [-1,1]) {
    g.plate(brass,d*63,d*32,[[-39,-56],[39,-56],[34,-154],[0,-180],[-34,-154]])
    g.panel(steel,d*95,d*3,[[-11,-95],[11,-95],[7,-145],[0,-164],[-7,-145]])
    g.box(0,-119,d*99,8,40,3,glow)
    g.box(0,-79,d*96,42,6,4,steel)
  }
}

function cuff(g:Die,s:number) {
  g.shell(carbon,[[-14,50,51],[-6,64,64],[67,68,69],[80,63,64]],24)
  g.shell(brass,[[-9,64,64],[-4,69,69],[4,69,69]],24)
  g.shell(scarlet,[[6,69,69],[12,72,72],[60,75,75],[67,69,69]],24)
  g.shell(claret,[[68,69,69],[73,71,71],[81,68,69]],24)
  g.bearing(s*83,32,0,69,s,true)
  for(const d of [-1,1]) {
    g.box(-10*s,36,72*d,25,5,3,steel)
    g.box(-13*s,36,74*d,12,2,2,amber)
    g.box(-18*s,36,71*d,2,53,3,carbon)
  }
}

function hand(g:Die,s:number) {
  g.shell(carbon,[[-93,46,33,10],[-71,57,43,6],[-23,56,43],[5,37,34]])
  g.shell(scarlet,[[-77,55,42],[-59,60,46],[-27,54,43]])
  g.plate(brass,26,29,[[-44,-29],[44,-29],[49,-69],[29,-79],[-29,-79],[-49,-69]])
  g.box(0,-51,56,36,4,3,steel)
  g.box(0,-51,58,23,2,2,glow)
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
  g.plate(brass,50,49,[[-69,-62],[69,-62],[43,-238],[0,-324],[-43,-238]])
  g.plate(scarlet,41,72,[[-49,63],[51,63],[73,-4],[52,-73],[0,-104],[-54,-73],[-74,-4]])
  g.panel(claret,113,4,[[-60,-9],[0,-37],[60,-9],[37,-51],[0,-68],[-37,-51]])
  g.panel(gold,117,4,[[-30,-35],[0,-50],[30,-35],[0,-60]])
  g.box(0,23,114,53,8,6,steel)
  g.box(0,23,118,31,4,3,amber)
  g.plate(claret,-72,-39,[[-59,-91],[59,-91],[36,-207],[0,-327],[-36,-207]])
  g.plate(brass,-108,-9,[[-36,-107],[36,-107],[21,-211],[0,-274],[-21,-211]])
  g.box(0,-174,-117,14,89,4,glow)
  for (const side of [-1,1]) {
    g.rod([61*side,-208,-60],[49*side,-338,-51],12,9,carbon,8)
    g.rod([49*side,-338,-51],[45*side,-370,-51],7,7,steel,8)
    g.rod([43*side,-209,67],[34*side,-332,65],8,7,steel,8)
    g.rod([39*side,-272,71],[34*side,-332,71],5,4,copper,8)
  }
  g.shell(claret,[[-384,66,67],[-368,78,80],[-341,72,74]])
}

function boot(g:Die) {
  g.shell(dark,[[-112,79,163,53],[-94,85,176,54],[-63,78,171,51],[-25,70,116,16],[16,62,73]])
  g.shell(brass,[[-87,85,176,53],[-72,83,175,55],[-50,76,157,47],[-12,71,99,25],[14,68,76,4]])
  g.shell(scarlet,[[-69,75,116,113],[-42,70,101,122],[-24,53,77,126]])
  g.shell(claret,[[-15,69,99,22],[-7,73,89,21],[0,71,84,18]])
  g.plate(brass,-65,-35,[[-47,16],[47,16],[69,-43],[39,-86],[-41,-86],[-64,-43]])
  for(const s of [-1,1]){
    g.rod([s*66,-60,-37],[s*70,-62,126],5,5,steel,8)
    g.rod([s*69,-60,105],[s*71,-62,136],3,3,amber,6)
  }
  g.box(0,-63,-110,73,27,15,claret)
  g.box(0,-63,-119,52,9,4,glow)
  for (let j=0;j<3;j++) g.box(0,-108,105+j*37,103,12,18,steel)
  g.nozzle(-112,56)
}

// A pair of sliding shoulder pods attached to the breastplate. Sharing the
// armor shader lets them follow both finishes and the nano assembly mask.
function shoulderPod(g:Die,s:number){
  const edge:XY[]=[[-61,-28],[-39,-48],[40,-48],[65,-18],[65,29],[38,52],[-32,52],[-61,26]]
  g.panel(carbon,-106,208,edge,s)
  g.rod([0,0,99],[0,0,115],48,45,steel,16)
  g.rod([0,0,115],[0,0,122],40,37,brass,16)
  g.rod([0,0,122],[0,0,125],31,31,carbon,16)
  g.plate(scarlet,-106,-15,edge,s)
  g.rod([0,0,-122],[0,0,-126],41,38,brass,12)
  g.rod([0,0,-126],[0,0,-129],34,33,carbon,12)
  for(let i=-1;i<=1;i++)g.box(0,i*13,-131,i?36:49,5,4,i?steel:glow)
  g.box(0,53,-3,77,8,201,claret)
  g.box(0,58,-6,61,6,181,scarlet)
  g.box(0,62,12,11,2,99,brass)
  g.box(s*65,4,0,8,45,185,scarlet)
  for(let i=0;i<3;i++)g.box(s*70,5,38-i*26,3,29,9,i?carbon:amber)
}

function sideRig(base:T.Group,chest:T.Group,s:number) {
  const thigh=joint(base,108*s), knee=joint(thigh,0,-435), ankle=joint(knee,0,-406)
  const arm=joint(chest,257*s,458), elbow=joint(arm,0,-308), wrist=joint(elbow,0,-265)
  const pack=joint(chest,129*s,383,-202), wing=joint(chest,220*s,462,-217)
  const feathers=[0,1,2].map(i=>joint(wing,54*s,30-i*61,-i*62))
  const palm=joint(wrist,0,-126)
  palm.rotation.x=PI/2
  const pod=joint(chest,269*s,567,-130)
  const tube=joint(pod,0,0,149)
  return {s,thigh,knee,ankle,arm,elbow,wrist,palm,pack,wing,feathers,pod,tube}
}

export class SkyArmor {
  readonly root = new T.Group()
  private readonly base=joint(this.root)
  private readonly chest=joint(this.base)
  private readonly head=joint(this.chest,0,626)
  private readonly sides=[sideRig(this.base,this.chest,-1),sideRig(this.base,this.chest,1)]
  // Centre of the front face of the recessed, six-sided crystal.
  readonly crystal=joint(this.chest,0,369,187)
  readonly tubes=this.sides.map(({tube})=>tube)
  readonly right=this.sides[0].palm
  readonly left=this.sides[1].palm
  readonly jets:T.Object3D[]=[
    ...this.sides.map(({ankle})=>joint(ankle,0,-118)),
    ...this.sides.map(({pack})=>joint(pack,0,-171)),
  ]
  private readonly pieces:{mesh:T.Mesh,start:number,solid:number}[]=[]
  private readonly faceplate:T.Mesh
  private readonly assembly=new ArmorAssembly()
  readonly core=this.assembly.root
  private readonly frost={value:0}
  private readonly wave=new NanoFit()
  setFinish(white:boolean) {
    this.frost.value=white?1:0
    this.assembly.setFinish(white)
  }
  private readonly alloy=new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,metalness:.47,roughness:.29,
  })
  private readonly light={value:1}
  private dockingPoint=new T.Vector3()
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
      shader.uniforms.frost=this.frost
      this.wave.bind(shader)
      shader.vertexShader='attribute float nanoZone;\n'+shader.vertexShader.replace(
        '#include <project_vertex>',`
        #include <project_vertex>
        nanoPoint=vec4(nanoLocal(transformed),nanoZone);`)
      shader.fragmentShader='uniform float lingxiaoLight,frost;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>',`
        #include <color_fragment>
        float seam=0.,age=1.;
        if(nanoFit<.98){
          age=nanoFit-nanoArrival(nanoPoint.xyz,nanoPoint.w,seam);
          if(age<0.)discard;
        }
        // The original enamel colours are also the finish IDs. Keep copper
        // tubes, recessed steel, LEDs and the smoked lens in both palettes.
        float red=step(.08,vColor.r-vColor.b);
        float warm=step(.09,vColor.g);
        float painted=red*(1.-warm+step(.32,vColor.g));
        float shade=step(.48,vColor.r);
        vec3 ceramic=mix(vec3(.205,.307,.45),vec3(.775,.854,.94),shade);
        vec3 ice=mix(vec3(.425,.56,.71),vec3(.84,.94,.99),step(.55,vColor.g));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(ceramic,ice,warm),frost*painted);
        `).replace(
        '#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float lacquer=smoothstep(.07,.18,vColor.r-vColor.b);
        float gilded=step(.15,vColor.g)*lacquer;
        roughnessFactor=mix(.46,mix(.237,.294,gilded),lacquer);
        `).replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        if(vColor.b > .995 && vColor.r < .19)
          totalEmissiveRadiance+=lingxiaoLight*vec3(.105,.86,1.35);
        if(vColor.r > .99 && vColor.g < .3)
          totalEmissiveRadiance+=lingxiaoLight*vec3(1.3,.31,.035);
        `).replace('#include <opaque_fragment>',`
        // A broad sky reflection over a dark horizon. Keep the moving
        // glint on the clear coat in the same space as the view normal.
        vec3 R=reflect(-geometryViewDir,normal);
        float up=dot(R,viewMatrix[1].xyz);
        float horizon=smoothstep(-.24,.17,up);
        float edge=pow(1.-saturate(dot(normal,geometryViewDir)),3.);
        float bank=1.-smoothstep(.01,.26,abs(up-.49));
        float streak=pow(saturate(dot(R,normalize(vec3(.67,.46,.55)))),36.);
        float rim=pow(saturate(dot(R,normalize(vec3(-.72,.44,-.5)))),9.);
        float strip=exp(-22.*abs(R.x+.24*R.y-.39))*smoothstep(-.37,.4,R.y);
        vec3 metal=mix(vec3(.85,.90,1.),vec3(1.,.69,.26),gilded*(1.-frost*painted));
        outgoingLight+=lacquer*diffuseColor.rgb*(.036+.24*horizon+.16*bank);
        outgoingLight+=metal*(.13*edge+.058*bank+.36*streak+.21*rim+.36*strip)*(.6+.4*lacquer);
        if(age<.067){
          float trail=1.-smoothstep(0.,nanoPoint.w==2. ? .028 : .061,age);
          float lock=1.-smoothstep(0.,.008,age);
          vec3 ember=mix(vec3(1.,.31,.042),vec3(.08,.42,.76),frost);
          outgoingLight+=ember*trail*(.28+seam*.91)+vec3(.42,1.24,1.54)*lock;
        }
        #include <opaque_fragment>`)
    }
    this.part(this.base,0,hip)
    this.part(this.chest,0,torso)
    this.part(this.head,2,helmet)
    this.faceplate=this.part(this.head,2,visor)
    for(const {s,thigh,knee,ankle,arm,elbow,wrist,pack,wing,feathers,pod,tube} of this.sides) {
      this.part(pod,3,g=>shoulderPod(g,s))
      this.part(tube,3,g=>{
        g.rod([0,0,-128],[0,0,-32],23,23,satin,12)
        g.rod([0,0,-63],[0,0,-49],24,24,claret,12)
        g.rod([0,0,-49],[0,0,-42],24,24,glow,12)
        g.rod([0,0,-32],[0,0,-7],23,9,scarlet,12)
        g.rod([0,0,-7],[0,0,0],9,3,amber,12)
      })
      this.part(this.chest,3,g=>{
        g.rod([s*246,474,-169],[s*262,574,-149],40,30,steel,10)
        g.rod([s*261,545,-146],[s*283,661,-105],22,13,brass,10)
      })
      this.part(ankle,4,boot)
      this.part(knee,4,g=>shin(g,s))
      this.part(thigh,4,g=>upper(g,false))
      this.part(arm,1,g=>upper(g,true))
      this.part(arm,1,g=>{
        g.shell(carbon,[[-99,77,83],[-49,95,103],[17,103,107],[60,82,80]],20)
        g.shell(claret,[[-33,119,113],[-8,124,122],[36,111,114],[56,99,95]],20)
        g.shell(scarlet,[[-13,127,126],[2,129,128],[58,117,116],[92,79,82],[102,41,54]],20)
        g.shell(brass,[[99,46,58],[108,38,49]],20)
        for(const d of [-1,1]){
          g.bearing(s*14,-26,d*128,61,d)
          g.plate(scarlet,d*61,d*58,[[56,30],[86,34],[111,-10],[121,-77],
             [73,-58],[64,-26]],s,d*.67)
          g.rod([s*6,61,d*105],[s*39,61,d*105],5,5,steel,8)
          g.rod([s*15,61,d*109],[s*32,61,d*109],2,2,amber,8)
        }
        g.rod([113*s,-5,0],[132*s,-5,0],33,29,satin,16)
        g.rod([132*s,-5,0],[137*s,-5,0],24,19,claret,16)
      })
      this.part(elbow,1,g=>forearm(g,s))
      this.part(wrist,1,g=>cuff(g,s))
      this.part(wrist,1,g=>hand(g,s))
      this.part(pack,3,turbine)
      this.part(wing,3,g=>{
        g.rod([-53*s,0,73],[54*s,30,-130],59,41,claret,10)
        g.rod([54*s,30,-120],[54*s,-95,-120],44,36,steel,10)
        g.hub(54*s,21,-168,49,-1,false)
        g.panel(claret,-161,-12,[[25,-17],[83,-17],[76,-83],[52,-113],[32,-84]],s)
        for(let i=0;i<3;i++) g.box(54*s,-47-i*15,-175,32-5*i,6,4,i?steel:glow)
      })
      feathers.forEach((node,i)=>this.part(node,3,g=>feather(g,i,s)))
    }
    this.update(0,0,0,0,0,0,0,0)
  }

  // Fixed joint-space plates grow across the surface. No parts fly
  // through the pilot, and the fully fitted suit keeps one material.
  private part(node:T.Group,zone:number,draw:(g:Die)=>void) {
    const g=new Die()
    draw(g)
    const mesh=g.mesh(this.alloy)
    mesh.geometry.scale(.001,.001,.001)
    const region=new Uint8Array(mesh.geometry.getAttribute('position').count).fill(zone)
    mesh.geometry.setAttribute('nanoZone',new T.Uint8BufferAttribute(region,1))
    node.add(mesh)
    const start=[.14,.32,.77,.28,.53][zone], solid=[.59,.59,.93,.59,.78][zone]
    this.pieces.push({mesh,start,solid})
    return mesh
  }

  // Save local rotations only. Position must keep following the falling
  // player, and the rig keeps its measured height and limb lengths.
  captureFlightPose(){
    const joints=[this.root,this.base,this.chest,this.head,...this.sides.flatMap(
      s=>[s.thigh,s.knee,s.ankle,s.arm,s.elbow,s.wrist,s.pack,s.wing,...s.feathers])]
    const from=joints.map(joint=>joint.quaternion.clone())
    return (remaining:number)=>{
      for(let i=0;i<joints.length;i++)joints[i].quaternion.slerp(from[i],remaining)
    }
  }

  update(time:number,fit:number,flight:number,boost:number,aim:number,pitch:number,land:number,speed:number,
    chestAim=false,recoil=0,pilotWrist?:T.Object3D,core?:T.Vector3) {
    const dt=clamp(time-this.previous,0,.1)
    this.previous=time
    if(core)this.assembly.setCore(core.x,core.y,core.z)
    else this.assembly.setCore(0,1.36,.198)
    this.wave.set(this.root,this.root.position.y,fit,this.core.position.y,this.root.scale)
    this.assembly.update(fit)
    this.root.visible=fit>0
    if(!this.root.visible) return
    const walk=clamp(abs(speed)/3,0,1)*(1-flight)*(1-land)
    this.phase=(this.phase+dt*(5+min(11,abs(speed)*1.15)))%(2*PI)
    this.light.value=1.24+.13*sin(5*time)+boost*.98+aim*.33+3*sin(fit*PI)
    for(const {mesh,start,solid} of this.pieces) {
      mesh.visible=fit>=start
      mesh.castShadow=fit>=solid
    }
    // Swing the chin guard down from the brow, then seat its latch.
    const open=1-T.MathUtils.smoothstep(fit,.861,.928)
    this.faceplate.rotation.x=-.37*open
    this.faceplate.position.set(0,-.036*open,.066*open)
    const brace=chestAim?aim:0
    const release=T.MathUtils.smoothstep(fit,.60,.74)
    // Fit the bracers to the resting hands before the shoulders open.
    const dock=pilotWrist&&fit>.27&&fit<.68?1-T.MathUtils.smoothstep(fit,.575,.68):0
    const target=this.dockingPoint
    if(dock&&pilotWrist){
      this.root.worldToLocal(pilotWrist.getWorldPosition(target))
      target.x=clamp(Math.abs(target.x),.205,.34)
      target.y=clamp(target.y,.765,.96)
      target.z=clamp(target.z,-.18,.19)
    }
    const spread=release*(1-T.MathUtils.smoothstep(fit,.72,.98))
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
      const restAngle=dock?lerp(-.114,.041-target.z/.586,dock):-.114
      const swing=lerp(restAngle,.62*step+.26+.23*flight-.18*boost+.42*land,release)
      const flex=lerp(-.1,-.36-.35*walk-.12*step-.08*land+.28*flight,release)
      const cannon=-PI/2+pitch-lean-bend
      arm.rotation.set(lerp(lerp(swing-.78*reach,cannon+.07,shot),.46+.29*recoil-bend*.5,brace),0,
        s*lerp(lerp(.02,.18+.13*flight+.1*land+.017*breathe,release)*(1-shot)+.27*spread,
          .56+.17*flight+.23*recoil,brace))
      elbow.rotation.x=lerp(lerp(flex,-.07,shot),-.61+.33*recoil,brace)
      // Mirror the resting hand across the torso. The gauntlets slide
      // home on the bracers as the shoulder plates approach.
      wrist.position.set(0,-.265,0)
      if(dock){
        wrist.position.x=s*(target.x-.276)*dock
        wrist.position.y+=(target.y-.873)*dock
      }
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
    // Keep the breastplate seated on short rigs during the first ripple.
    const center=this.core.position
    this.base.position.set(center.x,1.027*lerp(support,.957,flight)+(center.y-1.36),center.z-.198)
  }

  deployPods(open:number,loaded:boolean){
    const level=this.base.rotation.x+this.chest.rotation.x
    for(const {s,pod,tube} of this.sides){
      tube.position.z=.134+.104*open
      tube.visible=loaded
      pod.position.set(s*(.268+.056*open),.607+.094*open,-.148+.079*open)
      pod.rotation.set(-level-.06-.14*open,s*(.04+.18*open),0,'YXZ')
    }
  }

  dispose() {
    this.root.removeFromParent()
    for(const {mesh} of this.pieces) mesh.geometry.dispose()
    this.assembly.dispose()
    this.alloy.dispose()
  }
}
