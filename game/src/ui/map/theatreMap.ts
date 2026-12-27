import {clamp,cos,sin,PI,type Point,type V3} from '../../math'
import {axis,apron,baseY,bowlStart,doorHalf,doorU,entry,hallLocal,insideTheatre,landing,landingD,lobbyHalf,lobbyWall,rankWidth,screenD,seats,sideStairs,stageRun,stairD,stairU,tierFront,tierY,upperEnd} from '../../world/buildings/theatre'

const ink='#0e2331',floor='#345763',rim='#b8cfd3',exit='#72f0cb',gold='#ffe085'
export function theatrePlan(p:V3){
  if(!insideTheatre(p))return
  const {u,d}=hallLocal(p)
  // The projection of the gallery overlaps the stalls. Only switch plans
  // near the upper landing, never while walking underneath it.
  const upper=d<tierFront+.1&&p.y>baseY+tierY-.31
  return {u,d,upper}
}
type Plan=NonNullable<ReturnType<typeof theatrePlan>>
export function theatreMap(c:CanvasRenderingContext2D,p:Plan,yaw:number){
  const {upper}=p,phi=axis-yaw,k=upper?5.516:4.825
  const u=p.u-clamp(p.u,-27/k,27/k),d=p.d+clamp((upper?34:42)-p.d,-34/k,34/k)
  function screen(x:number,z:number):Point{
    return [95+k*(cos(phi)*(x-u)+sin(phi)*(z-d)),95+k*(sin(phi)*(x-u)-cos(phi)*(z-d))]
  }
  function rect(l:number,r:number,a:number,b:number,color:string){
    c.fillStyle=color;c.fillRect(l,a,r-l,b-a)
  }
  function shape(pts:Point[],fill:string,stroke?:string){
    c.beginPath()
    for(const p of pts)c.lineTo(...p)
    c.closePath();c.fillStyle=fill;c.fill()
    if(stroke){c.strokeStyle=stroke;c.lineWidth=2/k;c.stroke()}
  }
  c.save();c.fillStyle=ink;c.fillRect(0,0,190,190)
  c.translate(95,95);c.rotate(phi);c.scale(k,-k);c.translate(-u,-d)
  const front=upper?tierFront:55.15,span=rankWidth(front)
  shape([[-lobbyHalf,bowlStart],[lobbyHalf,bowlStart],[lobbyHalf,34.65],[rankWidth(34.65),34.65],
    [span,front],[-span,front],[-rankWidth(34.65),34.65],[-lobbyHalf,34.65]],floor,rim)
  if(!upper){
    shape([...lobbyWall,[lobbyHalf,bowlStart],[-lobbyHalf,bowlStart]],floor,rim)
    rect(-2.78,2.78,entry-.42,entry+.38,exit)
    shape([[-1.5,entry-1.07],[1.5,entry-1.07],[0,entry-2.71]],exit)
    for(let i=0;i<8;i++)rect(-7.2,7.2,26.32+i*.482,26.46+i*.482,'#62828e')
    shape([...Array.from({length:21},(_,i):Point=>[i-10,apron(i-10)]),[10.72,screenD],[-10.72,screenD]],'#87663f',gold)
  }
  for(const side of [-1,1]){
    const x=side*doorU
    if(!upper){
      rect(side*7.21,side*13.2,landingD,34.5,ink)
      rect(x-doorHalf,x+doorHalf,bowlStart-.63,bowlStart+.63,exit)
      for(let j=1;j<=6;j++){
        const a=apron(sideStairs)-j*stageRun
        rect(side*sideStairs-.98,side*sideStairs+.98,a,a+.19,gold)
      }
    }
    rect(side*stairU,side*lobbyHalf,stairD,landingD,'#347e76')
    rect(side*landing,side*lobbyHalf,landingD,upperEnd,'#347e76')
    for(let i=0;i<8;i++){
      const a=stairU+i*(landing-stairU)/8,b=landingD+i*(upperEnd-landingD)/8
      rect(side*a,side*(a+.213),stairD,landingD,exit)
      rect(side*landing,side*lobbyHalf,b,b+.213,exit)
    }
  }
  for(const s of seats)if(s.upper===upper){
    rect(s.u-s.span/2,s.u+s.span/2,s.d-.374,s.d+.358,s.desk?'#edaa89':'#de807a')
  }
  c.restore()
  const [px,py]=screen(p.u,p.d)
  function label(name:string,u:number,d:number,color:string){
    const [x,y]=screen(u,d),w=name.length>1?43:22
    if(Math.hypot(x-95,y-95)+w*.42>90||Math.hypot(x-px,y-py)<w*.45+11)return
    c.save();c.translate(x,y);c.fillStyle=ink;c.beginPath();c.roundRect(-w/2,-10.5,w,21,6);c.fill()
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
    c.font='bold 15px "Microsoft YaHei",sans-serif';c.fillText(name,0,1);c.restore()
  }
  label(upper?'楼座':'池座',0,upper?37.7:40.42,'#fff4e7')
  if(!upper){label('出口',0,entry-5.27,exit);label('舞台',0,60,gold)}
  for(const s of [-1,1])label(upper?'下':'上',s*11.52,25.94,exit)
  c.save();c.translate(px,py)
  c.fillStyle='#9cfbdf47';c.beginPath();c.moveTo(0,0);c.arc(0,0,38,-PI*.7,-PI*.3);c.fill()
  shape([[0,-12.4],[9.8,10.6],[0,6],[-9.8,10.6]],'#fff',ink)
  c.lineWidth=2.58;c.stroke();c.restore()
}
