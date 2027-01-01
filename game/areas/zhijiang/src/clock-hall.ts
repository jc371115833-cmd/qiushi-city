import * as T from 'three'
import {type Art,painted,pi} from './art'
import {clock,clockPlaque,ground,portal} from './campus'
import {facade} from './facade'

const frame='#672f25',reveal='#351b19',stone='#e4d9be'
type Face=ReturnType<typeof facade>

// The two openings and their arched fanlights share one curve. A continuous
// soffit avoids the stepped underside and gaps of the old row of brick boxes.
function passage(a:Art,x:number,y:number,z:number){
  const {half,spring,rise}=portal
  const vertical=new T.Vector3(0,0,1)
  const radius=half+.18,depth=clock.d
  const curve=(u:number)=>spring+rise*(1-(u/radius)**2)
  function vault(inset:number,top:number,thickness:number,material:T.Material,ends=false){
    const shape=new T.Shape()
    shape.moveTo(-radius,spring+inset)
    shape.quadraticCurveTo(0,spring+2*rise+inset,radius,spring+inset)
    shape.lineTo(radius,top);shape.lineTo(-radius,top)
    const geometry=new T.ExtrudeGeometry(shape,{depth:thickness,curveSegments:24,bevelEnabled:false})
    const mesh=new T.InstancedMesh(geometry,material,ends?2:1)
    mesh.setMatrixAt(0,new T.Matrix4().makeTranslation(0,0,-depth/2))
    if(ends)mesh.setMatrixAt(1,new T.Matrix4().makeTranslation(0,0,depth/2-thickness))
    mesh.position.set(x,y,z)
    mesh.castShadow=mesh.receiveShadow=true
    a.scene.add(mesh)
  }
  vault(0,5.2,depth,a.brick)
  vault(-.065,spring-.1,.07,new T.MeshLambertMaterial({color:'#36494d'}),true)
  for(const side of [-1,1]){
    const f=facade(a,x,y,z+side*depth/2,side===1?0:pi)
    f.box(0,spring-.11,-.02,radius*2,.17,.28,frame)
    for(let i=-3;i<=3;i++){
      const u=i*radius/4,h=curve(u)-spring+.08
      f.box(u,spring-.08+h/2,-.026,.058,h,.212,frame)
    }
    // Tangent courses of dark timber and projecting stretcher bricks.
    for(let i=-10;i<=10;i++){
      const u=i*radius/10.5,angle=Math.atan(-2*rise*u/radius**2)
      const q=new T.Quaternion().setFromAxisAngle(vertical,angle)
      const w=radius/(10.5*Math.cos(angle))
      a.box(x+u,y+curve(u)-.028,z+side*(depth/2+.045),w+.025,.093,.16,frame,undefined,q)
      a.box(x+u,y+curve(u)+.14,z+side*(depth/2+.035),w+.013,.28,.155,i%2?'#9b513b':'#ae614a',undefined,q)
    }
    // Glazed wooden leaves folded back along each wall, outside the path.
    const inner=facade(a,x+side*radius,y,z,-side*pi/2)
    inner.box(0,spring/2,.013,depth-.32,spring,.045,'#faecd3')
    inner.box(0,.54,.048,depth-.26,1.08,.09,'#b0a18a',a.stone)
    inner.box(0,1.09,.077,depth-.25,.084,.14,'#71675b')
    for(const t of [-1,1]){
      const u=t*(depth/2-1.02)
      inner.box(u,1.67,.115,2,3.34,.12,frame)
      inner.box(u,1.94,.177,1.69,2.06,.022,'#293c38',a.glass)
      inner.box(u,.49,.177,1.68,.57,.023,'#803d2c')
      for(const h of [1.55,2.31])inner.box(u,h,.19,1.74,.056,.04,frame)
      inner.box(u,1.96,.19,.06,2.07,.05,frame)
      inner.box(u-t*.81,1.19,.224,.056,.42,.062,'#d7b472')
    }
    const green='#344739'
    inner.box(0,1.49,.098,2.56,2.98,.09,green)
    for(const t of [-1,1]){
      inner.box(t*.594,1.74,.147,1.05,1.93,.036,'#6e7768')
      inner.box(t*.594,.41,.15,1.03,.51,.046,'#486249')
      inner.box(t*.594,1.73,.17,.042,1.95,.05,green)
      for(const h of [1.37,2.04,2.5])inner.box(t*.594,h,.17,1.11,.058,.05,green)
      inner.box(t*.126,1.1,.2,.056,.28,.073,'#d4ae78')
    }
    for(const u of [-3.83,-1.49,1.49,3.83]){
      inner.box(u,1.72,.084,.25,3.45,.15,'#f7e2bb')
      inner.box(u,3.31,.065,.39,.27,.22,'#d6bb93')
    }
  }
  a.box(x,y+3.97,z,2*radius,.23,depth-1.1,'#ffedc9')
  for(const offset of [-3.23,0,3.23]){
    a.part('post',x,y+3.826,z+offset,.19,.075,.19,'#604325')
    a.part('post',x,y+3.69,z+offset,.041,.46,.041,'#392f21')
    for(const t of [-1,1])a.rod([x,y+3.69,z+offset],[x+.21*t,y+3.51,z+offset],.024,'#493521')
    a.part('post',x,y+3.48,z+offset,.51,.082,.51,'#604325')
    a.part('orb',x,y+3.425,z+offset,.48,.33,.48,'#ffecba',a.lantern)
    a.part('post',x,y+3.256,z+offset,.1,.06,.1,'#4f3d26')
  }
  // A thin inset floor sits on the level platform, without adding a step.
  a.box(x,y+.006,z,2*half,.016,depth,'#d2c2aa',a.stone)
  for(const t of [-1,1])a.box(x+t*(half-.28),y+.016,z,.16,.007,depth,'#624740')
}

