import * as T from 'three'
import { local, PI, random } from '../../../engine/scene/kit.js'
import { makeWing, paint } from './kiteArt.js'
import { launches, decorated } from './kiteRules.js'
import { reeds } from './promenade.js'

const stone = 0xe6daca, bronze = 0xb5773a, wood = 0x965839, ink = 0x233d4b
const sides = [-1,1]

// Group inclined poles, curved ribs, canvas and shore planting into the
// existing static batches. All coordinates here are local to a jetty.
function details(kit, f, mat) {
  const xyz = [], colors = []
  const color = new T.Color()
  function tri(a,b,c,tint) {
    color.setHex(tint)
    for (const [u,y,v] of [a,b,c]) {
      const [x,z] = f.point(u,v)
      xyz.push(x,y,z)
      colors.push(color.r,color.g,color.b)
    }
  }
  function beam(a,b,r,tint,n=6) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b)
    const axis = B.clone().sub(A).normalize()
    const right = axis.clone().cross(Math.abs(axis.y)<0.98 ? new T.Vector3(0,1,0) : new T.Vector3(0,0,1)).normalize()
    const up = right.clone().cross(axis)
    const edge = i => {
      const t = i*PI*2/n
      const d = right.clone().multiplyScalar(r*Math.cos(t)).addScaledVector(up,r*Math.sin(t))
      return [A.clone().add(d).toArray(),B.clone().add(d).toArray()]
    }
    let [p,q] = edge(0)
    for (let i=1;i<=n;i++) {
      const [s,t] = edge(i)
      tri(p,q,t,tint)
      tri(p,t,s,tint)
      p=s
      q=t
    }
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.computeVertexNormals()
    kit.grouped(g,mat)
  }
  return {tri,beam,finish}
}

function landing(kit, f, course, lights) {
  const {w,d,y} = course.deck
  const {block,solid,point} = f
  const [tone,trim] = course.palette
  block(0,y-0.31,0,w,0.49,d,ink)
  const rows = Math.ceil(d/0.41)
  for (let i=0;i<rows;i++) block(0,y-0.036,d*((i+0.5)/rows-0.5),w,0.072,d/rows-0.009,
    i%3 ? 0xb38057 : 0xbf8c65,undefined,false)
  for (const side of sides) {
    const u = (w/2-0.17)*side
    block(u,y+0.16,0,0.34,0.32,d,stone)
    block(u,y+1.03,0,0.18,0.1,d,wood)
    for (const h of [0.49,0.76]) block(u,y+h,0,0.055,0.048,d,ink)
    for (let i=0;i<=6;i++) {
      const v = (d-0.34)*(i/6-0.5)
      block(u,y+0.54,v,0.12,1.08,0.12,ink)
      if (i%3===0) block(u,y+1.17,v,0.2,0.26,0.2,lights)
    }
    solid(u,0,0.36,d,y+1.26)
  }
  const v = -d/2+0.17
  for (const [h,thick,width,color] of [[0.1,0.2,0.34,stone],[0.45,0.045,0.044,ink],
    [0.71,0.045,0.044,ink],[1.03,0.1,0.18,wood]]) block(0,y+h,v,w-0.34,thick,width,color)
  for (let i=-5;i<=5;i++) {
    const u = (w-0.34)*i/10
    block(u,y+0.54,v,0.12,1.08,0.12,ink)
    if (i%2) block(u,y+1.19,v,0.21,0.21,0.21,lights)
  }
  solid(0,v,w,0.35,y+1.3)

  // Brass compass inlay, flush with the collision plane.
  const {x,z} = course
  for (const [r,h,color] of [[2.57,0.003,trim],[2.41,0.008,tone],[2.16,0.013,stone]])
    kit.cylinder(x,y+h,z,r,r,0.012,color,36)
  for (let i=0;i<16;i++) {
    const a = i*PI/8
    const [u,t] = local(x,z,a,0,1.79)
    kit.box(u,y+0.023,t,0.089,0.01,i%4 ? 0.33 : 0.66,tone,a,undefined,false)
  }
  for (let j=0;j<2;j++) kit.box(x,y+0.025+j*0.008,z,1.21-j*0.39,0.009,1.21-j*0.39,
    j ? trim : tone,PI/4,undefined,false)
  const trail = kit.trailLights ??= []
  for (const side of sides) {
    for (let i=0;i<3;i++) {
      const [a,b] = point(side*2.57,d/2-0.83-i*1.41)
      kit.box(a,y+0.019,b,0.23,0.035,0.23,lights)
      if (i === 1) trail.push({x:a,y:y+0.07,z:b,base:y+0.015,size:1.2,diameter:4})
    }
  }
}

function lounger(f,u,v,length) {
  for (let j=0;j<4;j++) f.block(u,0.62,v+(j-1.5)*0.167,length,0.096,0.147,wood)
  for (let j=0;j<2;j++) f.block(u,0.88+j*0.21,v+0.34,length,0.17,0.096,0xba7847)
  for (const side of sides) {
    f.block(u+side*length*0.37,0.57,v+0.32,0.1,1.13,0.11,ink)
    f.block(u+side*length*0.37,0.34,v,0.13,0.5,0.63,ink)
  }
  f.solid(u,v,length,0.77,1.18)
}

