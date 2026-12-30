import { PI, sin, cos, abs, lerp, ramp, bell, row, torso } from './garmentMesh.js'

// Summer cuts are measured in millimetres on the same A-pose as the
// walking rig. All seams sample the surface on both sides of a fold.
const blue = 0x9eaac9
const pearl = 0xfff9fe
const skin = 0xfff9f7
const tau = 2*PI

function tee(g, frame) {
  const ease = 172*frame.waist+23, chest = 169*frame.chest+20
  const hip = 195*frame.hip+22, across = 1000*frame.shoulder+9
  const section = [
    [-105,hip+9,157,-44], [0,hip+5,153,-45],[98,hip,149,-46],[180,ease+7,141,-48],
    [272,ease,132,-47],[356,chest,134,-48],[450,chest+4,142,-50],[530,chest+6,137,-55],
    [577,across,123,-57],[603,across+2,110,-58],[625,across-7,103,-58],
    [642,across-30,96,-58],[657,127,89,-58],[670,92,80,-57],[688,73,72,-56],
  ]
  function cotton(y, a, rise = 0) {
    const x=sin(a), z=cos(a), front=ramp(z,.06,.9)
    const [rx,rz,mid]=row(section,y)
    const sweep=1-ramp(y,-105,586)
    const band=ramp(y,600,688)
    const phase=a+.17*sin(3*a)+.2*x*sweep+.04*sin(4*a+y*.011)
    const fold=.66*sin(10*phase+.44)+.43*sin(16*a+.003*y)+.21*sin(23*a-.008*y+.59)
    const pin=bell((abs(x)-.683-.14*sin(.003*y-.55))/.083)
    const ease=bell((abs(x)-.562-.14*sin(.003*y-.55))/.098)
    const armhole=bell((abs(x)-.96)/.057)*bell((y-425)/105)
    const gather=bell((y-621)/72)*sin(21*a+.03*y)
    const drift=bell((y-211+159*x)/33)-.82*bell((y-179+171*x)/23)
    const bend=bell((y+512*x+130)/44)*front*bell((y-188)/170)
    const d=(4+8*sweep)*fold-12*armhole+6*drift+4*bend+2*gather
      +(6*ease-12*pin)*ramp(y,-125,261)
    const r=rise + .69*d*(1-.94*band)
    const low=1-ramp(y,-105,87)
    // Curve the rib binding around the tapered neck. Make the back of
    // the collar higher than the front and fit it under the nape.
    const shoulder=17*ramp(y,390,576)
    const edge=ramp(y,635,688)
    const h=y+shoulder-(41*((z+1)*.5)**1.52)*band+low*(7*sin(4*a+.74)+11*x+6*sin(2*a-1))
    const shade=.975+.006*d-.13*armhole+.028*gather-.041*pin-.034*low
    const seat=1-ramp(y,8,194)
    const px=(lerp(rx+14*seat,60+7*front,edge)+r)*x
    const pz=lerp(mid+(rz+19*seat)*z,-54+61*z,edge)+r*z
    return [px,h,pz,blue,shade,drape(h,px)]
  }
  g.grid(112,95,(u,v)=>cotton(lerp(-105,688,v),tau*u+PI))
  for (const [y,h] of [[-105,19],[668,20]]) {
    g.grid(120,9,(u,v)=>{
      const a=tau*u+PI
      const p=cotton(y+v*h,a,1.7+1.5*sin(PI*v))
      p[4]*=.97-.13*bell((v-.22)/.099)-.16*bell((v-.84)/.085)
      return p
    })
    g.grid(120,5,(u,v)=>{
      const a=tau*u+PI, top=y>0
      const p=cotton(top?688:-105,a,2-15*v)
      p[1]+=v*(top?-5:6)
      p[4]*=.87-.39*v
      return p
    })
  }
}

// The flared hem spans both legs. The front pleats follow each thigh,
// then transfer smoothly to the calves as each foot passes underneath.
function drape(y, x) {
  const side=ramp(x,-99,99)
  if(y>-103) {
    const leg=ramp(-y,-106,103)
    const [a,b,,,p,q]=torso(y)
    return [a,b,47,51,p*(1-leg),q*(1-leg),leg*side,leg*(1-side)]
  }
  const knee=ramp(-y,292,748)
  return [47,48,51,52,side*(1-knee),side*knee,(1-side)*(1-knee),(1-side)*knee]
}

