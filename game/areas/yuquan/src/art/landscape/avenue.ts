import * as T from 'three'
import {type Batch,type P3,textPlate,tint} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {type Point,line,distance,rng,PI,cos,sin,abs} from '../../math'
import {axis,avenuePoint,yugu,crossings,signals,busBays,bridgeRails,footpathPoles,yuguGardens,lightState,crossingBars} from '../../world/streets/yugu'
import {streetLamps,xixiLights} from '../../world/streets/xixi'
const paint='#eae4cf',stone='#c3c1b8',black='#333e40',zinc='#919b9e'
const run=(a:number,b:number,offset:number,fn:(p:Point,q:Point)=>void)=>{
  let p=avenuePoint(a,offset)
  for(const [x] of axis)if(x>a+.01&&x<b-.01){
    const q=avenuePoint(x,offset);fn(p,q);p=q
  }
  fn(p,avenuePoint(b,offset))
}
export function avenueGround(b:Batch,s:Surfaces){
  const g=b.get(s.lines),paving=b.get(s.paving),asphalt=b.get(s.asphalt)
  const stripe=(a:number,b:number,z:number,w:number,c:string,h=.057)=>
    run(a,b,z,(u,v)=>g.stripe(u,v,w,h,c))
  // The river bank pavement is behind a planting strip, with breaks at
  // the two bridges, bus bays and signal-controlled crossings.
  for(const d of [-1,1]){
    for(const [a,b] of d===1?[[-389,-9],[9,460],[475,601],[626,779]]:[[-386,-59],[27,459],[475,778]]){
      const inner=d===-1
      run(a,b,d*(inner?11.892:12.15),(p,q)=>paving.stripe(p,q,inner?9.22:10.31,.009,'#d3cfc8',3.64,.02))
      run(a,b,d*8.016,(p,q)=>asphalt.stripe(p,q,2.449,.023,'#e8e8e3',3.48,.03))
    }
    for(const [a,b] of [[-390,-21.4],[43.21,297.7],[302.58,454.77],[480.61,598.45],[629,777]]){
      stripe(a,b,d*.13,.116,'#e5b343')
      stripe(a,b,d*6.754,.112,paint)
      for(let x=a+.47;x<b-3.34;x+=8.48)stripe(x,x+3.32,d*3.429,.109,paint)
    }
    for(const light of crossings){
      const stop=light.x-d*(light.half+3.366)
      g.flat(stop,.067,yugu(stop,d*3.49),.376,6.84,paint)
      for(const center of [1.794,5.126]){
        const x=stop-d*8.932,z=yugu(x,d*center)
        g.flat(x,.067,z,5.218,.188,paint)
        for(const v of [-1,1])g.stripe([x+2.61*d,z],[x+1.09*d,z+.379*v],.212,.068,paint)
        if(center>3.5&&light.half>=10){
          g.flat(x-.31*d,.067,z+.323*d,.226,.788,paint)
          g.stripe([x-.36*d,z+.677*d],[x+.758*d,z+.677*d],.183,.068,paint)
          g.stripe([x+.758*d,z+.677*d],[x+.21*d,z+.969*d],.179,.068,paint)
        }
      }
      if(light.half<3){
        stripe(Math.min(stop-d*15,stop),Math.max(stop-d*15,stop),d*.78,.099,paint)
        for(let i=0;i<11;i++){
          const x=stop-d*i*1.421
          g.stripe(avenuePoint(x-d*.79,d*.129),avenuePoint(x,d*.782),.091,.065,paint)
        }
      }
    }
  }
  for(const light of crossings)for(const x of crossingBars(light)){
    if(light.half>25){
      const first=x<0?29.884:31.344,last=x<0?57.416:48.421
      for(let z=first;z<last;z+=1.038)g.flat(x,.069,z,5.334,.506,paint)
    }else{
      const z=yugu(x)
      for(let j=-9;j<=9;j++)g.flat(x,.069,z+j*.926,light.half<3?4.81:4.12,.472,paint)
    }
  }
  for(let j=-9;j<=9;j++)g.flat(-1.163+j*.958,.069,73.656,.474,4.94,paint)
  g.flat(-4.688,.069,77.569,6.883,.414,paint)
  for(let i=0;i<6;i++)g.flat(-1.341,.067,78.609+i*.871,.147,.87,'#e3b644')
  // Dashed guides pass through the wide eastern junction.
  for(let i=0;i<9;i++){
    const x=-12.409+i*5.361
    g.flat(x,.062,yugu(x,-.144),1.947,.161,paint,x<20.72?.258:.006)
  }
  // Pedestrian crossing of the Xinqiao entrance, parallel to Yugu Road.
  for(let j=-6;j<=6;j++)g.flat(467.46+j*.964,.069,26.989,.499,3.12,paint)
  for(const {x,side} of busBays){
    const z=yugu(x,side*9.626)
    paving.flat(x,.019,z,16.318,3.92,'#d9d3ca',0,3.82)
    for(let i=0;i<17;i++)g.flat(x-8+i,.069,z-side*1.252,.706,.18,'#cfa84f')
  }
  // Tactile paving across the long east pavement.
  for(const [a,b] of [[28,292],[309,455],[483,598]]){
    stripe(a,b,-11.783,.374,'#c5a66a',.046)
    for(const h of [-.09,0,.09])stripe(a,b,-11.783+h,.03,'#e2c58b',.052)
  }
}
function walkway(b:Batch,s:Surfaces){
  const g=b.get(s.plain),steel=b.get(s.metal),stonework=b.get(s.masonry)
  for(const [j,[a,c]] of bridgeRails.entries()){
    const len=distance(a,c),n=Math.round(len/2.12),small=j<2
    const dir=j%2?1:-1
    g.wall(a,c,.472,.134,.295,'#868783')
    stonework.wall(a,c,.347,.344,.245,'#a7a69f',1.375)
    g.wall(a,c,.181,1.018,.142,stone)
    for(let i=0;i<=n;i++){
      const [x,z]=line(a,c,i/n),end=!i||i===n
      g.box(x,.623,z,end?.407:.253,1.206,end?.417:.291,'#afaea7')
      g.box(x,1.234,z,end?.461:.301,.091,end?.467:.347,'#dbd7cc')
      g.box(x,1.319,z,end?.359:.232,.069,end?.363:.278,stone)
      if(i===n)continue
      const u=line(a,c,(i+.083)/n),v=line(a,c,(i+.917)/n)
      if(small){
        steel.wall(u,v,.115,.539,.093,black)
        for(let k=1;k<=9;k++){
          const [qx,qz]=line(a,c,(i+k/10)/n)
          steel.box(qx,.771,qz,.041,.547,.043,black)
        }
        g.wall(u,v,.597,1.04,.288,'#4b4540')
        g.wall(u,v,.527,1.214,.164,'#593e33')
        for(let k=0;k<5;k++){
          const [qx,qz]=line(a,c,(i+(k+.48)/5)/n)
          g.ellipsoid(qx+.045*dir,1.313,qz,.304,.17,.281,k%3?'#5a6834':'#854836',6,4)
        }
      }else if(j>=4){
        for(let k=1;k<5;k++){
          const [qx,qz]=line(a,c,(i+k/5)/n)
          g.box(qx,.712,qz,.124,.719,.114,'#c5c0b1')
        }
      }else{
        g.wall(u,v,.119,.642,.501,'#bbb9ac')
        g.wall(u,v,.177,.819,.086,'#dddacc')
      }
    }
  }
  for(const [x,z] of footpathPoles){
    steel.pole(x,.013,z,.108,.106,.761,'#666d6e',10)
    g.pole(x,.54,z,.109,.108,.097,'#f4e59a',10)
    steel.ellipsoid(x,.772,z,.108,.068,.108,zinc,10,4)
  }
}
function busStop(b:Batch,s:Surfaces,labels:T.Group,x:number,side:number,name:string){
  const z=yugu(x,side*10.337),g=b.get(s.plain),steel=b.get(s.metal),glass=b.get(s.glass)
  const face=side>0?PI:0
  function label(text:string,u:number,y:number,d:number,w:number,h:number,color:string,bg:string,sub=''){
    const sign=textPlate(text,w,h,{color,bg,sub,width:512,emissive:.367})
    sign.position.set(x+u*side,y,z+d*side);sign.rotation.y=face;labels.add(sign)
  }
  for(const t of [-1,1]){
    steel.pole(x+4.03*t,0,z,.112,.081,2.949,'#445c5e',9)
    steel.pole(x+t*4.03,0,z,.166,.141,.243,'#647275',9)
    g.box(x+2.41*t,.472,z,2.113,.081,.48,'#765338')
    for(const k of [-1,1])steel.box(x+2.41*t+k*.871,.241,z,.103,.479,.346,'#4d575b')
  }
  steel.box(x,2.907,z,9.116,.126,2.225,'#305554')
  steel.box(x,3.001,z,9.156,.084,2.233,'#647f77')
  glass.box(x,1.623,z+.477*side,7.721,2.324,.058,'#94abae')
  for(let j=-2;j<=2;j++)steel.box(x+j*1.909,1.601,z+.466*side,.089,2.563,.125,'#486566')
  label(name,0,2.737,-1.14,5.812,.647,paint,'#21685f',name==='浙大玉泉校区'?'ZHEJIANG UNIVERSITY · YUQUAN':'HANGZHOU BUS')
  for(let j=-2;j<=1;j++){
    const u=(j+.5)*1.914
    label(['玉古路','浙大玉泉','杭州公交','文明乘车'][j+2],u,2.253,.401,1.71,.289,'#f3f0df',j%2?'#35695d':'#39728b')
    g.box(x+u*side,1.552,z+.394*side,1.711,1.141,.056,'#edeee7')
    for(let i=0;i<6;i++){
      const h=1.09+i*.169
      g.box(x+(u+.561)*side,h,z+.35*side,.344,.091,.048,i%2?'#266a64':'#3f777c')
      g.box(x+(u-.199)*side,h,z+.35*side,1.027,.023,.044,'#878b7e')
    }
  }
}