// Two overlapping tension sails flank the opening cut into the bridge.
function sunrise(f, art, lights) {
  for (const side of sides) {
    const x = side*7.95
    const anchors = [[x-1.66,4.29,-3.06],[x+1.68,5.13,-3.06],[x+1.67,3.73,1.86],[x-1.69,5.78,1.86]]
    const mid = [x,4.16,-0.6]
    for (let i=0;i<4;i++) {
      const [u,h,v] = anchors[i]
      f.block(u,h/2,v,0.12,h,0.12,ink)
      f.block(u,h+0.1,v,0.18,0.22,0.18,lights)
      f.solid(u,v,0.2,0.2,h+0.2)
      const next = anchors[(i+1)%4]
      art.tri(mid,anchors[i],next,i%2 ? 0xffdb95 : 0xf58e54)
      art.beam(anchors[i],next,0.038,bronze)
    }
    lounger(f,x,-0.51,2.62)
    f.block(x,0.52,-2.38,2.3,0.09,0.64,stone)
    for (const s of sides) f.block(x+0.85*s,0.35,-2.38,0.21,0.36,0.52,ink)
    f.solid(x,-2.38,2.3,0.64,0.61)
  }
}

// A new open space between the two existing colonnades. The paired arches
// stay at the outer edges so the sightline from the shore remains open.
function arcade(f, art, lights) {
  for (const side of sides) {
    const x = 7.35*side
    for (let j=0;j<4;j++) {
      const v = -4.62+3.16*j
      for (const s of sides) {
        const u = x+s*1.55
        f.block(u,1.82,v,0.22,3.64,0.22,0x346877)
        f.block(u,0.48,v,0.41,0.92,0.41,stone)
        f.block(u,3.58,v,0.51,0.2,0.51,bronze)
        f.solid(u,v,0.41,0.41,3.73)
      }
      const arc = a => [x+1.55*Math.cos(a),3.72+1.67*Math.sin(a),v]
      for (let i=0;i<12;i++) {
        const start = arc(PI*i/12), end = arc(PI*(i+1)/12)
        art.beam(start,end,0.14,i%3 ? stone : 0xb36d44)
        if (j!==3 && i%2===1) f.block(start[0],start[1],v+1.58,0.09,0.1,3.17,bronze)
      }
      // Faceted pendant with an eight-point star motif.
      f.block(x,4.81,v,0.044,1.02,0.044,bronze)
      f.block(x,4.07,v,0.29,0.54,0.29,lights)
      for (let n=0;n<8;n++) {
        const a = n*PI/4, b = a+PI/4
        const tip = [x+0.74*Math.cos(a),4.07+0.74*Math.sin(a),v]
        const edge = [x+0.38*Math.cos(a+PI/8),4.07+0.38*Math.sin(a+PI/8),v]
        art.beam(tip,edge,0.042,bronze)
        art.beam(edge,[x+0.74*Math.cos(b),4.07+0.74*Math.sin(b),v],0.042,bronze)
      }
    }
    lounger(f,x,-2.16,2.4)
  }
}

function rainGarden(f, art, lights) {
  for (const side of sides) {
    const u = 7.46*side
    // Terraced planters double as the seats of the waterside theatre.
    for (let i=0;i<3;i++) {
      const h = 0.47+i*0.42, v = -2.88+i*1.05, w = 4.3+i*0.42
      f.block(u,h/2,v,w,h,1.04,0xac5d49)
      f.block(u,h+0.04,v,w+0.14,0.09,1.1,stone)
      f.block(u,h+0.126,v+0.13,w-0.15,0.104,0.74,i%2 ? 0x7ba363 : 0x548256)
      for (let j=0;j<3;j++) f.block(u,h+0.11,v-0.45+0.12*j,w-0.12,0.068,0.11,wood)
      f.solid(u,v,w+0.14,1.08,h+0.18)
    }
    // Copper circles in front of the water echo the ripples on Mali's kite.
    for (let j=0;j<3;j++) {
      const r = 2.05-j*0.42
      const pt = a => [u+r*Math.cos(a),2.65+r*Math.sin(a),1.04+j*0.26]
      for (let i=0;i<24;i++) art.beam(pt(i*PI/12),pt((i+1)*PI/12),0.088,j===1 ? 0x3a8b88 : bronze)
    }
    f.block(u,0.37,1.31,3.88,0.72,1.12,0x344d55)
    f.block(u,0.78,1.31,3.71,0.12,0.93,lights)
    f.solid(u,1.31,4.2,1.12,4.75)
    for (let i=-2;i<=2;i++) {
      const x = u+i*0.42
      f.block(x,3.15,1.14,0.028,1.97,0.028,bronze)
      for (let j=0;j<=3;j++) f.block(x,1.96+0.48*j+0.11*Math.cos(i*3),1.14,0.126,0.22,0.126,
        j%2 ? lights : 0x159daa)
    }
    lounger(f,u,2.69,3.66)
  }
}

