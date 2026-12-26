import * as T from 'three'
import {Geo,Batch,textPlate,tint,canvasMap,flatMat,type P3,standardMat} from './mesh'
import type {Surfaces} from './surfaces'
import {PI,TAU,cos,sin,rng,abs,min,max,lerp,hypot} from '../math'
import {sites} from '../survey'
import {terraceGarden} from './terraceGarden'

type Palette={stone:Geo,base:Geo,patina:Geo,leaf:Geo,steel:Geo,plaques:T.Group}
function nameplate(stage:Palette,x:number,y:number,z:number,rot:number,words:string,w:number,h:number,sub?:string,back='#353232',ink='#dfbf77'){
  const plaque=textPlate(words,w,h,{sub,bg:back,color:ink,width:512})
  plaque.position.set(x,y,z);plaque.rotation.y=rot;stage.plaques.add(plaque)
}
function libraryArt(p:Palette){
  const {steel,base,stone}=p
  const silver='#c8ccca'
  {
    // Truncating all 30 edges of an icosahedron gives 60 welded ball joints.
    const {x,z}=sites.unity,phi=(1+Math.sqrt(5))/2,centre=new T.Vector3(x,4.08,z)
    const corners:T.Vector3[]=[],joints:T.Vector3[]=[]
    for(const a of [-1,1])for(const b of [-phi,phi]){
      corners.push(new T.Vector3(0,a,b),new T.Vector3(a,b,0),new T.Vector3(b,0,a))
    }
    for(const u of corners)for(const v of corners){
      if(Math.abs(u.distanceTo(v)-2)>.001)continue
      const pt=u.clone().lerp(v,1/3).normalize().multiplyScalar(3.28).add(centre)
      for(const other of joints)if(other.distanceTo(pt)<1.45)
        steel.rod(pt.toArray(),other.toArray(),.069,.069,silver,8,false)
      joints.push(pt)
      steel.ellipsoid(pt.x,pt.y,pt.z,.155,.155,.155,'#ccd0d1',9,6)
    }
    stone.pole(x,.09,z,2.26,2.18,.281,'#776d61',30,1)
    base.pole(x,.358,z,1.71,1.58,.13,'#7b7368',30)
    for(const pt of joints)if(pt.y<1.36){
      steel.pole(pt.x,.46,pt.z,.121,.082,pt.y-.45,silver,10)
      steel.pole(pt.x,.385,pt.z,.173,.14,.139,'#b8b7ab',10)
    }
  }
  {
    const {x,z}=sites.ascent
    base.pole(x,.112,z,2.48,2.47,.29,'#b2aea2',40)
    stone.pole(x,.367,z,2.26,2.14,.47,'#756a5d',40,.86)
    const height=13.15
    const coord=(a:number,y:number,r:number):P3=>[x+r*sin(a),y,z+r*cos(a)]
    for(let i=0;i<10;i++){
      const a=i/10*TAU,r=1.26,h=9.53+2.62*(.5+.5*sin(a))+.65*cos(2*a)
      steel.rod(coord(a,.727,r),coord(a,h+.715,r),.108,.079,silver,10)
      steel.rod(coord(a,.716,r),coord(a,1.069,r),.179,.13,'#a2a59d',10)
    }
    for(const turn of [0,PI]){
      const at=(t:number,r:number,delta=0):P3=>coord(turn+t*TAU*1.273,.812+t*height+delta,r*(1-.16*t))
      for(let j=0;j<108;j++){
        const a=j/108,b=(j+1)/108
        for(const v of [-.085,.085]){
          steel.quad(at(a,1.59,v),at(b,1.59,v),at(b,2.26,v),at(a,2.26,v),'#cacec9')
          steel.rod(at(a,2.26,v),at(b,2.26,v),.087,.087,'#e0e4e0',7,false)
        }
        steel.quad(at(a,2.26,-.085),at(b,2.26,-.085),at(b,2.26,.085),at(a,2.26,.085),'#adb5b7')
        if(j%5===0)steel.rod(at(a,1.59),at(a,-1.59),.049,.049,'#a6b4b7',6)
      }
    }
  }
}

