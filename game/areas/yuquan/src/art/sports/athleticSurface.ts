import * as T from 'three'
import {Geo,flatMat,tileTexture,canvasMap,type Batch} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {PI,TAU,cos,sin,abs,rng} from '../../math'
import {storeOutline,throwCircle} from '../../world/sports/fieldBoundary'
import {turf,curb,halfStraight as a,rim,laneWidth as width,lanes,laneRadius,
  fieldPoint as pt,fieldAt,stadium,sprint,rotation,pitch,lapLength} from '../../world/sports/athletics'

const stripe='#f9eee3',worn='#edd5c7'
// The ground pictures show a fine, almost matte rubber surface. Generate
// speckle at two scales, avoiding the cloudy patches of wall plaster.
function grains(s:Surfaces){
  const r=rng(463824),size=384
  const map=tileTexture(canvasMap(size,size,c=>{
    const raw=c.createImageData(size,size)
    for(let k=0;k<raw.data.length;k+=4){
      const level=216+r()*43-r()**4*34-r()**19*57
      raw.data[k]=level;raw.data[k+1]=level;raw.data[k+2]=level;raw.data[k+3]=255
    }
    c.putImageData(raw,0,0)
    for(let j=0;j<5721;j++){
      c.fillStyle=j%3?'#fff5ec61':'#41252b53'
      c.fillRect(size*r(),size*r(),.7+2.1*r(),.45+1.78*r())
    }
  }),6)
  return flatMat({map,aoMap:s.ao,color:new T.Color(1.361,1.393,1.438),
    polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-7})
}

function rubber(g:Geo){
  // West: a continuous extended straight, including runoff and a 110 m
  // hurdles start. East: the outside edge follows the two bends.
  const r=rim+.668
  const xs=new Set<number>([-a,a,-turf.u,turf.u,sprint.runOut,sprint.back])
  for(const sign of [-1,1])for(let j=1;j<=54;j++)xs.add(sign*(a+sin(j*PI/108)*r))
  const points=[...xs].sort((a,b)=>a-b)
  for(let i=1;i<points.length;i++){
    const lo=points[i-1],hi=points[i],u=(lo+hi)/2
    const span=(x:number)=>Math.sqrt(Math.max(0,r*r-Math.max(0,abs(x)-a)**2))
    const straight=u>sprint.runOut&&u<sprint.back
    const col='#bf624f',y=.047
    const strip=(l:number,t:number,q:number,k:number)=>
      g.floor([pt(lo,l),pt(hi,t),pt(hi,k),pt(lo,q)],y,col,2.96)
    const l=straight?-r:-span(lo),t=straight?-r:-span(hi)
    if(abs(u)<turf.u){
      strip(l,t,-turf.v,-turf.v);strip(turf.v,turf.v,span(lo),span(hi))
    }else strip(l,t,span(lo),span(hi))
  }
}
function naturalGrass(b:Batch,grass:T.MeshLambertMaterial){
  // The two goal mouths are more worn than the edge of the natural turf.
  // Project the pigment across the terrain triangles so a scuff does not
  // repeat with the grain texture or terminate on the draping grid.
  grass.onBeforeCompile=shader=>{
    shader.uniforms.fieldBasis={value:new T.Vector4(stadium.x,stadium.z,cos(rotation),sin(rotation))}
    shader.vertexShader='uniform vec4 fieldBasis; varying vec2 onPitch;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 deltaField=position.xz-fieldBasis.xy;
      onPitch=vec2(dot(deltaField,fieldBasis.zw),dot(deltaField,vec2(-fieldBasis.w,fieldBasis.z)));
    `)
    shader.fragmentShader='varying vec2 onPitch;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 pos=onPitch;
      float grassFuzz=sin(pos.x*2.83+pos.y*.71)*.21+sin(pos.y*1.51+pos.x*.27)*.47;
      vec2 patchOffset=vec2(abs(pos.x)-51.23,pos.y)+grassFuzz;
      float wear=exp(-dot(patchOffset*vec2(.111,.056),patchOffset));
      float mottling=sin(.168*pos.x+.05*pos.y)+.82*cos(.301*pos.y-.22*pos.x)+.64*grassFuzz;
      float center=exp(-dot(pos,pos)*.0153);
      diffuseColor.rgb*=vec3(1.+wear*.395+center*.104,1.-.326*wear-.095*center,1.+.43*wear);
      diffuseColor.rgb*=.976+.049*mottling;
    `)
  }
  b.get(grass).flat(stadium.x,.048,stadium.z,2*turf.u,2*turf.v,'#bff3ad',-rotation,4.643)
}

