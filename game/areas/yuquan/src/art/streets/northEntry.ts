import type * as T from 'three'
import {carriage,northEntry as gate,northCabins,northSplits} from '../../world/streets/north'
import {xixiPoint,roadway,xixiLights} from '../../world/streets/xixi'
import {PI} from '../../math'
import type {Surfaces} from '../core/surfaces'
import {type Batch,type P3,textPlate} from '../core/mesh'
import {Front} from '../core/front'
import {fenceRuns} from '../../world/streets/perimeter'
import {stoneInscription} from '../teaching/schoolMark'

const {pos,yaw}=gate
const at=(u:number,y:number,d:number):P3=>{const [x,z]=pos(u,d);return [x,y,z]}
const steel='#a5b4b9',milk='#e4e6dd',blue='#285182',navy='#18345e',dark='#253438'
export function northGround(b:Batch,s:Surfaces){
  const g=b.get(s.lines),road=b.get(s.asphalt)
  road.floor(carriage,.041,'#f0f0ef',3.79)
  const bar=(u:number,d:number,w:number,l:number,color=milk)=>g.flat(...at(u,.067,d),w,l,color,yaw)
  // Separation strips continue through the apron and align with the three traffic lanes.
  for(const {u,foot} of northSplits){
    for(const sign of [-1,1])bar(u+sign*.168,2.53,.081,foot?16.71:16.21)
    g.stripe(pos(u,-5.623),[774.458,-402.09-u*.88],.091,.061,milk)
  }
  for(const sign of [-1,1]){
    g.stripe(pos(sign*8.54,10.14),pos(sign*8.493,-4.5),.125,.062,milk)
    g.stripe(pos(sign*8.493,-4.5),[777.061,-402.279-sign*7.02],.12,.064,milk)
  }
  for(const offset of [-.14,.14])g.stripe(pos(-9.316,10.568+offset),pos(9.253,11.793+offset),.143,.064,milk)
  for(const u of [-4.364,0,4.315]){
    const out=u===4.315?-1:1,d=7.43
    bar(u,d,.214,4.079)
    for(const side of [-1,1])g.stripe(pos(u+.661*side,d+.824*out),pos(u,d+2.014*out),.197,.068,milk)
    if(u!==4.315){
      const a=u===0?1:-1
      bar(u+.413*a,d-.213,.999,.211)
      g.stripe(pos(u+.82*a,d-.236),pos(u+1.163*a,d+.455),.187,.068,milk)
      g.stripe(pos(u+.723*a,d+.149),pos(u+1.163*a,d+.455),.174,.068,milk)
    }
  }
  // The drainage grille is set into the kerb by Xixi Road.
  const a=pos(-10.146,13.078),c=pos(9.49,14.468)
  g.stripe(a,c,.535,.067,'#525d60')
  for(let i=0;i<138;i++){
    const u=-10.127+i*.142
    bar(u,13.074+(u+10.146)*.07079,i%7?.058:.115,.512,i%7?'#313c40':'#889092')
  }
  // A separate paint run keeps the two stop lines at the precise points
  // at which the vehicle controller stops the front bumpers.
  const junction=xixiLights[0]
  const mark=(a:number,c:number,offset:number,w:number,hue:string)=>{
    for(let t=a;t<c;t+=3.5){
      const end=Math.min(t+3.5,c)
      g.stripe([roadway(t,offset),t],[roadway(end,offset),end],w,.065,hue,1,.009)
    }
  }
  for(const side of [-1,1]){
    const z=junction.x+side*junction.half,stop=z+3.243*side
    for(let i=-8;i<=8;i++){
      const u=i*.911
      g.stripe(xixiPoint(z+.176*u-2.121,u),xixiPoint(z+.176*u+2.121,u),.478,.068,milk)
    }
    g.stripe(xixiPoint(stop),xixiPoint(stop+1.174*side,6.776*side),.307,.068,milk)
    for(const u of [1.683,4.984]){
      const tail=stop+side*11.585,head=tail-side*4.465
      g.stripe(xixiPoint(tail,u*side),xixiPoint(head,u*side),.195,.065,milk)
      for(const k of [-1,1])g.stripe(xixiPoint(head,u*side),xixiPoint(head+side*1.447,u*side+k*.39),.193,.067,milk)
    }
    for(const [a,c] of [[-566.9,junction.x-junction.half-3.16],[junction.x+junction.half+3.16,-28.713]]){
      mark(a,c,.129*side,.124,'#e9bd4a')
      mark(a,c,side*6.961,.105,milk)
      for(let t=a;t<c;t+=8.148)mark(t,Math.min(t+3.116,c),side*3.38,.117,milk)
    }
  }
}