function dress(g, frame) {
  const scale=1+.55*(frame.chest-.875)
  const hip=frame.hip*198+1, bust=154*scale
  const profile=[
    [-878,332,292,-50],[-766,317,271,-47],[-514,273,229,-45],[-315,234,190,-43],
    [-150,204,163,-39],[-34,hip+7,137,-36],[100,hip-9,127,-33],
    [203,148*scale,111,-30],[302,138*scale,108,-24],[378,bust-7,116,-20],
    [445,bust+2,127,-17],[470,bust+4,128,-18],[493,bust+1,124,-20],[535,bust,110,-29],
  ]
  function silk(y,a,layer,extra=0) {
    const x=sin(a), z=cos(a)
    const [rx,rz,mid]=row(profile,y)
    const drop=ramp(-y,-351,859), gather=ramp(y,241,519)
    const wave=a+.038*sin(6*a-y*.0023)+.04*sin(3*a+.0019*y)+.043*drop*sin(3*a)
    const roll=sin(17*wave+.58)+.44*sin(26*a+.004*y)+.37*sin(35*wave+.65)
    const deep=bell((sin(11*wave+.25)+1)/.37)
    const folds=(4+11*drop+2*gather)*roll-(4+9*drop)*deep
    const ease=layer===2?15+33*(1-ramp(y,-87,451)):layer===1?6+18*drop:0
    const lift=extra+ease+folds*(1-.54*gather)
    const width=rx+lift
    const depth=rz+lift
    const border=ramp(y,339,535)
    const hem=layer===2?1-ramp(y,-96,103):ramp(-y,636,873)
    const h=y+hem*(15*sin(4*a)+9*cos(7*a-.4)+6*x-9*z)+border*(13-7*z-4*sin(a*4))
    const px=width*x
    const pz=mid+depth*z
    const shade=.947+.054*roll-.067*deep-.045*cos(2*a)-.073*hem+.03*border
    const turn=ramp(y,441,535)
    return [px,h,pz-(11+4*layer)*turn*z,pearl,shade,drape(h,px)]
  }
  // Opaque lining, plus a full overskirt and a shorter, floating overblouse.
  g.grid(154,82,(u,v)=>silk(lerp(-830,535,v),tau*u+PI,0))
  g.grid(154,6,(u,v)=>{
    const p=silk(525+v*10,tau*u+PI,0,3+2*sin(v*PI))
    p[4]*=.87+.19*v
    return p
  })
  // Opaque lining stockings bridge the moving cuffs and the canvas shoes.
  // A long stride or pedalling can lift one side of the overskirt.
  for(const sign of [-1,1]) {
    const thigh=sign>0?47:51
    const contours=[[-941,103,-43,33],[-849,104,-44,35],[-788,102,-43,38],
      [-678,99,-36,49],[-602,98,-36,52],[-470,96,-38,49],[-294,93,-33,57],[-99,91,-35,62],[32,88,-33,59]]
    g.grid(24,42,(u,v)=>{
      const y=lerp(-941,32,v), [x,z,r]=row(contours,y)
      const knee=ramp(-y,402,538), foot=ramp(-y,861,951)
      return [x*sign+r*sin(tau*u), y, z+r*cos(tau*u),pearl,.76,
        [thigh,thigh+1,thigh+2,0,1-knee,knee-foot,foot,0]]
    })
  }
  return ()=>{
    for(const [layer,hem,top] of [[1,-880,355],[2,-91,535]]) {
      g.grid(180,layer===1?56:39,(u,v)=>silk(lerp(hem,top,v),tau*u+PI,layer))
      g.grid(180,5,(u,v)=>{
        const p=silk(hem+v*8,tau*u+PI,layer,1.9)
        p[4]*=1.1+.23*sin(v*PI)
        return p
      })
    }
  }
}

