import {StandParts,white,clad,iron,rim,plaster,stone,charcoal} from './standParts'
import {type Batch,type P3,tint} from '../core/mesh'
import {type Surfaces} from '../core/surfaces'
import {front,terrace,rise,row,seatStart,rear,upper,office,stairFoot,stairHead,stairWidth,
  banks,wingHead,wingFoot,wingTop,wingTier,wingRow,wingFloor,seatHeight,chairCount,chairX} from '../../world/sports/stadium'
import {sin,rng} from '../../math'

function rostrum(p:StandParts){
  // Recessed base with strip lights/windows below the platform lip.
  p.slab(-16,16,front+.431,54.224,-.159,terrace-.376,'#dcdcd5')
  p.slab(-16,16,front,54.296,terrace-.55,terrace,white)
  p.box(p.flat,0,1.58,front+.419,31.62,.338,.084,'#534744')
  p.box(p.flat,0,1.411,front+.417,31.71,.054,.165,charcoal)
  for(let j=0;j<28;j++){
    p.box(p.glass,(j-13.5)*1.099,1.573,front+.364,1.038,.235,.045,j%3?'#3f4240':'#514c4b')
  }
  p.box(p.flat,0,terrace-.05,front-.029,32.184,.136,.191,clad)
  p.rail([-15.951,terrace,front+.083],[15.951,terrace,front+.083],.801,2.024,rim)
  // Two exterior flights rise towards the centre. From here the lower
  // concrete steps and the three aisles all face the track.
  for(const s of [-1,1]){
    const du=(stairFoot-stairHead)/12
    for(let j=0;j<12;j++){
      const t=stairFoot-j*du,h=(j+1)*terrace/12
      p.slab(s*(t-du-.01),s*t,front+.08,front+stairWidth-.08,-.072,h,stone)
      p.box(p.flat,s*t,h-.018,front+stairWidth/2,.051,.037,stairWidth-.16,clad)
    }
    p.slab(s*15.922,s*16.085,front,front+stairWidth,-.052,terrace)
    for(const d of [front+.069,front+stairWidth-.069]){
      p.slab(s*15.98,s*stairFoot,d-.079,d+.079,-.062,.447)
      for(const delta of [-.082,.082]){
        p.shell.quad(p.point(s*stairHead,.372,d+delta),p.point(s*stairFoot,.372,d+delta),
          p.point(s*stairFoot,.604,d+delta),p.point(s*stairHead,terrace+.499,d+delta),plaster)
      }
      p.tube([s*stairHead,terrace+.489,d],[s*stairFoot,.596,d],.107,white,4)
      p.rail([s*stairHead,terrace,d],[s*stairFoot,.145,d],.859,1.382,rim)
    }
    p.slab(15.833*s,16.087*s,front+stairWidth,54.229,-.042,terrace+1.149)
    p.slab(15.833*s,16.087*s,54.208,office,3.416,4.012)
    p.slab(15.833*s,16.087*s,rear,office,3.886,upper+.621)
    const x=15.961*s
    p.rail([x,terrace,front+stairWidth-.091],[x,upper,rear],.931,1.033)
    p.rail([x,upper,rear],[x,upper,office],.942)
    p.box(p.flat,x,terrace+1.161,53.014,.291,.043,2.096,clad)
  }
  for(let j=0;j<6;j++){
    const a=seatStart+row*j,d=a+row/2,h=seatHeight(j)
    const low=j<4?terrace-.175:3.526
    for(const s of [-1,1]){
      p.slab(s*1.074,s*13.233,a,a+row+.001,low,h,j<3?stone:'#b9bbb3')
      p.box(p.flat,s*7.146,h-.056,a-.004,12.21,.125,.061,j<3?clad:charcoal)
      if(j<3)for(let k=0;k<7;k++)p.box(p.flat,s*(2.076+k*1.831),h-.19,a-.005,.012,.343,.02,rim)
      else{
        p.box(p.flat,s*7.179,h+.264,d+.197,11.694,.092,.125,charcoal)
        for(let i=0;i<chairCount;i++)chair(p,chairX(i,s),h,d,i+j*7+s*73)
      }
    }
    for(const [l,r] of [[-15.834,-13.222],[-1.077,1.077],[13.222,15.834]]){
      for(let k=0;k<2;k++){
        const y=h-rise*(1-k)/2,z=a+k*row/2
        p.slab(l,r,z,z+row/2+.007,low,y,'#cdcec6')
        p.box(p.flat,(l+r)/2,y-.022,z+.005,r-l,.052,.056,clad)
      }
    }
  }
  p.slab(-16.079,16.079,rear,office+.07,4.036,upper,stone)
}
function chair(p:StandParts,x:number,y:number,d:number,variation:number){
  const blue=tint('#84c4de',1+.073*sin(variation*10.277))
  // Each moulded polypropylene shell has a folded lip and splayed
  // shoulders. A narrow gap separates the back from the seat pan.
  const strips=[
    [-.151,.347,.194],[-.143,.397,.232],[-.059,.422,.234],
    [.181,.391,.212],[.28,.418,.194],[.283,.484,.194],
    [.306,.718,.217],[.337,.765,.186],[.361,.751,.186],[.364,.695,.203]
  ]
  const wing=(j:number,s:number)=>{
    const [a,h,w]=strips[j]
    return p.point(x+s*w,y+h,d+a)
  }
  for(let j=0;j<strips.length-1;j++)if(j!==4)
    p.shell.quad(wing(j,-1),wing(j,1),wing(j+1,1),wing(j+1,-1),j===0?'#629dba':blue)
  p.box(p.flat,x,y+.351,d+.063,.374,.062,.398,'#466878')
  p.box(p.flat,x,y+.181,d+.122,.176,.342,.137,charcoal)
  p.tube([x,y+.28,d+.115],[x,y+.609,d+.351],.047,charcoal,4)
}

