// node tools/sculpt-heads.mjs <MakeHuman data directory> <output.glb>
// Bake CC0 hm08 targets onto the game's subdivided head topology. The
// artist's original heads, UVs, animations and facial parts remain intact.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MathUtils } from 'three'
const [, , root, output] = process.argv
const { smoothstep } = MathUtils
const data = (name) => readFileSync(join(root, name), 'utf8').split(/\r?\n/)
const ids = [0, 2, 0, 3, 1, 2]
const dimensions = [[101,89,100], [105,92,103], [100,91,99], [104,87,99]]
// Per-character sculpt, left and right eye and cheek controls are paired.
// Columns are Mingyuan, Shuning, Yuma, Mizuki, Jihun, Seoyeon.
const layers = {
  'head/head-oval':                [.01,.08,.43, .12, .05, .21],
  'head/head-square':              [.28,  0,  0,   0,-.29,   0],
  'head/head-round':               [  0,.21, .1,-.19,   0,   0],
  'head/head-invertedtriangular':   [.14,.12,.31, .35, .45, .42],
  'head/head-fat-decr':            [.12,.09,.17, .06, .24, .23],
  'chin/chin-width-decr':          [.44,.22,.19, .32, .59, .08],
  'chin/chin-height-decr':         [.43,.32,.45,-.14, .27, .21],
  'chin/chin-prominent-incr':      [.05,.02,.11, .07, .08, .06],
  'cheek/*-cheek-inner-incr':      [.37,.50,.33, .41, .45, .38],
  'cheek/*-cheek-volume-incr':     [.19,.26,.30, .24, .13, .15],
  'eyes/*-eye-eyefold-up':         [.24,.52,.58, .51, .23, .48],
  'eyes/*-eye-eyefold-concave':    [.11,.12,.19, .13, .06, .13],
  'eyes/*-eye-epicanthus-out':     [.17,.08,.12, .14, .04, .12],
  'eyes/*-eye-height1-incr':       [.18,.08,.26, .11, .08, .08],
  'eyes/*-eye-height3-incr':       [.22,.08,.16, .12, .05, .09],
  'eyes/*-eye-bag-incr':           [.16,.20,.09, .19, .13, .24],
  'nose/nose-point-width-decr':    [.68,.21,.66, .36, .17, .20],
  'nose/nose-flaring-decr':        [.44,.31,.21, .33, .25, .21],
  'nose/nose-width1-decr':         [.41,.29,.26, .35, .16, .28],
  'nose/nose-width2-decr':         [.13,.19,.16, .07, .12, .15],
  'nose/nose-width3-decr':         [.21,.18,.16, .40, .20, .16],
  'nose/nose-greek-incr':          [.42,.13,.26, .17, .27, .23],
  'nose/nose-point-up':            [.27,-.07,.22,-.12, .07, .05],
  'nose/nose-base-up':             [.16,.07,.33, .02, .10, .07],
  'mouth/mouth-cupidsbow-incr':    [.12,.18,.14, .12, .24, .09],
  'mouth/mouth-upperlip-height-decr':[.32,.04,.37,.07, .08, .06],
  'mouth/mouth-lowerlip-height-decr':[.24,.08,.32,.14, .12, .08],
  'mouth/mouth-scale-horiz-decr':  [.23,.10,.13, .21, .07, .03],
  'mouth/mouth-upperlip-volume-decr':[.22,.17,.26,.18, .22, .11],
  'mouth/mouth-lowerlip-volume-decr':[.19,.12,.21,.12, .17, .16],
  'expression/units/asian/mouth-corner-puller':[-.10,-.10,-.05,-.19,-.01,-.02],
}
const target = (name) => {
  const lines = data('targets/' + name + '.target')
  assert.ok(lines.slice(0,20).some(l=>l.includes('CC0')), name)
  return lines.filter(l=>/^\d/.test(l)).map(l=>l.trim().split(/\s+/).map(Number))
}
const coords = [], tex = [], quads = []
let active = false
for (const row of data('3dobjs/base.obj')) {
  const [key, ...items] = row.trim().split(/\s+/)
  if (key === 'v') coords.push(items.map(Number))
  if (key === 'vt') tex.push(items.map(Number))
  if (key === 'g') active = items[0] === 'body'
  if (key === 'f' && active) quads.push(items.map(v=>v.split('/').map(n=>Number(n)-1)))
}
for(const [v,,dy] of target('macrodetails/asian-male-young')) coords[v][1] += dy
const changes = coords.map(()=>new Float64Array(18))
for(const [key, factors] of Object.entries(layers)){
  for(const side of key.includes('*') ? ['l','r'] : ['']){
    for(const [v,...delta] of target(key.replace('*',side))){
      for(let i=0;i<18;i++)changes[v][i] += factors[Math.floor(i/3)] * delta[i%3]
    }
  }
}
// A Catmull-Clark pass is linear, so it can subdivide all six offsets at
// once. UV seams must be duplicated in the same order as the existing GLB.
function mean(a){
  return a[0].map((_,k)=>a.reduce((sum,v)=>sum+v[k],0)/a.length)
}
const edges=new Map(), rings=new Map(), faces=[]
for(const f of quads){
  if(f.some(([v])=>coords[v][1]<=5.62)) continue
  const uv=f.map(([,j])=>{
    const [u,v]=tex[j]
    return u>.63&&v>.14?[(u-.625)/.375,(v-.125)/.75]:[.39,.5]
  })
  const mid={d:mean(f.map(([v])=>changes[v])), uv:mean(uv)}
  const lines=f.map(([v],j)=>{
    const w=f[(j+1)%f.length][0]
    const key=Math.min(v,w)*65536+Math.max(v,w)
    if(!edges.has(key))edges.set(key,{ends:[changes[v],changes[w]],centers:[]})
    const edge=edges.get(key)
    edge.centers.push(mid.d)
    for(const id of [v,w]){
      if(!rings.has(id))rings.set(id,{lines:new Set(),centers:[]})
      const vertex=rings.get(id)
      vertex.lines.add(edge)
      if(id===v)vertex.centers.push(mid.d)
    }
    return [edge,mean([uv[j],uv[(j+1)%f.length]])]
  })
  faces.push({f,mid,uv,lines})
}
for(const edge of edges.values()){
  edge.mid=mean(edge.ends)
  edge.d=edge.centers.length===2?mean([...edge.ends,...edge.centers]):edge.mid
}
for(const [v,q] of rings){
  const lines=[...q.lines], n=lines.length, boundary=lines.filter(e=>e.centers.length===1)
  const F=mean(q.centers), R=mean(lines.map(e=>e.mid))
  q.d=boundary.length ? mean([changes[v],changes[v],...boundary.map(e=>e.mid)]) :
    changes[v].map((p,j)=>((n-3)*p+F[j]+2*R[j])/n)
}
const offsets=[],uvs=[]
function emit(p,uv){
  const key=uv.map(n=>Math.round(n*1e7)).join('/')
  p.seams??=new Set()
  if(p.seams.has(key))return
  p.seams.add(key)
  offsets.push(p.d)
  uvs.push(...uv)
}
for(const {f,mid,uv,lines} of faces){
  f.forEach(([v],j)=>{
    emit(rings.get(v),uv[j])
    emit(...lines[j])
    emit(mid,mid.uv)
    emit(...lines[(j+f.length-1)%f.length])
  })
}
const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync('assets/character/heads.glb')).buffer,'')
const source=scene.getObjectByName('Skin0').geometry
assert.equal(offsets.length,source.attributes.position.count)
assert.ok(uvs.every((v,i)=>Math.abs(v-source.attributes.uv.array[i])<.00001))
// Standalone GLB, sharing the triangle list across all six head variants.
const bin=[], gltf={asset:{version:'2.0',generator:'Qiushi City / hm08'},scene:0,scenes:[{nodes:[]}],
  nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}]}