// Collarbone ridges diminish as they approach the deltoid. The neckline
// and chain share the skin surface so turning the upper spine carries both.
function shoulders(g, frame) {
  const across=frame.shoulder*1000
  const sections=[
    [465,122,73,-26],[508,130,80,-32],[532,137,83,-38],[550,across-12,87,-48],
    [578,across+4,86,-51],[614,across+4,82,-54],[628,across-3,79,-55],
    [638,across-16,77,-55],[649,across-43,74,-56],[661,99,72,-55],
    [674,77,68,-55],[686,59,64,-54],[700,47,59,-53],[715,41,56,-52],
    [732,38,54,-51],[744,38,54,-50],[755,39,55,-49],[765,41,56,-48],
    [776,44,57,-47],[787,48,59,-46],[803,54,62,-45],[822,52,60,-44],
  ]
  function chest(a,y,extra=0){
    const [w,d,z]=row(sections,y)
    const x=w*sin(a), mid=abs(x)
    const ridge=bell((y-607-.183*mid+5*sin(.043*mid))/6.7)*ramp(mid,3,34)
    const valley=bell((y-614-.188*mid)/10.5)
    const hollow=bell(x/19)*bell((y-617)/17)
    const front=ramp(cos(a),.18,.87)
    const throat=bell((abs(Math.atan2(sin(a),cos(a)))-.38-.011*(y-684))/.21)*bell((y-727)/62)
    const lift=extra+front*(2.8*ridge-1.6*valley-3*hollow)+1.46*throat
    const shade=.955-.08*bell((y-526)/25)-.13*ramp(y,682,773)+.108*ridge-.07*valley-.089*hollow
      +.038*throat-.18*front*bell((y-713)/23)
    // Tuck the top under the mandible, then flare toward the mastoid
    // process behind each ear. The neckline stays on the neck joint.
    const jaw=ramp(y,744,785), cheek=ramp(cos(a),-.06,.87)
    const nape=ramp(y,751,815)*ramp(-cos(a),.1,.97)
    const tendon=2.9*bell((cos(a)+.034+.017*(y-757))/.36)*bell((y-751)/38)
    return [(w+extra+tendon)*sin(a),y,z+(d+lift)*cos(a)+jaw*cheek*16-6*nape,skin,shade]
  }
  g.grid(116,82,(u,v)=>chest(PI+tau*u,lerp(465,822,v)),true)
  return ()=>{
    const path=[]
    for(let i=0;i<=92;i++) {
      const a=(i/46-1)*PI
      const h=571+107*ramp(abs(a),-.3,1.45)+14*(1-cos(a))
      path.push(chest(a,h,1.95))
    }
    g.line(path,0xd1d5e0,1.28,108)
    const [x,y,z]=path[46]
    g.line([[x,y,z],[x,y-8,z+3],[x,y-16,z+4]],0xdce5f3,1.24,6)
    g.grid(22,16,(u,v)=>{
      const a=tau*u, r=sin(PI*v)*(6.5-3.1*v)
      return [x+r*sin(a),y-26+v*17,z+5+r*cos(a),v>.83?0x9ba6bb:0xdbf6fc,.99+.27*cos(a)]
    })
  }
}

export function summerSleeve(g, id, sign, scale, tube, gauze=false) {
  const reverse=sign>0, female=id===1
  const profile=female?[[0,45],[69,50],[127,48],[230,42],[300,36],[343,34],[392,36],[453,33],[534,29],[596,25],[637,23]]:
    [[258,43],[319,42],[351,40],[407,43],[455,40],[511,35],[574,30],[605,28],[643,25]]
  if(!gauze) {
    g.grid(48,female?70:50,(u,v)=>{
      const t=lerp(female?-39:239,646,v)
      const a=u*tau
      const width=row(profile,t)[0]*scale
      const bone=bell((t-567)/32)*cos(a-.66)
      const relief=.7*cos(2*a)+1.6*bone-.72*bell((t-493)/49)
      const p=tube(t,a,width+relief,skin,.952+.05*sin(a)-.1*bell((t-349)/46))
      if(female) p[1]+=12*(1-ramp(t,30,197))
      if(female&&t<120) {
        // Bind the shoulder cap to the same vertebrae as the bare back,
        // then release the upper arm progressively below the deltoid.
        const [a,b,,,w,q]=torso(p[1]), f=ramp(t,32,120)
        p[5]=[a,b,sign===1?10:29,0,w*(1-f),q*(1-f),f,0]
      }
      return p
    },true,reverse)
  }
  if(female&&!gauze)return
  const length=female?623:317
  const start=female?87:-37
  const widths=female?[[98,56],[127,63],[186,62],[283,61],[378,58],[506,59],[566,51],[603,37],[623,43]]:
    [[-37,61],[12,67],[89,72],[159,74],[280,75],[346,76]]
  function fabric(t,a,lift=0) {
    const f=ramp(t,start,length)
    const width=row(widths,t)[0]*scale
    const grain=.65*sin(6*a-.006*t)+.39*sin(10*a+.0047*t)
    const tug=bell((t-147+32*sin(a))/22)*cos(a+.48)
    const soft=sin(4*a+.013*t)*.54+sin(13*a+.036*t)*.39
    const elbow=bell((t-369)/83)*sin(.071*t+2.1*cos(a))
    const diagonal=(cos(a+.31)-.49+.002*(t-188))/.13
    const pinch=(bell(diagonal-1.3)-1.32*bell(diagonal))*bell((t-165)/138)
    const wave=sin(8*a+.011*t)*ramp(t,85,321)
    const drape=5.4*grain+5.6*tug+1.26*soft+8.6*pinch+4.5*wave
    const wrinkled=female?2.6*elbow+3*soft+4.5*grain:drape*(.28+.72*ramp(t,38,157))
    const turn=female?ramp(t,551,614):0
    const p=tube(t+f*(3*sin(2*a)+4*cos(a)),a,width+lift+wrinkled+turn*3.3*cos(17*a),female?pearl:blue,
      1+.022*wrinkled-.15*ramp(-sin(a),.44,1))
    if(female)p[1]+=10*(1-ramp(t,60,203))
    else{
      const bias=16*bell((t-30)/95)*ramp(sin(a),-.5,.76)
      const fall=f*(10+16*sin(a)+7*cos(3*a+.41))
      p[0]+=sign*(.7*fall-17*f)
      p[1]+=19*(1-ramp(t,43,227))-bias-.7*fall
      if(t<140) {
        const [a,b,,,w,q]=torso(p[1]),turn=ramp(t,11,140)
        p[5]=[a,b,sign>0?10:29,0,w*(1-turn),q*(1-turn),turn,0]
      }
    }
    return p
  }
  g.grid(80,59,(u,v)=>fabric(lerp(start,length,v),tau*u),false,reverse)
  for(const hem of female?[start,length-25,length]:[length-16,length]) {
    g.grid(80,6,(u,v)=>{
      const p=fabric(hem-v*(hem===start?-10:7),u*tau,1.3+1.2*sin(PI*v))
      p[4]*=female?1.19:.89+.096*sin(PI*v)
      return p
    },false,hem===start?reverse:!reverse)
  }
  if(!female) g.grid(80,5,(u,v)=>{
    const p=fabric(length-6*v,u*tau,2-15*v)
    p[4]*=.91-.46*v
    return p
  },false,!reverse)
}

