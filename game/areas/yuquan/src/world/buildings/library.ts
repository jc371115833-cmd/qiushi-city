import {type Point,type V2,abs,clamp,max,min,rect} from '../../math'
import type {Campus} from '../campus'
import {abovePad} from '../grades'

// The entrance is at the top of the existing eight exterior steps. u grows
// towards the north wing, d grows towards the stacks behind the front desk.
// Room numbers follow the library directory. Internal distances, doors and
// stairs are a reconstruction for play, not a campus evacuation plan.
export const LIB_X=2,LIB_Z=-504
export const libPoint=(u:number,d:number)=>({x:LIB_X+u,z:LIB_Z-d})
export const localLibrary=(p:V2)=>({u:p.x-LIB_X,d:LIB_Z-p.z})
export type Floor=1|2|3|4|5
export const levels=[.7545,1.5945,4.24,7.37,10.50,13.63,16.76] as const
export const lobby=levels[1]
export const floors:Floor[]=[1,2,3,4,5]
export const roomLabels=['','入馆大厅','200 流通借阅大厅','301 自修室 · 300 教师研究生阅览室','401 理工科参考书阅览室','501 报刊阅览室']
export const liftStop={u:-7.16,d:16.5}
export const stackD=27.46
export const libraryBox=(u:number,d:number,w:number,l:number)=>rect(2+u,-504-d,w,l)
export const inLibrary=(x:number,z:number,extra=0)=>z<=-503.88+extra&&z>=-555.2-extra&&abs(x-2)<(z> -517.14+extra?21.81:32.45)+extra
export const insideLibrary=(p:V2&{y:number},extra=0)=>inLibrary(p.x,p.z,extra)&&abovePad(p)<(p.z> -517?9.65:16.75)
export const libFloor=(y:number):Floor=>y<2.92?1:y<5.805?2:y<8.935?3:y<12.065?4:5
export interface Flight{u:number;w:number;from:number;to:number;count:number;bottom:0|1|2|3|4;top:Floor}
export const flights:Flight[]=[
  {u:0,w:33.6,from:3.25,to:5.72,count:7,bottom:0,top:1},
  {u:0,w:7.72,from:11.21,to:17.68,count:17,bottom:1,top:2},
  {u:0,w:4.47,from:38.2,to:31.72,count:17,bottom:1,top:2},
  {u:19.02,w:3.58,from:18.64,to:25.39,count:19,bottom:2,top:3},
  {u:22.8,w:3.58,from:25.39,to:18.64,count:19,bottom:3,top:4},
  {u:19.02,w:3.58,from:18.64,to:25.39,count:19,bottom:4,top:5}
]
export function treadHeight(s:Flight,d:number){
  const k=clamp((d-s.from)/(s.to-s.from-Math.sign(s.to-s.from)*.214))
  return levels[s.bottom]+Math.ceil(k*s.count)*(levels[s.top]-levels[s.bottom])/s.count
}
export function libraryStep(x:number,z:number,y:number,ceiling=false){
  const u=x-2,d=-504-z
  let result=ceiling?Infinity:0
  if(d<0||d>38.26||u>24.8||u< -16.82)return result
  for(const s of flights){
    if(abs(u-s.u)>s.w*.5+.051||d<min(s.from,s.to)-.019||d>max(s.from,s.to)+.019)continue
    const h=treadHeight(s,d)
    if(ceiling){if(h-.18>y-.004)result=min(result,h-.18)}
    else if(h<y+.235)result=max(result,h)
  }
  return result
}
export type Fitting='column'|'sofa'|'board'|'desk'|'staff'|'shelf'|'catalogue'|'chairTable'|'sideDesk'|'partition'|'case'|'turnstile'|'pot'|'group'|'printer'|'screen'|'directory'|'lift'|'newspaper'|'lamp'|'bench'|'stand'|'stanchion'|'balcony'
export type Layout={level:Floor,u:number,d:number,w:number,l:number,h:number,base:number,kind:Fitting,id:number}
export const furnishings:Layout[]=[]
export const shelves:Layout[]=[]
export function rangeMark(id:number){
  if(id>=48)return '参 '+String(id-47).padStart(2,'0')
  const shelf=id%24
  const letter=(id<24?0:13)+Math.floor(shelf/2)+(shelf===23?1:0)
  return String.fromCharCode(65+letter)+(shelf===23?1:shelf%2+1)
}
export const libWalls:Layout[]=[]
export const slabs:{level:Floor,u:number,d:number,w:number,l:number,h:number}[]=[]
function add(kind:Fitting,level:Floor,u:number,d:number,w:number,l:number,h:number,id=0,base:number=levels[level]){
  const box={kind,level,u,d,w,l,h,base,id}
  furnishings.push(box)
  if(kind==='shelf')shelves.push(box)
  if(kind==='partition'||kind==='balcony')libWalls.push(box)
  return box
}
function wall(level:Floor,x1:number,x2:number,d1:number,d2:number,h:number=levels[level+1]-levels[level],id=0,base:number=levels[level]){
  add('partition',level,(x1+x2)*.5,(d1+d2)*.5,x2-x1,d2-d1,h,id,base)
}
// Cut openings in each solid slab. The floor finish, room plan and collision
// all use the same rectangles, including the open stacks and gallery.
type Area=[number,number,number,number]
function slab(level:Floor,main:Area,holes:Area[]=[],h:number=levels[level]){
  let parts=[main]
  for(const [x1,x2,d1,d2] of holes){
    const next:Area[]=[]
    for(const [a,b,c,d] of parts){
      if(x1>=b||x2<=a||d1>=d||d2<=c){next.push([a,b,c,d]);continue}
      if(c<d1)next.push([a,b,c,d1])
      if(d>d2)next.push([a,b,d2,d])
      if(a<x1)next.push([a,x1,max(d1,c),min(d2,d)])
      if(b>x2)next.push([x2,b,max(d1,c),min(d2,d)])
    }
    parts=next
  }
  for(const [a,b,c,d] of parts)slabs.push({level,u:(a+b)*.5,d:(c+d)*.5,w:b-a,l:d-c,h})
}
function entrance(){
  slab(1,[-21.48,21.48,-.33,3.34],[],levels[0])
  slab(1,[-21.48,21.48,5.72,13.68],[[ -3.86,3.86,11.21,13.72]])
  slab(1,[-24.4,24.4,stackD,51.2],[[ -2.235,2.235,31.72,38.2]])
  for(const side of [-1,1]){
    const end=side*16.89
    add('partition',1,end,6.44,.21,13.47,4.43,0,.42)
    add('partition',1,side*9.86,0,13.92,.209,3.424,2,levels[0])
    add('partition',1,side*10.38,13.34,12.986,.22,2.65)
    for(const a of [4.48,10.74,16.48]){
      add('column',1,side*a,6.88,.825,.825,3.49,1)
      add('column',1,side*a,12.23,.784,.784,3.49)
    }
    add('directory',1,side*4.48,6.334,.669,.23,2.29)
    add('sofa',1,side*7.38,8.58,3.32,.974,.987)
    add('pot',1,side*9.68,8.76,.463,.463,1.54)
    add('turnstile',1,side*2.18,1.84,.222,1.047,1.035,side,levels[0])
    add('turnstile',1,side*.773,1.84,.223,1.047,1.035,side,levels[0])
    add('case',1,side*9.73,2.69,4.341,.592,1.015,side,levels[0])
    add('sideDesk',1,side*13.72,10.52,3.712,1.132,1.09,side)
    add('stanchion',1,side*12.87,9.09,1.69,.08,.92)
  }
  add('printer',1,14.69,7.42,.823,.738,1.533)
  add('pot',1,-15.2,7.45,.529,.529,1.35)
  add('board',1,-13.79,7.65,1.718,.35,1.992)
}
function stackRoom(){
  // The lower two decks have a single connection at the rear stairs.
  for(const level of [1,2] as const){
    for(const side of [1,-1]){
      add('partition',level,side*24.12,39.38,.22,23.87,2.904)
      for(let j=0;j<6;j++)for(let n=0;n<2;n++){
        const id=(level===2?0:24)+(side===-1?0:12)+j*2+n
        add('shelf',level,side*(6.17+3.095*j),32.98+10.564*n,.661,7.263,2.096,id)
      }
      add('pot',level,side*21.29,49.52,.649,.649,1.793)
    }
    add('partition',level,0,50.8,48.21,.22,2.91)
    if(level===2){
      for(const side of [-1,1])add('partition',2,side*17.17,stackD,13.9,.219,3.13)
      wall(2,-6.4,6.4,stackD-.11,stackD+.11)
    }else wall(1,-24.11,24.11,stackD-.11,stackD+.11)
  }
}
function circulation(){
  slab(2,[-32.5,32.5,13.33,51.19],[[-3.86,3.86,13,17.68],[-2.235,2.235,31.72,38.2]])
  add('desk',2,0,24.39,10.4,1.514,1.037)
  for(const u of [-2.791,2.83])add('staff',2,u,25.664,.674,.768,1.781)
  add('staff',1,13.224,11.472,.63,.78,1.726)
  add('staff',1,-13.889,11.472,.63,.78,1.726)
  add('catalogue',2,-11.84,22.55,1.91,.924,1.453)
  add('catalogue',2,11.84,22.55,1.91,.924,1.453)
  for(const sign of [-1,1]){
    add('pot',2,sign*5.99,24.27,.562,.562,1.641)
    add('column',2,sign*11.42,19.64,.726,.726,2.96)
    add('stand',2,sign*7.221,27.44,.188,.882,1.217)
    add('stand',2,sign*9.65,27.44,.188,.882,1.217)
    add('partition',2,sign*18.21,13.4,28.72,.25,3.14)
    add('partition',2,sign*28.21,stackD,8.09,.222,3.14)
    add('partition',2,sign*28.117,40,7.98,25,3.13)
  }
  for(const a of [-29.86,-24.949,-20.04])add('case',2,a,25.42,3.356,.73,1.284,0)
  for(const a of [-29.02,-23.52,-17.95]){
    add('bench',2,a,15.57,3.798,.944,.939)
    add('pot',2,a+2.296,15.76,.574,.574,1.434)
  }
  add('partition',2,26.634,19.02,.12,11.2,3.12,1)
  add('group',2,29.58,18.14,3.821,3.77,1.02)
  add('screen',2,29.13,21.575,2.57,.42,2.25)
}
function reading(){
  for(const level of [3,4,5] as const){
    const cut:Area[]=level===4?[[20.99,24.59,18.64,25.39],[-10.28,10.28,30.7,39.77]]:[[17.23,20.81,18.64,25.39]]
    slab(level,[-32.5,32.5,13.34,46.95],cut)
    // South-east wing. Two banks of desks, a central aisle and the
    // shelves on the side opposite the windows face the reading gate.
    wall(level,-32.38,-12.61,26.984,27.223)
    wall(level,-12.726,-12.52,13.38,17.612)
    wall(level,-12.726,-12.52,20.01,27.15)
    for(const d of [17.62,19.96])add('stand',level,-12.602,d,.881,.151,1.027,1)
    for(let j=0;j<5;j++)for(const d of [15.965,21.089])
      add('chairTable',level,-16.276-3.188*j,d,2.325,3.379,.943,2*j+(d>19?1:0))
    for(let j=0;j<4;j++){
      if(level===5)add('newspaper',level,-16.245-4.17*j,25.15,.767,2.994,1.271,j)
      else if(level===4)add('shelf',level,-16.245-4.17*j,25.029,.672,3.242,2.181,j+48)
      else add('bench',level,-16.245-4.17*j,25.799,3.282,.907,.977)
    }
    for(const sign of [-1,1]){
      add('column',level,sign*11.344,23.66,.684,.682,2.97)
      add('partition',level,sign*27.16,35.962,10.811,17.51,3.13)
    }
    wall(level,-32.37,-21.72,13.278,13.429,3.131,3)
    wall(level,-21.72,32.46,13.278,13.429)
    wall(level,-32.33,32.37,46.4,46.72)
    wall(level,-32.37,-21.69,44.51,46.42)
    wall(level,21.69,32.37,44.51,46.42)
    add('partition',level,29.17,20.18,6.041,13.662,3.13)
    add('case',level,1,15.33,5.42,.761,1.156,level)
    add('pot',level,4.491,15.35,.622,.632,1.658)
    if(level===4){
      add('sideDesk',level,10.19,17.11,5.915,1.23,1.15,411)
      add('printer',level,14.188,17.08,.9,.99,1.482)
    }else add('sofa',level,11.449,15.411,5.232,1.03,1.106)
    const door=level===3?-4.813:4.813
    wall(level,-12.62,door-1.527,26.984,27.223)
    wall(level,door+1.527,17,26.984,27.223)
    wall(level,17,21.794,29.975,30.18)
    wall(level,16.83,17,27.03,30.167)
    for(const sign of [-1,1]){
      for(const d of [32.57,38.659,43.927])for(const u of [14.196,18.538]){
        if(level===3||level===4)add('shelf',level,sign*u,d,.687,3.789,2.106,52+(u>15?1:0))
        else add('chairTable',level,sign*u,d,2.325,3.379,.946,1)
      }
      for(let j=0;j<4;j++)add('chairTable',level,sign*(1.978+2.844*j),43.13,2.325,3.379,.946,3)
      if(level!==4)for(let j=0;j<2;j++)add('group',level,sign*5.948,32.24+j*5.93,3.608,3.621,1.014)
    }
    if(level===4){
      for(const sign of [1,-1]){
        add('balcony',4,sign*10.343,35.255,.11,9.247,1.107)
        add('balcony',4,0,35.235+sign*4.601,20.704,.11,1.107)
      }
    }
  }
}
function stairs(){
  for(const s of flights){
    if(!s.bottom)continue
    const {u,w,from,to,top,bottom}=s
    const low=levels[bottom],high=levels[top]
    for(const side of [-1,1]){
      add('balcony',top,u+side*(w*.5+.084),(from+to)*.5,.133,abs(to-from)+.174,high-low+1.024,0,low)
    }
    if(bottom>=2||s===flights[2])add('balcony',top,u,from+Math.sign(from-to)*.067,w,.121,1.024,0,high)
  }
  add('partition',2,22.784,21.96,3.587,6.773,3.13)
  for(const level of [2,3,4,5] as const)add('lift',level,liftStop.u,14.572,3.608,2.162,2.985,level)
  add('lift',1,liftStop.u,12.497,3.608,1.548,2.56,1)
}
entrance();stackRoom();circulation();reading();stairs()

