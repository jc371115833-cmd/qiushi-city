import {campuses,times,type Campus,type Edition,type Postcards} from '../gameplay/postcards'
import {drawingContext} from '../platform/drawing'

type Pen=CanvasRenderingContext2D
type MapText=Record<Campus,string>
type Display={
  book:Postcards
  names:MapText
  colours:Record<Campus,boolean>
  english:boolean
}
const ink='#102e3d',paper='#fff4d5',gold='#ffca54',mint='#78ffdc',tau=Math.PI*2
const paint={
  dawn:['#69cbd4','#fff3c2','#f4a04a','#498579','#2b6861','#449da2','#f2ddab','#9c5345'],
  sunset:['#a77887','#ffd684','#fff4c4','#786479','#314559','#b16d65','#ffe09c','#9a4340'],
  night:['#102b56','#437c92','#fff3c5','#234967','#182f49','#295674','#efc26e','#804854'],
}
export const step=tau/6
const point=(i:number,r:number)=>({x:r*Math.sin(step*i),y:-r*Math.cos(step*i)})
export const positions=campuses.map((_,i)=>{
  const p=point(i-1,i?176:0)
  return {x:p.x+256,y:p.y+266}
})

function rect(c:Pen,x:number,y:number,w:number,h:number,fill:string|CanvasGradient){
  c.fillStyle=fill;c.fillRect(x,y,w,h)
}
function dot(c:Pen,x:number,y:number,r:number,fill:string){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()
}
function line(c:Pen,path:Path2D|string,colour:string,width=0){
  const d=typeof path==='string'?new Path2D(path):path
  if(width){c.lineWidth=width;c.strokeStyle=colour;c.stroke(d)}
  else{c.fillStyle=colour;c.fill(d)}
}
function text(c:Pen,value:string,x:number,y:number,size:number,colour:string,weight=700,max=999){
  c.fillStyle=colour
  c.font=weight+' '+size+'px "Microsoft YaHei","PingFang SC",sans-serif'
  c.fillText(value,x,y,max)
}
function hexagon(r:number){
  const shape=new Path2D()
  for(let i=0;i<6;i++){
    const {x,y}=point(i+.5,r)
    if(!i)shape.moveTo(x,y)
    else shape.lineTo(x,y)
  }
  shape.closePath()
  return shape
}