function course(lines:Geo){
  const paint=(l:number,t:number,r:number,s:number,w=.057,c=stripe)=>
    lines.stripe(pt(l,t),pt(r,s),w,.071,c,1,.005)
  const dash=(x:number,v:number,dist:number,span:number,c=stripe)=>paint(x,v,x+dist,v+span,.054,c)
  // The western side has only one common finish. The straight continues
  // beyond the bend, and the line through the tangency is unbroken.
  for(let k=0;k<=lanes;k++){
    const radius=curb+k*width
    paint(-a,radius,a,radius)
    paint(sprint.runOut,-radius,sprint.back,-radius)
    for(const sign of [-1,1]){
      let x=a,d=-radius
      for(let j=1;j<=88;j++){
        const phi=j*PI/88,p=a+radius*sin(phi),q=-radius*cos(phi)
        paint(sign*x,sign*d,sign*p,sign*q,.052)
        x=p;d=q
      }
    }
  }
  for(const x of [sprint.finish,sprint.start,sprint.start110,-a+50,-a+60,a])
    paint(x,-curb,x,-rim,.073)
  paint(-a,curb,-a,rim,.059)
  paint(a,curb,a,rim,.059)
  for(let j=0;j<lanes;j++){
    const v=curb+(j+.5)*width
    for(let i=0;i<3;i++)paint(-a+2.011+1.263*i,-v-.417,-a+2.011+1.263*i,-v+.417,.075)
    for(let k=0;k<10;k++){
      const x=sprint.start110-13.72-k*9.14
      dash(x,-v+.52,0,-.244,'#f7c741')
      if(k<8)dash(x+.43,-v-.55,0,.212,'#abe3ea')
    }
    for(const sign of [-1,1]){
      // Stagger by the extra running distance of one or both bends.
      const r=laneRadius(j+1),angle=(lapLength(r)-lapLength(laneRadius(1)))/r*(sign>0?.5:1)
      if(j>0){
        const p=sin(angle),q=cos(angle),l=curb+j*width,h=l+width
        paint(sign*(a+l*p),sign*l*q,sign*(a+h*p),sign*h*q)
      }
      for(const lead of [7.94,27.98]){
        const x=sign*(a-lead),y=sign*v
        paint(x-.186,y-.23,x+.183,y,.062,worn)
        paint(x+.183,y,x-.186,y+.23,.062,worn)
      }
      // Ticks marking short distance starts on the long eastern straight.
      for(let k=0;k<4;k++)dash(sign*(a-2.03-k*4),sign*v-.089,.244,.167,'#f8ce74')
    }
  }
}
function pitchLines(g:Geo){
  const {half:h,wide:w}=pitch,chalk='#e7e4d6'
  const paint=(a:number,b:number,c:number,d:number,k=.098)=>
    g.stripe(pt(a,b),pt(c,d),k,.073,chalk,1,.008)
  const arc=(x:number,v:number,r:number,start:number,span:number,n:number)=>{
    for(let i=0;i<n;i++){
      const a=start+span*i/n,b=start+span*(i+1)/n
      paint(x+r*cos(a),v+r*sin(a),x+r*cos(b),v+r*sin(b))
    }
  }
  paint(0,-w,0,w)
  arc(0,0,9.15,0,TAU,64)
  for(const s of [-1,1]){
    paint(s*h,-w,s*h,w);paint(-h,s*w,h,s*w)
    for(const [deep,wide] of [[16.5,20.16],[5.5,9.16]]){
      const front=s*(h-deep)
      paint(front,-wide,front,wide)
      for(const j of [-1,1])paint(s*h,j*wide,front,j*wide)
    }
    const theta=Math.acos(5.5/9.15)
    arc(s*(h-11),0,9.15,(s>0?PI:0)-theta,theta*2,24)
    for(const j of [-1,1])arc(s*h,j*w,1,Math.atan2(-j,-s)-PI/4,PI/2,8)
  }
  for(const x of [0,h-11,-h+11]){
    const p=fieldAt(x,0);g.disk(p.x,.074,p.z,.127,chalk,16)
  }
}
function aprons(b:Batch,s:Surfaces){
  const floor=b.get(s.floor),g=b.get(s.lines)
  floor.floor(storeOutline(-8.439,11.938,-5.221,4.451),.033,'#aca99a')
  const paint=(u:number,v:number,t:number,d:number,w=.048,c=worn)=>
    g.stripe(pt(u,v),pt(t,d),w,.067,c)
  // Take-off runway, sand pit and two throwing circles on the red aprons.
  const fill=(u:number,v:number,w:number,d:number,c:string,h=.057)=>{
    const {x,z}=fieldAt(u,v)
    floor.flat(x,h,z,w,d,c,-rotation)
  }
  const pit=74.136
  for(const u of [pit-1.819,pit+1.819])paint(u,-13.042,u,5.339)
  fill(pit,-8.806,3.826,4.049,'#ad8673')
  fill(pit,-8.806,3.763,3.931,'#d2b099',.063)
  for(const v of [-3.818,-1.166])paint(54.475,v,pit-1.82,v,.043,'#d9aba1')
  for(const [u,v] of [throwCircle,[-61.6,-25.224]]){
    const {x,z}=fieldAt(u,v)
    floor.disk(x,.059,z,1.251,'#f4ece3',32)
    floor.disk(x,.066,z,1.166,'#c3b9ac',32)
    paint(u,v-1.881,u,v-1.212);paint(u,v+1.211,u,v+1.881)
  }
  for(const d of [-.609,.609]){
    paint(-71.22,12.271+d,-54.507,12.271+d)
    paint(-71.22,14.706+d,-54.507,14.706+d)
  }
  // Thin drain slots beside the home straight and just inside the kerb.
  for(let u=sprint.runOut;u<sprint.back;u+=.246)paint(u,-47.127,u,-46.997,.025,'#514e42')
  for(const sign of [-1,1]){
    for(let i=0;i<144;i++){
      const t=PI*i/144,r=curb-.208
      paint(sign*(a+r*sin(t)),sign*r*cos(t),sign*(a+r*sin(t+.005)),sign*r*cos(t+.005),.019,'#693933')
    }
  }
}
export function athleticsGround(b:Batch,s:Surfaces){
  const grass=flatMat({map:s.maps.grass,aoMap:s.ao,color:new T.Color(1.112,1.162,1.324),
    polygonOffset:true,polygonOffsetUnits:-7})
  const path=b.get(s.floor),p=fieldAt(-1.151,-50.871)
  path.flat(p.x,.043,p.z,168.16,8.047,'#9b9e86',-rotation,4.904)
  rubber(b.get(grains(s)));naturalGrass(b,grass)
  const white=b.get(s.lines)
  course(white);pitchLines(white);aprons(b,s)
}
