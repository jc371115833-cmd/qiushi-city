import type {Campus} from '../campus'
import {abovePad} from '../grades'
import {abs,sin,cos,clamp,rect,type V2,type Point} from '../../math'

// Way 288874058. Origin is the head of the surveyed entrance walk
// (1449950316). All interiors, including seat numbers, are for play.
export const SCIENCE=288874058,SX=-251.2,SZ=-435.1
export const scienceSpot=(u:number,d:number)=>({x:SX+u,z:SZ-d})
export const localScience=(p:V2)=>({u:p.x-SX,d:SZ-p.z})
export const sciencePoint=(u:number,d:number):Point=>[SX+u,SZ-d]
export const scienceCourt:Point[]=[[-275.91,-425.85],[-263.72,-422.42],[-222.07,-421.74],[-221.96,-440.39],[-275.26,-438.47]]
export const terrace=2.31,wingHeight=14.28,towerHeight=20.78
export const firstDoor=2.19,hallDoor=8.64,frontStage=30.31,stageEnd=36.78
export const roomHalf=10.77
export const lobbyHalf=10.33
export const inScience=(x:number,z:number,extra=0)=>z<=SZ-firstDoor+.12+extra&&z>SZ-stageEnd-extra&&abs(x-SX)<(z>SZ-hallDoor?lobbyHalf:roomHalf)+extra
export const insideScience=(p:V2&{y:number},extra=0)=>inScience(p.x,p.z,extra)&&abovePad(p)<(p.z>SZ-hallDoor?6.54:10.3)
export const atHall=(p:V2&{y:number})=>insideScience(p)&&p.z<SZ-hallDoor
export const atTerrace=(p:V2&{y:number})=>abs(p.x-SX)<27.88&&p.z<SZ+8.39&&p.z>SZ-firstDoor&&abovePad(p)>.23&&abovePad(p)<6.55

// y is relative to the building pad. The lobby sits level with the back
// aisle. Each curved riser separates two concentric rows in auditorium 117.
export const rowSizes=[15,16,17,18,18,19,19,19,20,20,21,21]
export const fanD=43,frontR=17.24,rowRun=1.241,rowRise=.1215
export const pit=terrace-rowSizes.length*rowRise,stageY=pit+.61
export const rowR=(i:number)=>frontR+i*rowRun
export const rowY=(i:number)=>pit+i*rowRise
export const arcD=(u:number,r:number)=>fanD-Math.sqrt(r*r-u*u)
export const rowBoundary=(i:number,u:number)=>arcD(u,rowR(i)+rowRun*.5)
export const desk={u:-3.91,d:33.36,w:1.256,l:.684}
export const stageSteps=[-7.26,7.26]
export const stageRun=1.527,stageWidth=2.66
export const seatPitch=.662
export type AuditoriumSeat={u:number;d:number;h:number;angle:number;row:number;number:number;index:number;block:number}
export const seats:AuditoriumSeat[]=[]
export const seatRows=rowSizes.map((n,i)=>{
  const radius=rowR(i),middle=n%2?9:10,side=(n-middle)/2
  const row:AuditoriumSeat[]=[]
  for(let j=0;j<n;j++){
    const block=j<side?-1:j>=side+middle?1:0
    const angle=((j-(n-1)/2)*seatPitch+block*1.487)/radius
    const seat={u:radius*sin(angle),d:fanD-radius*cos(angle),angle,h:rowY(i),row:i+1,number:j+1,index:seats.length,block}
    seats.push(seat);row.push(seat)
  }
  return row
})
export const frontStairs={start:-8.17,end:-2.91,u:-.123,w:8.74,n:14}
export const sideStairs={start:14.24,end:19.5,d:-4.563,w:3.305,n:14}
export const leftSteps={start:9.27,end:14.53,u:-26.371,w:2.332,n:14}
export const lWing:Point[]=[[-23.6,10.8],[-10.33,2.91],[-10.33,-4.57],[-21.666,5.84],[-23.267,-8.96],[-27.54,-9.27]]
export const tower:Point[]=[[-21.666,5.84],[-10.33,-4.57],[-11.07,-19.64],[-24.362,-19.33]]
export const piers=[[-22.8,-9.73],[-18.286,-6.986],[-13.73,-4.3],[-23.416,-3.284],[-24.057,2.678],[-24.442,8.474]]
export const pots=[[-4.358,-2.31],[4.104,-2.31],[-8.716,1.44],[9.6,1.44],[24.84,-1.73]]
export const boxAt=(u:number,d:number,w:number,l:number)=>rect(SX+u,SZ-d,w,l)
type Stair={start:number;end:number;n:number}
const climb=(v:number,f:Stair)=>terrace*Math.ceil(clamp((v-f.start)/(f.end-f.start-.213))*f.n)/f.n
export function scienceFloor(x:number,z:number,from=0){
  if(x<SX-27.7||x>SX+22||z>SZ+8.28||z<SZ-stageEnd)return 0
  const u=x-SX,d=SZ-z
  if(d>hallDoor-.02&&abs(u)<roomHalf+.09){
    if(d>=frontStage)return stageY
    if(d>=frontStage-stageRun&&abs(abs(u)-stageSteps[1])<stageWidth/2+.03)
      return pit+.122*Math.ceil(clamp((d-frontStage+stageRun)/(stageRun-.21))*5)
    const r=Math.hypot(u,fanD-d)
    return rowY(clamp(Math.round((r-frontR)/rowRun),0,rowSizes.length))
  }
  const a=frontStairs,b=sideStairs,c=leftSteps
  let h=0
  if(d>=a.start&&d<=a.end+.03&&abs(u-a.u)<a.w*.5+.03)h=climb(d,a)
  if(u>=b.start&&u<=b.end+.03&&abs(d-b.d)<b.w*.5+.03)h=climb(u,b)
  if(d>=c.start&&d<=c.end+.03&&abs(u-c.u)<c.w*.5+.03)h=climb(d,c)
  return h<=from+.327?h:0
}

