import * as T from 'three'
import {Geo,canvasMap,flatMat,basicMat,type P3} from '../core/mesh'
import {PI,rng,sin,cos,sample} from '../../math'

// The central hall and reading wing are shaded by the storeys above.
// Project their own window frames onto tables, walls and floors. A single
// daylight vector also works on devices with shadow maps turned off.
const sun={value:new T.Vector3()}
let clear=1
export function windowWeather(cover:number){clear=1-cover}
const roomLight=`
vec3 n = vRoomNormal;
float u=vRoom.x, d=-vRoom.z, y=vRoom.y;
bool lobby = d<13.29 && y<5.2;
float storey = y<4.22 ? 1.5945 : 4.24+floor((y-4.215)/3.13)*3.13;
float h=y-(lobby && d<4.1 ? .7545 : storey);
float edge=min(abs(h),abs(2.924-h));
float ao = mix(.73,1.,smoothstep(.0,.47,edge)*(1.-abs(n.y))+abs(n.y));
float direct = max(0.,dot(n,normalize(vec3(-windowSun.x,windowSun.y,1.))));
vec3 bulb = vec3(.53,.467,.387)+n.y*vec3(.06,.061,.058)+n.z*.041;
float lamp = smoothstep(.0,.87,cos((u+.009)*1.489)*.52+cos((d-15.112)*1.324)*.48);
vec3 interior = outgoingLight*.352 + diffuseColor.rgb * (bulb + lamp*.114);
if(lobby || (y>=10.47 && d>=13.25 && d<26.99 && u< -12.63)){
  float reach = lobby ? max(d,.0) : d-13.31;
  float frameU=u-reach*windowSun.x;
  float frameH=y-(lobby?.7545:storey)+reach*windowSun.y;
  float edgeU=lobby ? 16.65-abs(frameU) : 5.15-abs(frameU+26.867);
  float edgeH=lobby ? 1.61-abs(frameH-1.62) : .652-abs(frameH-1.45);
  float bars=lobby ? (abs(fract(frameU/3.)-.5)-.482)*-3. : (.5-abs(fract((frameU+32.056)/1.735)-.5))*1.735-.042;
  float pane = min(min(edgeU,edgeH),bars);
  if(!lobby)pane=min(pane,abs(frameH-1.876)-.041);
  float blur=.012+max(.0,reach)*.011;
  float glow=1.-smoothstep(.01,10.8,reach);
  float ray=smoothstep(-blur,blur,pane)*direct;
  interior += diffuseColor.rgb * windowSun.z * (ray*vec3(1.26,.873,.438)+glow*vec3(.38,.29,.206)*(.63+n.z*.38));
}
outgoingLight=interior*ao;
#include <opaque_fragment>`
function bounce(map?:T.Texture){
  const m=flatMat({map:map||null})
  m.onBeforeCompile=shader=>{
    const varying='varying vec3 vRoom;varying vec3 vRoomNormal;\n'
    shader.uniforms.windowSun=sun
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvRoom=position;vRoomNormal=normal;')
    shader.fragmentShader=varying+'uniform vec3 windowSun;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',roomLight)
  }
  return m
}
function stock(){
  const r=rng(51619)
  const spines=canvasMap(2048,1024,c=>{
    const colors=['#356061','#802f34','#596363','#45333e','#be8359','#5c6991','#313949','#c5cecc','#ccc7ae','#e9ddbf','#c69557','#b4b1a3','#717052','#366684','#7b899c','#a55940','#45474c']
    c.fillStyle='#302d27';c.fillRect(0,0,2048,1024)
    for(let row=0;row<8;row++){
      let x=2,shade='',copies=0,j=0
      const base=128*row+126
      while(x<2040){
        const w=6+Math.floor(r()*14)
        if(r()<.044&&x<1937)x+=6+r()*35
        if(copies--<1){shade=sample(r,colors);j=r();copies=r()<.149?3+Math.floor(r()*8):0}
        const h=73+Math.round(j*47+r()*4)
        c.fillStyle=shade;c.fillRect(x,base-h,w,h)
        c.fillStyle='#ffffff33';c.fillRect(x+1,base-h+1,2,h-1)
        c.fillStyle='#030f1f55';c.fillRect(x+w-2,base-h,2,h)
        c.fillStyle=r()>.5?'#fff5d6':'#f0efe9'
        c.fillRect(x,base-26,w-1,16)
        c.fillStyle='#312d26'
        for(let k=0;k<4;k++)c.fillRect(x+2,base-24+k*3,(w-3)*(.44+.5*r()),1.55)
        c.fillStyle=j>.45?'#fff7dfdd':'#242735bb'
        for(let k=0;k<2+r()*5;k++)c.fillRect(x+w*.31,base-h+12+k*5,w*.39,3.42)
        if(r()>.78)c.fillRect(x,base-h+4,w,2.48)
        x+=w+1
      }
      const grad=c.createLinearGradient(0,base-128,0,base)
      grad.addColorStop(0,'#170f13c4');grad.addColorStop(.31,'#220d0f11');grad.addColorStop(.921,'#2b120700');grad.addColorStop(1,'#241b196c')
      c.fillStyle=grad;c.fillRect(0,base-128,2048,128)
    }
  })
  const tile=canvasMap(512,512,c=>{
    c.fillStyle='#f8f3e9';c.fillRect(0,0,512,512)
    for(let j=0;j<23900;j++){
      c.fillStyle=sample(r,['#59311a12','#c3926431','#283e4f1e','#ffffffab'])
      c.fillRect(r()*512,r()*512,.432+r()*2.375,1+r()*3)
    }
    for(let i=0;i<512;i+=128){
      c.fillStyle='#ad9f8e';c.fillRect(0,i,512,1.5);c.fillRect(i,0,1.5,512)
      c.fillStyle='#ffffff';c.fillRect(0,i+2,512,1);c.fillRect(i+2,0,1,512)
    }
  })
  const oak=canvasMap(512,512,c=>{
    for(let i=0;i<16;i++){
      const y=i*32
      c.fillStyle=sample(r,['#efcf9c','#f1d3a3','#efca90','#ebc48f','#f4dca9']);c.fillRect(0,y,512,32)
      for(let j=0;j<66;j++){
        c.fillStyle=r()>.5?'#7e482017':'#fff7c335';c.fillRect(r()*512,y+r()*32,r()*206,.7+r())
      }
      c.fillStyle='#8c664984';c.fillRect(0,y,512,1.45);c.fillRect(r()*512,y,1.6,32)
    }
  })
  for(const map of [oak,tile])map.wrapT=map.wrapS=T.RepeatWrapping
  const glass=flatMat({transparent:true,opacity:.218,side:T.DoubleSide,depthWrite:false})
  const shade=canvasMap(128,128,c=>{
    const bloom=c.createRadialGradient(64,64,0,64,64,64)
    bloom.addColorStop(0,'#ffffff');bloom.addColorStop(.51,'#ffffffc4');bloom.addColorStop(.86,'#ffffff13');bloom.addColorStop(1,'#ffffff00')
    c.fillStyle=bloom;c.fillRect(0,0,128,128)
  })
  return {solid:bounce(),glow:basicMat({side:T.DoubleSide}),glass,oak:bounce(oak),tiles:bounce(tile),books:bounce(spines),
    shade:basicMat({map:shade,opacity:.61,transparent:true,depthWrite:false,side:T.DoubleSide}),
    reflection:basicMat({map:shade,transparent:true,depthWrite:false,opacity:.3,side:T.DoubleSide,blending:T.AdditiveBlending})}
}
let palette:ReturnType<typeof stock>
export function bookSpines(){return (palette??=stock()).books.map!}
export const ink='#19384a',brass='#ae9059',timber='#ac693a',teak='#743e23',pale='#faefe0',jade='#136472',ash='#453d3b'
export const loc=(u:number,y:number,d:number):P3=>[u,y,-d]