export function avenue(b:Batch,s:Surfaces){
  walkway(b,s)
  const g=b.get(s.plain),steel=b.get(s.metal),leaves=b.get(s.bushes)
  const group=new T.Group(),labels=new T.Group()
  group.add(labels)
  for(const bay of busBays)busStop(b,s,labels,bay.x,bay.side,bay.name)
  const rand=rng(770)
  for(const [a,c] of yuguGardens)for(const sign of [-1,1]){
    if(a<0&&sign<0)continue
    const lane=sign*9.78
    const n=Math.max(1,Math.round((c-a)/6.4))
    for(let i=0;i<n;i++){
      const l=a+(c-a)*i/n+.14,h=a+(c-a)*(i+1)/n-.14
      if(busBays.some(v=>v.side===sign&&abs((l+h)/2-v.x)<10.6))continue
      if(sign===1&&h>455&&l<481)continue
      for(const k of [-1,1])g.wall(avenuePoint(l,lane+k*.612),avenuePoint(h,lane+k*.612),.155,.083,.161,'#aba99e')
      g.wall(avenuePoint(l,lane),avenuePoint(h,lane),1.135,.138,.178,'#555941')
      if(i%3===1)continue
      for(let j=l+.312;j<h-.06;j+=.562){
        const z=yugu(j,lane)
        leaves.ellipsoid(j,.253+rand()*.037,z+rand()*.119,.523,.246+rand()*.107,.518,
          tint(i%4?'#426437':'#773e3b',.75+rand()*.35),5,3)
      }
    }
  }
  // Horizontal signal heads, stop lines and the moving traffic run on one clock.
  const lights:{light:T.Mesh,phase:number,slot:number,pedestrian?:boolean}[]=[]
  const bulb=new T.SphereGeometry(.155,10,6)
  const colors=[0x62f6ae,0xffbe37,0xff3928].map(color=>new T.MeshBasicMaterial({color}))
  const xixiSignals=streetLamps.map(({x,z,side})=>({
    x,z,side,angle:-.174+(side>0?PI:0),phase:xixiLights[0].phase,junction:3
  }))
  for(const s of [...signals,...xixiSignals]){
    const {x,z,side,angle,phase,junction}=s
    const cross=junction===3
    const bx=cos(angle),bz=-sin(angle)
    const along=(t:number,y:number,d=0):P3=>[x+t*bx-d*bz*(cross?-1:1),y,z+t*bz+d*bx*(cross?-1:1)]
    if(cross&&side*(z-xixiLights[0].x)>0){
      // Short pedestrian heads face the walkers on the far kerb.
      steel.pole(x,0,z,.106,.081,3.325,'#454f50',9)
      steel.pole(x,0,z,.205,.172,.394,'#616760',9)
      g.box(...along(.14,2.679),.278,.978,.511,'#273439',angle)
      for(const slot of [0,2]){
        const l=new T.Mesh(bulb,colors[slot])
        l.position.set(...along(.34,slot===2?2.889:2.462));l.scale.setScalar(.832);group.add(l)
        lights.push({light:l,phase,slot,pedestrian:true})
      }
      continue
    }
    steel.pole(x,0,z,.149,.091,6.469,'#48514e',9)
    steel.pole(x,0,z,.264,.217,.364,'#48514e',9)
    steel.rod(along(0,5.821),along(6.287,5.821),.101,.078,'#596260',9)
    steel.rod(along(.03,4.75),along(2.345,5.805),.064,.051,'#64716b',8)
    g.box(...along(4.534,5.497),1.558,.627,.292,'#252f30',angle)
    for(let j=0;j<3;j++){
      const offset=4.017+(cross?j:2-j)*.487
      steel.rod(along(offset,5.497,.132),along(offset,5.497,.241),.209,.195,'#101916',10)
      g.box(...along(offset,5.743,.259),.406,.057,.375,'#252e2d',angle)
      const light=new T.Mesh(bulb,colors[j])
      light.position.set(...along(offset,5.497,.246));group.add(light)
      lights.push({light,phase,slot:j})
    }
    if(junction===0)continue
    if(cross){
      const sign=textPlate('西 溪 路',2.342,.719,{color:'#f9f9f1',bg:'#296852',border:'#bdcebd',sub:'XIXI  LU',width:384})
      sign.rotation.y=angle+PI/2
      sign.position.set(...along(.217,2.731,-1.237));labels.add(sign)
      g.box(...along(.155,2.735,-1.237),.103,.745,2.37,'#556d73',angle)
      const rear=sign.clone()
      rear.rotation.y+=PI;rear.position.set(...along(.091,2.731,-1.237));labels.add(rear)
      continue
    }
    const sign=textPlate('玉 古 路',2.48,.668,{color:'#f5f2e2',bg:'#216458',border:'#c4d5c9',sub:'YUGU  LU',width:448})
    sign.rotation.y=side<0?0:PI
    sign.position.set(x+1.288*side,2.41,z+side*.201);labels.add(sign)
    g.box(x+side*1.278,2.399,z+side*.202,2.536,.681,.093,'#456c68')
    sign.position.z-=side*.056
    const reverse=sign.clone()
    reverse.rotation.y+=PI
    reverse.position.z+=side*.112
    labels.add(reverse)
  }
  return {group,update:(x:number,z:number,time:number)=>{
    for(const sign of labels.children)sign.visible=(sign.position.x-x)**2+(sign.position.z-z)**2<117**2
    for(const {light,phase,slot,pedestrian} of lights){
      const state=lightState(time,phase)
      light.visible=(light.position.x-x)**2+(light.position.z-z)**2<163**2&&
        (pedestrian?(state===2?0:2):state)===slot
    }
  }}
}