function sash(f:Face,a:Art,u:number,v:number,h:number,lit=false){
  const w=1.47
  f.box(u,v,.015,w+.22,h+.18,.13,reveal)
  f.box(u,v-.02,.09,w,h,.056,frame)
  f.box(u,v-.02,.125,w-.16,h-.17,.041,lit?'#3a4747':'#293d42',lit?a.lit:a.glass)
  f.box(u,v,.16,.079,h,.075,frame)
  for(const t of [-.26,0,.26])f.box(u,v+h*t,.16,w,t>0?.099:.046,.068,frame)
  f.box(u,v-h/2-.128,.108,w+.28,.122,.27,stone,a.stone)
  f.box(u,v+h/2+.153,.054,w+.28,.17,.18,'#dc9d80',a.brick)
}

function plaque(a:Art,x:number,y:number,z:number){
  const tablet=painted(160,512,c=>{
    c.fillStyle='#fff9ee';c.fillRect(0,0,160,512)
    c.strokeStyle='#b6ad9f';c.lineWidth=4;c.strokeRect(5,5,150,502)
    c.fillStyle='#493930';c.font='bold 96px STKaiti, KaiTi, serif'
    c.textAlign='center';c.textBaseline='middle'
    Array.from('经济学馆').forEach((ch,i)=>c.fillText(ch,80,90+112*i))
  })
  a.box(x,y,z-.095,1.34,3.88,.21,'#a4816f')
  a.panel(x,y,z-clockPlaque.offset,1.2,clockPlaque.h,tablet,pi)
}

export function clockHall(a:Art){
  const {x,z,d}=clock,y=ground(x,z),r=portal.half+.18
  const wall=(u:number,v:number,w:number,h:number,depth:number)=>a.box(x+u,y+v,z,w,h,depth,'#fff4ec',a.brick)
  for(const s of [-1,1]){
    wall(s*(8.1+r)/2,8.5,8.1-r,17,d)
    wall(s*17.8,2.84,19.4,5.68,d-.76)
    a.box(x+s*17.8,y+.54,z,19.4,1.08,d-.51,stone,a.stone)
    a.box(x+s*17.8,y+5.73,z,19.4,.16,d-.64,'#6d4943')
    for(let j=0;j<6;j++)wall(s*(8.3+j*3.8),3,.44,6,d-.19)
  }
  wall(0,11.1,2*r,11.8,d)
  passage(a,x,y,z)
  for(const s of [-1,1]){
    const angle=s>0?0:pi
    const f=facade(a,x,y,z+s*d/2,angle)
    for(const t of [-1,1]){
      for(const u of [t*7.77,t*2.57]){
        f.box(u,8.72,.09,.72,17.44,.4,'#ffe2cd',a.brick)
        for(const dv of [8.18,14.91])f.box(u,dv,.24,.83,.14,.28,'#cf947f',a.brick)
        for(const j of [-1,0,1])f.box(u+j*.207,16.11,.3,.124,2.25,.115,'#ffceae',a.brick)
        f.box(u,17.43,.135,.92,.19,.59,'#86543f')
        f.box(u,.55,.167,.89,1.1,.46,stone,a.stone)
      }
      f.box(t*(8.1+r)/2,.5,.073,8.1-r,1,.27,stone,a.stone)
      f.box(t*(8.1+r)/2,1.04,.145,8.1-r,.134,.22,'#705542')
      for(const [v,h] of [[2.66,2.52],[7.56,2.74],[12.88,3.66]])sash(f,a,t*5.27,v,h,t<0)
      const wing=facade(a,x,y,z+5.62*s,angle)
      for(let j=0;j<5;j++)sash(wing,a,t*(10.1+j*3.82),2.73,2.51,j%3===0)
    }
    sash(f,a,0,7.56,2.74,true)
    if(s<0)plaque(a,x,y+clockPlaque.height,z-d/2)
    else sash(f,a,0,12.88,3.66)
    for(const u of [-5.15,0,5.15]){
      f.box(u,17.04,-.19,4.6,.13,.69,'#6d4943')
      for(const t of [-1,1])f.box(u+t*1.62,17.19,-.19,1.33,.22,.65,'#ffddbc',a.brick)
    }
    const end=facade(a,x+s*8.1,y,z,s*pi/2)
    for(const u of [-4.22,-1.4,1.4,4.22])for(const v of [7.56,12.88])sash(end,a,u,v,v>10?3.65:2.74)
  }
}
