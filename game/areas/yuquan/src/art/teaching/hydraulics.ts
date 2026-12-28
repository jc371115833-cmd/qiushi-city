import * as T from 'three'
import {works,flow} from '../../world/buildings/westLabs'
import {Front} from '../core/front'
import {canvasMap,Geo,flatMat} from '../core/mesh'
import {PI,TAU} from '../../math'

const ink='#2d4954',brass='#d99a58',silver='#c5ccca',mist='#859b9a'
const cold='#399bc0',warm='#e6784a'
const alloy=flatMat()
const pitch=.437,teeth=16,tooth=TAU/teeth
export function gearAngles(t:number){
  const a=t*1.316
  return [a,PI+tooth*.5-a]
}
export const cylinder={left:-1.677,right:.021,rod:2.118}
export function pistonMotion(t:number){
  const phase=t*TAU/5.8
  const stroke=(1-Math.cos(phase))*.5
  return {stroke,extending:Math.sin(phase)>=0,x:-1.338+1.076*stroke}
}

// A compact section drawing sits behind the moving metal. Its fine grid,
// leaders and part numbers stay sharp even when viewed right at the glass.
function drawing(pump:boolean){
  const map=canvasMap(1280,528,c=>{
    c.fillStyle='#e8e8d7';c.fillRect(0,0,1280,528)
    c.strokeStyle='rgba(37,90,94,.107)'
    c.beginPath()
    for(let i=0;i<1280;i+=22){c.moveTo(i,0);c.lineTo(i,528)}
    for(let i=0;i<528;i+=22){c.moveTo(0,i);c.lineTo(1280,i)}
    c.stroke()
    function text(s:string,x:number,y:number,size:number,color=ink){
      c.fillStyle=color;c.font='700 '+size+'px "Microsoft Yahei", sans-serif'
      c.fillText(s,x,y)
    }
    c.fillStyle=ink;c.fillRect(0,0,1280,91)
    c.fillStyle='#eaa658';c.fillRect(29,18,5,55)
    text(pump?'01   外啮合齿轮泵':'02   双作用液压缸',55,63,47,'#f0eedf')
    text(pump?'GEAR PUMP':'HYDRAULIC CYLINDER',pump?1018:848,60,31,'#a8d9d3')
    if(pump){
      for(const x of [515,765]){
        c.beginPath();c.arc(x,313,148,0,TAU);c.fillStyle='#91adb3';c.fill()
        c.lineWidth=4;c.strokeStyle=ink;c.stroke()
      }
      text('吸 油',39,167,38,'#256884')
      text('容 积 增 大',36,301,23)
      text('压 油',1144,339,38,'#a74927')
      text('容 积 减 小',1103,482,23)
      text('主 动 轮',52,477,27)
      text('从 动 轮',1091,158,27)
      c.beginPath()
      c.moveTo(173,468);c.lineTo(322,468);c.lineTo(440,370)
      c.moveTo(1072,149);c.lineTo(934,149);c.lineTo(805,267)
      c.lineWidth=2;c.stroke()
    }else{
      text('无 杆 腔',132,177,28)
      text('有 杆 腔',465,177,28)
      text('活塞杆',1072,232,32)
      text('A',134,482,30);text('B',598,482,30)
      text('往 复 运 动',1011,450,30)
      c.lineWidth=4;c.strokeStyle=ink
      c.beginPath();c.moveTo(989,398);c.lineTo(1199,398)
      for(const x of [989,1199]){
        const sign=x===989?1:-1
        c.moveTo(x+17*sign,389);c.lineTo(x,398);c.lineTo(x+17*sign,407)
      }
      c.stroke()
    }
  })
  return new T.Mesh(new T.PlaneGeometry(4.49,1.855),new T.MeshLambertMaterial({map}))
}

function cog(){
  const g=new Geo(),back='#415f6a'
  g.rod([0,0,.031],[0,0,.127],.366,.366,back,80)
  // Chamfered flanks, a pitch-centre gap and half a tooth of phase
  // offset let the two rotors engage as they counter-rotate.
  for(let j=0;j<teeth;j++){
    const a=j*tooth
    const edge=[[-.317,.355],[-.233,.437],[-.116,.496],[.116,.496],[.233,.437],[.317,.355]]
    const at=(i:number,z:number):[number,number,number]=>{
      const [t,r]=edge[i]
      return [Math.cos(a+t*tooth)*r,Math.sin(a+t*tooth)*r,z]
    }
    for(let i=0;i<5;i++)g.quad(at(i,.031),at(i+1,.031),at(i+1,.127),at(i,.127),ink)
    g.quad(at(0,.127),at(1,.127),at(4,.127),at(5,.127),back)
    g.quad(at(1,.127),at(2,.127),at(3,.127),at(4,.127),mist)
  }
  g.rod([0,0,.127],[0,0,.134],.314,.306,mist,52)
  g.rod([0,0,.134],[0,0,.146],.277,.277,'#314b55',48)
  for(let i=0;i<5;i++){
    const a=i*TAU/5,x=.218*Math.cos(a),y=.218*Math.sin(a)
    g.rod([x,y,.146],[x,y,.151],.046,.045,i?'#152e38':brass,10)
  }
  g.rod([0,0,.145],[0,0,.176],.127,.114,brass,30)
  g.rod([0,0,.176],[0,0,.211],.089,.075,silver,6)
  g.box(.04,0,.215,.113,.018,.008,ink)
  return g.mesh(alloy,false)
}