// Each small landscape is original vector art. Keep the landmarks upright
// while rotating the gilded strip around the outside of each tile.
export function drawCampus(c:Pen,id:Campus,time:Edition){
  const night=time==='night'
  const [zenith,horizon,sun,far,near,water,wall,brick]=paint[time]
  const sky=c.createLinearGradient(0,-78,0,26)
  sky.addColorStop(0,zenith);sky.addColorStop(1,horizon)
  rect(c,-100,-90,200,180,sky)
  const x=campuses.indexOf(id)%2===0?32:-32
  dot(c,x,-38,17,sun)
  if(night){
    for(let i=0;i<16;i++)dot(c,(i*37%139)-68,-16-(i*13%55),i%5?.85:1.2,paper)
  }else{
    line(c,'M-70 -30h28m-23 6h37m61 1h28m-13 5h24',paper+'9f',2)
    line(c,'M-27 -44q5-1 8 4q3-6 9-5 M14 -31q4-2 7 2q3-5 8-4',ink,1.6)
  }
  line(c,'M-100 4L-67 -18L-48 -7L-19 -24L16 -4L53 -13L100 0V87H-100Z',far)
  line(c,'M-100 -2Q-40 -7 2 8Q46 -5 100 2V89H-100Z',near)
  const lake=()=>{
    rect(c,-100,13,200,76,water)
    for(let i=0;i<22;i++){
      const x=i*43%170-86,y=16+i*29%52
      rect(c,x,y,7+i%5*4,1.6,i%2?paper+'95':ink+'65')
    }
  }
  const trees=(x:number,y:number,autumn=false)=>{
    c.save();c.translate(x,y)
    rect(c,-2,-17,4,22,ink)
    for(const [x,y,r]of [[-6,-14,7],[6,-15,8],[0,-23,9]]){
      dot(c,x,y,r,autumn?(night?'#aa6751':'#d66f40'):near)
      dot(c,x-1,y-3,r*.65,autumn?gold:night?far:'#88a95d')
    }
    c.restore()
  }
  const clock=(x:number,y:number,s:number,red:boolean)=>{
    c.save();c.translate(x,y);c.scale(s,s)
    rect(c,-15,-62,30,62,red?brick:wall)
    rect(c,8,-62,7,62,ink+'58')
    for(const y of [-56,-32,-11])rect(c,-16,y,32,2,paper)
    line(c,'M-19 -60L0 -75L19 -60Z',red?ink:brick)
    rect(c,-2,-79,4,6,ink)
    dot(c,0,-44,9,ink);dot(c,0,-44,7,paper)
    line(c,'M0 -49V-44L4 -42',ink,1.6)
    for(let i=-1;i<=1;i++)rect(c,i*7-2,-25,4,10,night?gold:ink)
    c.restore()
  }
  if(id==='yuquan'){
    trees(-52,11);trees(58,15)
    line(c,'M-7 0L-57 78H58L7 0Z',wall)
    rect(c,-49,-23,98,14,wall)
    for(const x of [-47,-28,21,40]){
      rect(c,x,-16,7,37,paper);rect(c,x+5,-16,2,37,wall)
      rect(c,x-1,16,9,5,ink)
    }
    rect(c,-54,-27,108,5,ink);rect(c,-38,-34,76,7,paper)
    rect(c,-41,-36,82,3,ink)
    c.textAlign='center'
    text(c,'浙江大学',0,-13,10,ink,800)
  }else if(id==='zhoushan'){
    lake()
    line(c,'M-51 20L-28 12L-8 11L14 23H-51Z',ink)
    line(c,'M-24 14L-18 -37H-4L3 14Z',paper)
    line(c,'M-21 -21L-3 -29L-1 -17L-23 -8Z M-24 2L0 -8L2 3L-24 13Z','#d54937')
    rect(c,-21,-46,20,12,ink);rect(c,-18,-44,14,8,gold)
    rect(c,-25,-37,28,3,ink)
    line(c,'M-24 -46L-11 -54L2 -46Z','#dd5443')
    line(c,'M33 -18V9H15Z M36 -10V9H49Z',paper)
    line(c,'M11 12H54L46 19H20Z',ink)
  }else if(id==='xixi'){
    trees(-59,17);trees(54,21)
    line(c,'M-44 -26Q-17 -26 0 -14Q19 -26 45 -26V12Q19 12 0 23Q-14 12 -44 12Z',ink)
    line(c,'M-41 -32Q-18 -32 0 -21Q19 -32 42 -32V7Q18 7 0 17Q-20 7 -41 7Z',paper)
    line(c,'M0 -21V16M-34 -23Q-20 -23 -8 -17M-34 -15Q-20 -15 -8 -9M-34 -7Q-20 -7 -8 -1M9 -17Q19 -23 34 -23M9 -9Q19 -15 34 -15M9 -1Q19 -7 34 -7',far,1.8)
    line(c,'M18 -29L25 -31V17L21 13L18 17Z','#e15b40')
  }else if(id==='huajiachi'){
    lake()
    c.save();c.translate(-3,14)
    c.scale(1,.26);dot(c,-18,11,29,near);dot(c,24,23,30,near);c.restore()
    for(const i of [-2,2,-1,1,0]){
      c.save();c.translate(-2,16);c.rotate(i*.51)
      line(c,'M0 0Q-27 -25 0 -51Q27 -25 0 0Z',i===0?paper:Math.abs(i)===1?'#ffafa7':'#f57b73')
      line(c,'M0 -3L0 -25','#d97d7d',1.3);c.restore()
    }
    dot(c,-2,12,6,gold)
    line(c,'M27 -38L54 -32M40 -43L34 -24',ink,2)
    line(c,'M39 -35Q15 -55 22 -40L39 -35Q61 -46 58 -35Z',paper)
  }else if(id==='zhijiang'){
    for(const x of [-48,13]){
      rect(c,x,-15,35,32,brick)
      rect(c,x-2,-20,39,6,ink)
      for(let j=0;j<4;j++)for(const y of [-10,2])rect(c,x+3+8*j,y,5,8,night?gold:paper)
    }
    clock(0,17,.95,true);trees(-48,22,true);trees(43,25,true)
    line(c,'M-5 15H5L38 74H-40Z',wall)
  }else if(id==='yiwu'){
    lake()
    rect(c,-49,-8,98,20,wall);rect(c,-53,-12,106,5,ink)
    for(let i=-6;i<=6;i++)rect(c,i*7,-5,4,14,night?gold:far)
    dot(c,-9,-9,24,ink)
    for(const rx of [10,22]){
      const arc=new Path2D()
      arc.ellipse(-9,-9,rx,22,-.24,0,tau);line(c,arc,'#77e2db',1.8)
    }
    line(c,'M-30 -4L12 -14M-29 -14Q-6 -10 8 -24M-24 6Q0 -6 12 -4',paper,1.9)
    line(c,'M32 -54L46 -40L36 -17L19 -36Z','#ed603d')
    line(c,'M32 -54L19 -36L34 -38L36 -17L46 -40L34 -38Z',gold)
    line(c,'M36 -17C58 -15 21 3 48 8',paper,1.8)
  }else{
    clock(12,8,.82,false);trees(-42,8)
    lake()
    // A fifteen-arch silhouette of Qi'er Bridge, spanning Qiuzhen Lake.
    const d=new Path2D()
    d.moveTo(-83,23);d.quadraticCurveTo(0,-30,83,23)
    d.lineTo(83,27)
    for(let i=7;i>=-7;i--){
      const centre=i*11,top=4+i*i*.36
      d.lineTo(centre+4.6,27);d.quadraticCurveTo(centre+5,top,centre,top)
      d.quadraticCurveTo(centre-5,top,centre-4.6,27)
    }
    d.closePath();line(c,d,wall)
    line(c,'M-83 20Q0 -33 83 20',paper,2)
  }
}

