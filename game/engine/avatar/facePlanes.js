import { MathUtils } from 'three'

// Neutral study coordinates, millimetres below the centre of the eyes.
// Adjustments follow cheek, angle, underside of jaw and chin respectively.
// Keep the ear, eyelashes and scalp seams anchored to the original skeleton.
const section = [
  [-1.2,  2.6, -1.2, -3.1, 1.2],
  [ -.6,  -.8,   .4, -1.7,  .3],
  [-1.5,  -.1, -1.3, -2.5,  .5],
  [-2.2,  1.3,  1.4, -1.6,  .4],
  [-1.7,  2.7,  5.5, -1.8, 1.2],
  [ -.7,  1.3,  1.2, -1.7, 1.4],
]
const { smoothstep, lerp } = MathUtils
const bell = t => Math.exp(-t*t)

// A small relaxation in the neutral pose removes ridges under the zygoma.
// Weld the UV seam only in the adjacency list. The original indexing and all
// morph buffers remain valid, including the eyelid pairs and inner lip ring.
function adjacency(base) {
  const p = base.attributes.position
  const buckets = new Map(), links = []
  for (let i=0; i<p.count; ++i) {
    const key = [p.getX(i),p.getY(i),p.getZ(i)].map(k=>Math.round(k*500)).join()
    if (!buckets.has(key)) buckets.set(key,[])
    links.push(buckets.get(key))
  }
  const a = base.index.array
  for (let k=0; k<a.length; k+=3) {
    const i=a[k], j=a[k+1], l=a[k+2]
    links[i].push(j,l)
    links[j].push(i,l)
    links[l].push(i,j)
  }
  return links
}

const neighbours = new WeakMap()
export function shapeStudy(geometry, base, id, {tip,seam,chin}, realistic=false, natural=false) {
  if (!neighbours.has(base)) neighbours.set(base,adjacency(base))
  const links=neighbours.get(base)
  const [cheek,angle,jaw,end,depth]=section[id]
  const p=geometry.attributes.position
  const weight=new Float32Array(p.count)
  const original=geometry.attributes.color
  for(let i=0;i<p.count;i++){
    if(original.getX(i)<.1)continue
    const x=p.getX(i), a=Math.abs(x), y=p.getY(i)-47, z=p.getZ(i)
    const front=smoothstep(z,30,74)
    const level=y/chin
    const lower=smoothstep(level,.07,.32)*(1-smoothstep(level,1.,1.21))
    const side=smoothstep(a,6,47)*smoothstep(z,3,35)
    const face=smoothstep(z,2,44)*lower
    const softness=bell((a-42)/19)*bell((y+41)/24)
    const slope=cheek*bell((level-.28)/.21)+angle*bell((level-.57)/.17)
      +jaw*bell((level-.77)/.15)+end*bell((level-.91)/.12)
    const nose=bell(a/19)*bell((y-tip)/23)*front
    const wing=bell((a-13)/6)*bell((y-tip+5)/7)*front
    const lips=bell(a/27)*bell((y-seam)/17)*front
    const bridge=bell(a/10)*bell((y-tip-7)/22)*front
    const chinPad=bell(a/30)*bell((level-.92)/.12)
    const indent=bell(a/14)*bell((y-seam+10)/5)
    const nape=smoothstep(-y,43,98)*(1-smoothstep(z,-4,37))
    const dx=lower*slope*side - a*(.085*wing+.064*nose+.36*nape)
    const dz=face*(2.48*softness+depth*chinPad+2.15*indent)
      - 3.7*nose - 2.27*wing + 1.58*bridge - 1.7*lips
    const lift=face*(1.52*bell((a-42)/14)*bell((level-.76)/.19)-1.2*chinPad)
    // The lower surface flows back up to the ear, not down the neck.
    const underJaw=smoothstep(level,.56,.97)*(1-smoothstep(z,1,83))
    const rise=natural
      ? smoothstep(level,.61,.99)*(1-smoothstep(z,15,83))*(11.2+3.2*smoothstep(a,12,37))
      : (realistic?.53:1)*(8.6+5.8*smoothstep(a,8,36))*underJaw
    p.setXYZ(i,x+Math.sign(x)*dx,47+y+lift+rise,z+dz+(natural?1.7:6.8)*nape)
    const exclude=1-front*bell(a/29)*bell((y-seam)/8)
    weight[i]=face*exclude*(.48+.31*smoothstep(a,20,48))
  }
  const saved=new Float32Array(p.count*3)
  for(let pass=0;pass<6;pass++){
    for(let i=0;i<p.count;i++){
      saved[3*i]=p.getX(i)
      saved[3*i+1]=p.getY(i)
      saved[3*i+2]=p.getZ(i)
    }
    for(let i=0;i<p.count;i++){
      const f=weight[i], ring=links[i], n=ring.length
      if(f<.001||!n)continue
      let x=0,y=0,z=0
      for(const j of ring){
        x+=saved[3*j]; y+=saved[3*j+1]; z+=saved[3*j+2]
      }
      p.setXYZ(i,lerp(saved[3*i],x/n,f),lerp(saved[3*i+1],y/n,f),lerp(saved[3*i+2],z/n,f))
    }
  }
  geometry.computeVertexNormals()
}