// Keep opaque, metallic and transparent groups on the original skin. The
// skirt has no duplicated skeleton and shares the walk and bicycle poses.
export function summerLook(g,id,frame,sleeves) {
  const chiffon=id===1
  const chain=chiffon?shoulders(g,frame):null
  const layers=chiffon?dress(g,frame):tee(g,frame)
  sleeves(false)
  const base=g.triangles.length
  chain?.()
  const trim=g.triangles.length
  if(chiffon) {
    layers()
    sleeves(true)
  }
  const mesh=g.finish()
  if(!chiffon) {
    // The dropped yoke and sleeve share the shoulder's surface tangent.
    // Keep the knit detail and hanging folds below the sleeve crown.
    const {position,normal}=mesh.attributes
    for(let i=g.trouserVertices;i<position.count;i++) {
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
      const blend=ramp(abs(x),.114,.15)*(1-ramp(abs(x),.205,.263))*ramp(y,.471,.582)
      if(!blend)continue
      const nx=x-Math.sign(x)*.123, ny=(y-.537)*.88, nz=z+.053
      const k=1/Math.hypot(nx,ny,nz)
      normal.setXYZ(i,lerp(normal.getX(i),nx*k,blend),lerp(normal.getY(i),ny*k,blend),lerp(normal.getZ(i),nz*k,blend))
    }
    mesh.normalizeNormals()
  } else {
    // Share the same rounded deltoid normal on both overlapping panels.
    // Leave the lower arm normals free to follow the elbow joint.
    const {position,normal,color}=mesh.attributes
    for(const i of new Set(g.skin)) {
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
      if(y>.705) {
        // Carry the jaw tangent under each ear. The underside slopes
        // down toward the chin, with the nape held close to vertical.
        const jaw=.773-.24*(z+.059)
        const t=.69*ramp(y,jaw-.046,jaw+.004)*ramp(z,-.107,-.081)
        const ny=(y-.838)*.81, nz=(z+.009)*.52
        const k=1/Math.hypot(x,ny,nz)
        normal.setXYZ(i,lerp(normal.getX(i),x*k,t),lerp(normal.getY(i),ny*k,t),lerp(normal.getZ(i),nz*k,t))
        continue
      }
      const mix=ramp(abs(x),.092,.127)*(1-ramp(abs(x),.193,.224))*ramp(y,.491,.544)
      if(!mix)continue
      const ax=x-Math.sign(x)*.113, ay=y-.558, az=z+.052
      const k=1/Math.hypot(ax,ay,az)
      normal.setXYZ(i,lerp(normal.getX(i),ax*k,mix),lerp(normal.getY(i),ay*k,mix),lerp(normal.getZ(i),az*k,mix))
      color.setXYZ(i,lerp(color.getX(i),.952,mix),lerp(color.getY(i),.904,mix),lerp(color.getZ(i),.881,mix))
    }
    mesh.normalizeNormals()
    mesh.clearGroups()
    mesh.addGroup(0,base,0)
    mesh.addGroup(g.triangles.length,g.skin.length,1)
    mesh.addGroup(base,trim-base,2)
    mesh.addGroup(trim,g.triangles.length-trim,3)
  }
  return mesh
}