function officeWing(p:StandParts){
  const face=office,back=66.674
  p.slab(-16.157,16.157,face,back,4.073,7.651)
  p.slab(-16.316,16.316,face-.636,back+.285,7.581,7.837)
  p.box(p.flat,0,7.608,face-.646,32.738,.115,.068,clad)
  p.rail([-16.035,7.82,face-.461],[16.035,7.82,face-.461],.823,.983,rim)
  for(let j=-31;j<=31;j++)p.tube([j*.506,7.827,face-.461],[j*.506,8.618,face-.461],.018,rim,4)
  for(let j=-4;j<=4;j++){
    const x=j*3.497
    if(j===0){
      p.box(p.flat,0,5.648,face-.025,1.928,2.351,.091,iron)
      for(const s of [-1,1]){
        p.box(p.flat,s*.462,5.657,face-.076,.908,2.187,.057,'#aaada4')
        p.tube([s*.107,5.422,face-.139],[s*.107,5.762,face-.139],.02,white)
      }
      continue
    }
    p.box(p.flat,x,6.089,face-.062,3.02,1.334,.149,'#66564b')
    for(let k=0;k<4;k++){
      const w=x+(k-1.5)*.737
      p.box(p.glass,w,6.084,face-.142,.671,1.173,.032,j%3?(k%2?'#686560':'#565c5e'):'#494d4c')
      p.box(p.flat,w,6.477,face-.165,.677,.033,.021,'#544638')
      if(k===3&&j%2===0)for(let l=0;l<8;l++)
        p.box(p.flat,w-.246+.071*l,6.089,face-.164,.025,1.169,.02,iron)
    }
    p.slab(x-1.567,x+1.567,face-.297,face+.115,5.331,5.426,clad)
  }
  for(const s of [-1,1]){
    for(const x of [15.823,19.455]){
      p.box(p.wall,s*x,4.54,69.978,.593,9.238,.728,white,3.1)
      p.tube([x*s,7.608,69.778],[x*s,8.795,73.284],.097,clad,6)
    }
    p.box(p.wall,s*19.45,4.29,53.758,.647,8.76,.54,white,3.17)
    p.tube([s*19.45,6.341,53.75],[s*19.45,8.889,49.662],.119,clad,7)
    p.tube([s*19.45,6.599,53.75],[s*19.45,8.809,58.221],.112,clad,7)
    p.tube([s*19.45,7.233,53.75],[s*16.16,8.814,53.756],.096,clad,7)
  }
  for(let i=-2;i<=2;i++){
    p.box(p.flat,i*6.614,8.277,63.619,.481,.993,.441,clad)
    p.tube([i*6.614,8.604,63.618],[i*6.614,11.039,63.618],.078,clad,7)
    if(i===-1||i===1){
      p.tube([i*6.614,10.663,63.618],[i*6.614,10.79,63.23],.106,charcoal,9)
      p.tube([i*6.614,10.79,63.23],[i*6.614,10.84,63.119],.126,white,9)
    }
  }
  p.canopy(-20.808,20.808,49.46,74.429,10.121,9.686,1.159,15,9)
}

