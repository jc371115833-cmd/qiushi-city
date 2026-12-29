type Ctx=CanvasRenderingContext2D
type Point=[number,number]
const TAU=Math.PI*2
export const bg='#162932',ink='#0d1f29',paper='#d8e7e9',lime='#70e1bf',yellow='#ffda43'
export function line(c:Ctx,p:Point[],closed=false){
  c.beginPath()
  for(const [x,z] of p)c.lineTo(x,z)
  if(closed)c.closePath()
}
export function marker(c:Ctx,x:number,y:number,r:number,color:string,stroke=ink,lw=2){
  c.beginPath();c.arc(x,y,r,0,TAU)
  c.fillStyle=color;c.fill()
  if(lw){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke()}
}
export function label(c:Ctx,title:string,x:number,y:number,color=paper,size=13){
  c.lineJoin='round';c.lineWidth=3.8
  c.textAlign='center';c.textBaseline='middle';c.font=`650 ${size}px "Microsoft YaHei",sans-serif`
  c.strokeStyle='#10242cf5';c.strokeText(title,x,y);c.fillStyle=color;c.fillText(title,x,y)
}

export function player(c:Ctx,x:number,y:number,yaw:number){
  c.save();c.translate(x,y);c.rotate(yaw)
  c.fillStyle=lime;c.strokeStyle=ink;c.lineWidth=2.3
  line(c,[[0,-11],[7.5,8],[0,4],[-7.5,8]],true);c.stroke();c.fill()
  c.restore()
}
export function destination(c:Ctx,x:number,y:number,mini=false){
  const scale=mini?Math.min(1,80/Math.hypot(x,y)):1
  marker(c,x*scale,y*scale,7,yellow,'#301e12')
  marker(c,x*scale,y*scale,3.3,'#fff4be',ink,.7)
}
export function selection(c:Ctx,x:number,y:number,title:string,r=15.5){
  c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=yellow;c.lineWidth=2.2;c.stroke()
  c.strokeStyle='#fff9b8';c.lineWidth=1;c.beginPath();c.arc(x,y,r+3.4,0,TAU);c.stroke()
  label(c,title,x,y-r-15,'#ffe5a1',14)
}
export function miniNorth(c:Ctx,north:number){
  label(c,'N',95+Math.sin(north)*80,95-Math.cos(north)*80,'#fafdff',11)
}
export function legend(c:Ctx,w:number,h:number,k:number,north:number){
  const len=[1000,500,200,100,50,20,10,5,2,1].find(m=>m*k<=Math.min(105,w*.29))??1
  c.fillStyle=paper;c.fillRect(17,h-19,len*k,2);c.fillRect(17,h-24,2,7);c.fillRect(16+len*k,h-24,2,7)
  label(c,len+' m',18+len*k/2,h-34,paper,11)
  c.save();c.translate(w-39,h-39);c.rotate(north)
  c.fillStyle=yellow;line(c,[[0,-16],[6,4],[0,0],[-6,4]],true);c.fill();c.restore()
  label(c,'N',w-39+Math.sin(north)*24,h-39-Math.cos(north)*24,paper,11)
}


type Ground={x:number,z:number}
export function routeLine(c:Ctx,pt:(p:Ground)=>Point,from:Ground,ride:Ground[],walk:Ground[],small:boolean,preview:boolean){
  if(ride.length<2&&walk.length<2)return
  c.save()
  c.lineJoin=c.lineCap='round'
  if(ride.length>1){
    line(c,[pt(from),...ride.slice(1).map(pt)])
    c.strokeStyle='#263946';c.lineWidth=small?6:7;c.stroke()
    if(preview)c.setLineDash([6.6,3.45])
    c.strokeStyle='#ffdb55';c.lineWidth=small?3:3.1;c.stroke()
    c.setLineDash([])
  }
  if(walk.length>1){
    line(c,walk.map(pt));c.strokeStyle=ink;c.lineWidth=6;c.stroke()
    c.setLineDash([2.4,3.3]);c.strokeStyle=lime;c.lineWidth=3.3;c.stroke();c.setLineDash([])
    const [x,z]=pt(walk[0])
    marker(c,x,z,small?4:6.6,lime,ink,2)
    if(!small)label(c,'下车步行',x,z-18,'#93f9d5',12)
    marker(c,...pt(walk[walk.length-1]),small?3:5.3,lime,ink,2)
  }
  c.restore()
}