function feiPavilion(p:Palette){
  const {x,z}=sites.fei,{base,stone,patina}=p
  const box=(u:number,y:number,v:number,w:number,h:number,d:number,c:string)=>base.box(x+u,y,z+v,w,h,d,c)
  const granite='#b8b5ad',edge='#8b867e'
  box(0,.052,0,8.14,.129,8.04,granite)
  for(const side of [-1,1]){
    for(const dir of [-1,1]){
      const u=side*2.94,v=dir*2.94
      box(u,1.912,v,.488,3.741,.488,'#bfb9aa')
      for(let j=0;j<7;j++){
        box(u,.366+j*.486,v,.503,.47,.503,j%2?'#aaa89f':'#b8b7b0')
      }
      box(u,.208,v,.672,.285,.672,edge)
      box(u,3.47,v,.74,.26,.74,'#afa899')
      if(side<0)box(side*3.74,.52,dir*2.42,.149,.9,2.34,'#b9b6ac')
      box(u,3.848,v,.663,.343,.663,granite)
      box(u,3.543,v,.543,.164,.54,edge)
      box(u,4.219,v,.318,.763,.318,'#6d6761')
    }
    // Perforated concrete roof with a central lantern and overhanging fascia.
    for(const [d,h,w,len,y] of [[2.941,.39,.386,7.16,3.731],[3.8,.23,.453,8.16,4.568],[2.17,.236,.48,4.8,4.308],[1.51,.238,.37,3.34,4.003]]){
      box(side*d,y,0,w,h,len,granite);box(0,y,d*side,len,h,w,granite)
    }
    box(0,.557,side*3.73,6.979,.749,.163,'#908d86')
    box(0,.959,side*3.73,7.452,.127,.271,'#ccc6b9')
    if(side>0){
      box(3.756,.564,0,.174,.74,7.58,'#88857d')
      box(3.756,.969,0,.25,.132,7.56,'#c3bcaf')
    }
    for(const m of [1.63,2.95]){
      box(side*m,4.1,0,.139,.835,7.1,'#a6a196')
      box(0,4.1,side*m,7.1,.835,.139,'#a6a196')
    }
  }
  box(0,4.732,0,8.14,.221,8.16,'#9c9a91')
  box(0,4.814,0,7.997,.097,7.986,'#bbb6a5')
  box(0,4.032,0,3.024,.119,3.024,'#beb8ac')
  stone.pole(x,3.94,z,.389,.526,.136,'#d2c6ad',30)
  nameplate(p,x-4.075,4.499,z,-PI/2,'费巩亭',2.48,.59,undefined,'#615446','#f1ddb4')
  const couplets=['肝胆照日月奇冤难雪','风范沐桃李浩气长存']
  for(const side of [-1,1]){
    const c=canvasMap(128,1024,c=>{
      c.fillStyle='#f4eddd';c.fillRect(0,0,128,1024)
      c.font='78px serif';c.textAlign='center';c.fillStyle='#393836'
      Array.from(couplets[side>0?1:0]).forEach((t,i)=>c.fillText(t,64,111+98*i))
    })
    const sign=new T.Mesh(new T.PlaneGeometry(.435,2.893),new T.MeshLambertMaterial({map:c}))
    sign.rotation.y=-PI/2;sign.position.set(x-3.209,1.898,z+side*2.94);p.plaques.add(sign)
  }
  box(0,.137,0,1.824,.189,1.84,'#95918b')
  box(0,.278,0,1.551,.12,1.499,'#524b43')
  box(0,.966,0,1.332,1.364,1.27,'#302e2b')
  box(0,1.67,0,1.36,.09,1.302,'#49463d')
  nameplate(p,x-.671,1.09,z,-PI/2,'费 巩',.74,.49,'1905 – 1945','#302e2b')
  // A cast, static bust atop the square memorial stele.
  patina.ellipsoid(x,1.952,z,.197,.237,.417,'#69553b',15,8)
  patina.pole(x,1.709,z,.237,.174,.371,'#716045',11)
  patina.ellipsoid(x-.039,2.3,z,.183,.258,.181,'#68563f',12,9)
  for(let i=-2;i<=2;i++)box(-6.82,.073,i*.579,5.89,.121,.57,'#bbb7ab')
}

