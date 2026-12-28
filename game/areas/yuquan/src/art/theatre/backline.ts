import * as T from 'three'
import {Geo,flatMat,tint,type P3} from '../core/mesh'
import {TAU,cos,sin} from '../../math'

const silver='#c8cdd6',gold='#e7b452',black='#171527',white='#fff1db',maple='#c99257'
function paint(){
  return flatMat({emissive:0x080710,side:T.DoubleSide})
}
// Cut the two complementary body silhouettes from a handful of cubic
// contours. A rolled cream binding runs around the front and back edges.
function body(g:Geo,bass:boolean){
  const path=new T.Shape()
  path.moveTo(.231,.163)
  path.bezierCurveTo(.181,.245,.047,.11,-.057,.167)
  path.bezierCurveTo(-.317,.271,-.329,-.278,-.047,-.155)
  path.bezierCurveTo(.024,-.119,.049,-.111,.112,-.152)
  path.bezierCurveTo(.22,-.198,.249,-.109,.169,-.117)
  path.bezierCurveTo(.099,-.12,.096,-.014,.166,-.011)
  path.lineTo(.173,.055)
  path.bezierCurveTo(.125,.077,.146,.136,.204,.137)
  path.bezierCurveTo(.242,.138,.249,.158,.231,.163)
  const pattern=path.getPoints(13)
  const color=bass?'#0e918e':'#e64631'
  const points=(k:number,z:number):P3[]=>pattern.map(p=>[p.x*k,p.y*k,z])
  const face=points(.954,.04),rim=points(.991,.036),side=points(1,-.022)
  for(let i=1;i<side.length;i++){
    g.quad(side[i-1],side[i],rim[i],rim[i-1],tint(color,.51))
    g.quad(rim[i-1],rim[i],face[i],face[i-1],bass?'#c0a565':'#ffe7be')
  }
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(pattern,[])){
    g.tri(face[a],face[b],face[c],color)
    g.tri(side[c],side[b],side[a],tint(color,.672))
  }
}
export function guitar(bass:boolean){
  const g=new Geo(),n=bass?4:6,length=bass?.754:.674
  body(g,bass)
  g.box(.033,.015,.042,.206,.162,.009,white)
  g.rod([-.071,-.077,.044],[-.071,-.077,.053],.064,.064,white,18)
  g.rod([.098,-.044,.044],[.098,-.044,.052],.041,.041,white,12)
  g.box(length/2+.074,.029,.012,length-.106,.072,.055,maple)
  g.box(length/2+.082,.029,.044,length-.114,.069,.012,'#543327')
  const top=length+.056
  g.box(top,.04,.023,.143,.071,.041,maple,.01)
  for(let j=0;j<21;j++){
    const x=length-(1-Math.pow(.945,j+1))*(length+.087)
    g.box(x,.029,.053,.0036,.066,.006,'#d7c0aa')
    if(j===2||j===4||j===6||j===8||j===11||j===14)
      g.rod([x+.011,.029,.051],[x+.011,.029,.056],.005,.005,white,6)
  }
  for(const x of [-.065,.022,.102]){
    g.box(x,.029,.057,.029,.088,.013,black)
    for(let i=0;i<n;i++)g.box(x,.008+i*.047/(n-1),.065,.007,.004,.003,silver)
  }
  g.box(-.122,.028,.046,.046,.098,.017,silver)
  for(let j=0;j<n;j++){
    const y=.008+.047*j/(n-1)
    g.rod([-.128,y,.069],[length+.009,y,.066],.00107,.0008,silver,4)
    const k=top-.055+.104*j/(n-1)
    g.rod([k,.048,.028],[k,.096,.028],.004,.004,silver,5)
    g.box(k,.098,.028,.011,.016,.018,silver)
    g.rod([k,.055,.034],[k,.055,.062],.005,.006,black,6)
  }
  for(let j=0;j<3;j++)g.rod([-.089+j*.039,-.078,.041],[-.089+j*.039,-.078,.066],.012,.012,white,8)
  const mesh=g.mesh(paint(),false,false)
  mesh.name=bass?'四弦贝斯':'六弦电吉他'
  return mesh
}

