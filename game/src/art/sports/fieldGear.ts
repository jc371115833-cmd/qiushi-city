import * as T from 'three'
import {type Geo,type P3,type Batch,canvasMap,flatMat} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {PI,cos,sin} from '../../math'
import {goalFrames,goalPoint,pitch,fieldPoint,fieldAt,rotation,jumpMats,
  curb,halfStraight as a,lanes,laneWidth as width} from '../../world/sports/athletics'

const white='#f5f4ea',iron='#828784',steel='#cbd3d4'

function footballNets(b:Batch,g:Geo){
  const textile=canvasMap(192,192,c=>{
    c.fillStyle='#ffffff'
    for(let j=0;j<8;j++){c.fillRect(24*j,0,2,192);c.fillRect(0,24*j,192,2)}
  })
  textile.wrapS=textile.wrapT=T.RepeatWrapping
  const net=b.get(flatMat({map:textile,alphaTest:.268,side:T.DoubleSide}))
  for(const f of goalFrames){
    const small=!f.au,r=small?.043:pitch.post,h=f.height+.064,w=f.width/2+r
    const depth=f.depth,bar=small?.384:.81
    const p=(v:number,d:number,y:number):P3=>{
      const [x,z]=goalPoint(f,v,d);return [x,y,z]
    }
    for(const v of [-w,w]){
      g.rod(p(v,0,.061),p(v,0,h+r),r,r,white,11)
      g.rod(p(v,0,.115),p(v,depth,.115),.041,.041,steel,7)
      g.rod(p(v,bar,h),p(v,depth,.115),.031,.03,white,6)
      g.rod(p(v,0,h),p(v,bar,h),.036,.035,white,6)
      g.rod(p(v,0,h-.411),p(v,bar*.845,h),.021,.023,iron,6)
      g.rod(p(v,0,.065),p(v,0,.167),r+.016,r+.016,iron,10)
      const uv=1.08
      net.quad(p(v,0,.118),p(v,depth,.118),p(v,bar,h),p(v,0,h),white,[0,0,depth/uv,h/uv])
      if(small){
        g.rod(p(v-.069,depth-.274,.096),p(v+.062,depth-.274,.096),.091,.091,'#353b3c',9)
        g.rod(p(v-.079,depth-.274,.096),p(v+.076,depth-.274,.096),.038,.038,steel,7)
      }
    }
    g.rod(p(-w-r,0,h+r),p(w+r,0,h+r),r,r,white,12)
    g.rod(p(-w,depth,.111),p(w,depth,.111),.035,.035,white,7)
    const n=12,m=6
    // Bow the rear mesh between the top cord and the ground tube.
    const point=(i:number,j:number)=>{
      const t=i/n,s=j/m,bend=sin(t*PI)
      return p((2*t-1)*w,depth+(bar-depth)*s+bend*sin(PI*s)*.364,h*s+.11*(1-s)-.082*bend*s)
    }
    for(let i=0;i<n;i++){
      const u=w*1.78*i/n,v=w*1.78*(i+1)/n
      g.rod(point(i,m),point(i+1,m),.014,.014,steel,5,false)
      net.quad(point(i,m),point(i+1,m),p(-w+2*w*(i+1)/n,0,h),p(-w+2*w*i/n,0,h),white,[u,0,v,bar])
      for(let j=0;j<m;j++)net.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),white,
        [u,h*j/m,v,h*(j+1)/m])
    }
  }
}

function jumpBeds(g:Geo){
  for(const [i,m] of jumpMats.entries()){
    const {u,v,w,d}=m
    const box=(l:number,y:number,t:number,w:number,h:number,k:number,c:string)=>{
      const p=fieldAt(u+l,v+t)
      g.box(p.x,y,p.z,w,h,k,c,-rotation)
    }
    const frame='#37629c'
    box(0,.111,0,w,.133,d,'#46576c')
    box(0,.264,0,w-.061,.273,d-.041,frame)
    box(0,.399,0,w-.014,.076,d-.018,'#547ac0')
    for(let j=-1;j<=1;j++){
      const offset=j*(w-.057)/3
      box(offset,.463,0,(w-.111)/3,.086,d-.104,j?'#5a86bd':'#5681b3')
      for(const sign of [-1,1]){
        box(offset,.331,sign*d*.5,.622,.082,.034,'#d5d4cb')
        for(const x of [-.711,.711])box(offset+x,.31,sign*d*.5,.035,.321,.023,'#244674')
      }
    }
    // Discreet reinforced centre patch on the south mat where stunt mode
    // supplies the spring. Rigid standards stay outside the landing zone.
    if(!i)for(const s of [-1,1]){
      box(s*2.27,.51,0,.051,.009,1.051,'#e4eae8')
    }
    for(const s of [-1,1]){
      const du=2.137*s,dv=-d*.5-.486,p=fieldAt(u+du,v+dv)
      box(du,.126,dv,.469,.073,.818,iron)
      g.pole(p.x,.135,p.z,.038,.029,2.566,steel,7)
      g.pole(p.x,.165,p.z,.047,.049,.893,'#ecb449',8)
      for(let k=0;k<6;k++)box(du,1.048+k*.249,dv,.083,.044,.081,k%2?'#d76441':white)
    }
  }
}
function kerb(g:Geo){
  const r=curb-.063,c='#e2ddd3'
  for(const s of [1,-1]){
    // Low kerb rather than a wall. Section gaps leave the two straights clear.
    const v=r*s
    for(let i=0;i<25;i++){
      const u=-a+(i+.5)*2*a/25,p=fieldAt(u,v)
      g.box(p.x,.076,p.z,2*a/25-.012,.073,.071,c,-rotation)
    }
    for(let i=0;i<104;i++){
      const t=PI*(i+.5)/104,p=fieldAt(s*(a+r*sin(t)),-s*r*cos(t))
      g.box(p.x,.077,p.z,PI*r/104+.005,.076,.074,c,-t-rotation)
    }
    // Slim corner flags, with the post visible against the red turn.
    for(const end of [-1,1]){
      const u=s*pitch.half,v=end*pitch.wide,{x,z}=fieldAt(u,v)
      g.pole(x,.06,z,.027,.016,1.656,'#f8cb47',7)
      const [p,d]=fieldPoint(u+.327,v-.108)
      g.tri([x,1.712,z],[p,1.601,d],[x,1.461,z],'#ce4a2a')
      g.tri([x,1.461,z],[p,1.601,d],[x,1.712,z],'#cf522a')
    }
  }
}
export function finishNumbers(root:T.Group){
  const map=canvasMap(2048,384,c=>{
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff7e9'
    c.font='bold 269px Arial, sans-serif'
    for(let i=0;i<lanes;i++){
      const x=(i+.5)*256
      c.fillText(String(i+1),x,182,176)
      c.fillRect(x-61,323,122,9)
    }
  })
  const mat=new T.MeshLambertMaterial({map,alphaTest:.307,polygonOffset:true,polygonOffsetUnits:-15})
  for(const s of [-1,1]){
    const p=fieldAt(s*(a-1.122),s*(curb+4*width))
    const mesh=new T.Mesh(new T.PlaneGeometry(width*8,1.616).rotateX(-PI/2),mat)
    mesh.position.set(p.x,.078,p.z)
    mesh.rotation.y=-s*PI/2-rotation
    mesh.receiveShadow=true;root.add(mesh)
  }
}
export function equipment(b:Batch,s:Surfaces){
  footballNets(b,b.get(s.metal));kerb(b.get(s.trim));jumpBeds(b.get(s.plain))
}