function cover(root:T.Group,g:Geo){
  for(const x of [-2.161,2.161])for(const y of [-.843,.844]){
    g.rod([x,y,0],[x,y,.031],.038,.034,mist,10)
    g.box(x,y,.032,.045,.007,.003,ink)
  }
  root.add(g.mesh(alloy,false))
}
function pump(root:T.Group){
  const left=cog(),right=left.clone()
  left.position.set(-pitch,-.172,0);right.position.set(pitch,-.172,0)
  root.add(left,right)
  const g=new Geo()
  for(const side of [-1,1]){
    const fluid=side<0?cold:warm
    const u=(x:number,y:number):[number,number,number]=>[side*x,-.172-side*y,.022]
    const pipe=[u(2.074,.284),u(1.268,.284),u(1.067,.526),u(.147,.526),u(0,.4),u(0,.252)]
    for(let j=0;j<pipe.length;j++){
      const p=pipe[j]
      if(j)g.rod(pipe[j-1],p,.079,.079,fluid,10,false)
      g.ellipsoid(...p,.079,.079,.079,fluid,10,6)
    }
    for(const x of [1.528,1.762,1.996]){
      const [px,y]=u(x,.284)
      g.tri([px-.053,y-.043,.105],[px+.029,y,.105],[px-.053,y+.043,.105],'#e7f2e7')
    }
  }
  cover(root,g)
  // Show a parcel of oil trapped in each space between the teeth.
  // It leaves near the lower port before the teeth re-engage.
  const oil=new T.InstancedMesh(new T.SphereGeometry(.023,8,6),new T.MeshBasicMaterial(),2*teeth)
  const m=new T.Matrix4(),input=new T.Color('#64d4fa'),output=new T.Color('#ffa953')
  oil.frustumCulled=false
  root.add(oil)
  return (time:number)=>{
    const angles=gearAngles(time)
    left.rotation.z=angles[0];right.rotation.z=angles[1]
    let n=0
    for(let j=0;j<2;j++)for(let i=0;i<teeth;i++){
      const a=angles[j]+(i+.5)*tooth,x=Math.cos(a),y=Math.sin(a)
      if((j?1:-1)*x<-.676)continue
      oil.setMatrixAt(n,m.makeTranslation((x+(j?1:-1))*pitch,y*pitch-.172,.095))
      oil.setColorAt(n++,y>.015?input:output)
    }
    oil.count=n
    oil.instanceMatrix.needsUpdate=true
    oil.instanceColor!.needsUpdate=true
  }
}
function actuator(root:T.Group){
  const g=new Geo(),{left:a,right:b,rod}=cylinder
  const y=-.143
  g.box((a+b)/2,y,.038,b-a+.17,.728,.074,ink)
  for(const s of [-1,1]){
    const u=s<0?a:b
    g.box((a+b)/2,y+s*.291,.106,b-a+.25,.061,.084,mist)
    g.box(u+s*.075,y,.127,.153,.865,.193,'#5c747a')
    for(const j of [-1,1]){
      g.rod([u+s*.074,y+j*.346,.201],[u+s*.074,y+j*.346,.251],.044,.041,silver,6)
    }
  }
  g.box(b+.207,y,.154,.163,.359,.236,ink)
  g.box(b+.263,y,.163,.072,.318,.229,brass)
  cover(root,g)
  const body=new Geo()
  body.box(0,y,.159,.174,.53,.165,brass)
  for(const s of [-1,1])body.box(s*.057,y,.182,.022,.53,.127,'#644536')
  body.box(rod*.5,y,.143,rod-.086,.193,.12,silver)
  body.box(rod*.5,y+.037,.208,rod-.086,.038,.016,'#f3edd9')
  body.box(rod-.04,y,.151,.155,.26,.173,ink)
  body.rod([rod,y,.063],[rod,y,.242],.142,.142,ink,22)
  body.rod([rod,y,.242],[rod,y,.251],.077,.077,mist,20)
  const slide=body.mesh(alloy,false)
  root.add(slide)
  const block=new T.BoxGeometry(1,1,1),ports=[a+.116,b-.112].map(x=>{
    const m=new T.MeshLambertMaterial(),fluid=new T.Mesh(block,m),port=new T.Mesh(block,m)
    fluid.scale.set(1,.511,.046);port.scale.set(.111,.26,.076)
    port.position.set(x,-.622,.104)
    root.add(fluid,port)
    return (x0:number,x1:number,press:boolean)=>{
      m.color.set(press?warm:cold)
      fluid.position.set((x0+x1)*.5,y,.098)
      fluid.scale.x=x1-x0
    }
  })
  return (time:number)=>{
    const {x,extending}=pistonMotion(time)
    slide.position.x=x
    ports[0](a,x-.081,extending);ports[1](x+.081,b,!extending)
  }
}

export function hydraulics(){
  const root=new T.Group(),mid=works.spot(19.02,40.105)
  const boards=[new Front(works.point(21.98,33.08),works.point(21.98,47.13)),
    new Front(works.point(16.06,47.13),works.point(16.06,33.08))]
  const [spin,stroke]=boards.map((f,i)=>{
    const frame=new T.Group()
    frame.position.set(...f.at(7.025,flow.datum+2.264,.264))
    frame.rotation.y=f.yaw
    root.add(frame)
    frame.add(drawing(!i))
    return i?actuator(frame):pump(frame)
  })
  function update(x:number,z:number,y:number,time:number){
    root.visible=(x-mid.x)**2+(z-mid.z)**2<53**2&&Math.abs(y-flow.datum)<11
    if(root.visible){spin(time);stroke(time)}
  }
  return {root,update}
}
