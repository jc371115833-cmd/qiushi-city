import * as T from 'three'
import {Batch,Geo,canvasMap,flatMat,type P3} from '../core/mesh'
import {sin,cos,type Point,rng,PI} from '../../math'
import {seatRows,rowBoundary,rowY,frontStage,hallDoor,roomHalf,seatPitch} from '../../world/buildings/scienceHall'
import {lectureFinish,mahogany,wood,brass} from './lectureFinish'
import type {Surfaces} from '../core/surfaces'

function numbers(){
  const map=canvasMap(1024,1024,c=>{
    c.textAlign='center';c.textBaseline='middle'
    for(let row=0;row<12;row++)for(let j=0;j<21;j++){
      const x=j*48,y=row*84
      c.fillStyle='#271c21';c.fillRect(x,y,48,84)
      c.fillStyle='#d3c7b0'
      c.font='bold 18px Arial';c.fillText(String(row+1).padStart(2,'0'),x+24,y+21)
      c.fillRect(x+6,y+37,36,2)
      c.font='bold 28px Arial';c.fillText(String(j+1),x+24,y+58)
    }
  })
  return flatMat({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.365})
}
// Rounded upper corners, a slight rake and a separate timber cap. The
// same master mesh is reused for every chair. The labels are one atlas.
function theatreChair(){
  const seat=new Geo(),clay='#837888',trim='#514453'
  const outline:Point[]=[[-.269,.349],[.269,.349],[.298,.891]]
  for(const side of [1,-1])for(let j=0;j<=5;j++){
    const a=(side===1?j:5-j)*PI/10
    outline.push([side*(.195+.103*cos(a)),.893+.103*sin(a)])
  }
  outline.push([-.298,.891])
  const at=([u,h]:Point,q:number):P3=>[u,h,.129+.125*(h-.334)+q]
  const fill=(a:Point,b:Point,lo:number,hi:number,tint:string)=>seat.quad(at(a,lo),at(b,lo),at(b,hi),at(a,hi),tint)
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length]
    fill(a,b,-.069,.027,clay)
    fill(a,b,.027,.053,trim)
    seat.tri(at(a,.053),at(b,.053),at([0,.69],.053),'#a29aaa')
    seat.tri(at(a,-.069),at([0,.69],-.098),at(b,-.069),'#908497')
  }
  seat.box(0,.389,-.055,.509,.108,.379,'#807283')
  seat.box(0,.33,-.046,.532,.049,.377,trim)
  seat.box(0,.181,.009,.141,.336,.124,'#453a39')
  seat.box(0,.045,.009,.474,.066,.322,'#362c2e')
  for(const side of [-1,1]){
    seat.box(side*.282,.423,.013,.041,.41,.163,'#3b3435')
    seat.box(side*.29,.607,-.032,.07,.089,.43,'#363036')
    seat.box(side*.29,.639,-.045,.073,.044,.438,'#704642')
    seat.box(side*.14,.421,.199,.039,.192,.029,'#574751')
  }
  return seat.geometry()
}
export function auditoriumSeats(s:Surfaces,root:T.Group,b:Batch){
  const mat=lectureFinish(),g=b.get(mat.plain),carpet=b.get(mat.carpet),glow=b.get(s.lit)
  const digits=b.get(numbers()),r=rng(157)
  const chairs=new T.InstancedMesh(theatreChair(),mat.plain,seatRows.flat().length)
  const rot=new T.Matrix4(),hue=new T.Color()
  const n=54,width=roomHalf*2
  const edge=(row:number,k:number,front=false):P3=>{
    const u=width*k/n-roomHalf
    const d=front?(row===0?frontStage:rowBoundary(row-1,u)):(row===seatRows.length?hallDoor-.03:rowBoundary(row,u))
    return [u,rowY(row),-d]
  }
  for(let i=0;i<=seatRows.length;i++){
    for(let j=0;j<n;j++){
      const a=edge(i,j),bb=edge(i,j+1),c=edge(i,j+1,true),d=edge(i,j,true)
      carpet.quad(a,bb,c,d,'#87434a',[a[0]*.45,a[2]*.45,bb[0]*.45,c[2]*.45])
      if(i===seatRows.length)continue
      const high=(p:P3):P3=>[p[0],rowY(i+1),p[2]]
      const strip=(p:P3):P3=>[p[0],p[1]+.001,p[2]+.034]
      g.quad(bb,a,high(a),high(bb),'#653236')
      g.quad(high(a),high(bb),strip(high(bb)),strip(high(a)),'#c08867')
      if(Math.abs(j+.5-n/2)===9.5||j===3||j===n-4){
        const bar=(p:P3,y:number):P3=>[p[0],p[1]+y,p[2]-.012]
        glow.quad(bar(bb,.046),bar(a,.046),bar(a,.063),bar(bb,.063),'#ffe0ae')
      }
    }
  }
  for(const row of seatRows)for(const a of row){
    const {angle,u,d,h,index}=a
    rot.makeRotationY(angle).setPosition(u,h,-d)
    chairs.setMatrixAt(index,rot)
    const tone=.92+r()*.131
    chairs.setColorAt(index,hue.setRGB(tone,tone,tone))
    const point=(x:number,y:number,z:number):P3=>[u+cos(angle)*x+sin(angle)*z,h+y,-d-sin(angle)*x+cos(angle)*z]
    g.flat(u,h+.006,-d,.601,.428,'#552931',angle)
    const no=(x:number,y:number)=>point(x,y,.185+.125*(y-.334))
    digits.quad(no(-.028,.813),no(.028,.813),no(.028,.907),no(-.028,.907),'#ffffff',
      [((a.number-1)*48+2)/1024,1-(a.row*84-2)/1024,(a.number*48-2)/1024,1-((a.row-1)*84+2)/1024])
    if(a.row!==1)continue
    const box=(y:number,z:number,w:number,h:number,l:number,color:string)=>g.box(...point(0,y,z),w,h,l,color,angle)
    box(.397,-.853,seatPitch,.719,.054,mahogany)
    box(.709,-.714,seatPitch,.059,.461,wood)
    box(.743,-.714,seatPitch,.023,.457,'#663334')
    box(.719,-.946,seatPitch,.017,.019,brass)
    box(.094,-.831,seatPitch,.147,.093,'#43212a')
    if(index%2===1)continue
    const v=point(.134,.76,-.698)
    g.flat(v[0],v[1],v[2],.219,.297,'#fff2dd',angle+.082)
    g.pole(...point(-.151,.756,-.846),.039,.041,.159,'#b0c2c6',8)
    g.pole(...point(-.151,.909,-.846),.042,.021,.036,'#c6d2d6',8)
    g.pole(...point(-.151,.942,-.846),.021,.021,.021,'#b83f38',8)
    g.pole(...point(-.151,.792,-.846),.044,.044,.066,'#f1ebdf',8)
  }
  root.add(chairs)
}
