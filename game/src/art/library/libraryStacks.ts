import {type Geo,type P3} from '../core/mesh'
import {type Front} from '../core/front'
import {stackEnd,stackRoof,stackPylons,stairCores} from '../../world/buildings/hillHalls'
import {cos,sin,TAU,rng,sample} from '../../math'

type Window=(f:Front,u:number,y:number,d:number,w:number,h:number,bright?:boolean)=>void
const coolGrey='#b5b2a8',white='#eceae1',rim='#96988f',aluminium='#cdcbc0',sill='#a29e95'

// Revolved paraboloid with a feed horn, three stays, a mounting pedestal and
// ribbed back. Aim obliquely over the corner of the west service tower.
function dish(f:Front,g:Geo,m:Geo,u:number,y:number,d:number,r:number,az:number,tilt:number){
  const c=cos(az),s=sin(az),ct=cos(tilt),st=sin(tilt)
  const centre=y+1.408*r
  const p=(i:number,rad:number,h=rad*rad*.269):P3=>{
    const a=cos(i*TAU/24)*rad*r,b=sin(i*TAU/24)*rad*r,t=h*r*ct-b*st
    return f.at(u+a*c+t*s,centre+b*ct+h*r*st,d-a*s+t*c)
  }
  f.line(g,[u,y,d],[u,centre,d],r*.079,'#555c60',10)
  f.box(g,u,y+.22,d,r,.44,r,'#a7a69e')
  for(let i=0;i<24;i++){
    const a=p(i,1),b=p(i+1,1)
    for(let j=1;j<=3;j++){
      const t=j/3,l=t-1/3,e=p(i,l),v=p(i+1,l),a=p(i,t),b=p(i+1,t)
      if(j>1){m.quad(e,a,b,v,'#d4d5d2');m.quad(v,b,a,e,'#999c98')}
      else {m.tri(e,a,b,'#d1d4d1');m.tri(e,b,a,'#979896')}
      if(!(i%2))g.rod(e,a,.042,.026,'#828383',4,false)
    }
    m.rod(a,b,.024,.024,rim,4,false)
    if(!(i%8))m.rod(a,p(0,0,.927),.026,.026,aluminium,4,false)
  }
  g.rod(p(0,0,.862),p(0,0,1.04),r*.081,r*.047,'#62686b',8)
}

