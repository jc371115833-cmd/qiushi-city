import * as T from 'three'
import {countdown,relayLights,lawnStakes} from '../../world/scenery/anniversary'
import {Geo,canvasMap,shadow,tint,flatMat,type P3} from '../core/mesh'
import {PI,TAU,cos,sin,rng} from '../../math'

function flowerBed(root:T.Group){
  const g=new Geo(),fine=new Geo(),soil='#392b22',rng1=rng(52127),R=countdown.r
  g.pole(0,-.052,0,R-.022,R-.022,.199,'#776e69',64)
  g.pole(0,.125,0,R-.037,R-.037,.034,soil,64)
  // Narrow, slightly reflective strips of edging around low bedding plants.
  for(let i=0;i<72;i++){
    const a=i*TAU/72,b=a+TAU/72-.0012
    const pt=(t:number,y:number,r=R):P3=>[r*sin(t),y,r*cos(t)]
    g.quad(pt(a,-.053),pt(b,-.053),pt(b,.164),pt(a,.164),tint('#b9b7b3',.76+.38*rng1()))
    g.quad(pt(a,.164),pt(b,.164),pt(b,.164,R-.026),pt(a,.164,R-.026),'#d9d7cf')
  }
  function plant(x:number,z:number,size:number,top:number,color:string,n:number){
    const bed=rng1()>.4?'#44642c':'#36562b'
    g.ellipsoid(x,.123+top*.332,z,size,.636*top,size,tint(bed,.9+.28*rng1()),6,4)
    for(let j=0;j<n;j++){
      const a=2.4*j+rng1()*.4,t=Math.sqrt((j+.3)/n)*size,dx=cos(a),dz=sin(a)
      const u=x+dx*t,v=z+dz*t,y=.122+top*(1.076-.225*(t/size)**2+.175*rng1())
      const stem:P3=[x+.4*dx*t,.179,z+.4*dz*t],bud:P3=[u,y,v]
      const h=.023+rng1()*.021,petal=tint(color,.74+.57*rng1())
      fine.rod(stem,bud,.0034,.0028,bed,3,false)
      for(const s of [-1,1]){
        const mid:P3=[u-.022*dx,y-h*2.13,v-.022*dz]
        const tip:P3=[u+h*(.583*dx+s*dz),y-h*.53,v+h*(.583*dz-s*dx)]
        fine.tri(mid,[u-dx*h*.45,y-h,v-dz*h*.45],tip,s===1?'#728331':'#4b702c')
      }
      for(let k=0;k<5;k++){
        const q=a+k*TAU/5,r=q+.877
        fine.tri(bud,[u+h*cos(q),y+.016,v+h*sin(q)],[u+h*cos(r),y+.021,v+h*sin(r)],petal)
      }
      g.ellipsoid(u,y+.011,v,h*.672,h*.565,h*.672,petal,4,2)
    }
  }
  const shades=['#fff1f6','#f68ab5','#b49deb','#fff6ef','#f597b8']
  for(let i=0;i<35;i++){
    const a=i*TAU/35
    plant(sin(a)*1.208,cos(a)*1.208,.177,.092+.034*rng1(),shades[i%5],8)
  }
  for(let i=0;i<21;i++){
    const a=i*TAU/21,low=cos(a)>.72
    plant(.928*sin(a),.928*cos(a),.232,low?.133:.224+.086*rng1(),
      low?'#fff4ca':i<7?'#d30c27':i>14?'#ea4483':'#e96c58',13)
  }
  for(let i=1;i<15;i++){
    const a=i*TAU/15,low=cos(a)>.63
    plant(.652*sin(a),.652*cos(a),.201,low?.147:.291+rng1()*.066,cos(a)>.02?'#ffdb28':'#ee80ae',15)
  }
  for(const side of [-1,1])for(let k=0;k<19;k++){
    const x=side*(.565+rng1()*.51),z=-.231-rng1()*.372,y=.528+rng1()*.327
    fine.rod([x,.187,z],[x+.061*side,y,z],.005,.002,'#50823d',4,false)
    for(let j=0;j<7;j++)fine.ellipsoid(x+.061*side+.018*cos(j*2.4),y-j*.024,z+.017*sin(j*2.4),.019,.026,.016,
      j<3?'#c5bbee':'#8372c1',4,2)
  }
  const flowers=flatMat(),tips=flatMat({side:T.DoubleSide}),details=fine.mesh(tips,false,true)
  const contact=shadow(4.3,4.3)
  root.add(g.mesh(flowers),details,contact)
  return (night:number,d:number)=>{
    details.visible=d<26**2
    flowers.emissive.setRGB(night*.004,night*.003,night*.002)
    tips.emissive.copy(flowers.emissive)
  }
}

