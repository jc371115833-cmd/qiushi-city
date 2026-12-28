import {TAU,rng,cos,sin} from '../../math'
import {canvasMap,Geo,type P3,tint} from '../core/mesh'

// Four 512px tiles share one material and one sampler. Lower UV row:
// camphor and mixed broadleaf. Upper row: plane and conifer.
export function leafAtlas(){
  const r=rng(6307)
  const texture=canvasMap(1024,1024,c=>{
    c.lineCap='round'
    for(let k=0;k<4;k++){
      const plane=k===2,needle=k===3
      c.save();c.translate(256+k%2*512,k<2?768:256)
      c.beginPath();c.rect(-252,-252,504,504);c.clip()
      function blade(x:number,y:number,a:number,len:number,tone:number){
        const v=Math.round(tone)
        c.fillStyle=`rgb(${v},${v},${Math.floor(v*.93)})`
        c.save();c.translate(x,y);c.rotate(a)
        if(plane){
          c.scale(len/30,len/30)
          c.beginPath()
          c.moveTo(0,0)
          for(const [i,j] of [[6,2],[11,-1],[10,-4],[19,-7],[13,-10],[16,-21],[6,-17],[0,-30],
            [-6,-17],[-16,-22],[-13,-11],[-18,-6],[-9,-4],[-10,-1],[-4,2]])c.lineTo(i,j)
          c.closePath();c.fill()
          c.fillStyle='#17351d35';c.beginPath();c.moveTo(0,0);c.lineTo(10,-4);c.lineTo(0,-26);c.fill()
        }else{
          const w=len*(k===0?.432:.549)
          c.beginPath();c.moveTo(0,0)
          c.bezierCurveTo(-w*.719,-len*.218,-w*.56,-len*.692,0,-len)
          c.bezierCurveTo(w*.668,-len*.674,w*.493,-len*.226,0,0);c.fill()
          c.fillStyle='#122f1943';c.beginPath();c.moveTo(0,-len)
          c.bezierCurveTo(w*.668,-len*.674,w*.493,-len*.226,0,0);c.fill()
        }
        c.restore()
      }
      function stalk(x:number,y:number,a:number,len:number,weight:number){
        const dx=cos(a)*len,dy=sin(a)*len
        c.strokeStyle=needle?'#787957':'#746451';c.lineWidth=weight
        c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.stroke()
        return [x+dx,y+dy] as const
      }
      function tip(x:number,y:number,a:number,s:number){
        const len=s*(needle?65:48),count=needle?12:plane?5:7
        const [u,v]=stalk(x,y,a,len,needle?2.18:1.47)
        const value=104+r()*84
        for(let j=0;j<count;j++){
          const t=(.37+j)/count,side=j%2?1:-1
          const angle=a+side*(1.161-.49*t+.61*(r()-.5))
          const px=x+(u-x)*t,py=y+(v-y)*t
          if(needle){
            const length=s*(28-13*t)*(1.02+.36*r())
            const k=Math.floor(value+45*t+r()*17)
            c.strokeStyle=`rgb(${k},${k},${k})`;c.lineWidth=3.01-1.06*t
            c.beginPath();c.moveTo(px,py)
            c.quadraticCurveTo(px+cos(angle+.24*side)*length*.47,py+sin(angle+.24*side)*length*.47,
              px+cos(angle)*length,py+sin(angle)*length);c.stroke()
          }else blade(px,py,angle+Math.PI/2,s*(plane?23:19)*(1.01+r()*.52),value+46*t+r()*18)
        }
        if(!needle)blade(u,v,a+Math.PI/2,(plane?26:22)*s,value+51)
      }
      const count=needle?11:10
      for(let i=0;i<count;i++){
        const a=TAU*(i+r()*.606)/count,L=93+47*r(),bend=r()-.5
        let x=0,y=0
        for(let j=0;j<4;j++){
          const axis=a+bend*j*.266
          const p=stalk(x,y,axis,.25*L,4.19-.711*j)
          x=p[0];y=p[1]
          for(const side of [-1,1]){
            const b=axis+side*(.54+r()*.676)
            const next=stalk(x,y,b,12+27*r(),1.971)
            tip(...next,b+.331*r(),.72+.426*r())
            if(j===1||j===2)tip(x,y,b+.475*side,.636+.515*r())
          }
        }
        tip(x,y,a,.86+.226*r())
        tip(x,y,a+(i%2?.47:-.47),.79+.243*r())
      }
      // Low-contrast leaves near the fork. Use gaps between twigs to
      // break up the contour, including the shadow on the path below.
      for(let i=0;i<34;i++){
        const a=i*2.411,t=r()*63
        tip(cos(a)*t,sin(a)*t,a+1.174,.707+.426*r())
      }
      c.restore()
    }
  })
  texture.anisotropy=2
  return texture
}

const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
type Spray={
  center:P3,right:P3,up:P3,normal:P3,base:string,brightness:number,tile:number,bend:number
}

// Fold the nearest sprays around a fixed branch tip. With the midpoint
// anchored, the thin edge no longer vanishes at grazing angles. The same
// four corners project onto the flat distant mesh, retaining the outline.
export function spray(g:Geo,{center,right,up,normal,base,brightness,tile,bend}:Spray){
  const [x,y,z]=center,[a,b,c]=right,[d,e,f]=up
  const [i,j,k]=normal,origin=g.pos.length/3
  const u=tile%2*.5+.25,v=(tile>>1)*.5+.25
  const size=1/Math.max(.001,Math.hypot(a,b,c))
  const dx=(b*f-c*e)*size*bend,dy=(c*d-a*f)*size*bend,dz=(a*e-b*d)*size*bend
  for(const [s,t] of corners){
    const offset=.68+.47*s*t,rx=a*s+d*t,ry=b*s+e*t,rz=c*s+f*t
    const p:P3=[x+rx+dx*offset,y+ry+dy*offset,z+rz+dz*offset]
    const nx=i+rx*.286*size,ny=Math.max(.193,j+ry*.339*size),nz=k+rz*.286*size
    const r=1/Math.hypot(nx,ny,nz)
    g.vert(p,[nx*r,ny*r,nz*r],tint(base,brightness*(.964+ry*size*.208)),u+.247*s,v+.247*t)
  }
  if(bend===0){
    g.idx.push(origin,origin+1,origin+2,origin,origin+2,origin+3)
    return
  }
  const apex=g.vert(center,normal,tint(base,brightness*.878),u,v)
  for(let s=0;s<4;s++)g.idx.push(origin+s,origin+(s+1)%4,apex)
}