export function bookStacks(f:Front,g:Geo,tile:Geo,m:Geo,glass:Window){
  const w=f.len,random=rng(5108)
  // Both outside piers are taller than the stacks. The recessed cores,
  // service pipes and perforated railings read as a continuous dark notch.
  f.box(tile,w/2,11.466,.029,w-.426,22.96,.077,'#e6dfd1',4.41)
  f.box(g,w/2,.37,.155,w,.717,.341,'#948e81')
  f.box(tile,w/2,23.411,.21,w-6.264,1.335,1.35,'#c7c1b4',3.615)
  f.box(g,w/2,stackRoof-.047,.134,w-6.125,.103,1.74,'#bcb6a9')
  f.box(g,w/2,22.666,.218,w-6.231,.152,1.22,'#908e85')
  f.box(g,w/2,22.445,.077,w-6.231,.372,.117,'#b5ab9c')
  for(const [index,u] of stackPylons.entries()){
    const sign=index===0?1:-1
    f.box(tile,u,stackEnd*.5,-4.63,6.771,stackEnd,10.898,white,4.126)
    f.box(g,u,stackEnd-.108,-4.63,6.99,.294,11.121,aluminium)
    f.box(tile,u+sign*4.13,26.94,-6.07,7.97,6.85,8.11,'#dad8ce',4.25)
    f.box(g,u+sign*4.13,30.294,-6.07,8.147,.168,8.21,'#bcbdb8')
    f.box(g,u,stackEnd-.576,.853,6.765,.331,.125,'#d2d1c8')
    for(const side of [-1,1]){
      const x=u+side*2.445
      f.box(g,x+side*.566,15.11,.901,.163,29.948,.353,'#d1ccc3')
      for(let i=0;i<5;i++){
        const h=3.32+i*5.364
        f.face(g,x,h,.847,1.178,3.807,'#4e555a')
        glass(f,x,h,.856,1.049,3.638)
        f.box(g,x,h-1.931,.932,1.268,.099,.26,coolGrey)
        f.box(m,x,h+.437,.882,1.154,.063,.073,aluminium)
      }
      for(let j=0;j<4;j++)f.line(g,[u+sign*(1+j*.89),30.14,-1.974],[u+sign*(1+j*.89),28.221-random()*.94,-1.974],.048,'#94948b',5)
    }
    f.line(m,[u+sign*3.991,.2,.639],[u+sign*3.991,28.071,.639],.086,'#95948c')
    f.line(m,[u+sign*3.991,28.071,.639],[u+sign*3.991,28.628,-2.082],.087,'#95948c')
  }
  for(const u of stairCores){
    f.face(g,u,11.71,.106,8.426,22.22,'#595954')
    for(const sign of [-1,1]){
      f.box(tile,u+sign*4.144,11.431,.43,.425,22.846,1.012,'#d5cabb',3.67)
      f.line(m,[u+sign*3.619,.19,.941],[u+sign*3.619,21.925,.941],.086,aluminium)
      f.line(m,[u+sign*3.619,21.918,.941],[u+sign*2.86,22.647,.941],.085,aluminium)
    }
    for(let j=0;j<9;j++){
      const y=.297+j*2.478
      for(const i of [-1,0,1])glass(f,u+i*2.219,y+1.323,.144,2.127,1.981)
      f.box(g,u,y,.536,7.923,.272,.939,'#afa599')
      f.box(tile,u,y+.413,.819,7.934,.731,.279,'#c7beb0',3.91)
      f.box(g,u,y+.83,.846,8.013,.091,.341,'#9d948a')
      f.box(m,u,y+1.192,.918,7.917,.052,.05,'#c7c6bf')
      for(let i=-4;i<=4;i++)f.box(m,u+i*.901,y+.992,.912,.036,.437,.036,'#bdbab3')
    }
  }
  const a=stairCores[0],b=stairCores[1]
  for(const [l,r,n] of [[7.024,a-4.326,8],[a+4.299,b-4.299,9],[b+4.326,w-7.024,8]]){
    const step=(r-l)/n
    for(let i=0;i<n;i++){
      const u=l+(i+.5)*step,t=i%2?1.169:1.141
      f.box(tile,u-step*.5,11.628,.218,.439,21.983,.311,i%2?white:'#ded9cb',3.912)
      f.box(g,u-step*.5+.268,11.514,.079,.061,21.995,.048,'#b0a99e')
      for(let j=0;j<9;j++){
        const h=1.59+j*2.474
        f.face(g,u,h,.081,t+.159,1.753,sample(random,['#65635b','#747063','#857c70']))
        glass(f,u,h,.105,t,1.599)
        f.box(g,u,h-.842,.177,t+.255,.093,.342,sill)
        if((j===6||j===7)&&(i===0||i===1)&&l<10){
          f.box(g,u-.943,h-.789,.301,.792,.588,.47,'#e4dfcd')
          m.rod(f.at(u-1.04,h-.798,.531),f.at(u-1.04,h-.798,.559),.205,.205,'#535d5a',10)
        }
      }
    }
  }
  // Plant room and two microwave dishes visible from the mountain paths.
  f.box(tile,19.514,26.429,-12.124,16.832,5.26,10.262,'#d7d3c4',4.17)
  f.box(g,19.514,29.112,-12.124,17.106,.192,10.47,aluminium)
  for(let i=-3;i<=3;i++)glass(f,19.514+i*2.175,27.021,-6.937,2.024,2.343,true)
  f.line(g,[8.228,29.791,-15.821],[8.228,35.004,-15.821],.066,'#76787c')
  dish(f,g,m,3.433,30.41,-5.085,1.496,1.93,.681)
  dish(f,g,m,25.7,24.147,-3.226,1.902,-1.025,.618)
  dish(f,g,m,30.692,24.147,-3.717,1.018,-1.128,.534)
  for(let i=0;i<5;i++){
    const x=w-11.33-2.148*i
    m.rod(f.at(x,23.81,-3.17),f.at(x,24.871,-3.17),.299,.299,aluminium,9)
    f.box(g,x,24.907,-3.17,.811,.089,.781,rim)
  }
}
