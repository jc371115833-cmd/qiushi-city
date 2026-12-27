import {terrace as t,terraceLight,terracePots,terraceWalls,terraceLanding,terraceTop,sites} from '../../world/survey'
import {type Geo,tint} from '../core/mesh'
import {cos,sin,rng,TAU} from '../../math'

// Open, walkable graduation-photo landing and its two narrower upper stairs.
export function terraceGarden({base:g,stone,leaf,patina:m}:{base:Geo,stone:Geo,leaf:Geo,patina:Geo}){
  const {x,z}=sites.monument,r=rng(139),bottom=.039,h=terraceLanding+bottom,top=terraceTop+bottom
  const slab='#b2ada8',lip='#e1dacd',joint='#7c766c',red='#623932'
  const tread=(px:number,v:number,w:number,d:number,y:number,a:number)=>{
    stone.box(px,y-a/2,v-d/2,w,a,d,tint(slab,.97+r()*.056),0,1.483)
    g.box(px,y-.015,v,w,.024,.044,lip)
    g.box(px,y-a+.022,v,.001+w,.026,.012,'#716960')
    for(const k of [-1,1])g.box(px+k*w*.5,y-.017,v-.5*d,.03,.024,d,lip)
  }
  for(let i=0;i<t.steps;i++){
    const y=bottom+(i+1)*t.rise,v=z+t.front-i*t.tread,w=(t.half-i*t.tread)*2
    tread(x,v,w,t.front+t.back-2*i*t.tread,y,t.rise)
    const n=Math.round(w/1.746)
    for(let j=1;j<n;j++){
      const u=x-w/2+j*w/n
      g.box(u,y-t.rise*.5,v+.009,.013,t.rise,.019,'#888276')
      g.flat(u,y+.002,v-t.tread/2,.011,t.tread,joint)
    }
  }
  const up=t.upper
  const edge=up.front-up.steps*up.tread
  const depth=up.back+edge,width=up.outer-up.inner
  stone.box(x,(h+top)*.5,z+(edge-up.back)*.5,2*up.outer,top-h,depth,slab,0,2.31)
  for(const sign of [-1,1]){
    for(let i=0;i<up.steps;i++){
      tread(x+sign*(up.inner+width*.5),z+up.front-up.tread*i,width,(up.steps-i)*up.tread,
        h+(i+1)*up.rise,up.rise)
    }
    // Paving cuts mimic long pale granite slabs with darker risers.
    for(let i=0;i<10;i++){
      const u=x+sign*(i+.5)*1.438,v=z+(13.401+up.front)*.5
      g.flat(u,h+.003,v,.012,13.365-up.front,joint)
    }
  }
  for(let i=0;i<7;i++)g.flat(x,h+.002,z+7.64+i*.844,28.618,.012,'#898277')
  for(const [idx,{x:a,z:b,w,d}] of terraceWalls.entries()){
    stone.box(a,(h+top)*.5,b,w,top-h+.04,d,'#bcb8af',0,2.789)
    stone.box(a,top+.022,b,w+.024,.064,d+.066,'#dad6cb',0,1.566)
    const n=Math.round(w/1.177)
    for(let j=1;j<n;j++)g.box(a-w/2+w*j/n,h+.455,b+d/2,.017,.911,.024,'#67625c')
    if(idx<2){
      for(let j=0;j<11;j++)g.box(a+w*.5*(idx?1:-1),h+.443,b-6.116+j*1.224,.033,.916,.016,'#736e66')
    }
  }
  // The clipped hedge sits above the central stone retaining wall.
  g.box(x,top+.242,z,11.78,.487,10.37,'#3f2e25')
  for(const side of [-1,1]){
    for(let i=0;i<28;i++){
      const u=i*.392-5.291,v=side*4.803
      leaf.ellipsoid(x+u,top+.493,z+v,.566,.388+.084*r(),.575,tint(red,r()*.45+.71),8,5)
      if(i<24)leaf.ellipsoid(x+side*5.563,top+.484,z+i*.402-4.629,.514,.391+.067*r(),.594,tint(red,r()*.43+.68),8,5)
    }
    for(let i=0;i<17;i++){
      const u=x+side*(4.776+6.147*r()),v=z-10.804-r()*3.582
      leaf.ellipsoid(u,.716+r()*.289,v,1.35,.774+r()*.66,1.283,tint('#507435',r()*.43+.678),8,5)
    }
  }
  for(const {x:a,z:b,w,d} of terracePots){
    const across=w>d
    for(let k=-4;k<=4;k++)g.box(a+(across?k*.145:0),.341,b+(across?0:k*.144),across?.143:w,.539,across?d:.141,k%2?'#533627':'#6d4636')
    for(const y of [.118,.596])g.box(a,y,b,w+.035,.045,d+.033,'#413938')
    for(const side of [-1,1])for(const end of [-1,1])g.box(a+w*.43*side,.095,b+d*.41*end,.076,.153,.099,'#403a2e')
    for(let j=0;j<17;j++){
      const u=a+w*.86*(r()-.5),v=b+d*.78*(r()-.5),y=.604+r()*.074
      leaf.ellipsoid(u,y,v,.165,.123,.154,tint('#718543',r()*.46+.609),6,4)
      if(j%2===0){
        const k=TAU*r(),color=r()<.312?'#f4deb3':r()<.64?'#f6cd78':'#dd8783'
        for(let n=0;n<4;n++)g.ellipsoid(u+.044*cos(k+n*1.571),y+.116,v+.044*sin(k+n*1.571),.053,.036,.057,color,4,3)
      }
    }
  }
  leaf.box(x,top+.266,z-6.966,24.849,.482,1.08,'#355335',0,1.29)
  for(let j=-21;j<=21;j++){
    leaf.ellipsoid(x+j*.579,top+.462+r()*.083,z-6.966,.492,.247,.581,tint('#516c34',r()*.347+.771),7,5)
  }
  const {x:a,z:b}=terraceLight
  const zinc='#d9d9cc'
  m.pole(a,0,b,.221,.116,.28,zinc,10)
  m.pole(a,.224,b,.111,.064,6.531,zinc,10)
  m.rod([a+.216,6.311,b],[a-2.712,6.311,b],.058,.059,zinc)
  m.rod([a-.018,6.616,b],[a-2.433,6.351,b],.01,.008,'#888574',5)
  m.pole(a-2.669,6.068,b,.054,.047,.25,zinc)
  g.pole(a-2.669,5.974,b,.171,.083,.146,zinc,9)
  g.ellipsoid(a-2.669,5.955,b,.142,.137,.142,'#dcded6',9,5)
}
