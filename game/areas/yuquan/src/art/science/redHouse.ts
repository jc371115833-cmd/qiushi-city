import {bayStart,bayEnd,redPiers,porchDepth,portico as t,redHouse,redHeight as eave,redRidge as ridge} from '../../world/buildings/zhiquan'
import {Front,fronts} from '../core/front'
import {type Zone,type ShopKit} from '../retail/shopfront'
import {labGlass} from '../teaching/labGlass'
import {TAU,sin,cos} from '../../math'
import {boomArms,zhiGarden} from './zhiGarden'

const clay='#c2886b',limestone='#cbbda6',frame='#252d31',shadow='#413533'

function windowBay(k:Zone,f:Front,u:number,w:number,ornament:boolean){
  for(const [y,h] of [[2.115,2.421],[6.705,2.872]]){
    f.face(k.g,u,y,.017,w+.154,h+.183,'#442e26')
    labGlass(f,k,u,y,.031,w,h,true,'#b8c1bf')
    for(const side of [-1,1]){
      f.box(k.finish,u+side*(w*.5+.064),y,.055,.08,h+.183,.123,shadow)
      f.box(k.finish,u,y+side*(h*.5+.021),.05,w+.083,.075,.103,frame)
    }
    f.box(k.finish,u,y+h*.259,.084,w+.04,.063,.087,frame)
    f.box(k.finish,u,y-h*.113,.081,.048,h*.765,.084,frame)
    f.box(k.g,u,y-.5*h-.094,.088,w+.212,.123,.196,limestone)
  }
  if(!ornament)return
  // Pale recessed relief panel between the two casements.
  const y=4.238
  f.face(k.g,u,y,.027,w+.118,1.746,limestone)
  f.face(k.finish,u,y,.032,w-.172,1.394,'#c1b199')
  for(const side of [-1,1]){
    f.box(k.finish,u+side*(w*.5+.032),y,.062,.069,1.78,.073,'#d9c8b5')
    f.box(k.finish,u,y+side*.838,.063,w+.053,.081,.072,'#d9c8b5')
    for(const v of [-1,1]){
      const x=u+v*(w*.5-.055),h=y+side*.752
      f.line(k.little,[x,h-.172*side,.08],[x-.161*v,h,.08],.041,'#decdb9',4)
    }
  }
}

// The parapet has real openings. A ring of quads runs from each octagonal
// opening out to the edge of its square, with a return into the gallery.
function piercedPanel(k:Zone,f:Front,u:number,w:number){
  const d=t.depth+.029,y=4.872
  const rim=(i:number,inside:boolean,z=d)=>{
    const a=TAU*i/8,s=cos(a),v=sin(a),m=Math.max(Math.abs(s),Math.abs(v))
    return f.at(u+s*(inside?.183:w*.502/m),y+v*(inside?.183:.332/m),z)
  }
  for(let i=0;i<8;i++){
    k.g.quad(rim(i,false),rim(i+1,false),rim(i+1,true),rim(i,true),i%2?'#d4c6b5':'#cdbfac')
    k.finish.quad(rim(i,true),rim(i+1,true),rim(i+1,true,d-.155),rim(i,true,d-.155),'#908674')
  }
}
function porch(k:Zone,f:Front){
  const width=bayEnd-bayStart
  f.face(k.g,t.u,4.609,.015,width+.369,8.41,'#483936')
  for(let j=0;j<t.steps;j++){
    const depth=porchDepth-t.tread*j,top=t.top*(j+1)/t.steps
    f.box(k.stone,t.u,top/2,depth*.5,width+1.46,top,depth,'#b8ada0',1.454)
    f.box(k.finish,t.u,top-.025,depth,width+1.476,.044,.041,'#e0d4c1')
  }
  for(const u of redPiers){
    f.box(k.brick,u,4.507,t.depth,t.pier,8.578,t.pier,clay,1.572)
    f.box(k.stone,u,.777,t.depth,t.pier+.067,.541,t.pier+.067,'#d7c6af',1.41)
    f.box(k.g,u,1.061,t.depth,t.pier+.091,.036,t.pier+.091,limestone)
  }
  for(let i=0;i<t.bays;i++){
    const u=redPiers[i]+.5*t.span
    for(const floor of [0,1]){
      const base=floor?4.568:t.top
      for(let j=0;j<3;j++){
        const x=u+(j-1)*1.065
        labGlass(f,k,x,base+1.723,.043,.981,3.29,true,floor?'#b3aaa0':'#aab7bc')
        f.box(k.finish,x-.527,base+1.708,.072,.073,3.408,.139,frame)
        f.box(k.finish,x,base+2.623,.071,1.03,.068,.158,frame)
      }
      f.box(k.finish,u,base+.109,.086,3.225,.169,.125,frame)
    }
    const n=5,w=(t.span-t.pier)/n
    for(let j=0;j<n;j++)piercedPanel(k,f,u-w*2+w*j,w)
    for(const s of [-1,1])f.box(k.metal,u+.41*s,1.807,.169,.044,.586,.077,'#d2c7ad')
    for(const h of [4.193,8.562]){
      f.box(k.bright,u,h,.776,.376,.042,.213,'#fff4d5')
    }
  }
  f.box(k.stucco,t.u,4.379,.757,width+.48,.337,1.573,'#b7a78e')
  f.box(k.g,t.u,5.264,t.depth,width,.14,.281,'#ddcfb8')
  f.box(k.g,t.u,8.929,.836,width+.657,.562,1.872,'#dbccb7')
  f.box(k.g,t.u,9.243,.821,width+.934,.113,2.121,'#874b36')
}

