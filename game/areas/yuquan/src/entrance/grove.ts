import {CanvasTexture,SRGBColorSpace} from 'three'

const width=1440,height=900,pad=30
const shade=['#101915','#171f1c','#1e2924','#252d2a','#2d3c32','#384437','#4e5951','#6b7666']
const olive=['#2b3930','#37473e','#49574b','#636c59','#75825d','#919c79','#a6b184','#c3cb9f']
const glint=['#99aeb4','#b4bec3','#ccdcbb','#e9eeb9','#fbffeb','#f4f8ff','#ffffff']

function surface(w:number,h:number){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d')!
}

// Paint once, from distant canopy to curb. Overscan keeps the defocus kernels
// inside the image even when the studio crops to the edges of the texture.
export function grove():CanvasTexture{
  const out=surface(width,height),c=surface(width+pad*2,height+pad*2)
  c.translate(pad,pad)
  let state=427
  const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const spread=()=>rnd()+rnd()-1
  const pick=(colors:string[])=>colors[Math.floor(rnd()*colors.length)]
  const {PI,sin,cos}=Math
  function layer(radius:number){
    if(typeof out.filter==='string'){
      out.filter='blur('+radius+'px)'
      out.drawImage(c.canvas,-pad,-pad)
      out.filter='none'
    }else{
      // Linear resampling is also available on browsers without canvas filters.
      const low=surface(Math.round(c.canvas.width/(2*radius)),Math.round(c.canvas.height/(2*radius)))
      low.drawImage(c.canvas,0,0,low.canvas.width,low.canvas.height)
      out.drawImage(low.canvas,-pad,-pad,c.canvas.width,c.canvas.height)
    }
    c.clearRect(-pad,-pad,c.canvas.width,c.canvas.height)
  }
  function oval(x:number,y:number,w:number,h:number,angle:number,color:string){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,PI*2);c.fill()
  }
  function glow(x:number,y:number,r:number,color:string){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
  }
  function branch(x:number,y:number,bend:number,by:number,end:number,ey:number,w:number,color:string){
    const a=Math.atan2(ey-y,end-x),dx=sin(a)*w,dy=-cos(a)*w
    c.fillStyle=color;c.beginPath();c.moveTo(x-dx,y-dy)
    c.quadraticCurveTo(bend-dx*.6,by-dy*.6,end,ey)
    c.quadraticCurveTo(bend+dx*.6,by+dy*.6,x+dx,y+dy);c.fill()
  }

  // Shoots grow in loose fans. Backlit leaves and reflected skylight collect
  // along their tips, rather than being sprinkled uniformly across the frame.
  function crown(x:number,y:number,rx:number,ry:number,len:number,count:number,light:number){
    for(let i=0;i<count;i++){
      const a=rnd()*PI*2,r=Math.sqrt(rnd())
      const tx=x+rx*r*cos(a),ty=y+ry*r*sin(a)
      const sun=rnd()<light*(1.05-.7*sin(a))
      const axis=-PI/2+cos(a)*1.16+spread()*.62
      for(let j=0;j<9;j++){
        const t=j/8,l=len*(.36+rnd()*.72)
        const dir=axis+(j%2===0?1:-1)*(.9-t*.48)+spread()*.47
        const u=tx+cos(axis)*t*len*2+cos(dir)*l,v=ty+sin(axis)*t*len*2+sin(dir)*l
        const shine=sun&&rnd()<.05+.36*t*t
        oval(u,v,l,l*(.19+.26*rnd()),dir,pick(shine?glint:sun?olive:shade))
        if(shine&&rnd()<.18)glow(u,v,l*2.6,'#edf6ff42')
      }
    }
  }

  const sky=c.createLinearGradient(0,-pad,0,720)
  sky.addColorStop(0,'#80a7e0');sky.addColorStop(.34,'#b5ceff')
  sky.addColorStop(.68,'#f4f4eb');sky.addColorStop(1,'#717c76')
  c.fillStyle=sky;c.fillRect(-pad,-pad,width+2*pad,height+2*pad)
  for(let x=-60;x<width+100;x+=120){
    branch(x,610,x+spread()*56,240,x+spread()*180,-130,9+rnd()*20,'#36413b')
    crown(x,207+spread()*76,169,152,22,32,.59)
    crown(x,428+spread()*86,180,144,18,60,.21)
  }
  // A distant sunlit walkway seen through the shrubs.
  c.fillStyle='#d8e0ea';c.fillRect(-pad,484,width+2*pad,64)
  c.fillStyle='#5f6f78';c.fillRect(-pad,499,width+2*pad,15)
  c.fillStyle='#253431';c.fillRect(-pad,548,width+2*pad,230)
  for(let i=0;i<100;i++)oval(rnd()*width,493+spread()*44,rnd()*88,8,spread()*.26,pick(glint))
  layer(5.8)

  function trunk(x:number,y:number,w:number,slope:number){
    const wood=c.createLinearGradient(x-w,0,x+w,0)
    wood.addColorStop(0,'#615745');wood.addColorStop(.27,'#403830')
    wood.addColorStop(.68,'#2b2a24');wood.addColorStop(1,'#6c6559')
    c.save()
    c.beginPath();c.moveTo(x-w*1.45,y)
    c.bezierCurveTo(x-w*.7,y-152,x-w*1.12,240,x-w+slope,-72)
    c.lineTo(x+w+slope,-72)
    c.bezierCurveTo(x+w*.68,265,x+w*.85,y-150,x+w*1.48,y)
    c.clip();c.fillStyle=wood;c.fillRect(x-w*2,-pad,w*4,y+pad)
    const wash=y-w*5.2
    c.fillStyle='#c7cee293';c.beginPath();c.moveTo(x-2*w,wash-w*.32)
    c.quadraticCurveTo(x,wash+w*.4,x+2*w,wash-w*.28)
    c.lineTo(x+2*w,y);c.lineTo(x-2*w,y);c.fill()
    for(let i=0;i<240;i++){
      const u=x+spread()*w*1.65,v=rnd()*y
      oval(u,v,1+rnd()*w*.16,rnd()*48,spread()*.23,pick(['#120f1038','#211f1d4f','#cbb39133','#d5eff429']))
      oval(u,v,w*rnd()*.46,1+rnd()*3,spread()*.35,'#0f1b2344')
    }
    for(let i=0;i<9;i++){
      const h=rnd()*y,side=spread()
      for(let j=0;j<20;j++){
        const u=x+w*(.81+spread()*.68+side*.6),v=h+spread()*65
        oval(u,v,3+rnd()*9,3+rnd()*14,spread(),pick(['#ffffe989','#d6dddb30','#fff5c93d']))
      }
    }
    c.restore()
  }
  trunk(389,590,17,-34);trunk(1058,568,13,21);trunk(1168,566,23,-44)
  for(let i=0;i<16;i++){
    const x=rnd()*width,y=220+rnd()*320
    branch(x,554,x+spread()*103,y-40,x+spread()*300,y-300,6+rnd()*9,'#273029')
  }
  for(const [x,y,rx,ry,count,light] of [
    [112,338,265,199,164,.26],[406,380,151,116,90,.28],[631,384,179,104,128,.12],
    [846,423,154,169,152,.26],[1230,335,184,150,168,.16],[1428,414,190,171,156,.18],
  ])crown(x,y,rx,ry,17,count,light)
  // Short, bright discs are the out-of-focus gaps between branches.
  for(let i=0;i<46;i++){
    const x=825+spread()*610,y=130+spread()*180
    for(let j=0;j<4;j++){
      const l=5+rnd()*8
      oval(x+spread()*45,y+spread()*40,l,l*(.6+rnd()*.4),spread()*2,pick(glint))
    }
  }
  glow(862,94,438,'#eff5ff58')
  layer(3.9)

  const curb=667
  c.fillStyle='#20281f';c.fillRect(-pad,curb-140,width+2*pad,142)
  for(let x=-20;x<width+60;x+=90)crown(x,curb-84+spread()*18,110,68,10,108,.065)
  for(const [x,y,d] of [[174,199,1],[185,138,-1],[1344,227,-1],[1360,390,1]]){
    branch(x,y,x+72*d,y-193,x+395*d,y-240,35,'#23201b')
    branch(x+85*d,y-137,x+121*d,y-206,x+112*d,y-369,13,'#332f29')
    crown(x+246*d,y-230,192,119,18,93,.37)
  }
  trunk(176,curb+9,51,12);trunk(1344,curb-20,24,30)
  crown(187,-54,229,116,20,121,.18);crown(1396,45,190,148,21,97,.12)
  crown(1376,407,126,219,16,170,.09)
  // Strappy grass in front of the hedge.
  for(let x=-45;x<width+70;x+=38+rnd()*56){
    const y=curb+11+spread()*25,lit=rnd()<.18,scale=.52+rnd()*.87
    for(let j=0;j<81;j++){
      const dx=spread()*143*scale,h=rnd()*151*scale
      branch(x+spread()*20,y,x+dx*.15,y-h,x+dx,y-h*.2+spread()*30,1+rnd()*3.5,pick(lit?olive:shade))
    }
  }
  // Light stone coping and cool pavement in the tree's shadow.
  const floor=c.createLinearGradient(0,curb,0,height)
  floor.addColorStop(0,'#adb0b2');floor.addColorStop(1,'#858d9a')
  c.fillStyle=floor;c.fillRect(-pad,curb,width+pad*2,height+pad-curb)
  c.fillStyle='#6e747b';c.fillRect(-pad,curb+11,width+pad*2,18)
  c.fillStyle='#4b555c';c.fillRect(-pad,curb+29,width+pad*2,5)
  for(let x=-30;x<width;x+=224){
    c.fillStyle='#515359';c.fillRect(x,curb,4,31)
    branch(x,curb+34,x+(x-727)*.16,823,x+(x-727)*.32,944,1.7,'#596574')
  }
  c.fillStyle='#757e8a';c.fillRect(-pad,824,width+pad*2,3)
  c.save();c.beginPath();c.rect(-pad,curb,width+pad*2,height-curb+pad);c.clip()
  for(let i=0;i<25;i++){
    const x=rnd()*width,y=curb+rnd()*(height-curb+pad)
    const color=pick(['#17212a25','#09254418','#fffaea43','#fff6d45c'])
    for(let j=0;j<20;j++)oval(x+spread()*124,y+spread()*45,5+rnd()*34,4+rnd()*9,spread()*.5,color)
  }
  c.restore()
  layer(3.1)
  for(const [x,y,rx,ry,n] of [[395,189,200,201,12],[833,177,206,147,27],[860,414,92,179,7],[1181,465,112,85,12],[499,570,161,66,7]]){
    for(let i=0;i<n;i++){
      const u=x+spread()*rx,v=y+spread()*ry
      for(let j=0;j<4;j++){
        const l=2+rnd()*10
        oval(u+spread()*21,v+spread()*22,l,l*(.38+.45*rnd()),spread()*2,pick(glint))
      }
      glow(u,v,26,'#ffffde3d')
    }
  }
  layer(1.85)
  glow(860,60,690,'#e6efff27')
  const vignette=c.createRadialGradient(726,363,225,726,363,869)
  vignette.addColorStop(0,'#15243800');vignette.addColorStop(1,'#07142b58')
  c.fillStyle=vignette;c.fillRect(0,0,width,height)
  out.drawImage(c.canvas,-pad,-pad)
  const grain=surface(211,199),pixels=grain.createImageData(211,199)
  for(let i=0;i<pixels.data.length;i+=4){
    const value=rnd()<.5?255:0
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=value
    pixels.data[i+3]=rnd()*5
  }
  grain.putImageData(pixels,0,0)
  out.fillStyle=out.createPattern(grain.canvas,'repeat')!
  out.fillRect(0,0,width,height)
  const texture=new CanvasTexture(out.canvas)
  texture.colorSpace=SRGBColorSpace
  return texture
}