function coveredRoad(p:StandParts){
  const wall='#e0dfd6',footing='#9caaa3'
  p.slab(-20.21,20.21,65.633,73.91,-.25,7.773,wall)
  p.slab(-16.026,16.026,54.171,55.113,3.326,3.604,stone)
  p.slab(-16.192,16.192,55.091,65.82,3.742,4.092,stone)
  for(const s of [-1,1]){
    p.slab(s*16.1,s*20.1,65.4,73.898,7.583,7.862)
    p.box(p.wall,s*15.752,1.939,54.079,.558,4.049,.49,clad,3.01)
  }
  for(let j=-4;j<=4;j++){
    const x=j*3.857
    p.box(p.wall,x,3.683,59.881,.329,.437,11.62,clad,2.6)
    p.box(p.wall,x,1.801,65.553,.391,3.737,.298,stone,2.42)
    p.box(p.wall,x,1.633,54.171,.358,3.347,.289,stone,2.26)
    for(const d of [54.188,65.591])
      p.box(p.flat,x,.346,d,.463,.857,.406,footing)
    if(j<4){
      for(const d of [56.945,62.742]){
        p.box(p.flat,x+1.914,3.647,d,1.404,.131,.303,iron)
        p.box(p.lit,x+1.914,3.575,d,1.271,.032,.211,'#fff1c8')
      }
    }
  }
  p.box(p.flat,0,.458,54.24,31.48,.935,.076,footing)
  p.box(p.flat,0,.458,65.612,40.36,.935,.076,footing)
  for(let i=-5;i<=5;i++){
    const x=i*3.521
    p.box(p.flat,x,2.66,65.617,2.371,.739,.078,charcoal)
    for(let j=0;j<4;j++)p.box(p.glass,x+(j-1.5)*.567,2.66,65.561,.514,.644,.061,'#435555')
    p.box(p.flat,x,2.278,65.527,2.463,.096,.291,clad)
    if(i%3===1||i%3===-1){
      p.box(p.flat,x,1.062,65.538,1.742,2.21,.119,'#535b55')
      for(const s of [-1,1]){
        p.box(p.flat,x+s*.412,1.057,65.451,.794,2.104,.067,'#80908c')
        p.box(p.iron,x+s*.053,1.107,65.366,.039,.284,.063,clad)
      }
    }
  }
  for(let j=-6;j<=6;j++){
    const x=j*2.935
    p.box(p.flat,x,5.434,73.921,2.514,1.803,.092,iron)
    for(const h of [4.992,5.826])for(let k=0;k<3;k++)
      p.box(p.glass,x+(k-1)*.815,h,73.987,.752,.761,.05,'#627474')
    p.box(p.flat,x,4.512,74.041,2.651,.113,.29,white)
    if(j%2===0){
      p.box(p.flat,x,1.551,73.923,2.606,3.166,.084,iron)
      for(let i=0;i<17;i++)p.box(p.flat,x,.11+.177*i,73.962,2.489,.161,.112,'#b6b7ae')
    }
  }
}