// Atlas packing keeps the labels on counters, shelf ends and wall signs
// together in one draw call per floor.
type Placard={str:string,color:string,bg:string,aspect:number}
class Signs{
  private data:Placard[]=[]
  private geometry=new Geo()
  private root=new T.Group()
  private flush(){
    const colors=this.data
    if(!colors.length)return
    const tex=canvasMap(1024,1024,c=>{
      for(const [i,{str,bg,color,aspect}] of colors.entries()){
        const x=i%3*340,y=Math.floor(i/3)*84
        c.fillStyle=bg;c.fillRect(x,y,340,84)
        c.strokeStyle=color;c.lineWidth=2;c.strokeRect(x+4,y+4,332,76)
        c.fillStyle=color;c.textBaseline='middle';c.textAlign='center'
        c.save();c.translate(x+170,y+44)
        const stretch=Math.max(.51,340/(84*aspect))
        c.scale(stretch,1)
        c.font='bold 52px "Microsoft YaHei",sans-serif';c.fillText(str,0,0,312/stretch)
        c.restore()
      }
    })
    this.root.add(this.geometry.mesh(basicMat({map:tex}),false,false))
    this.data=[];this.geometry=new Geo()
  }
  panel(u:number,y:number,d:number,w:number,h:number,str:string,color:string,bg:string,angle:number){
    if(this.data.length===36)this.flush()
    const i=this.data.length
    this.data.push({str,color,bg,aspect:w/h})
    const a=i%3*340,b=Math.floor(i/3)*84
    const x=cos(angle)*w/2,z=sin(angle)*w/2
    this.geometry.quad(loc(u-x,y-h/2,d-z),loc(u+x,y-h/2,d+z),loc(u+x,y+h/2,d+z),loc(u-x,y+h/2,d-z),'#ffffff',
      [(a+1)/1024,1-(b+83)/1024,(a+339)/1024,1-(b+1)/1024])
  }
  finish(){this.flush();return this.root}
}
export class RoomKit{
  group=new T.Group()
  signs=new Signs()
  solid=new Geo()
  glow=new Geo()
  glass=new Geo()
  tiles=new Geo()
  oak=new Geo()
  shade=new Geo()
  books=new Geo()
  reflection=new Geo()
  box(u:number,y:number,d:number,w:number,h:number,l:number,tint:string,yaw=0){this.solid.box(u,y,-d,w,h,l,tint,yaw)}
  pole(u:number,y:number,d:number,r:number,h:number,tint:string,top=r,n=9){this.solid.pole(u,y,-d,r,top,h,tint,n)}
  bar(a:P3,b:P3,r:number,tint:string){this.solid.rod(a,b,r,r,tint,7)}
  light(u:number,y:number,d:number,w:number,h:number,l:number,tint='#fff9df'){this.glow.box(u,y,-d,w,h,l,tint)}
  print(u:number,y:number,d:number,w:number,h:number,str:string,color=pale,bg=jade,angle=0){this.signs.panel(u,y,d,w,h,str,color,bg,angle)}
  glowPatch(u:number,h:number,d:number,w:number,l:number,tint='#ffcc7c',shadow=false){
    const a=u-w*.5,b=u+w*.5,c=d-l*.5,e=d+l*.5
    const g=shadow?this.shade:this.reflection
    g.quad(loc(a,h,c),loc(b,h,c),loc(b,h,e),loc(a,h,e),tint)
  }
  contact(u:number,h:number,d:number,w:number,l:number){
    this.glowPatch(u,h+.016,d,w*1.65+.32,l*1.63+.36,'#461f10',true)
  }
  finish(light?:(material:T.MeshLambertMaterial)=>T.MeshLambertMaterial){
    palette??=stock()
    for(const key of ['solid','glow','glass','oak','tiles','books','shade','reflection'] as const){
      const g=this[key]
      if(!g.idx.length)continue
      const lit=key==='solid'||key==='tiles'||key==='oak'||key==='books'
      const mesh=g.mesh(lit&&light?light(palette[key] as T.MeshLambertMaterial):palette[key],false,lit)
      mesh.name=(light?'教学楼 / ':'图书馆 / ')+key
      this.group.add(mesh)
    }
    this.group.add(this.signs.finish())
    return this.group
  }
}
export function daylight(factor:number,hour:number){
  const azimuth=(hour-6)*PI/12
  const beam=Math.max(0,Math.min(1,1.9*cos(azimuth)))*factor*clear
  sun.value.set(.47+.394*sin(azimuth),.197+.463*Math.max(0,sin(azimuth)),beam)
  if(palette)palette.reflection.opacity=.048+.064*factor
}
export function flower(k:RoomKit,u:number,y:number,d:number,height:number){
  const r=rng(Math.round((u*8+d+55)*65))
  k.pole(u,y,d,.172,.412,'#dfbf8c',.249,13)
  k.pole(u,y+.413,d,.249,.022,'#76573f')
  k.pole(u,y+.424,d,.225,height*.51,'#2e573e',.057,11)
  for(let j=0;j<11;j++){
    const a=j*2.38,b=.241+r()*.161,h=.26+r()*.56
    const tip=loc(u+sin(a)*b,y+.418+height*.683*h,d+cos(a)*b)
    const c=loc(u,y+.369,d),e=loc(u+.17*sin(a)-.089*cos(a),tip[1]+.07,d+.17*cos(a)+.089*sin(a))
    const ink=sample(r,['#51774c','#33603c','#3c7744','#748838'])
    k.solid.tri(c,e,tip,ink);k.solid.tri(c,tip,e,ink)
  }
}
export function clockFace(k:RoomKit,u:number,y:number,d:number){
  const geo=new Geo()
  geo.pole(0,0,0,.302,.306,.073,ash,30)
  geo.pole(0,.071,0,.28,.28,.008,'#fff9ec',30)
  for(let j=0;j<12;j++)geo.box(.255*sin(j*PI/6),.08,-.255*cos(j*PI/6),.011,.012,.041,ash,-j*PI/6)
  const face=geo.mesh(basicMat(),false,false)
  face.position.set(u,y,-d);face.rotation.x=PI/2
  k.group.add(face)
  const hands=[new T.Group(),new T.Group()]
  for(const [i,target] of hands.entries()){
    const v=new Geo()
    v.box(0,i?.112:.075,.089+i*.012,i?.021:.031,i?.238:.189,.014,i?'#a9432b':ink)
    target.add(v.mesh(basicMat(),false,false));target.position.set(u,y,-d)
    k.group.add(target)
  }
  return (hour:number)=>{hands[0].rotation.z=-hour*PI/6;hands[1].rotation.z=-hour*PI*2}
}