export function libraryShell(w:Campus,p:Point[]){
  // Keep the measured outer envelope, free only the accessible rooms.
  w.solid([p[0],p[1],p[2],p[9],p[10],p[11]],23.8,'楼宇',16.538)
  w.solid([p[4],p[5],p[6],p[7]],9.711,'图书馆门廊',5.19)
  const box=(a:number,b:number,c:number,d:number,h:number,name:string,below=-1,radius=0)=>
    w.solid(libraryBox((a+b)*.5,(c+d)*.5,b-a,d-c),h,name,below,radius)
  box(-21.584,21.584,.32,13.3,.46,'图书馆地坪')
  box(-31.94,31.94,13.3,51.12,.46,'图书馆地坪')
  box(-16.92,16.92,-.022,.162,3.91,'步行入馆',0,.354)
  box(-3.01,3.01,-.14,.072,5.236,'入口横梁',3.594)
  box(-21.95,21.95,0,12.96,5.21,'门廊天花',4.994)
  for(const sign of [-1,1]){
    const a=sign<0?9:2,b=sign<0?10:1,c=sign<0?11:0
    w.solid([p[a],p[b],p[c],[2+sign*32.05,p[c][1]]],17,'图书馆侧翼')
    box(sign<0?-22.32:16.95,sign<0?-16.95:22.32,0,13.51,5.33,'门厅边墙')
    box(sign<0?-32.81:32.05,sign<0?-32.05:32.81,13.29,51.42,17,'图书馆侧墙')
    box(sign<0?-32.67:4,sign<0?-4:32.67,12.18,13.41,16.69,'图书馆前墙',-1)
    box(sign<0?-4:3.86,sign<0?-3.86:4,11.14,17.71,5.34,'楼梯栏板')
  }
  w.solid([p[0],p[11],[-56.46,-555.01],[60.11,-555.01]],17,'图书馆后墙')
  box(-32.68,32.68,13.32,stackD,lobby,'首层基座')
  box(-32.68,32.68,27.21,51.13,.493,'书库地坪')
  box(-32.03,-24.11,stackD,51.35,4.24,'书库端墙')
  box(24.11,32.03,stackD,51.35,4.24,'书库端墙')
  // Door lintels block jumps and camera booms, while leaving a full
  // 2.2 m opening below each sign. They are not obstacles on the floor map.
  for(const s of [-1,1])box(s*8.42-1.95,s*8.42+1.95,27.31,27.59,7.18,'书库门楣',6.486)
  for(const f of [3,4,5]){
    const h=levels[f],u=f===3?-4.813:4.813
    box(-12.85,-12.30,17.33,20.25,h+3.13,'阅览门楣',h+2.184)
    box(u-1.636,u+1.636,26.85,27.2,h+3.13,'阅览门楣',h+2.174)
  }
  for(const {u,d,w:width,l,h} of slabs)w.solid(libraryBox(u,d,width,l),h,'图书馆楼板',h-.193)
  for(const v of furnishings)w.solid(libraryBox(v.u,v.d,v.w,v.l),v.base+v.h,'图书馆 · '+v.kind,v.base)
}