export function northGateway(b:Batch,s:Surfaces,letters:T.Group){
  const g=b.get(s.plain),m=b.get(s.metal),f=b.get(s.masonry),glass=b.get(s.glass)
  // The name panel sits on the right wall of the street mouth. It is
  // independent of the blue signs over the four staffed lanes.
  const rightFacing=new Front(gate.posts[1],fenceRuns[6].at(-2)!)
  const center=5.796
  rightFacing.box(g,center,1.168,0,10.956,2.384,.41,'#85837b')
  for(let i=0;i<10;i++){
    const x=.366+(i+.5)*1.085
    rightFacing.box(f,x,1.536,0,1.072,1.518,.505,i%3?'#cbc5ae':'#cac5b4',2.365)
    rightFacing.box(f,x,.514,0,1.072,.483,.509,'#b3ad99',1.896)
    rightFacing.box(g,x,.128,0,1.085,.236,.572,'#595851')
    rightFacing.box(g,x,2.355,0,1.082,.109,.569,'#d4ccba')
    if(i%2===0)rightFacing.box(m,x+.51,.267,.29,.288,.048,.16,'#595a56')
  }
  rightFacing.box(f,11.325,1.287,0,.518,2.546,.613,'#b1afa0',1.807)
  rightFacing.box(g,11.325,2.576,0,.663,.101,.735,'#d3cebd')
  stoneInscription(letters,rightFacing,center,1.505,.284,7.821,1.292)
  // Grey stone piers on the street edge, with sliding steel gate leaves at rest.
  for(const side of [-1,1]){
    const u=gate.edge*side,d=side<0?11.67:13.23
    f.box(...at(u,1.299,d),1.479,2.551,1.72,'#aca99d',yaw,2.513)
    f.box(...at(u,2.594,d),1.528,.108,1.791,'#c8c3b7',yaw,2.19)
    for(const v of [-1,1]){
      g.box(...at(u,1.336,d+v*.862),1.169,2.097,.068,'#7b786c',yaw)
      f.box(...at(u,1.324,d+v*.877),1.107,2.036,.057,'#b3b1a5',yaw,1.4)
      const name=textPlate('北 门',.911,.411,{color:'#e5e6e4',border:'#b0b9c1',bg:'#163970',width:192})
      name.position.set(...at(u,1.767,d+v*.919));name.rotation.y=yaw+(v>0?0:PI);letters.add(name)
    }
    for(let i=0;i<9;i++){
      const x=side*(9.793-i*.16)
      m.box(...at(x,.729,d-.638),.076,1.332,.722,'#a8aba9',yaw)
      for(const v of [-1,1]){
        const a=d-.638+.338*v
        for(const dir of [-1,1])
          m.rod(at(x,.181,a),at(x+dir*.186*side,1.381,a),.022,.026,steel,5,false)
      }
      g.box(...at(x,.105,d-.638),.158,.134,.779,dark,yaw)
    }
    g.box(...at(u-.993*side,1.598,d+.131),.871,1.709,.072,'#14326d',yaw)
    for(const sign of [-1,1]){
      const label=sign===1?'校内通道':'车辆慢行'
      for(const [i,ch] of Array.from(label).entries()){
        const txt=textPlate(ch,.393,.411,{color:'#f5f6f2',width:64})
        txt.position.set(...at(u-side*.993+sign*.205,2.18-.39*i,d+.18));txt.rotation.y=yaw
        letters.add(txt)
      }
    }
  }
  for(const {u,d,w,l,foot} of northCabins){
    g.box(...at(u,.126,d),w+.38,.242,l+.384,'#98958c',yaw)
    g.box(...at(u,.739,d),w,1.042,l,navy,yaw)
    m.box(...at(u,1.083,d),w+.025,.074,l+.029,steel,yaw)
    glass.box(...at(u,1.931,d),w-.073,1.645,l-.077,'#45616f',yaw)
    for(const side of [-1,1]){
      for(const v of [-1,1])m.box(...at(u+side*(w-.113)/2,1.792,d+v*(l-.129)/2),.118,1.966,.129,'#354450',yaw)
      m.box(...at(u,1.928,d+side*(l/2-.071)),.064,1.836,.082,steel,yaw)
      m.box(...at(u+side*(w/2-.03),1.902,d),.063,1.885,.057,steel,yaw)
    }
    g.box(...at(u,2.703,d),w+.069,.384,l+.073,'#212a36',yaw)
    m.box(...at(u,2.94,d),w+.507,.201,l+.638,'#a6a8a2',yaw)
    m.box(...at(u,3.087,d),w+.565,.162,l+.684,'#3d4750',yaw)
    for(const v of [-1,1]){
      const txt=textPlate(foot?'人行通道':'车辆通道',w-.241,.283,{bg:'#18335b',width:256,color:milk})
      txt.position.set(...at(u,2.689,d+v*(l/2+.045)));txt.rotation.y=yaw+(v<0?PI:0);letters.add(txt)
    }
    g.box(...at(u,3.413,d-.187),.674,.448,.561,'#afb4ad',yaw)
    for(let i=0;i<4;i++)g.box(...at(u,3.302+i*.073,d+.101),.522,.035,.034,'#526269',yaw)
    if(!foot){
      const x=u+Math.sign(u)*.684
      m.box(...at(x,.578,d+1.197),.298,1.052,.356,'#c79551',yaw)
      for(let i=0;i<10;i++)g.rod(at(x,.991+.239*i,d+1.21),at(x,1.23+.239*i,d+1.216),.052,.052,i%2?'#bc423f':milk,5)
    }
  }
  for(const {u,from,to,foot} of northSplits){
    const N=foot?9:7
    for(let i=0;i<=N;i++){
      const d=from+(to-from)*i/N
      m.pole(...at(u,.061,d),.188,.139,.085,navy,7)
      for(let k=0;k<5;k++)g.pole(...at(u,.146+.151*k,d),.14-.014*k,.126-.014*k,.154,k%2?milk:blue,7)
      g.pole(...at(u,.895,d),.087,.072,.114,milk,7)
    }
    for(const h of [.322,.633,.894])m.box(...at(u,h,(from+to)/2),.076,.061,to-from,milk,yaw)
  }
  for(const sign of [-1,1]){
    const u=9.151*sign,d=-3.54
    for(const z of [-6.13,-.99])for(const x of [7.588,10.691])m.pole(...at(sign*x,.035,z),.063,.061,2.872,steel,7)
    for(const side of [-1,1]){
      const e=u+side*1.779
      const a=at(e,2.829,d-2.791),c=at(e,2.829,d+2.791)
      const tip=at(u,3.469,d)
      g.tri(side===1?c:a,side===1?a:c,tip,'#345184')
      const off=d+side*2.791
      g.tri(at(u-side*1.779,2.829,off),at(u+side*1.779,2.829,off),tip,'#38558c')
      g.box(...at(e,2.791,d),.068,.227,5.591,navy,yaw)
      g.box(...at(u,2.791,off),3.562,.227,.054,navy,yaw)
      m.rod(at(e,2.832,off),tip,.042,.035,steel,6)
      m.rod(at(e,2.832,off),at(u,2.735,d),.037,.033,steel,5)
    }
    m.box(...at(u,.641,-4.19),.267,1.184,1.842,'#a6afb2',yaw)
    g.box(...at(u,1.256,-4.19),.284,.049,1.855,dark,yaw)
    for(const side of [-1,1])g.box(...at(u,1.282,-4.19+side*.635),.168,.027,.22,'#83dbd5',yaw)
  }
  const heading=new Front(pos(-10.82,-6.29),pos(-7.32,-6.29))
  heading.panel(letters,1.75,2.699,.012,2.965,.313,'浙江大学  玉泉校区',{color:'#f3eee4',bg:navy,width:512})
}
