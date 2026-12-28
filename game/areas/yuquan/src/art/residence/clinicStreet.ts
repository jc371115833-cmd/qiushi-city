import {Front} from '../core/front'
import {type Zone,contact,steel,chalk,soot} from '../retail/shopfront'
import {clinicBeds,planeAvenue,northMedian,crossingPoles} from '../../world/buildings/international'
import {shopPlanes} from '../../world/streets/highStreet'
import {type Point,rng,sin,cos} from '../../math'

function planting(k:Zone){
  const {g,stone,green,finish}=k,r=rng(191)
  for(const [a,b,w,h] of clinicBeds){
    const f=new Front(a,b),u=f.len/2
    f.box(stone,u,h*.51,0,f.len,h*.991,w,'#c0b4a4',1.8)
    f.box(g,u,h-.053,0,f.len+.19,.162,w+.19,'#e0d2bd')
    f.box(finish,u,h+.031,0,f.len-.257,.054,w-.354,'#65573c')
    for(const s of [-1,1]){
      for(let i=1;i<f.len;i+=1.246)f.box(finish,i,h/2,s*w/2,.014,h-.217,.01,'#817466')
      f.box(green,u,h+.187,s*w*.274,f.len-.338,.312,w*.315,'#87a541',1.491)
    }
    for(let j=0;j<f.len/1.018;j++){
      const [x,,z]=f.at(j*1.018+.417,h,0)
      green.ellipsoid(x,h+.293+r()*.124,z,.716,.353+.14*r(),.741,r()<.286?'#8e4d37':'#68862f',7,4)
    }
    contact(f,k,u,.048,0,f.len+3.67,w+2.992)
  }
  for(const [a,b] of northMedian){
    const f=new Front(a,b),u=f.len*.5
    f.box(g,u,.146,0,f.len,.233,1.201,'#baa997')
    f.box(g,u,.259,0,f.len-.16,.049,1.05,'#655746')
    for(const s of [-1,1])f.box(finish,u,.258,s*.558,f.len,.093,.142,'#d2cab3')
    const n=Math.round(f.len/5)
    for(let i=0;i<n;i++){
      const t=(i+.5)*f.len/n,l=f.len/n
      f.box(green,t,.49,0,l+.021,.488,1.094,i%3?'#718831':'#883a36',1.917)
      for(let j=0;j<6;j++){
        const [x,,z]=f.at(t-l*.5+l*(j+.5)/6,.583,0)
        green.ellipsoid(x,.642,z,.562,.145+r()*.081,.555,i%3?j%2?'#81a33b':'#95ab45':'#904637',8,4)
      }
    }
    for(const s of [-1,1]){
      for(let i=0;i<5;i++)f.box(finish,u+s*(u+.53+i*.571),.065,0,.149,.018,1.425,'#e4b542')
      f.box(g,u+s*(u+.057),.226,0,.128,.371,1.273,'#d6cab1')
      for(const q of [-.431,0,.431])f.box(finish,u+s*(u+.13),.225,q,.027,.227,.159,'#3a4140')
    }
  }
}
function pavement(k:Zone){
  const {g,finish,metal}=k
  for(const [x,z] of [...planeAvenue,...shopPlanes.filter(p=>p[0]>505)]){
    g.box(x,.067,z,1.68,.11,1.675,'#ada492')
    finish.flat(x,.128,z,1.433,1.433,'#4b463c')
    for(const s of [-1,1])for(let i=-4;i<=4;i++){
      const l=Math.abs(i)<3?.211:.562
      metal.flat(x+s*(.692-l*.5),.131,z+.149*i,l,.047,'#767868')
    }
  }
  const bay=(x:number,z:number,yaw:number,n:number)=>{
    const p=(u:number,v:number):Point=>[x+u*cos(yaw)+v*sin(yaw),z+v*cos(yaw)-u*sin(yaw)]
    for(const s of [-1,1])g.stripe(p(-2.88,s*1.067),p(n*5.76-2.88,s*1.067),.105,.078,'#efc457')
    for(let i=0;i<=n;i++){
      const u=i*5.76-2.88
      g.stripe(p(u,-1.115),p(u,1.116),.094,.077,'#efd164')
    }
  }
  bay(589.941,-389.544,.019,8)
  bay(645.539,-390.436,.022,1)
  bay(659.437,-390.885,.041,8)
  bay(713.521,-393.091,.048,4)
  bay(600.671,-401.529,.005,6)
  bay(648.444,-401.767,.0087,4)
  bay(676.819,-402.15,.047,6)
  for(let i=-8;i<=8;i++)g.flat(637.424+.012*i,.088,-396.468+i*.887,4.571,.411,'#eee9cf',.016)
  for(const s of [-1,1])g.flat(637.419+s*3.735,.085,-396.482-3.31*s,.291,6.394,'#e9e6ce',.016)
  for(const [a,b] of [[[581.788,-388.097],[647.648,-389.146]],[[656.313,-389.152],[737.014,-392.976]],
      [[591.99,-403.346],[667.577,-403.904]],[[667.64,-403.908],[729.72,-406.82]]] as [Point,Point][]){
    const f=new Front(a,b)
    f.box(finish,f.len/2,.072,0,f.len,.101,.116,'#b4ac9c')
  }
}

function fixtures(k:Zone){
  const {g,metal,stone,finish,bright}=k
  for(const [x,z] of crossingPoles){
    metal.pole(x,.053,z,.185,.135,.886,soot,8)
    g.pole(x,.616,z,.104,.079,5.472,'#dba63b',8)
    for(const s of [-1,1]){
      metal.rod([x,5.53,z],[x+s*.845,5.866,z],.041,.041,soot,6)
      metal.box(x+s*.813,5.959,z,.627,.127,.252,soot)
      bright.box(x+s*.817,5.871,z,.592,.073,.222,'#fff2c8')
    }
  }
  for(const x of [644.981,646.548,656.655,658.212]){
    const z=-385.37
    stone.pole(x,.043,z,.353,.281,.168,'#a6a5a2',12)
    stone.ellipsoid(x,.437,z,.344,.346,.344,'#b2b0a8',14,8)
    k.shadow.flat(x,.061,z,1.562,1.564,'#342f28')
  }
  const x=658.101,z=-382.946
  g.box(x,.639,z,.594,1.21,.668,'#a53427')
  finish.box(x,1.201,z,.616,.165,.686,'#383d42')
  finish.box(x-.314,1.083,z,.101,.299,.339,steel)
  // Open boom arm, keep the turn clear.
  for(let j=0;j<9;j++)metal.box(x-.392-j*.026,1.261+j*.539,z,.112,.541,.108,j%2?chalk:'#ba3326',0)
}
export function clinicStreet(k:Zone){
  planting(k);pavement(k);fixtures(k)
}
