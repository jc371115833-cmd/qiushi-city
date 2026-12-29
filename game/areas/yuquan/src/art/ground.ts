import * as T from 'three'
import {hollowPark} from './landscape/hollowPark'
import {westStairs} from './landscape/westStairs'
import {mountain} from './landscape/mountain'
import {Paving,landscape,groundStrip,groundDisk,groundJoin} from './landscape/slopes'
import {groundY,pathsOnHill} from '../world/relief'
import {COURTS} from '../activities/sports/hoops'
import {additionalCourts,matchEquipment} from './sports/sportGrounds'
import {yApron,yBlock,yVerges} from '../world/dining/yishan'
import {dRect,dinerLane,westApron} from '../world/dining/dining'
import {court} from '../world/buildings/zhiCourt'
import {academyApproach,academyWalk} from '../world/scenery/gardens'
import {clockApron} from '../world/scenery/anniversary'
import {apron} from '../world/streets/mainEntrance'
import {sites,bank,openWater,bridgeSpans} from '../world/survey'
import {trackSpring,fieldPoint,jumpMats} from '../world/sports/athletics'
import {athleticsGround} from './sports/athleticSurface'
import {trackDetails} from './sports/track'
import {Geo,Batch,type P3,canvasMap} from './core/mesh'
import {type Surfaces} from './core/surfaces'
import {northGround} from './streets/northEntry'
import {avenueGround} from './landscape/avenue'
import {store,post} from '../world/streets/service'
import {clinicDrive} from '../world/buildings/clinic'
import {type Campus,roads,greenIslands,plazas,water} from '../world/campus'
import {SPORTS,RAMPS,JUMP_PADS} from '../world/places'
import {type Point,TAU,PI,cos,sin,eachEdge,chain,line,rect,hypot,segmentDistance,move} from '../math'
const chalk='#f7f5e9'
const bone='#ccc9bf'
function circle(g:Geo,x:number,z:number,r:number,thick:number,y:number,c=chalk){
  for(let i=0;i<48;i++){
    const a=TAU*i/48,b=a+TAU/48
    g.stripe([x+r*cos(a),z+r*sin(a)],[x+r*cos(b),z+r*sin(b)],thick,y,c,2,.013)
  }
}
function courts(g:Geo,base:Geo,paint:Geo,lines:Geo){
  for(let i=1;i<SPORTS.length;i++)base.floor(SPORTS[i],.04,i===1?'#497d89':i===5?'#595e61':'#49845c',3.5)
  for(const {x,z} of COURTS){
    g.flat(x,.048,z,15,26,x>300?'#555a5e':'#41789f',0,3)
    eachEdge(rect(x,z,15,26),(a,b)=>lines.stripe(a,b,.086,.061,chalk),true)
    lines.flat(x,.062,z,15,.1,chalk)
    circle(lines,x,z,1.8,.096,.061)
    for(const side of [-1,1]){
      paint.flat(x,.053,z+10.45*side,4.9,5.17,x>300?'#5a6267':'#6fa599',0,3)
      eachEdge(rect(x,z+10.45*side,4.9,5.17),(a,b)=>lines.stripe(a,b,.09,.062,chalk),true)
      circle(lines,x,z+side*7.85,1.6,.09,.062)
      const arc=(a:number):Point=>[x+6.75*sin(a),z+side*(12.11-6.75*cos(a))]
      for(let t=0;t<42;t++){
        const u=t/42*2.674-1.337
        lines.stripe(arc(u),arc(u+2.674/42),.071,.063,chalk,1,.009)
      }
      for(const sign of [-1,1]){
        const u=x+sign*6.565
        lines.flat(u,.064,z+side*11.756,.072,2.48,chalk)
        for(let k=0;k<4;k++)lines.flat(x+sign*2.56,.066,z+side*(8.7+k*.979),.34,.071,chalk)
      }
    }
  }
  additionalCourts(g,lines,paint)
}
function fieldProps(root:T.Group,s:Surfaces){
  const net=new T.MeshLambertMaterial({alphaTest:.32,side:T.DoubleSide,map:canvasMap(512,256,c=>{
    c.lineWidth=1.4;c.strokeStyle='#eeeeee';c.beginPath()
    for(let i=0;i<=512;i+=10){c.moveTo(i,0);c.lineTo(i,256);c.moveTo(0,i);c.lineTo(512,i)}
    c.stroke()
  })})
  trackDetails(root,s)
  matchEquipment(root,s,net)
}
function rampProps(root:T.Group,s:Surfaces){
  const g=new Geo(),marker=new Geo()
  for(const {x,z,yaw,w,len,h} of RAMPS){
    const p=(u:number,t:number,y=h*t):P3=>[x+u*cos(yaw)+(t-.5)*len*sin(yaw),y+.09,z+u*sin(yaw)-(t-.5)*len*cos(yaw)]
    for(let i=0;i<12;i++)for(let j=0;j<4;j++){
      const a=i/12,b=a+1/12,u=(j/4-.5)*w,v=u+w/4
      g.quad(p(u,a),p(v,a),p(v,b),p(u,b),'#2e4550')
    }
    g.quad(p(w/2,1,0),p(-w/2,1,0),p(-w/2,1),p(w/2,1),'#254356')
    for(const sign of [-1,1]){
      const u=w/2*sign
      for(let i=0;i<12;i++)g.quad(p(u,i/12),p(u,(i+1)/12),p(u,(i+1)/12,0),p(u,i/12,0),'#344962')
      for(let i=0;i<12;i++){
        const a=i/12,b=(i+1)/12
        g.rod(p(u,a),p(u,b),.105,.105,i%2?'#ffcc47':'#161f29',5,false)
      }
      for(let k=0;k<3;k++){
        const a=.15+k*.246
        marker.quad(p(0,a+.105,h*(a+.105)+.024),p(sign*w*.34,a,h*a+.024),p(sign*w*.34,a+.08,h*(a+.08)+.024),p(0,a+.185,h*(a+.185)+.024),'#fde05a')
      }
    }
  }
  for(const [x,z] of JUMP_PADS){
    if(x===trackSpring[0]&&z===trackSpring[1]){
      const {u,v}=jumpMats[0]
      for(const j of [-1,0,1])for(const d of [-1,1]){
        const a=u+.728*j
        marker.stripe(fieldPoint(a+.344,v+d*.655),fieldPoint(a-.053,v),.162,.524,'#cee5ec')
      }
      continue
    }
    g.pole(x,.05,z,1.74,1.6,.13,'#21323a',32)
    g.disk(x,.19,z,1.36,'#0f6c78',32)
    for(let j=0;j<3;j++)circle(marker,x,z,.47+j*.46,.091,.202,'#5bffe0')
    for(let j=0;j<8;j++){
      const a=j*PI/4
      marker.flat(x+sin(a)*1.203,.204,z+cos(a)*1.203,.096,.62,'#bffff2',a)
    }
  }
  root.userData.surveyed=true
  for(const mesh of [g,marker]){
    const p=mesh.pos
    for(let i=0;i<p.length;i+=3)p[i+1]+=groundY(p[i],p[i+2])
  }
  const mat=s.lit.clone();mat.side=T.DoubleSide
  root.add(g.mesh(s.trim),marker.mesh(mat,false,false))
}
function streetMarkings(g:Geo,world:Campus){
  for(const r of roads){
    if(r.id===1372428459||r.id===548810410||r.name==='玉古路'||r.w<8||r.kind==='plaza'||r.id===468226917||r.id===468226920)continue
    for(const p of chain(r.p,8,4)){
      if(p.x<42&&p.x>-31&&p.z>-241&&p.z<81)continue
      if(world.strips.at(p.x,p.z).some(b=>b.road!==r&&b.road.w>=4.4&&segmentDistance(p.x,p.z,b.a,b.b)<b.road.w/2+1.85))continue
      const angle=-p.angle
      if(r.w>=12||r.name==='智泉路')g.flat(p.x,.054,p.z,.17,8.06,'#e2b655',angle)
      else g.flat(p.x,.054,p.z,.115,3.12,'#e5dfcc',angle)
      if(r.w>=12)for(const side of [-1,1]){
        const q=move(p,p.angle,0,r.w*side*.25)
        g.flat(q.x,.054,q.z,.11,3.96,'#e6e0cc',angle)
      }
    }
    eachEdge(r.p,(a,b)=>{
      const dx=b[0]-a[0],dz=b[1]-a[1],n=hypot(dx,dz)
      if(n<24||r.id===1571322225&&a[1]<69)return
      if(Math.abs(a[0])<33&&Math.abs(b[0])<33&&Math.min(a[1],b[1])>=-247&&Math.max(a[1],b[1])< -66)return
      for(const side of [-1,1]){
        const d=side*(r.w/2-.23),x=dz*d/n,z=-dx*d/n
        const u=line(a,b,3/n),v=line(b,a,3/n)
        g.stripe([u[0]+x,u[1]+z],[v[0]+x,v[1]+z],.091,.057,'#deddd3')
      }
    })
  }
  for(const [x,z,width,yaw] of [
    [34,-116.7,8,PI/2],[-35,-118,8,PI/2],
    [25.5,-126,8,0],[-26.7,-127,8,0],[26,-236,8,0],[-25,-236,8,0],[36,-245,8,PI/2],
    [-35,-246,8,PI/2],[41,-380,15,PI/2],[-38,-381,8,PI/2],[26,-355,8,0],[20,-407,8,0],
    [95,-117,8,PI/2],[158,-117,8,PI/2],[292,-120,7,PI/2],
    [440,-140,7,PI/2],[449,-272,7,PI/2],[461,-201,7,0],[457,-305,6,0],
    [318,-382,16,PI/2],[476,-390,14,PI/2],[-258,-237,8,0],[-251,-385,6,PI/2],
    [2,-475,7,PI/2],[-349,-132,7,0],[293,-239,8,PI/2]
  ]){
    for(let u=-width/2+.43;u<width/2;u+=.82)g.flat(x+u*cos(yaw),.066,z+u*sin(yaw),.435,3.41,'#f3efe1',-yaw)
  }
  for(let i=0;i<10;i++){
    const x=41+i*2.65
    g.flat(x,.055,-107,.08,5,bone)
    g.flat(x+1.325,.055,-104.5,2.65,.08,bone)
  }
}
export function ground(s:Surfaces,world:Campus){
  const root=new T.Group()
  const batch=new Batch(()=>new Paving()),lawn=batch.get(s.lawn),paving=batch.get(s.paving),asphalt=batch.get(s.asphalt),lines=batch.get(s.lines),edge=batch.get(s.gravel),track=batch.get(s.track)
  for(const p of plazas)paving.floor(p,.019,'#ffffff',4.5)
  paving.floor(academyWalk,.031,'#e9cab3',2.267)
  paving.floor(academyApproach,.041,'#d49e7b',1.836)
  for(const i of [4,5,6])lines.stripe(academyWalk[i],academyWalk[i+1],.162,.052,'#dfdbcd')
  paving.floor(westApron,.044,'#f2f1e9',2.968)
  asphalt.floor(dinerLane,.047,'#dededc',3.5)
  paving.floor(dRect(26.97,-2.239,57.77,4.571),.036,'#f5f3f1',3.075)
  asphalt.floor(yApron,.047,'#afb1b7',3.4)
  for(const verge of yVerges)eachEdge(verge,(a,b)=>{
    lines.stripe(a,b,.193,.059,'#b5b4ad',1,.016)
    lines.stripe(a,b,.137,.076,'#e6e2da',1,.011)
  })
  paving.floor(yBlock(-5.354,5.354,-5.381,.054),.064,'#f5ece2',2.632)
  for(const u of [-5.472,5.472]){
    lines.floor(yBlock(u-1.121,u+1.121,-8.042,-5.642),.068,'#c6c7c1',1)
    edge.floor(yBlock(u-.983,u+.983,-7.919,-5.77),.084,'#c7bbad',1.369)
  }
  asphalt.floor(clockApron,.041,'#ffffff',3.4)
  asphalt.floor(apron,.031,'#ffffff',3.41)
  asphalt.floor(clinicDrive,.026,'#ededf0',3.35)
  asphalt.floor(sites.dormPark.p,.037,'#ffffff',3.41)
  // Dark drop-off apron reaches the station steps. The Qiyuan shop
  // projects over a narrow kerb, leaving the parallel line clear.
  asphalt.floor(post.box(.13,40.33,1.166,10.96),.029,'#eeeeed',3.35)
  lines.floor(post.box(10.23,13.914,3.601,3.692),.053,'#f3c14d')
  lines.floor(post.box(13.82,13.914,1.827,3.692),.053,'#f2bf46')
  lines.floor(store.box(-1.093,15.615,3.871,3.969),.066,'#e7bd65')
  asphalt.floor(store.box(-1.239,15.744,3.83,6.59),.029,'#eeeeed',3.35)
  for(const r of roads){
    if(r.kind==='lawn'||r.kind==='boardwalk'||pathsOnHill.has(r.id))continue
    const path=r.w<4.5||r.kind==='plaza'||r.kind==='pedestrian'
    const tex=path?paving:asphalt
    const y=path?.021:.033
    const color=path?'#e8e6e0':'#ffffff'
    const tile=path?3.3:3.4
    const w=r.w,sw=w+(path?.46:w>=8?5.6:2.64)
    eachEdge(r.p,(a,b)=>{
      groundStrip(edge,a,b,sw,-.007,'#ededee',3)
      groundStrip(tex,a,b,w,y,color,tile)
    })
    for(let j=0;j<r.p.length;j++){
      const a=r.p[j-1],p=r.p[j],b=r.p[j+1]
      if(!a||!b){
        groundDisk(edge,...p,sw/2,-.007,'#ededee',3);groundDisk(tex,...p,w/2,y,color,tile)
      }else{
        groundJoin(edge,a,p,b,sw/2,-.007,'#ededee',3)
        groundJoin(tex,a,p,b,w/2,y,color,tile)
      }
    }
  }
  const tiles=batch.get(s.court)
  tiles.floor(court.box(37.836,47.582,-18.569,52.631),.052,'#eaecef',4.829)
  tiles.floor(court.box(5.17,37.834,4.467,10.238),.05,'#f3f5f3',4.829)
  // The paved bridge and quadrangle form a continuous route through the opened gate.
  batch.get(s.court).floor(rect(0,-4.7,34,16.7),.039,'#ffffff',3.74)
  batch.get(s.court).floor(sites.gateSquare.p,.039,'#ffffff',3.74)
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const x=side*(3.74+i*3.74)
    lines.flat(x,.06,5.25,.15,36.95,'#cdcece')
    lines.flat(x+side*.18,.061,5.25,.035,36.95,'#a9a8a6')
  }
  for(const x of [0,-10.4,10.4])lines.flat(x,.063,x?10:8.45,.101,x?28.2:24.76,'#eab64f')
  for(const z of [7.48,18.7])lines.flat(0,.064,z,33.9,.116,'#c6c6c2')
  // Flush channel drains and reflectors, drawn in the existing road batch.
  for(const side of [-1,1]){
    const x=side*3.43
    for(const z of [-8.9,1.36,10.54,20.04]){
      lines.flat(x,.069,z,.29,1.012,'#635f53')
      lines.flat(x,.071,z,.261,.963,'#9b988b')
      for(let i=-6;i<=6;i++)lines.flat(x,.073,z+i*.069,.205,.039,'#484946')
      lines.flat(x,.075,z,.017,.962,'#807969')
    }
    for(let i=0;i<7;i++){
      const z=-9.21+4.55*i,edge=side*3.84
      lines.flat(edge,.068,z,.168,.109,'#6d6b62')
      lines.flat(edge,.072,z,.131,.081,'#ebe6d4')
      lines.flat(edge,.075,z+.017,.083,.04,'#f8b839')
    }
  }
  for(const x of [-.196,.196])for(const z of [8.3,14.1]){
    lines.flat(x,.062,z,.31,.32,'#857963')
    lines.flat(x,.068,z,.26,.27,'#aca698')
    for(let i=-2;i<=2;i++)lines.flat(x+i*.042,.069,z,.014,.188,'#716959')
  }
  for(const p of greenIslands){
    if(p===sites.hill.p)continue
    lawn.floor(p,.004,'#defbc1',3.9)
    eachEdge(p,(a,b)=>lines.stripe(a,b,.145,.013,'#c4bdaf'),true)
  }
  for(const {x,z,w} of bridgeSpans){
    if(Math.abs(x)<1)continue
    paving.flat(x,.022,z,w,10,'#dedada',0,2.6)
  }
  streetMarkings(lines,world)
  avenueGround(batch,s)
  northGround(batch,s)
  const athleticBase=batch.get(s.trackBase)
  athleticsGround(batch,s);courts(track,athleticBase,batch.get(s.trackPaint),lines)
  const pools=batch.get(s.water)
  for(const p of water){
    if(p!==sites.westPond.p)continue
    pools.floor(p,.086,'#53898b')
    eachEdge(p,(a,b)=>lines.stripe(a,b,.47,.092,bone),true)
  }
  for(const [a,b] of openWater){
    pools.stripe(a,b,8.6,.018,'#46898d',6,.09)
    for(const side of [-1,1])edge.stripe(...bank(a,b,side*4.53),.8,.014,bone)
  }
  batch.split(root,248,false,11200)
  // The draped street is layered. Render the narrow markings and the upper
  // road surface first, then pavement, verges and grass only where visible.
  const layers:T.Material[]=[s.lines,s.court,s.trackPaint,s.track,s.trackBase,s.asphalt,s.paving,s.gravel,s.water,s.lawn]
  root.traverse(o=>{
    if(o instanceof T.Mesh){
      o.renderOrder=30+layers.indexOf(o.material)
      o.userData.surveyed=true
      // A tiny clipped triangle may still join two large pieces of asphalt.
      // Cull whole sectors, never individual seam triangles.
      o.userData.pavement=true
    }
  })
  fieldProps(root,s)
  const hill=mountain(s),slopes=landscape(s)
  hill.root.userData.surveyed=true
  const garden=hollowPark(s)
  root.add(slopes.root,hill.root,westStairs(s),garden.root)
  const stunts=new T.Group();rampProps(stunts,s);stunts.visible=false
  root.add(stunts)
  return {root,stunts,update(x:number,z:number){
    garden.update(x,z)
    hill.near.visible=x> -101&&x<323&&z< -538
    slopes.grout.visible=x> -133&&x<355&&z< -456
  }}
}
