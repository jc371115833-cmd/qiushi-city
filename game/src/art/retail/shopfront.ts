import * as T from 'three'
import {doorStrips,type Visitor} from '../core/doorStrips'
import {packaging} from './packaging'
import {Batch,canvasMap,type P3,type Geo,flatMat,tileTexture} from '../core/mesh'
import {Front} from '../core/front'
import type {Surfaces} from '../core/surfaces'
import {rng,sample,cos,sin,TAU} from '../../math'
import {porcelain,glazing} from '../library/readingRoom'
import {store,post,market} from '../../world/streets/service'

export const kiosk=new Front(store.a,store.b),depot=new Front(post.a,post.b),grocer=new Front(market.a,market.b)
export const chalk='#f2f0e9',steel='#bfc3c1',soot='#35404a'
function planks(){
  const random=rng(711)
  const tex=canvasMap(256,512,c=>{
    c.fillStyle='#533c2a';c.fillRect(0,0,256,512)
    for(let i=0;i<16;i++){
      const x=i*16,r=Math.floor(random()*28)
      c.fillStyle=`rgb(${179+r},${136+r},${95+r})`;c.fillRect(x,0,12,512)
      c.fillStyle='#3e30284a';c.fillRect(x+9,0,2,512);c.fillStyle='#fffff334';c.fillRect(x,0,1,512)
      for(let j=0;j<42;j++){
        c.fillStyle=random()>.39?'#341a160f':'#fffff518'
        c.fillRect(x+1+random()*10,random()*509,.87,14+random()*65)
      }
    }
  })
  return flatMat({map:tileTexture(tex)})
}
function plasterFloor(){
  const tex=canvasMap(512,512,c=>{
    const r=rng(391)
    c.fillStyle='#998676';c.fillRect(0,0,512,512)
    for(let x=0;x<512;x+=64)for(let y=0;y<512;y+=64){
      let v=Math.floor(225+21*r())
      c.fillStyle=`rgb(${v+4},${v+2},${v})`;c.fillRect(x+1,y+1,62.6,62.6)
      c.fillStyle='#fffffa75';c.fillRect(x+1,y+1,61,1.55)
    }
  })
  return flatMat({map:tileTexture(tex)})
}
function ambientContact(){
  const map=canvasMap(128,128,c=>{
    // A soft rectangular penumbra at the bottom of furniture, also visible
    // on low settings when the dynamic shadow map is disabled.
    const t=c.createImageData(128,128)
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){
      const ax=Math.min(1,Math.min(x,127-x)/40),az=Math.min(1,Math.min(y,127-y)/28)
      t.data.set([255,255,255,Math.round(ax*ax*(3-2*ax)*az*az*(3-2*az)*167)],(x+y*128)*4)
    }
    c.putImageData(t,0,0)
  })
  return new T.MeshBasicMaterial({map,transparent:true,vertexColors:true,depthWrite:false})
}
// Flexible PVC has a dimmer middle and a bright double seam. The sky
// reflection follows the view, fading as the shop windows light up at night.
function stripMaterial(){
  const tile=canvasMap(128,256,c=>{
    const sheen=c.createLinearGradient(0,0,128,0)
    for(const [t,v] of [[0,'#354445'],[.037,'#d4d4bf'],[.061,'#657977'],[.142,'#435455'],
      [.6,'#50595a'],[.817,'#738685'],[.957,'#526462'],[1,'#d2d7cd']] as const)sheen.addColorStop(t,v)
    c.fillStyle=sheen;c.fillRect(0,0,128,256)
    for(let i=0;i<44;i++){
      c.fillStyle=i%2?'#3c49451a':'#e1e7ec12'
      c.fillRect(63+sin(i*5.43)*63,(i*31)%251,.8,62+i)
    }
  })
  return new T.MeshPhongMaterial({map:tile,transparent:true,depthWrite:false,opacity:.562,
    vertexColors:true,side:T.DoubleSide,shininess:49,specular:0x829393})
}
export class ShopKit{
  readonly strips=stripMaterial()
  readonly doors:ReturnType<typeof doorStrips>[]=[]
  private glassLight={value:1}
  readonly shadow=ambientContact()
  readonly root=new T.Group()
  readonly signRoot=new T.Group()
  readonly regions:{group:T.Group,x:number,z:number,limit:number}[]=[]
  readonly stucco:T.MeshLambertMaterial
  readonly ceramic=porcelain()
  readonly glazing=glazing()
  readonly pane=new T.MeshPhongMaterial({color:0xb1c7cb,transparent:true,shininess:84,
    depthWrite:false,opacity:.22,side:T.DoubleSide,vertexColors:true,specular:0xcedeeb})
  readonly floor=plasterFloor()
  readonly slats=planks()
  readonly merch=packaging()
  readonly inside=flatMat({emissive:0x141524})
  readonly random=rng(3453)
  constructor(readonly s:Surfaces){
    for(const mat of [this.pane,this.strips]){
      mat.forceSinglePass=true
      mat.onBeforeCompile=sh=>{
        sh.uniforms.uSky={value:s.sky}
        sh.uniforms.uDay=this.glassLight
        sh.fragmentShader='uniform sampler2D uSky; uniform float uDay;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 dir=inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
          vec2 uvSky=vec2(atan(dir.z,dir.x)*.159155+.5,asin(clamp(dir.y,-1.,1.))*.31831+.5);
          vec3 sky=texture2D(uSky,uvSky).rgb;
          float fres=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.);
          float refl=(.175+fres*.49)*uDay;
          vec3 tint=mix(vec3(.171,.145,.123),sky,smoothstep(-.21,.22,dir.y));
          #ifdef USE_MAP
            refl*=.68;
          #endif
          outgoingLight=mix(outgoingLight,tint,refl);
          diffuseColor.a=min(.823,diffuseColor.a+fres*.275);
          #include <opaque_fragment>
        `)
      }
    }
    this.floor.onBeforeCompile=this.inside.onBeforeCompile=sh=>{
      sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',
        'totalEmissiveRadiance*=diffuseColor.rgb;')
    }
    this.stucco=flatMat({map:s.maps.plaster})
    this.stucco.onBeforeCompile=sh=>{
      sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`
        vec3 plaster=texture2D(map,vMapUv).rgb*vec3(3.01,3.48,4.51);
        diffuseColor.rgb*=mix(vec3(1.),plaster,.163);
      `)
    }
  }
  zone(at:Front,build:(kit:Zone)=>void,reach=69){
    const far=new Batch(),close=new Batch(),tiny=new Batch()
    const s=this.s
    const group=new T.Group(),detail=new T.Group()
    const [x,,z]=at.at(at.len/2,0,-5)
    const g=far.get(s.plain),stone=far.get(s.masonry),wall=far.get(this.ceramic),steel=far.get(s.metal)
    const pane=far.get(this.glazing),finish=close.get(s.plain),metal=close.get(s.metal)
    const helper={g,stone,shadow:close.get(this.shadow),green:close.get(s.bushes),stucco:far.get(this.stucco),brick:far.get(s.brick),wall,steel,finish,metal,pane,inside:close.get(this.inside),tile:close.get(this.floor),
      bright:close.get(s.lit),slats:far.get(this.slats),little:tiny.get(s.plain),fixtures:tiny.get(this.inside),labels:tiny.get(this.merch),
      clear:close.get(this.pane),signs:this.signRoot,random:this.random,
      strips:(f:Front,a:number,b:number,low:number,high:number,d:number,opening:number)=>{
        const v=doorStrips(f,this.strips,a,b,low,high,d,opening,this.random)
        this.doors.push(v);group.add(v.mesh)
      }}
    build(helper)
    far.finish(this.root);close.finish(group);tiny.finish(detail)
    this.root.add(group,detail);this.regions.push({group,x,z,limit:reach},{group:detail,x,z,limit:Math.max(32,at.len*.5+15)})
  }
  finish(){
    this.root.add(this.signRoot)
    return {root:this.root,update:(x:number,z:number,night:number,dt:number,visitor?:Visitor)=>{
      for(const door of this.doors)door.update(x,z,dt,visitor)
      this.glassLight.value=1-night*.92
      this.strips.emissive.setRGB(.021+night*.088,.025+night*.079,.028+night*.062)
      this.glazing.emissiveIntensity=night*.63
      this.floor.emissive.setRGB(.062+night*.374,.061+night*.346,.049+night*.266)
      this.merch.emissiveIntensity=1.283+night*1.575
      this.inside.emissive.setRGB(.21+night*.446,.204+night*.39,.195+night*.318)
      for(const t of this.regions)t.group.visible=(x-t.x)**2+(z-t.z)**2<t.limit**2
      for(const m of this.signRoot.children)m.visible=(x-m.position.x)**2+(z-m.position.z)**2<(m.userData.reach??112)**2
    }}
  }
}
export type Zone={g:Geo,shadow:Geo,green:Geo,stucco:Geo,brick:Geo,wall:Geo,stone:Geo,steel:Geo,metal:Geo,pane:Geo,finish:Geo,inside:Geo,tile:Geo,
  strips:(f:Front,a:number,b:number,bottom:number,top:number,d:number,opening:number)=>void,
  little:Geo,labels:Geo,fixtures:Geo,bright:Geo,slats:Geo,clear:Geo,signs:T.Group,random:()=>number}

// Raised metal shop lettering. Extruded bevels and the block shadow are
// baked onto one transparent strip so a line of type needs one draw call.
export function letters(f:Front,k:Zone,u:number,y:number,d:number,w:number,h:number,text:string,
  color='#fffcf5',edge='#4c4d52',style='900',tracking=.132){
  const count=Array.from(text).length
  const width=Math.min(1536,Math.max(192,count*128))
  const height=Math.min(512,Math.max(96,Math.ceil(width*h/w)))
  const map=canvasMap(width,height,ctx=>{
    ctx.font=`${style} ${height*.836}px "Microsoft YaHei", "PingFang SC", sans-serif`
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round'
    const dx=width/(count+.078)
    function paint(fill:string,a:number,b:number){
      ctx.fillStyle=fill
      Array.from(text).forEach((t,i)=>ctx.fillText(t,dx*(i+.539)+a*height,height*(b+.483),dx*(1-tracking)))
    }
    ctx.shadowColor='#131522a9';ctx.shadowBlur=height*.044
    paint(edge,-.037,.052);ctx.shadowBlur=0
    for(let i=4;i>0;i--)paint(edge,-.009*i,.011*i)
    paint(color,0,0)
  })
  const mat=new T.MeshLambertMaterial({map,alphaTest:.32,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.348})
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat)
  mesh.position.set(...f.at(u,y,d));mesh.rotation.y=f.yaw
  k.signs.add(mesh)
}
export function curtain(f:Front,k:Zone,a:number,b:number,bottom:number,top:number,d:number,opening=.59){
  k.strips(f,a,b,bottom,top,d,opening)
  f.box(k.metal,(a+b)/2,top,d,b-a,.089,.09,steel)
}
export function aircon(f:Front,k:Zone,u:number,y:number,d:number,r=1){
  const box=(x:number,t:number,z:number,w:number,h:number,depth:number,c:string)=>
    f.box(k.finish,u+x*r,y+t*r,d+z*r,w*r,h*r,depth*r,c)
  box(0,0,0,.903,.626,.397,'#dbd9ce')
  const pt=(offset:number):P3=>f.at(u-.1*r,y,d+offset*r)
  k.finish.rod(pt(.197),pt(.214),.238*r,.238*r,'#445667',14)
  k.little.rod(pt(.215),pt(.23),.064*r,.064*r,steel,8)
  for(let i=-4;i<=4;i++)f.box(k.little,u-.1*r,y+i*.046*r,d+.224*r,
    2*Math.sqrt(.231**2-(i*.046)**2)*r,.009*r,.008,steel)
  box(.285,.095,.202,.149,.064,.015,'#417588')
  for(const sign of [-1,1])box(sign*.31,-.35,-.022,.042,.074,.473,'#777670')
}
export function windowPane(f:Front,k:Zone,u:number,y:number,d:number,w:number,h:number,light=true){
  const j=Math.floor(k.random()*8),v=light?0:.5
  k.pane.quad(f.at(u-w/2,y-h/2,d),f.at(u+w/2,y-h/2,d),f.at(u+w/2,y+h/2,d),f.at(u-w/2,y+h/2,d),
    light?'#e6ecf2':'#bfced7',[j/8+.001,v+.002,(j+1)/8-.001,v+.498])
  f.box(k.finish,u,y-h*.5-.046,d+.048,w+.21,.098,.224,'#d2d2c9')
  f.box(k.finish,u,y+h*.5,d+.048,w+.166,.062,.178,'#998e80')
}
export function ledStrip(f:Front,k:Zone,u:number,y:number,d:number,w:number,l:number){
  f.box(k.finish,u,y+.041,d,w+.079,.083,l+.076,'#acb0a8')
  f.box(k.bright,u,y-.011,d,w,.044,l,'#fff9e5')
}
export function contact(f:Front,k:Zone,u:number,y:number,d:number,w:number,l:number){
  const p=f.at(u,y+.006,d)
  k.shadow.flat(p[0],p[1],p[2],w,l,'#171923',f.yaw)
}
export function plantTub(f:Front,k:Zone,u:number,d:number,y:number,size:number){
  const [x,,z]=f.at(u,0,d)
  f.box(k.finish,u,y+.305*size,d,.89*size,.61*size,.87*size,'#544137')
  f.box(k.finish,u,y+.589*size,d,.96*size,.104*size,.938*size,'#40382e')
  k.finish.pole(x,y+.56*size,z,.053,.033,.62*size,'#6c5940',6)
  for(let i=0;i<14;i++){
    const a=TAU*i/14,t=.5+.5*k.random()
    k.finish.ellipsoid(x+cos(a)*size*t*.314,y+size*(.92+k.random()*.38),z+sin(a)*size*t*.31,
      size*.318,size*.276,size*.281,sample(k.random,['#829838','#a4ab34','#5b872a','#b5b142']),5,3)
  }
}