// Clumps of rushes, leaves and flowers at the sheltered edge of each pier.
// These are purely visual and stay on the water side of the rail.
function planting(course, art) {
  const rng = random(409+course.id)
  const front = -course.deck.d/2
  for (const side of sides) {
    for (let i=0;i<26;i++) {
      const x = side*(5.05+rng()*4.1), z = front-0.48-rng()*2.95
      const h = rng()*0.66+0.37
      for (let j=0;j<6;j++) {
        const dx = rng()-0.5, dz = rng()-0.5
        art.tri([x,0,z],[x+0.14,0,z+0.06],[x+dx,h*(1+rng()*0.42),z+dz],j%2 ? 0x68864a : 0xa1b467)
      }
      if (i%3===0) {
        art.beam([x,0,z],[x,h+0.51,z],0.014,0x67854b,4)
        art.beam([x,h+0.25,z],[x,h+0.64,z],0.042,0x9a5432,5)
      }
    }
    for (let i=0;i<17;i++) {
      const x=side*(3+rng()*5.2), z=front-3.34-rng()*3.5
      const pt = (a,r,y) => [x+Math.cos(a)*r,y,z+Math.sin(a)*r]
      const r = rng()*0.33+0.16
      for (let j=0;j<9;j++) {
        const a = j*PI/5
        art.tri([x,0.063,z],pt(a,r,0.08),pt(a+PI/5,r,0.08),i%2 ? 0x428571 : 0x7eab6b)
        if (i%3===0) art.tri(pt(a,0.05,0.095),pt(a+0.39,0.17,0.304),pt(a+1.48,0.061,0.11),
          i%2 ? 0xf5d8bb : 0xf08d94)
      }
    }
  }
}

function sign(f,course,lights) {
  const x = -4.43, v = -1.38
  const {partner,palette} = course
  for (const s of sides) {
    f.block(x+1.41*s,1.67,v,0.11,3.34,0.15,ink)
    f.block(x+1.41*s,0.38,v,0.28,0.76,0.28,stone)
  }
  f.block(x,2.16,v,3.48,1.99,0.22,palette[0])
  f.block(x,3.23,v,3.6,0.1,0.29,lights)
  f.block(x,3.36,v,3.73,0.18,0.38,bronze)
  f.solid(x,v,3.48,0.31,3.44)
  f.poster(x,2.16,v+0.121,3.45,1.94,(g,w,h) => {
    g.fillStyle = paint(palette[0])
    g.fillRect(0,0,w,h)
    g.textAlign='center'
    g.textBaseline='middle'
    const line = (text,height,size,color) => {
      g.fillStyle=color
      g.font='bold '+Math.round(h*size)+'px "Microsoft YaHei", Arial, sans-serif'
      g.fillText(text,w*0.5,h*height,w*0.94)
    }
    line('四城风筝会    /    KITE FEST',0.143,0.108,'#fff2bc')
    line(course.name,0.405,0.279,'#ffffff')
    line(course.en.toUpperCase(),0.661,0.102,'#fff2bc')
    g.fillStyle='#ffefd5'
    g.fillRect(0,h*0.797,w,h*0.203)
    line(partner.name+'   ·   '+partner.city+'  '+partner.cityEn,0.896,0.105,'#183949')
  })
  return f.point(x,v)
}

export function buildFestival(kit, scene, frame, lamps, shores) {
  const mat = new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const bank = details(kit,frame(kit,0,0,0),mat)
  reeds(shores,bank)
  bank.finish()
  const medal = new T.TorusGeometry(1.93,0.061,5,38)
  const gold = new T.MeshBasicMaterial({color:0xffd570,toneMapped:false})
  const awards = []
  const wings = launches.map(course => {
    const {center:[x,z]} = course.deck
    const angle = course.id===2 ? 0 : PI
    const f = frame(kit,x,z,angle)
    const art = details(kit,f,mat)
    landing(kit,f,course,lamps)
    ;[sunrise,arcade,rainGarden][course.id](f,art,lamps)
    planting(course,art)
    art.finish()
    const [u,v] = sign(f,course,lamps)
    const pivot = new T.Group()
    pivot.position.set(u,5.71,v)
    pivot.rotation.y = angle+0.18
    scene.add(pivot)
    const wing = makeWing(course)
    const halo = new T.Mesh(medal,gold)
    halo.position.z = -0.61
    halo.visible = false
    awards.push(halo)
    pivot.add(wing,halo)
    return wing
  })
  return {
    wings,
    light(best) { awards.forEach((ring,i)=>{ring.visible=decorated(best[i])}) },
    update(time) {
      for (let i=0;i<wings.length;i++) {
        const t = time*1.3 + i*2.6
        wings[i].rotation.set(0.06*Math.cos(t),0.2*Math.sin(0.65*t),0.15*Math.sin(t))
        wings[i].position.y = 0.17*Math.cos(t)
      }
    },
  }
}