export function scienceSolids(w:Campus,outline:Point[]){
  const fill=(u0:number,u1:number,d0:number,d1:number,h:number,tag:string,base=-1,limit=0)=>
    w.solid(boxAt((u0+u1)/2,(d0+d1)/2,u1-u0,d1-d0),h,tag,base,limit)
  const local=(poly:Point[])=>poly.map(([u,z])=>sciencePoint(u,-z))
  const wing='邵逸夫科学馆',stairs='邵科馆台阶'
  w.solid([outline[0],...outline.slice(1,10),sciencePoint(-23.315,8.96),sciencePoint(-23.485,6.87),sciencePoint(-roomHalf-.01,6.87),
    sciencePoint(-roomHalf-.01,stageEnd),sciencePoint(roomHalf,stageEnd),sciencePoint(roomHalf,.05)],wingHeight,wing)
  w.solid(local(tower),towerHeight,'玻璃幕墙',terrace)
  w.solid(local([[-21.666,5.84],[-10.33,-4.57],[-10.33,-10.76],[-23.49,-10.74]]),terrace,'梯厅')
  w.solid(local(lWing),terrace,'架空外廊',terrace-.365)
  for(const [u,d] of piers)w.solid(boxAt(u,d,.565,.565),terrace,'平台立柱')
  for(const [u,d] of pots)w.solid(boxAt(u,d,.793,.793),terrace+.92,'苏铁')
  // Parapets use narrow vertical strips even where the deck spans a bicycle bay.
  function rail([x,z]:Point,[u,v]:Point,h=terrace+.972){
    const k=.097/Math.hypot(u-x,v-z),a=(v-z)*k,b=(x-u)*k
    w.solid(local([[x-a,z-b],[x+a,z+b],[u+a,v+b],[u-a,v-b]]),h,'混凝土栏板',terrace-.12)
  }
  rail(lWing[0],lWing[1]);rail(lWing[0],lWing[5])
  fill(-10.33,27.85,-2.91,hallDoor,terrace,'邵科馆平台')
  fill(-10.33,10.81,-.636,hallDoor,wingHeight,wing,6.22)
  fill(-10.33,10.56,-2.616,.11,6.338,'入口雨篷',5.934)
  fill(-roomHalf,roomHalf,hallDoor,stageEnd,wingHeight,wing,9.421)
  fill(-lobbyHalf-.43,-lobbyHalf,firstDoor,hallDoor,6.32,'门厅')
  fill(lobbyHalf,roomHalf+.04,firstDoor,hallDoor,6.32,'门厅')
  for(const sign of [-1,1]){
    const wall=(u:number,d:number,width:number,len:number,h:number,tag:string,base=-1)=>
      w.solid(boxAt(u*sign,d,width,len),h,tag,base)
    wall((lobbyHalf+1.91)/2,firstDoor,lobbyHalf-1.91,.101,6.238,'玻璃门')
    wall((roomHalf+1.367)/2,hallDoor,roomHalf-1.367,.248,9.428,'117 报告厅')
    wall(8.71,5.76,1.06,2.588,terrace+.985,sign<0?'签到台':'会场资料')
    wall(9.613,7.873,.81,.81,terrace+.847,'盆栽')
    wall(4.103,5.412,.493,.493,6.38,'门厅方柱')
    wall(1.344,9.281,.075,1.031,terrace+2.372,'木门')
    wall(1.934,1.695,.08,1.035,terrace+2.38,'玻璃门')
    wall(9.61,35.749,2.347,2.182,9.421,'舞台侧墙')
    wall(5.752,36.041,6.61,1.45,9.421,'银幕墙')
  }
  fill(-1.91,1.91,firstDoor-.044,firstDoor+.044,6.26,'玻璃过梁',terrace+2.442)
  fill(-1.407,1.407,hallDoor-.117,hallDoor+.117,9.422,'报告厅过梁',terrace+2.453)
  fill(-lobbyHalf,lobbyHalf,firstDoor-.03,firstDoor+.03,6.2,'步行区',-1,.365)
  fill(-10.35,-4.493,-2.85,-2.654,terrace+.972,'平台栏板')
  fill(4.247,19.394,-2.85,-2.654,terrace+.972,'平台栏板')
  fill(19.5,22.11,-6.221,-2.84,terrace,'侧梯平台')
  fill(19.5,22.11,-6.22,-6.041,terrace+.972,'栏板')
  fill(21.964,22.11,-6.22,-2.767,terrace+.972,'栏板')
  fill(22.11,27.83,-2.857,-2.668,terrace+.972,'栏板')
  fill(27.63,27.85,-2.857,.09,terrace+.972,'栏板')
  fill(-27.66,-23.023,14.53,16.44,terrace,'外廊平台')
  fill(-27.66,-27.49,14.52,16.38,terrace+.87,'外廊扶手')
  fill(-27.66,-22.867,16.21,16.43,terrace+.87,'外廊扶手')
  for(const stair of [frontStairs,sideStairs,leftSteps]){
    const forward='u' in stair,center=forward?stair.u:stair.d
    const strip=(a:number,b:number,t:number,v:number,h:number,r=0)=>
      forward?fill(t,v,a,b,h,stairs,-1,r):fill(a,b,t,v,h,stairs,-1,r)
    strip(stair.start,stair.end,center-stair.w/2,center+stair.w/2,terrace+.179,.365)
    for(const s of [-1,1])for(let i=0;i<7;i++){
      if(stair===sideStairs&&s>0)continue
      const x=center+s*(stair.w/2+.113),step=(stair.end-stair.start)/7
      strip(stair.start+i*step,stair.start+(i+1)*step,x-.113,x+.113,terrace*(i+.5)/7+.954)
    }
  }
  fill(-roomHalf,roomHalf,hallDoor,frontStage,pit,'报告厅地坪')
  fill(-roomHalf,roomHalf,frontStage,stageEnd,stageY,'报告台')
  fill(-8.602,8.602,35.278,stageEnd,9.422,'银幕墙')
  w.solid(boxAt(desk.u,desk.d,desk.w,desk.l),stageY+1.18,'讲台')
  // One short chord per group of seats. Both aisles and all row passages
  // remain physically open. Never cast a solid across an aisle.
  for(const row of seatRows)for(const block of [-1,0,1]){
    const bank=row.filter(s=>s.block===block)
    for(let i=0;i<bank.length;i+=3){
      const a=bank[i],b=bank[Math.min(i+2,bank.length-1)],r=rowR(a.row-1)
      const at=(edge:number,v:number)=>sciencePoint((r+v)*sin(edge),fanD-(r+v)*cos(edge))
      const lo=a.angle-.308/r,hi=b.angle+.308/r
      w.solid([at(lo,-.215),at(lo,.242),at(hi,.242),at(hi,-.215)],a.h+1.005,'报告厅座椅')
      if(a.row===1)w.solid([at(lo,-.893),at(lo,-.516),at(hi,-.516),at(hi,-.893)],a.h+.758,'弧形长桌')
    }
  }
}
