import {rng,sin} from '../../math'
import {canvasMap,flatMat,tileTexture} from '../core/mesh'
import type {Front} from '../core/front'
import {aircon,type Zone} from '../retail/shopfront'
import {eighteenth} from '../../world/buildings/researchCourt'

// The reddish facing has isolated ochre stretcher tiles in alternating
// columns. Make the bond once instead of building thousands of tiny boxes.
export function copperTile(){
  const r=rng(18052)
  const map=tileTexture(canvasMap(512,512,c=>{
    c.fillStyle='#644d46';c.fillRect(0,0,512,512)
    for(let j=0;j<54;j++)for(let i=0;i<18;i++){
      const spot=j%6===3&&i%3===1
      const u=i*512/18,v=j*512/54
      const a=99+Math.floor(23*r())
      c.fillStyle=spot?'#ad8c70':`rgb(${a+18},${a-14},${a-28})`
      c.fillRect(u+.69,v+.52,27.45,8.872)
      c.fillStyle=spot?'#d6b496':'#ffdcc62c';c.fillRect(u+1.21,v+.58,26.316,.756)
      c.fillStyle='#22161547';c.fillRect(u+1.21,v+8.313,26.986,.728)
    }
    for(let k=0;k<51;k++){
      c.fillStyle=k%3?'#2b100a0a':'#51270b10'
      c.fillRect(r()*512,r()*512,1+9*r(),7+109*r())
    }
    for(let n=0;n<4600;n++){
      c.fillStyle=r()>.59?'#1a10111d':'#e2d1af12'
      c.fillRect(r()*512,r()*512,.63+2.41*r(),.56+1.13*r())
    }
  }))
  return flatMat({map})
}

const frame='#24394a',trim='#465868'
const ivory=['#cfdbd9','#a8b4b6','#c8c3b9','#ebddca','#e0e1d9']
// Each bay has three full-height casements, with a small lower opening
// and pleated blinds behind the transom. Keep metal clear of the glass.
function glazing(f:Front,k:Zone,x:number,y:number,w:number,h:number,n:number,id:number,louver:boolean){
  const d=.093,low=y-h*.5,high=y+h*.5,head=low+h*.423
  f.face(k.g,x,y,d-.018,w+.089,h+.111,'#161e24')
  const light=id%29
  for(let j=0;j<n;j++){
    const a=x-w*.5+w*j/n,b=a+w/n
    const cell=(id*3+j*5)%16,u0=cell/16+.001,u1=(cell+1)/16-.001
    k.pane.quad(f.at(a,low,d),f.at(b,low,d),f.at(b,high,d),f.at(a,high,d),
      light<14?'#f4f8ff':'#bcc7d2',[u0,.003,u1,.497])
    if(j)f.box(k.finish,a,y,.163,.064,h,.105,frame)
  }
  if(louver&&light%4!==2){
    const shade=ivory[light%ivory.length]
    // Closed and partly drawn blinds, plus reflected sky on the outer face.
    const length=light%6===2?.334:light%3?.963:.688
    const drop=(h-.138)*length
    const cloth=w*(light%3===1?.545:.982)
    const left=x+(light%2?w*.5-cloth:-w*.5)
    const right=left+cloth
    f.face(k.finish,(left+right)/2,high-.061-drop/2,.112,cloth,drop,shade)
    for(let t=left+.061;t<right-.025;t+=.127){
      const fold=.019+.009*sin(t*7.316)
      f.face(k.little,t,high-.061-drop/2,.115,fold,drop,'#8b9290')
      f.face(k.little,t+fold,high-.061-drop/2,.116,.019,drop,'#dadecd')
    }
    f.face(k.clear,x,y,.121,w,h,'#8398a1')
  }
  for(const s of [-1,1]){
    f.box(k.finish,x+s*w*.5,y,.168,.074,h+.126,.111,frame)
    f.box(k.finish,x,y+s*h*.5,.167,w+.1,.075,.121,trim)
  }
  f.box(k.g,x,head,.153,w,.085,.137,frame)
  f.box(k.finish,x,low-.058,.222,w+.219,.082,.287,'#7a726b')
  f.face(k.finish,x,low-.135,.262,w+.214,.073,'#463b32')
}

function ribbon(f:Front,k:Zone,edge:number,start:number,end:number,row:number,count:number){
  const w=(end-start)/count,y=2.362+4.025*row
  const front=edge===4,wide=front||edge===1||edge===5
  for(let i=0;i<count;i++){
    const x=start+w*(i+.5),id=i*31+edge*19+row*47
    glazing(f,k,x,y,w-.601,2.745,w>3.5?3:2,id,wide&&(front||row!==2))
    if(front&&row>0&&(row===2?[1,3,6,7]:[0,1,6]).includes(i)){
      const a=x+(i===1||i===6?-.775:.826),h=y-1.969
      aircon(f,k,a,h,.562,.974)
      f.line(k.metal,[a+.381,h+.255,.522],[a+.742,h+.36,.289],.035,'#8f8b84')
      f.box(k.finish,a-.019,h-.416,.472,1.2,.045,.631,'#6f645b')
    }
  }
  for(let i=0;i<=count;i++)f.box(k.wall,start+w*i,y,.113,.514,3.06,.326,'#fffbf4',4.093)
}

export function copperWindows(f:Front,k:Zone,edge:number){
  const m=eighteenth.m,narrow=edge===0||edge===6||edge===3
  const side=edge===3
  for(let j=0;j<3;j++){
    if(narrow){
      glazing(f,k,f.len*(side?.377:.577),2.369+j*4.025,side?2.402:2.048,2.644,2,11*edge+j,side)
    }else if(edge===4&&j===0){
      ribbon(f,k,edge,.537,m-6.131,j,3)
      ribbon(f,k,edge,m+6.131,f.len-.537,j,3)
    }else ribbon(f,k,edge,.538,f.len-.538,j,edge===4?8:Math.max(1,Math.round(f.len/4.76)))
  }
  if(side){
    // Glass return to the offset wing. The widths of the stair bays are estimates.
    const u=f.len-1.416
    f.face(k.g,u,6.245,.157,2.937,12.592,'#37414a')
    for(let j=0;j<3;j++){
      glazing(f,k,u,2.061+4.033*j,2.782,3.87,2,7*j+2,false)
      f.box(k.finish,u,j*4.035+.071,.237,2.962,.216,.137,'#49525b')
    }
    aircon(f,k,1.473,1.461,.481,1.13)
    f.box(k.stucco,1.44,.506,.431,2.234,1.049,.876,'#b29b87',1.42)
    f.box(k.finish,1.41,1.008,.441,2.281,.093,.932,'#e6d5c1')
    for(const y of [1.563,3.242,5.588,7.76,10.85]){
      f.box(k.metal,.226,y,.222,.154,.077,.156,'#aaa7a4')
    }
    f.box(k.finish,.211,6.75,.132,.134,11.832,.144,'#54483f')
    f.line(k.metal,[.213,.227,.243],[.213,12.114,.243],.056,'#958979')
  }
  for(let j=0;j<=3;j++){
    const y=.358+j*4.024
    if(!j){
      f.box(k.stucco,f.len*.5,y-.466,.081,f.len,1.657,.327,'#ada297',2.471)
      f.box(k.finish,f.len*.5,y+.304,.174,f.len,.094,.212,'#92857b')
    }else{
      f.box(k.wall,f.len*.5,y,.087,f.len,.997,.394,'#fffdf8',4.093)
      f.box(k.finish,f.len*.5,y+.445,.224,f.len,.061,.141,'#6d5143')
    }
  }
}