function append(array,type){
  const block=Buffer.from(array.buffer,array.byteOffset,array.byteLength)
  const pos=type==='VEC3', id=bin.length
  gltf.bufferViews.push({buffer:0,byteOffset:gltf.buffers[0].byteLength,byteLength:block.length,target:pos?34962:34963})
  const accessor={bufferView:id,type,componentType:pos?5126:5123,count:array.length/(pos?3:1)}
  if(pos){
    const values=[0,1,2].map(k=>array.filter((_,j)=>j%3===k))
    accessor.min=values.map(a=>Math.min(...a))
    accessor.max=values.map(a=>Math.max(...a))
  }
  gltf.accessors.push(accessor)
  const bytes=Buffer.concat([block,Buffer.alloc((4-block.length%4)%4)])
  bin.push(bytes)
  gltf.buffers[0].byteLength+=bytes.length
  return id
}
// Relax shallow creases between the cheek and nostril. Keep the canthi,
// nostril openings, lip line and all boundary vertices intact.
const ring=Array.from({length:offsets.length},()=>new Set())
for(let j=0;j<source.index.count;j+=3){
  const tri=source.index.array.subarray(j,j+3)
  for(const a of tri)for(const b of tri)if(a!==b)ring[a].add(b)
}
function soften(vertices, p, base){
  const weight=ring.map((_,j)=>{
    const x=Math.abs(p.getX(j)), y=p.getY(j), z=p.getZ(j)
    const mid=1-smoothstep(Math.abs(y-(base<2?15:19)),8,26)
    const cheek=smoothstep(x,11,23)*(1-smoothstep(x,38,57))
    const bridge=(1-smoothstep(x,8,15))*smoothstep(y,base<2?6:10,base<2?12:16)
    return mid*(cheek*.55+bridge*.36)*smoothstep(z,56,83)
  })
  const before=vertices.slice()
  for(let pass=0;pass<5;pass++){
    before.set(vertices)
    for(let j=0;j<weight.length;j++)if(weight[j]){
      for(let k=0;k<3;k++){
        let sum=0
        for(const neighbour of ring[j])sum+=before[3*neighbour+k]
        vertices[3*j+k]+=weight[j]*(sum/ring[j].size-before[3*j+k])
      }
    }
  }
}
const indices=append(Uint16Array.from(source.index.array),'SCALAR')
for(const [i,b] of ids.entries()){
  const g=scene.getObjectByName('Skin'+b).geometry
  const p=g.attributes.position
  assert.ok(g.index.array.every((v,j)=>v===source.index.array[j]))
  const vertices=new Float32Array(p.array)
  for(const [j,d] of offsets.entries()){
    // Preserve the hairline, ears, seam at the neck and oral cavity.
    const x=Math.abs(p.getX(j)),y=p.getY(j),z=p.getZ(j)
    const fade=(1-smoothstep(y,68,96))*(1-smoothstep(x,58,73))*smoothstep(z,3,48)
    for(let k=0;k<3;k++)vertices[3*j+k]+=d[i*3+k]*dimensions[b][k]*fade
  }
  soften(vertices,p,b)
  assert.ok(vertices.every(Number.isFinite))
  const POSITION=append(vertices,'VEC3')
  gltf.nodes.push({name:'Study'+i,mesh:i,scale:[.001,.001,.001],translation:[.2*(i-2.5),0,0]})
  gltf.scenes[0].nodes.push(i)
  gltf.meshes.push({primitives:[{attributes:{POSITION},indices}]})
}
let json=JSON.stringify(gltf)
json+=' '.repeat((4-json.length%4)%4)
const blob=Buffer.concat(bin)
const words=(...a)=>Buffer.from(Uint32Array.from(a).buffer)
writeFileSync(output,Buffer.concat([words(0x46546c67,2,28+json.length+blob.length,json.length,0x4e4f534a),
  Buffer.from(json),words(blob.length,0x004e4942),blob]))
console.log(ids.length,'sculpts with',offsets.length,'registered vertices each')