function stand(g:Geo,x:number,z:number,h:number){
  g.pole(x,.015,z,.013,.009,h,silver)
  g.pole(x,h*.48,z,.018,.018,.066,black)
  for(let i=0;i<3;i++){
    const a=i*TAU/3
    g.rod([x,.196,z],[x+sin(a)*.212,.019,z+cos(a)*.212],.01,.007,silver,5)
  }
}
export function drums(){
  const g=new Geo(),root=new T.Group()
  const rim='#9c3150',painted='#732c3e'
  // Kick, beater, tension rods and the rim of the resonant head.
  const tube=(r:number,z:number,l:number,color:string)=>g.rod([0,.314,z],[0,.314,z+l],r,r,color,28)
  tube(.301,.381,.446,painted)
  tube(.307,.386,.029,silver);tube(.307,.799,.031,silver)
  tube(.287,.827,.012,'#171628')
  tube(.088,.838,.009,'#eee4c7');tube(.076,.846,.005,'#311b35')
  for(let j=0;j<10;j++){
    const x=.298*cos(j*TAU/10),y=.314+.298*sin(j*TAU/10)
    g.rod([x,y,.411],[x,y,.808],.007,.007,silver,5)
  }
  for(const [x,z,r,h,l] of [[-.178,.477,.156,.862,.201],[.195,.536,.177,.858,.235],[.486,.319,.217,.664,.349],[-.333,.263,.178,.694,.143]]){
    stand(g,x,z,h-l)
    g.pole(x,h-l,z,r,r,l,rim,16)
    for(const y of [h-l,h-.022])g.pole(x,y,z,r+.014,r+.014,.028,silver,20)
    g.pole(x,h+.004,z,r-.009,r-.009,.008,white,20)
    for(let i=0;i<7;i++)g.pole(x+r*cos(i*TAU/7),h-l,z+r*sin(i*TAU/7),.009,.009,l,silver,5)
  }
  const plates:T.Mesh[]=[]
  for(const [x,z,h,r] of [[-.64,.428,1.22,.234],[.63,.539,1.16,.246],[-.533,.064,.946,.169]]){
    stand(g,x,z,h+.076)
    const c=new Geo()
    c.pole(0,0,0,r,r*.42,.025,gold,26);c.pole(0,.025,0,r*.42,.016,.031,'#f2c468',18)
    c.pole(0,.053,0,.023,.024,.024,'#5f544a')
    if(h<1)c.pole(0,-.031,0,r,.083,.028,gold,18)
    const p=c.mesh(paint(),false,false)
    p.position.set(x,h,z);plates.push(p);root.add(p)
  }
  stand(g,0,0,.422);g.pole(0,.423,0,.189,.198,.08,black,14)
  root.add(g.mesh(paint(),false,false))
  return {root,plates}
}

export function amps(){
  const g=new Geo()
  for(const side of [-1,1]){
    const x=side*5.451,z=-59.22
    for(const [y,w,h] of [[.48,1.04,.954],[1.107,.924,.272]]){
      g.box(x,y,z,w,h,.524,black)
      g.box(x,y,z+.262,w-.074,h-.071,.03,'#534855')
      g.box(x,y+h/2-.051,z+.28,w-.1,.044,.023,gold)
      for(let i=0;i<7;i++)g.box(x-.334+i*.106,y+h/2-.069,z+.302,.017,.027,.031,'#e7e6dc')
    }
    for(let i=0;i<14;i++)g.box(x,.099+.056*i,z+.287,.911,.012,.01,black)
    for(const u of [-.229,.229])for(const y of [.258,.663])
      g.rod([x+u,y,z+.281],[x+u,y,z+.283],.166,.165,'#2b2a35',14)
    for(const u of [1.76,4.7]){
      const d=54.24+.01442*u*u+.192,k=side*u
      g.box(k,.134,-d,.654,.264,.363,'#251f2d',side*.19)
      g.box(k,.21,-d-.122,.628,.133,.283,'#201c21',side*.19)
      g.box(k,.126,-d+.185,.572,.14,.009,'#38333d',side*.19)
    }
  }
  return g.mesh(paint(),false,false)
}