const iron='#394852'
function lantern(g:Geo,bulb:Geo,x:number,z:number){
  g.pole(x,.013,z,.162,.143,.396,iron,10)
  g.pole(x,.41,z,.143,.083,.164,'#546473',10)
  g.pole(x,.56,z,.077,.048,2.926,'#435361',12)
  for(const h of [.376,.573,2.692,3.064,3.315])g.pole(x,h,z,.092,.092,.044,iron)
  for(const [sx,sz] of [[1,0],[-1,0],[0,1],[0,-1],[0,0]]){
    const y=sx||sz?3.066:3.642,u=x+sx*.572,v=z+sz*.572
    if(sx||sz){
      let last:P3=[x,2.974,z]
      for(let k=1;k<=12;k++){
        const a=PI*k/12,h=.286*(1-cos(a)),p:P3=[x+h*sx,2.974-.29*sin(a),z+h*sz]
        g.rod(last,p,.017,.017,'#465363',6,false)
        last=p
      }
    }
    g.pole(u,y-.14,v,.061,.088,.076,iron,10)
    bulb.ellipsoid(u,y+.069,v,.149,.148,.148,'#fff3c8',8,5)
    g.pole(u,y+.196,v,.068,.012,.042,iron,8)
  }
  for(const y of [1.149,2.57])g.box(x,y,z,1.148,.024,.025,iron)
  const dx=x>0?-.433:.433
  g.box(x+dx,.328,z,.514,.657,.418,'#485967')
  g.box(x+dx,.654,z,.554,.048,.483,'#233743')
  g.box(x+dx,.327,z+.213,.441,.569,.012,'#5e707e')
  g.box(x+dx+.143,.373,z+.224,.024,.114,.017,'#212b36')
}

// Vertical campaign flags. Small copy is too fine to read in the relay
// photograph, so reuse the official motto instead of guessing sponsors.
function banners(){
  const map=canvasMap(512,768,c=>{
    const bg=c.createLinearGradient(0,0,0,768)
    bg.addColorStop(0,'#a40727');bg.addColorStop(.52,'#d80c25');bg.addColorStop(1,'#f75d35')
    c.fillStyle=bg;c.fillRect(0,0,512,768)
    c.textAlign='center';c.fillStyle='#fff6e8';c.textBaseline='middle'
    for(const x of [128,384]){
      c.font='bold 23px "Microsoft YaHei",sans-serif';c.fillText('浙江大学',x,61)
      c.font='bold 14px Georgia';c.fillText('ZHEJIANG UNIVERSITY',x,88)
    }
    const vertical=(line:string,x:number,y:number,size:number)=>{
      c.font=`bold ${size}px "Microsoft YaHei",sans-serif`
      Array.from(line).forEach((letter,i)=>c.fillText(letter,x,y+i*size*1.47))
    }
    vertical('求是启真',128,246,75)
    vertical('创新未来',329,233,61);vertical('建校一百三十周年',421,179,43)
  })
  return flatMat({map,side:T.DoubleSide})
}

export function clockGarden(gate:T.Group,root:T.Group){
  const garden=flowerBed(root),metal=new Geo(),glass=new Geo(),silk=new Geo()
  for(const [i,p] of lawnStakes.entries()){
    const {x,z}=p
    metal.pole(x,-.042,z,.054,.049,.642,'#643a2a',8)
    metal.pole(x,.587,z,.051,.047,.026,'#956047',8)
    if(i)for(const h of [.268,.521]){
      const prev=lawnStakes[i-1]
      const at=(t:number):P3=>[prev.x+(x-prev.x)*t,h-.067*sin(PI*t),prev.z+(z-prev.z)*t]
      for(let j=0;j<10;j++)metal.rod(at(j*.1),at((j+1)*.1),.009,.009,'#d3dcde',4,false)
    }
  }
  for(const {x,z} of relayLights){
    lantern(metal,glass,x,z)
    // Canvas sections use separate UVs so the text reads from the gate.
    for(const s of [-1,1]){
      const a=x+s*.306-.21,b=a+.422
      silk.quad([a,1.148,z+.028],[b,1.148,z+.028],[b,2.568,z+.028],[a,2.568,z+.028],'white',s<0?[0,0,.5,1]:[.5,0,1,1])
    }
  }
  const bulbs=flatMat(),flags=banners()
  gate.add(metal.mesh(flatMat()),glass.mesh(bulbs,false,true),silk.mesh(flags))
  return (night:number,d:number)=>{
    garden(night,d)
    bulbs.emissive.setRGB(1.68*night+.11,1.32*night+.098,.72*night+.056)
    flags.emissive.setRGB(.03*night,.003*night,.008*night)
  }
}