function wings(p:StandParts){
  for(const {start,end,paths} of banks){
    let left=start
    for(const q of [...paths,end+.94]){
      const right=q-.94
      p.slab(left,right,front,54.49,-.27,wingFloor(0))
      p.box(p.flat,(left+right)/2,wingFloor(0)-.065,front-.006,right-left,.124,.075,white)
      for(let j=1;j<=4;j++){
        const h=wingFloor(j),a=wingTier+j*wingRow
        p.slab(left,right,a,j===4?54.504:a+wingRow+.01,wingFloor(0)-.048,h,'#d2d3cd')
        p.box(p.flat,(left+right)/2,h-.051,a-.029,right-left,.109,.069,white)
      }
      p.rail([left,wingFloor(0),front+.085],[right,wingFloor(0),front+.085],.653,2.286,rim)
      const n=Math.round((right-left)/.907)
      for(let i=0;i<n;i++){
        const x=left+(i+.5)/n*(right-left)
        p.tube([x-.453,wingFloor(0),front+.085],[x+.453,wingFloor(0)+.59,front+.085],.016,rim)
        p.tube([x+.453,wingFloor(0),front+.085],[x-.453,wingFloor(0)+.59,front+.085],.016,rim)
      }
      left=q+.94
    }
    for(const q of paths){
      const step=(wingHead-wingFoot)/12
      for(let j=0;j<12;j++){
        const h=wingTop*(j+1)/12,d=wingFoot+j*step
        p.slab(q-.943,q+.943,d,d+step+.01,-.13,h,clad)
        p.box(p.flat,q,h-.022,d,1.883,.052,.055,'#f1ebd9')
      }
      p.slab(q-.944,q+.944,wingHead,54.511,-.107,wingTop)
      for(const x of [q-.934,q+.934]){
        p.rail([x,.16,wingFoot],[x,wingTop,wingHead],.85,1.28)
        p.rail([x,wingTop,wingHead],[x,wingTop,54.467],.85)
      }
    }
    for(const x of [start,end]){
      p.rail([x,.81,front],[x,wingTop,wingHead],.84,1.986)
      p.rail([x,wingTop,wingHead],[x,wingTop,54.493],.84)
    }
    p.rail([start,wingTop,54.399],[end,wingTop,54.399],1.094,1.49,iron)
    for(let i=0;i<9;i++){
      const x=start+.292+(end-start-.584)*i/8
      for(const d of [49.703,54.448]){
        const h=d<51?4.981:4.546
        p.tube([x,.007,d],[x,h,d],.088,'#decaa5',8)
        p.tube([x,.04,d],[x,.399,d],.118,clad,7)
        p.tube([x,h-1.004,d],[x,h,d<51?51.123:52.989],.047,'#d8c598')
        p.tube([x,h-.105,d],[x,h+.184,d],.124,clad,7)
      }
    }
    p.canopy(start-.195,end+.195,48.531,54.828,5.648,5.123,.754,24,3)
  }
}
function creepers(p:StandParts){
  const r=rng(4365)
  p.slab(-15.687,15.687,front+.063,front+.402,.066,.172,rim)
  for(let j=0;j<34;j++){
    const x=(j-16.5)*.917,scale=.24+.89*r()
    const stem=(t:number):P3=>[x+.17*sin(t*6+j),.133+t*scale,front+.27+.061*sin(j+t)]
    let a=stem(0)
    for(let k=1;k<=6;k++){
      const b=stem(k/6)
      p.tube(a,b,.014,'#827a49',3)
      for(const s of [-1,1]){
        const [u,h,d]=b,w=.047+.124*r(),z=d-.12*r()
        p.shell.quad(p.point(u,h,d),p.point(u+w*.62*s,h+.052,z),
          p.point(u+w*s,h-.016,z-.032),p.point(u+w*.5*s,h-.075,z),k<4?'#476a38':j%2?'#749541':'#6b8a4e')
      }
      a=b
    }
  }
}

export function stadiumStand(b:Batch,s:Surfaces){
  const p=new StandParts(b,s)
  rostrum(p);officeWing(p);coveredRoad(p);wings(p);creepers(p)
}
