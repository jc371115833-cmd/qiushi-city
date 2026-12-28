import {Front} from '../core/front'
import type {Zone} from '../retail/shopfront'
import {labGlass} from '../teaching/labGlass'
import {lower,story,topD} from '../../world/buildings/zhiCourt'

const joint='#7f817e',alu='#464e50',shadow='#393b38'
const spandrel='#cbc9c2',board='#bdbbb5'

// Set the frequency explicitly. Terracotta rainscreen panels are much
// longer and taller than the ceramic tiles used in the library.
function terra(k:Zone,f:Front,h0:number,h1:number,m:number,n:number,warm:boolean){
  const w=f.len,h=h1-h0
  k.wall.quad(f.at(0,h0,.006),f.at(w,h0,.006),f.at(w,h1,.006),f.at(0,h1,.006),
    warm?'#c4825d':'#aa614a',[0,0,m/16,n/32])
  for(let i=1;i<n;i++)f.face(k.finish,w/2,h0+h*i/n,.021,w,.018,'#653e33')
  for(let i=1;i<m;i++)f.face(k.finish,w*i/m,(h1+h0)/2,.023,.016,h,'#663d30')
}

function slot(k:Zone,f:Front,u:number,y:number,w:number,h:number,open:boolean){
  f.face(k.g,u,y,.033,w+.171,h+.185,shadow)
  labGlass(f,k,u,y,.055,w,h,true,'#9ea4ac')
  for(const side of [-1,1]){
    f.box(k.finish,u+side*(w/2+.037),y,.095,.076,h+.162,.155,alu)
    f.box(k.finish,u,y+side*(h/2+.034),.102,w+.182,.069,.179,alu)
  }
  f.face(k.g,u,y+h*.18,.074,w,.061,alu)
  if(open){
    const a=w/2-.016,t=y+.165*h,b=t-h*.41
    k.clear.quad(f.at(u-a,b,.381),f.at(u+a,b,.381),f.at(u+a,t,.094),f.at(u-a,t,.094),'#81929a')
    f.box(k.finish,u,b,.381,2*a,.061,.055,alu)
    for(const dir of [-1,1])f.line(k.finish,[u+a*dir,b,.381],[u+a*dir,t,.094],.031,alu,4)
  }
}

export function clayStoreys(k:Zone,f:Front,upper:boolean){
  const w=f.len,count=Math.max(2,Math.round(w/(upper?2.412:2.596)))
  const cell=w/count
  if(upper){
    const h=topD-story*2
    terra(k,f,h,topD,count*2,18,true)
    for(let i=0;i<count;i++)for(let j=0;j<2;j++){
      const y=h+(j+.486)*story
      slot(k,f,(i+.5)*cell,y,cell*.56,2.864,(i+6*j)%7===2)
    }
    f.box(k.g,w/2,topD-.019,.017,w+.086,.122,.138,'#786c5e')
  }else{
    const lintel=lower-.898
    terra(k,f,0,lintel,count*2,16,false)
    f.box(k.g,w/2,.168,0,w,.431,.097,'#635d59')
    f.face(k.steel,w/2,(lintel+lower)/2,.052,w,lower-lintel,alu)
    for(let i=0;i<count;i++){
      const x=(i+.5)*cell
      slot(k,f,x,2.515,.994,3.952,false)
      labGlass(f,k,x,(lintel+lower)/2,.076,cell-.054,lower-lintel-.107,true,'#949da5')
      f.face(k.finish,x,(lintel+lower)/2,.091,.04,.848,alu)
    }
  }
}

// Full-depth recess between the two slab edges. The glass is separate
// from the solid kerb, so a view along the building can see through it.
export function gallery(k:Zone,f:Front,depth:number){
  const w=f.len,n=Math.max(1,Math.round(w/4.438)),bay=w/n
  for(let level=0;level<2;level++){
    const base=lower+level*story,y=base+.563
    f.box(k.stucco,w/2,y,-.027,w+.008,1.147,.273,spandrel,2.689)
    f.box(k.g,w/2,base+.032,.018,w,.047,.244,joint)
    f.box(k.g,w/2,base+1.135,.073,w,.057,.171,'#acb1ab')
    f.box(k.steel,w/2,base+1.66,.022,w,.039,.052,'#b2b4b2')
    f.face(k.clear,w/2,base+1.39,.021,w,.51,'#a5babb')
    f.face(k.stucco,w/2,base+2.088,-depth+.011,w,3.198,'#797977',3.582)
    for(let j=0;j<n;j++){
      const u=(j+.5)*bay
      labGlass(f,k,u,base+2.038,-depth+.054,bay-.233,2.855,false,'#dde5e8')
      f.face(k.clear,u,base+2.069,-depth+.077,bay-.255,2.802,'#ccd7dc')
      f.face(k.finish,u+bay*.5-.079,base+2.094,-depth+.226,.686,3.078,board)
      f.box(k.g,u+.5*bay-.069,base+2.107,-depth+.07,.212,3.275,.291,board)
      f.face(k.finish,u,base+3.496,-depth+.078,bay-.21,.114,shadow)
      f.face(k.finish,u,base+2.741,-depth+.089,bay-.218,.057,alu)
      f.box(k.bright,u,base+story-.049,-.835,.224,.053,.171,'#fffaeb')
      if(j%3===1){
        const z=-depth+.11,a=u-bay*.39,b=u-bay*.052
        for(const x of [a,b])f.line(k.finish,[x,base+3.352,z],[x,base+2.727,z+.347],.031,alu,4)
        f.box(k.finish,(a+b)*.5,base+2.727,z+.347,b-a,.063,.071,alu)
      }
      for(let s=0;s<3;s++){
        const x=(j+s/3)*bay
        f.face(k.finish,x,y,.119,.018,1.084,joint)
        f.box(k.finish,x,base+1.404,.04,.021,.512,.052,'#a4a7a4')
        for(const v of [-.341,.341])f.face(k.finish,x+.206,y+v,.122,.044,.04,'#90908c')
        const runoff=.065+.211*Math.sin(x*7.323+y)**2
        f.face(k.finish,x+.027,base+1.104-runoff*.5,.124,.041,runoff,'#adafa9')
      }
    }
  }
}

export function sideWindows(k:Zone,f:Front,h:number,n:number,tone='#cad1cd'){
  const cells=Math.max(1,Math.round(f.len/3.719)),span=f.len/cells
  for(let i=0;i<n;i++){
    const y=h+(i+.518)*story
    for(let j=0;j<cells;j++){
      const x=span*(j+.5)
      f.face(k.g,x,y,.025,span-.435,2.405,alu)
      labGlass(f,k,x,y,.044,span-.571,2.273,false,tone)
      f.face(k.finish,x,y+.5,.06,span-.488,.048,alu)
      f.box(k.finish,x,y-1.214,.057,span-.272,.089,.165,'#aaa49a')
    }
    f.box(k.g,f.len/2,y-1.513,.036,f.len,.198,.164,'#b6b3a9')
  }
}
