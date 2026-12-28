import * as T from 'three'
import {type DinerFinish} from './dinerFinish'
import {type Geo,type Batch,type P3,canvasMap,basicMat} from '../core/mesh'
import {Front} from '../core/front'
import {HALL,DEPTH,LEVEL,dinePoint,tables,roofAt,HEIGHT,roofPitch} from '../../world/dining/dining'
import {PI,rng} from '../../math'

const mid=DEPTH/2,beam='#372e26',black='#212125',base=LEVEL+.052
function rafters(f:Front,g:Geo,x:number,y:number,d:number,h:number,e:number,w:number,t:number,c:string){
  const len=Math.hypot(h-y,e-d),vz=(h-y)*t/len*.5,vy=(e-d)*t/len*.5
  const at=(j:number,k:number,s:number):P3=>f.at(x+s*w*.5,(j?h:y)+k*vy,-(j?e:d)+k*vz)
  for(const s of [-1,1]){
    g.quad(at(0,1,s),at(0,-1,s),at(1,-1,s),at(1,1,s),c)
    g.quad(at(0,s,-1),at(0,s,1),at(1,s,1),at(1,s,-1),c)
  }
}
// One camera-facing glow per actual bulb. All pendants share a single
// transparent draw, clipped by the rafters and the suspended ceiling.
function pendantHalos(){
  const map=canvasMap(96,96,c=>{
    const halo=c.createRadialGradient(48,48,0,48,48,48)
    halo.addColorStop(0,'#fffbecdf');halo.addColorStop(.193,'#fff5c787')
    halo.addColorStop(.354,'#ffd78c42');halo.addColorStop(.64,'#ffbf5014')
    halo.addColorStop(1,'#ffb74100')
    c.fillStyle=halo;c.fillRect(0,0,96,96)
  })
  const material=basicMat({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,opacity:.594})
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition=modelViewMatrix*vec4(position,1.);
      mvPosition.xyz+=vec3((uv-.5)*.951,.082);
      gl_Position=projectionMatrix*mvPosition;
    `)
  }
  return material
}
function timberRoof(f:Front,g:Geo,r:Geo,lit:Geo,halos:Geo){
  const random=rng(5663)
  const ridge=HEIGHT-.298,eave=roofAt(.192)-.298,clear='#d7dee4'
  for(const s of [-1,1]){
    const side=mid+s*8.708
    rafters(f,g,HALL/2,ridge+.069,mid,eave+.071,side,HALL-.273,.154,'#484748')
    for(let j=0;j<266;j++){
      const u=.339+j*.203
      rafters(f,r,u,ridge-.091,mid,eave-.095,side,.059,.224,clear)
    }
    // White fillets turn down between the deep window reveals.
    for(let j=0;j<14;j++){
      const x=j*HALL/14+(s>0?3.422:.481)
      f.box(g,x,6.868,-side+s*.184,.999,4.24,.179,'#4c5057')
      for(let i=-2;i<=2;i++)f.box(r,x+i*.205,6.904,-side+s*.267,.073,4.268,.212,clear)
    }
    f.box(g,HALL/2,5.102,-side+s*.144,HALL,.539,.312,'#d2ccbf')
    f.box(g,HALL/2,8.448,-side+s*.115,HALL,.687,.327,'#e8e8e4')
    f.box(g,HALL/2,8.762,-side+s*.273,HALL,.162,.357,beam)
  }
  for(let j=0;j<=8;j++){
    const d=mid+(j-4)*2.112,h=roofAt(d)-.519
    f.box(g,HALL/2,h,-d,HALL-.427,.185,.166,beam)
  }
  for(let j=0;j<12;j++){
    const u=2.077+j*4.529
    f.box(g,u,8.532,-mid,.207,.24,17.246,beam)
    const crown=HEIGHT-.681
    f.box(g,u,(crown+8.151)/2,-mid,.253,crown-8.151,.153,beam)
    for(const sign of [-1,1]){
      rafters(f,g,u,crown,mid,crown-8.577*roofPitch,mid+8.577*sign,.236,.193,beam)
      for(let i=0;i<3;i++){
        const d=mid+2.516*i*sign,end=d+1.892*sign,h=roofAt(end)-.702
        rafters(f,r,u,8.539,d,h,end,.134,.133,beam)
        f.box(r,u,(8.539+h)/2,-end,.131,h-8.535,.137,beam)
      }
    }
    for(let k=-2;k<=2;k++)f.box(r,u,8.523,-mid+3.271*k,.244,.262,.087,'#827058')
  }
  for(let j=0;j<23;j++)for(let k=0;k<9;k++){
    const u=1.596+j*2.244+random()*1.272,d=1.098+k*1.854+random()*.893
    const top=roofAt(d)-.313
    const h=7.232+random()*(Math.min(9.741,top-.36)-7.232)
    const [x,z]=dinePoint(u,d),radius=.071+.041*random()
    r.pole(x,h,z,.007,.006,top-h,black,4)
    r.pole(x,h+.052,z,.035,.024,.098,'#98764b',6)
    const center:P3=[x,h,z]
    lit.ellipsoid(x,h,z,radius,radius*1.103,radius,random()<.7?'#fffdf0':'#fff2d3',7,5)
    halos.quad(center,center,center,center,'#ffffff',[0,0,1,1],[0,1,0])
  }
}
function panelling(g:Geo,f:Front,exit:boolean){
  const random=rng(7924),colors=['#8e4e30','#a3633d','#7f452b','#af6e3f','#743f2a','#875231']
  for(let j=0;j<76;j++){
    const u=(j+.5)*DEPTH/76,offset=Math.abs(u-mid)
    const top=roofAt(u)-.351
    const bottom=offset<1.401?(exit?7.864:7.391):base
    f.box(g,u,(bottom+top)/2,1.013,DEPTH/76-.006,top-bottom,.129,colors[Math.floor(random()*colors.length)],1.914)
    f.box(g,u-.115,(bottom+top)/2,1.081,.013,top-bottom,.021,'#53311e')
  }
  for(const sign of [-1,1]){
    const u=mid+sign*1.475
    f.box(g,u,6.481,1.212,.16,3.192,.459,'#5a3423')
    f.box(g,u,6.452,.608,.263,3.172,.994,'#d3c2a1')
    f.box(g,mid+sign*5.03,5.906,1.296,6.266,.102,.416,'#865438')
    f.line(g,[mid,9.382,1.064],[mid+3.862*sign,7.72,1.064],.081,beam,6)
  }
  f.box(g,mid,7.943,1.204,3.065,.191,.488,'#6d3e27')
  f.box(g,mid,7.647,1.058,.641,.194,.039,'#25816b')
  if(!exit){
    f.box(g,mid,6.062,.546,2.749,2.781,.231,'#39271e')
    for(const s of [-1,1]){
      f.box(g,mid+s*.693,6.143,.68,1.308,2.516,.122,'#946043')
      f.box(g,mid+s*.159,6.027,.842,.039,.672,.075,'#e1c492')
    }
  }
}
function dishes(g:Geo,detail:Geo,glass:Geo,lit:Geo,f:Front){
  const r=rng(90166),steel='#b8bdc1'
  for(const sign of [-1,1]){
    const x=mid+sign*4.761
    f.box(g,x,base+.441,1.731,6.029,.861,1.057,'#764831',1.904)
    f.box(g,x,base+.876,1.761,6.132,.121,1.155,'#eee4d6')
    f.box(g,x,base+1.565,1.834,6.116,.089,.827,steel)
    f.box(lit,x,base+1.518,1.88,5.72,.034,.064,'#fff1d3')
    f.box(glass,x,base+1.382,2.193,5.983,.408,.041,'#dcebee')
    for(const d of [-1,0,1])f.box(detail,x+2.954*d,base+1.225,2.229,.029,.651,.039,steel)
    for(let i=-6;i<=6;i++){
      const u=x+i*.429
      const shade=['#ca7130','#7ba43e','#e6be54','#e4c581','#a74b2d','#b4c36b'][(i+7)%6]
      f.box(detail,u,base+.965,1.902,.421,.045,.543,steel)
      for(let k=0;k<2;k++){
        const [xx,y,zz]=f.at(u,base+.991,1.782+k*.235)
        detail.pole(xx,y,zz,.086,.135,.057,'#fff5dc',10)
        detail.pole(xx,y+.054,zz,.127,.11,.033,shade,9)
        for(let j=0;j<4;j++)detail.box(xx+.088*r()-.046,y+.094,zz+.097*r()-.058,.064,.047,.052,j===3?'#6b8b3d':shade,r()*PI)
      }
    }
    f.box(g,x,base+2.279,1.122,3.072,.711,.144,'#563a24')
  }
}
export function upperHall(root:T.Group,f:Front,room:Batch,fine:Batch,m:DinerFinish){
  const g=room.get(m.room),r=fine.get(m.room),lit=room.get(m.lit)
  const west=new Front(dinePoint(0,0),dinePoint(0,DEPTH)),east=new Front(dinePoint(HALL,DEPTH),dinePoint(HALL,0))
  timberRoof(f,g,r,lit,fine.get(pendantHalos()))
  panelling(g,east,false);panelling(g,west,true)
  dishes(g,r,room.get(m.glass),lit,west)
  west.panel(root,mid-4.761,base+2.284,1.205,2.844,.666,'二楼自选餐',{color:'#ffeed0',emissive:.68,width:384})
  west.panel(root,mid+4.761,base+2.284,1.205,2.844,.666,'风味明档',{color:'#ffeed0',emissive:.68,width:384})
}

export function hallTables(f:Front,b:Batch,small:Batch,m:DinerFinish){
  const woven=canvasMap(128,128,c=>{
    c.fillStyle='#6b543b';c.fillRect(0,0,128,128)
    for(let j=0;j<24;j++)for(let k=0;k<24;k++){
      const x=j*5.333,y=k*5.333
      c.fillStyle='#ceb088';c.fillRect(x+.51,y,2.936,5.38)
      c.fillStyle=(j+k)%2?'#ab8651':'#edc990';c.fillRect(x,y+.37,5.46,2.861)
    }
  })
  const cane=small.get(basicMat({map:woven,side:T.DoubleSide})),g=b.get(m.room),r=small.get(m.room),top=b.get(m.wood)
  for(const {u,d,y} of tables){
    if(y!==LEVEL)continue
    f.box(top,u,y+.784,-d,.961,.067,1.894,'#996f50',2.724)
    for(const a of [-1,1]){
      f.box(g,u+a*.416,y+.687,-d,.055,.141,1.735,beam)
      for(const side of [-1,1]){
        f.box(g,u+a*.416,y+.399,-d+side*.832,.061,.698,.064,beam)
        const x=u+.932*a,z=-d+side*.47,back=x+a*.283
        f.box(g,x,y+.514,z,.539,.029,.548,'#49392a')
        f.box(g,x,y+.555,z,.521,.076,.531,'#2e363d')
        for(const h of [-1,1]){
          f.box(g,back,y+.593,z+h*.251,.038,1.064,.041,beam)
          f.box(r,x-a*.224,y+.289,z+h*.242,.036,.468,.042,beam)
        }
        for(const h of [.624,1.093])f.box(g,back,y+h,z,.052,.053,.553,beam)
        const at=(v:number,h:number):P3=>f.at(back,y+h,z+v)
        cane.quad(at(-.236,.649),at(.236,.649),at(.236,1.068),at(-.236,1.068),'#c4baa6')
      }
    }
    if(d<3.23||d>14.5){
      const [x,z]=dinePoint(u,d)
      r.pole(x,y+.821,z,.117,.067,.043,beam,9)
      r.pole(x,y+.853,z,.018,.013,.393,'#b99052',6)
      r.pole(x,y+1.172,z,.147,.075,.076,'#caa265',10)
      small.get(m.lit).pole(x,y+1.162,z,.12,.116,.019,'#fff7dd',10)
    }
  }
}