function outdoorArt(p:Palette){
  const {base,leaf,stone,patina,steel}=p,r=rng(483)
  {
    const {x,z}=sites.qiushi,brass='#70614a'
    base.box(x,.147,z,4.2,.245,4.2,'#ab9e89',PI/4)
    base.box(x,.28,z,3.7,.16,3.7,'#bfb8a8',PI/4)
    // A square jade cong above three cast vessels with wing-shaped ears.
    for(let j=0;j<3;j++){
      const a=j*TAU/3+PI*.5
      const at=(u:number,y:number,d:number):P3=>[x+u*cos(a)+d*sin(a),y,z-u*sin(a)+d*cos(a)]
      for(const d of [-.38,.38]){
        patina.rod(at(d,.363,1.03),at(d*.79,1.15,.842),.133,.163,brass,7)
        patina.rod(at(d,.43,.327),at(d*.74,1.19,.689),.107,.133,brass,7)
        patina.rod(at(d,1.79,.804),at(d*1.21,2.364,1.33),.089,.138,'#907549',6)
        patina.rod(at(d*1.21,2.364,1.33),at(d*1.663,2.693,1.746),.126,.032,'#856439',7)
      }
      patina.pole(...at(0,.962,.912),.535,.724,.842,'#585341',9)
      patina.pole(...at(0,1.145,.912),.634,.665,.119,'#9a8257',9)
      patina.pole(...at(0,1.684,.912),.773,.777,.173,brass,9)
    }
    patina.pole(x,1.572,z,.802,.945,.662,brass,16)
    base.box(x,3.597,z,1.47,2.911,1.47,'#cfc6ae')
    for(let j=0;j<4;j++){
      base.box(x,2.626+j*.684,z,1.579,.654,1.579,'#bfb294')
      for(const a of [-1,1])for(const b of [-1,1]){
        const u=x+a*.708,v=z+b*.708
        for(let i=0;i<3;i++)base.box(u,2.454+j*.684+.13*i,v,.262,.061,.261,'#9d937e')
      }
    }
    base.pole(x,4.992,z,.732,.734,.241,'#c9be9e',24)
    nameplate(p,x+.796,3.834,z,PI/2,'求是',1.21,.638,undefined,'#b7aa8e','#564736')
  }
  {
    const {x,z}=sites.westward
    // The historical relief faces the dormitory junction. Hand-built stepped stone
    // courses, abstract topography and figures, with a hedge along its rear wall.
    const face=(a:number,y:number,depth=0):P3=>[x+a,y,z+.921-a*a*.052+depth]
    base.box(x,.196,z,9.491,.262,2.331,'#b4aa98')
    for(let j=0;j<12;j++){
      const u=-4.756+9.512*j/12,a=face(u,0),c=face(u+9.49/12,0)
      const col=tint('#aa9b84',.896+r()*.17)
      stone.wall([a[0],a[2]-.516],[c[0],c[2]-.516],1.04,1.363,2.284,col,1.98)
      leaf.ellipsoid(x+u+.354,1.52,a[2]-1.567,1.174,1.777,1.126,tint('#39603a',r()*.274+.92),8,6)
    }
    for(let j=0;j<12;j++){
      const at=(u:number)=>face(u,1.214+(.235*j-1)+.119*sin(u*2+j*.115)+.114*sin(u*3.33+j*.164),.018)
      for(let i=0;i<60;i++){
        const t=-4.61+9.2*i/60
        if(at(t)[1]>.319&&at(t+.153)[1]<2.433)base.rod(at(t),at(t+.154),.021,.021,'#afa28c',5,false)
      }
    }
    for(let j=0;j<12;j++){
      const u=(j-5.5)*.682,lo=.59+.115*sin(j*.862),k=.81+r()*.55
      const rock=tint('#b5a38d',.945+.183*r())
      const v=(a:number,y:number,m=0):P3=>face(u+k*(a-.136*y),lo+k*y,.065+m)
      for(const d of [-1,1]){
        base.rod(v(.211*d,0),v(.14*d,.38),.055,.082,rock)
        base.rod(v(.14*d,.38),v(.059*d,.68),.079,.1,rock)
        base.rod(v(.1*d,.993),v(.23*d,.763),.078,.065,rock)
        base.rod(v(.23*d,.763),v(.295*d,.848),.066,.044,rock)
      }
      base.rod(v(0,.555),v(0,.99),.136*k,.183*k,rock)
      base.ellipsoid(...v(-.02,1.187),.094*k,.137*k,.094*k,rock)
      base.ellipsoid(...v(-.02,1.296),.152*k,.054*k,.122*k,rock)
    }
    for(const d of [-1,1])for(let i=0;i<24;i++){
      const pos=face((3.22+r()*1.51)*d,.276,.644+r()*.85)
      leaf.ellipsoid(...pos,.302,.158+r()*.249,.216,tint('#657839',.88+r()*.39),5,3)
    }
  }
  for(const k of ['family','infinity'] as const){
    const {x,z}=sites[k],family=k==='family'
    base.box(x,.094,z,3.639,.186,3.68,'#a3a199')
    stone.box(x,.622,z,2.885,.933,2.813,family?'#8a5544':'#7f7066',0,.812)
    base.box(x,1.139,z,2.954,.184,2.89,family?'#6d5247':'#aba197')
    if(family){
      const curve=(t:number):P3=>[x+.719*sin(t*TAU*2.3),1.237+t*2.586,z+.39*cos(t*TAU*2.3)]
      for(let j=0;j<68;j++){
        const t=j/68
        steel.rod(curve(t),curve(t+1/68),.271-.12*t,.271-.12*(t+1/68),'#b9b7ae',10,false)
      }
      steel.ellipsoid(x+.546,3.79,z-.269,.312,.374,.321,'#bdbbb2',11,7)
      steel.ellipsoid(x-.139,2.657,z+.12,.262,.261,.292,'#d7caba',10,6)
      for(let i=0;i<30;i++){
        const t=i/30,wing=(u:number):P3=>[x+.667-2.05*u,3.496+.864*u+.171*sin(TAU*u),z-.163+.072*sin(2*PI*u)]
        steel.rod(wing(t),wing(t+1/30),.254*(1-t)+.027,.254*(1-t-1/30)+.027,'#ccd0cc',11,false)
      }
    }else{
      const loop=(a:number):P3=>[x+1.842*sin(a),2.769+1.018*sin(2*a)+.52*sin(a),z+.378*cos(a)]
      for(let i=0;i<88;i++){
        steel.rod(loop(i*TAU/88),loop((i+1)*TAU/88),.218,.218,'#cdd4d7',11,false)
      }
    }
  }
}
export function landmarks(s:Surfaces){
  const b=new Batch(),group=new T.Group(),plaques=new T.Group()
  const steelMat=standardMat({metalness:.41,roughness:.24,side:T.DoubleSide})
  steelMat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 glint=reflect(-normalize(vViewPosition),normal);
      outgoingLight+=vec3(.11,.14,.16)*smoothstep(.13,.71,glint.y)+.25*pow(smoothstep(.56,1.,glint.y),5.);
      #include <opaque_fragment>`)
  }
  const p={stone:b.get(s.masonry),base:b.get(s.plain),patina:b.get(s.metal),
    leaf:b.get(s.bushes),steel:b.get(steelMat),plaques}
  libraryArt(p);feiPavilion(p);outdoorArt(p);terraceGarden(p)
  b.split(group,78)
  const objects=group.children.flatMap(t=>t.children as T.Mesh[])
  group.add(plaques)
  return {group,update(x:number,z:number){
    for(const mesh of objects){
      const sphere=mesh.geometry.boundingSphere!,v=sphere.center
      mesh.visible=(x-v.x)**2+(z-v.z)**2<(159+sphere.radius)**2
    }
    for(const sign of plaques.children)sign.visible=(sign.position.x-x)**2+(sign.position.z-z)**2<85*85
  }}
}