function canopy(k:Zone,f:Front){
  const half=6.183,d=-half
  const a=-.535,b=f.len+.535
  const p=(u:number,y:number,depth:number)=>f.at(u,y,d+depth)
  for(const s of [-1,1]){
    const l=s>0?a:b,r=s>0?b:a,edge=s*6.87
    k.stucco.quad(p(l,eave-.188,edge),p(r,eave-.188,edge),p(r,ridge,0),p(l,ridge,0),'#4c4947',[0,0,f.len/4,1.75])
    for(let j=0;j<16;j++){
      const y=eave-.188+(ridge-eave+.188)*(j/16)
      f.box(k.finish,f.len*.5,y,d+edge*(1-j/16),b-a,.058,.109,'#5d5652')
    }
    f.box(k.g,f.len/2,eave-.364,d+edge,f.len+1.122,.324,.149,'#4f4141')
    f.box(k.g,f.len/2,eave-.551,d+edge*.936,f.len+1.019,.082,.987,'#d6c8b1')
    const end=s>0?f.len:0
    const soffit=end+s*.529
    k.g.quad(p(soffit,eave-.212,edge),p(end,eave-.212,edge),p(end,ridge-.034,0),p(soffit,ridge-.034,0),'#4d4541')
    k.g.quad(p(end,eave-.212,-edge),p(soffit,eave-.212,-edge),p(soffit,ridge-.034,0),p(end,ridge-.034,0),'#4d4541')
    k.g.tri(p(end,eave-.18,edge),p(end,eave-.18,-edge),p(end,ridge,0),'#8b5140')
    for(const side of [-1,1])f.line(k.finish,[end+.48*s,eave-.216,d+edge*side],[end+.48*s,ridge,d],.091,'#665b55',5)
  }
  f.box(k.g,f.len*.5,ridge,d,f.len+1.224,.133,.316,'#706660')
}

export function redBuilding(kit:ShopKit){
  const walls=fronts(redHouse.p),face=walls[2]
  kit.zone(face,k=>{
    for(const [i,f] of walls.entries()){
      const mid=f.len*.5,gable=i%2===1
      f.face(k.brick,mid,(eave-.68)/2,0,f.len,eave+.342,clay,2.214)
      for(const [u,w] of i===2?[[bayStart/2,bayStart],[f.len-bayStart/2,bayStart]]:[[mid,f.len]]){
        f.box(k.stone,u,.378,.041,w,.927,.155,limestone,1.69)
        f.box(k.g,u,.857,.087,w,.056,.13,'#d2c9b9')
      }
      f.box(k.stucco,mid,eave-.69,.069,f.len,.49,.269,'#cbbaa1')
      f.box(k.g,mid,eave-.447,.09,f.len+.14,.186,.38,'#514745')
      if(i===2){
        for(const s of [-1,1])for(let j=0;j<6;j++)
          windowBay(k,f,mid+s*(bayEnd-mid+1.71+j*2.556),1.338,true)
        for(const u of [8.548,16.62,f.len-8.548,f.len-16.62]){
          f.box(k.brick,u,4.801,.071,.624,7.846,.213,clay,2.23)
          f.line(k.metal,[u-.377,.341,.138],[u-.377,9.213,.138],.069,'#694b3e')
        }
      }else{
        const count=gable?3:17
        for(let j=0;j<count;j++)windowBay(k,f,f.len*(j+.5)/count,gable?1.21:1.511,false)
      }
    }
    porch(k,face);canopy(k,face)
    zhiGarden(k,face)
  },91)
  return boomArms(kit)
}
