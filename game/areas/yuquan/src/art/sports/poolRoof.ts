import {canopy,ribs,arch,trainingPool,longPool,poolRooms,steps,stairAt,stairHeight} from '../../world/sports/swimming'
import {Front,fronts} from '../core/front'
import {type Batch,type Geo,flatMat,type P3} from '../core/mesh'
import {DoubleSide} from 'three'

const iron='#dbdedb',shade='#acaeab',cloth='#f6f2e4',slate='#585653'

// Tensioned fabric is high at the ties, with curved hems between them.
// Build both chords and the zig-zag web. Open sides preserve the axial view.
export function poolRoof(b:Batch,g:Geo,m:Geo){
  const {start,spacing,span,bays,peak,chord}=canopy
  const t=trainingPool,f=new Front(t.a,t.b),fabric=b.get(flatMat({side:DoubleSide}))
  const high=(v:number)=>arch(v)+chord
  const tie=(a:P3,b:P3,r=.045,c=iron)=>f.line(m,a,b,r,c,6)
  for(const u of ribs){
    for(const v of [-span,span]){
      const [x,z]=t.pt(u,v)
      m.pole(x,.144,z,.169,.14,arch(v),iron,10)
      f.box(m,u,.332,v,.497,.337,.496,shade)
      f.box(m,u,arch(v)-.056,v,.477,.224,.467,iron)
    }
    for(let j=0;j<16;j++){
      const a=span*(j/8-1),c=span*((j+1)/8-1),d=(a+c)/2
      tie([u,arch(a),a],[u,arch(c),c],.083)
      tie([u,arch(d),d],[u,high(a),a],.047)
      tie([u,arch(d),d],[u,high(c),c],.047)
      for(const dir of [-1,1]){
        const q=u+dir*.187
        tie([q,high(a),a],[q,high(c),c],.054)
        if(j%2===0)tie([q,high(a),a],[u,arch(a),a],.042,shade)
      }
      if(j%4===0)tie([u,high(a),a],[u,high(a)+peak,a],.049)
    }
    tie([u,high(span),span],[u,high(span)+peak,span],.049)
  }
  // A single height field with shared boundary positions avoids leaks
  // between panels even when looking up from directly below the roof.
  const raised=(n:number)=>Math.pow(Math.abs(n%8-4)*.25,2.31)
  function at(i:number,j:number):P3{
    const v=span*(j/16-1),u=start+spacing*i/8,ri=raised(i),rj=raised(j)
    const y=high(v)+.092+(peak-.092)*(.264*(ri+rj)+.472*ri*rj)
    const edge=(n:number)=>(n===0?-1:n===32?1:0)
    return f.at(u+edge(i)*(.055+.256*rj),y,v+edge(j)*(.071+.223*ri))
  }
  const rail=(p:P3,q:P3,r:number,c:string)=>m.rod(p,q,r,r,c,5,false)
  for(let i=0;i<=32;i++)for(let j=0;j<=32;j++){
    const p=at(i,j)
    if(i<32&&j<32)fabric.quad(p,at(i,j+1),at(i+1,j+1),at(i+1,j),cloth)
    if(j<32&&i%8===0)rail(p,at(i,j+1),i===0||i===32?.039:.022,iron)
    if(i<32&&j%8===0)rail(p,at(i+1,j),j===0||j===32?.038:.023,iron)
  }
  for(let i=0;i<bays;i++){
    const a=ribs[i],c=ribs[i+1]
    for(const v of [-span,0,span]){
      tie([a,arch(v),v],[c,arch(v),v],.072)
      if(v===0)continue
      for(const dir of [1,-1]){
        const u=dir>0?a:c
        tie([u,arch(v)-1.108,v],[u+dir*1.471,arch(v),v],.056)
      }
    }
    if(i===0||i===bays-1)for(const dir of [1,-1]){
      tie([a,high(0),0],[c,high(dir*span),dir*span],.026,shade)
    }
  }
  for(const {p,h,levels} of poolRooms){
    g.floor(p,h,'#99938c')
    for(const wall of fronts(p)){
      const mid=wall.len/2
      wall.face(g,mid,h/2,0,wall.len,h,levels===1?'#d8c9b6':'#c9af91')
      wall.box(g,mid,h-.133,.052,wall.len+.23,.227,.235,'#ddd2bf')
      wall.box(g,mid,.279,.045,wall.len+.087,.231,.112,'#918677')
      if(wall.len<7)continue
      for(let j=1;j<Math.floor(wall.len/.87);j++)
        wall.face(g,j*.87,h/2,.014,.016,h-.26,'#a59586')
      for(let y=.834;y<h-.25;y+=.71)wall.face(g,mid,y,.015,wall.len,.017,'#a59586')
      const n=levels===1?5:11
      for(let i=0;i<n;i++)for(let j=0;j<levels;j++){
        const u=(i+.5)*wall.len/n,y=1.338+j*2.817
        const door=i===n-2&&j===0
        wall.face(g,u,y,.034,door?1.368:1.307,door?2.365:.911,'#504f4b')
        wall.face(g,u,y,.049,1.139,door?2.216:.723,door?'#83938c':'#46575c')
        wall.face(g,u,y,.057,.043,door?2.238:.739,slate)
        if(!door)wall.box(g,u,y-.47,.065,1.379,.051,.133,'#cdbdad')
      }
    }
  }
  const {u,w,count,end}=steps,stair=new Front(longPool.a,longPool.b)
  const green='#367d6b',h=stairHeight(count)
  for(let i=0;i<count;i++){
    const a=stairAt(i),c=stairAt(i+1),y=stairHeight(i+1)
    stair.box(g,u,y/2,(a+c)/2,w,y,c-a+.002,'#aaa99e')
    stair.box(g,u,y-.027,a,w+.04,.054,.073,'#d9d6c9')
  }
  stair.box(g,u,h/2,end+.311,w,h,.623,'#b3aea0')
  for(const s of [-1,1]){
    const x=u+w*.5*s
    for(let i=0;i<=count;i+=3){
      const y=stairHeight(i)
      stair.line(m,[x,y,stairAt(i)],[x,y+.959,stairAt(i)],.038,green)
    }
    for(const y of [.54,.96])stair.line(m,[x,stairHeight(0)+y,stairAt(0)],[x,h+y,end],.045,green)
  }
}