export function drawBoard(c:Pen,{book,names,colours}:Display,active=-1,focus=-1){
  const route=book.view()
  c.save();c.lineJoin='round';c.lineCap='round'
  const tile=hexagon(96)
  campuses.forEach((id,i)=>{
    const {x,y}=positions[i]
    c.save();c.translate(x,y)
    c.save();c.clip(tile)
    drawCampus(c,id,book.edition)
    if(!colours[id])rect(c,-100,-90,200,180,'#143342be')
    c.restore()
    line(c,tile,focus===i?paper:active===i?gold:colours[id]?'#9bc9b9':'#699099',focus===i?6:active===i?4:2)
    c.fillStyle=colours[id]?paper:ink
    c.beginPath();c.roundRect(-47,24,94,26,13);c.fill()
    c.textAlign='center'
    text(c,names[id],0,44,20,colours[id]?ink:'#d4e7eb',800,84)
    const [a,b]=route.ports[i]
    const arc=new Path2D(),start=a*step-Math.PI/2,end=(b<=a?b+6:b)*step-Math.PI/2
    const p=point(a,83),q=point(b,83)
    arc.moveTo(p.x,p.y);arc.arc(0,0,69,start,end);arc.lineTo(q.x,q.y)
    const lit=route.links[i].every(k=>k>=0)
    line(c,arc,ink,11);line(c,arc,lit?mint:gold,6)
    for(const [slot,d]of route.ports[i].entries()){
      const linked=route.links[i][slot]>=0,t=point(d,83),edge=point(d,88)
      if(linked){
        const join=new Path2D()
        join.moveTo(t.x,t.y);join.lineTo(edge.x,edge.y)
        line(c,join,mint,7)
      }else{dot(c,t.x,t.y,6.8,ink);dot(c,t.x,t.y,4.8,gold)}
    }
    c.restore()
  })
  c.restore()
}

export function postcardPrint(state:Display){
  const {book,english,names}=state
  const c=drawingContext(1920,1240),time=book.edition,n=times.indexOf(time)
  c.scale(2,2)
  const pale=['#fff0c9','#ffdbbd','#c4dbec'][n]
  const bg=c.createLinearGradient(0,0,930,620)
  bg.addColorStop(0,['#17474c','#623546','#132941'][n]);bg.addColorStop(1,ink)
  rect(c,0,0,960,620,bg)
  for(let i=0;i<740;i++)dot(c,(i*193)%960,(i*171+i*i*3)%620,.7,paper+'36')
  c.lineWidth=1;c.strokeStyle=pale+'88';c.strokeRect(18,18,924,584)
  c.save();c.translate(42,44);drawBoard(c,state);c.restore()
  c.save();c.translate(572,0)
  text(c,'Q I U S H I    /    0 7',0,87,15,gold)
  text(c,english?'Campus Circuit':'七校拼景',-2,153,53,pale,850,327)
  text(c,english?['Morning light','Afterglow','Night lights'][n]:['晨光初照','落霞满天','灯火初上'][n],0,192,24,paper)
  line(c,'M0 218H322',pale+'88',1)
  const stamp=(['haining','zhijiang','yiwu'] as const)[n]
  c.save();c.beginPath();c.roundRect(0,244,322,167,12);c.clip()
  c.translate(161,338);c.scale(1.73,1.73);drawCampus(c,stamp,time)
  c.restore()
  text(c,english?'A journey through seven campuses':'从一处风景，走进七座校园。',0,451,18,pale)
  const ordered=campuses.slice(1),start=2*n
  const row=[campuses[0],...ordered.slice(start),...ordered.slice(0,start)]
  for(const i of [0,1])text(c,row.slice(i*4,i*4+4).map(id=>names[id]).join('  ·  '),0,492+i*29,16,paper,500,330)
  text(c,'ZHEJIANG UNIVERSITY     /     0'+(n+1)+'  ·  03',0,564,12,gold)
  c.restore()
  return c.canvas
}
