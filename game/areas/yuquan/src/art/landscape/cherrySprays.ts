import {canvasMap} from '../core/mesh'
import {TAU,rng,sin,cos} from '../../math'

const cell=64
function stamps(){
  const paper=document.createElement('canvas')
  paper.width=8*cell;paper.height=2*cell
  const c=paper.getContext('2d')!,roll=rng(1903)
  for(let i=0;i<8;i++){
    c.save();c.translate((i+.5)*cell,cell*.5)
    c.rotate(roll()*TAU)
    for(let j=0;j<5;j++){
      c.fillStyle=['#fbe4ec','#ead4df','#fff8fa','#fff4f4','#f9eff0','#e8e2ed'][Math.floor(roll()*6)]
      // The notch at the tip lets the five petals read at close focus.
      c.beginPath();c.moveTo(0,0)
      c.bezierCurveTo(-16,-14,-10,-31,-2,-27)
      c.lineTo(0,-23.8);c.lineTo(2.6,-27)
      c.bezierCurveTo(12,-29,15,-13,0,0);c.fill()
      c.rotate(TAU/5)
    }
    c.fillStyle=i%3?'#d88091':'#edada9'
    c.beginPath();c.arc(0,0,6.73,0,TAU);c.fill()
    for(let j=0;j<10;j++){
      const d=6+roll()*5.8
      c.strokeStyle='#fff2ce';c.lineWidth=1.16
      c.beginPath();c.moveTo(0,0);c.lineTo(0,-d);c.stroke()
      c.fillStyle='#efbe54';c.beginPath();c.arc(0,-d,1.75,0,TAU);c.fill()
      c.rotate(TAU/10)
    }
    c.restore()
    c.save();c.translate((i+.5)*cell,cell*1.5)
    c.rotate(TAU*i/8+roll()*.31)
    const k=127+roll()*114
    c.fillStyle=`rgb(${k*.877},${k},${k*.649})`
    c.beginPath();c.moveTo(0,26)
    c.bezierCurveTo(-15,17,-18,-7,2,-27)
    c.bezierCurveTo(17,-2,16,14,0,26);c.fill()
    c.fillStyle='#112b1266';c.beginPath();c.moveTo(0,26)
    c.bezierCurveTo(17,-2,16,14,2,-27);c.fill()
    c.strokeStyle='#ffffb385';c.beginPath();c.moveTo(0,28);c.lineTo(2,-21);c.stroke();c.restore()
  }
  return paper
}

// Blossoms below, summer leaves above. The same twig anchors survive a
// season change, including the two alternate arrangements within each row.
export function cherryAtlas(){
  const stamp=stamps()
  const tex=canvasMap(1024,1024,c=>{
    for(let j=0;j<4;j++){
      const green=j>=2,roll=rng(3418+636*(j%2)),paint=rng(2031+j*179)
      c.save();c.translate(j%2*512+256,green?256:768)
      c.beginPath();c.rect(-250,-250,500,500);c.clip()
      c.lineCap='round'
      const dot=(x:number,y:number,w:number)=>{
        const i=Math.floor(paint()*8)*cell
        c.drawImage(stamp,i,green?cell:0,cell,cell,x-w/2,y-w/2,w,w)
      }
      const twig=(x:number,y:number,a:number,l:number,d:number):void=>{
        const dx=l*cos(a),dy=l*sin(a)
        const t=.21*roll()-.105
        c.strokeStyle=d?'#654637':'#543e31'
        c.lineWidth=d?1.1:2.54
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+.42*dx-t*dy,y+.42*dy+t*dx,x+dx,y+dy);c.stroke()
        for(let i=0;i<5;i++){
          const k=(i+.5+roll()*.5)/5,v=(i%2?-1:1)*8
          const u=x+dx*k+(v/l+2*(k-1)*k*t)*dy,b=y+dy*k-(v/l+2*(k-1)*k*t)*dx
          if(!d&&i>=1&&i<4)twig(u,b,a+(i%2?1:-1)*(.54+roll()*.49),l*(.347+.203*roll()),1)
          for(let f=0;f<3;f++){
            const theta=paint()*TAU,spread=paint()*(green?19:19.5)
            dot(u+cos(theta)*spread,b+sin(theta)*spread,(green?23.75:10.53)*(1+.68*paint()))
          }
        }
      }
      for(let i=0;i<(green?11:8);i++){
        const a=2.399*i+(j%2)*.772+roll()*.419
        twig(0,0,a,138+roll()*73,0)
      }
      c.restore()
    }
  })
  tex.anisotropy=2
  return tex
}
