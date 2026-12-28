import * as T from 'three'
import {Batch} from '../core/mesh'
import {Front,fronts} from '../core/front'
import {glazing,porcelain} from '../library/readingRoom'
import {buildings} from '../../world/campus'
import {rng} from '../../math'
import type {Surfaces} from '../core/surfaces'
const LIANG=196957598
export const customShops=new Set([LIANG])
const ivory='#eee9dc',white='#fcf9f3',silver='#b7c0be',olive='#57645d'
export function precinct(s:Surfaces){
  const root=new T.Group(),far=new Batch(),close=new Batch(),signs=new T.Group()
  const ceramic=porcelain(),windowMat=glazing(),r=rng(5472)
  const g=far.get(s.plain),wall=far.get(ceramic),iron=far.get(s.metal),pane=far.get(windowMat)
  const finish=close.get(s.plain),board=close.get(s.metal),lit=close.get(s.windowLight)
  const window=(f:Front,u:number,y:number,d:number,w:number,h:number,blue=false)=>{
    const j=Math.floor(r()*8),v=blue?.5:0
    pane.quad(f.at(u-w/2,y-h/2,d),f.at(u+w/2,y-h/2,d),
      f.at(u+w/2,y+h/2,d),f.at(u-w/2,y+h/2,d),blue?'#e7f6f9':'#f7f2e8',[j/8+.001,v+.001,(j+1)/8-.001,v+.499])
  }
  const doubleDoor=(f:Front,u:number,w:number)=>{
    f.box(g,u,1.662,.131,w+.423,3.314,.334,'#504c45')
    const n=Math.max(2,Math.round(w/2.3))
    for(let i=0;i<n;i++)window(f,u-w/2+(i+.5)*w/n,1.663,.381,w/n,2.989,true)
    for(let i=0;i<=n*2;i++){
      const x=u+w*(i/(n*2)-.5)
      f.box(board,x,1.667,.398,.069,3.08,.074,silver)
      if(i%2)for(const sgn of [-1,1])f.box(board,x+sgn*.169,1.286,.515,.045,.775,.061,'#c0b299')
    }
    f.box(iron,u,2.46,.476,w,.095,.073,silver)
    for(let i=0;i<3;i++)f.box(g,u,.085+i*.063,.65-.183*i,w+.63,.071,1.313-i*.36,'#b5b6ac')
    f.box(lit,u,3.127,.41,w,.067,.052,'#fff6ca')
  }
  const liang=buildings.find(v=>v.id===LIANG)!
  const all=fronts(liang.p),front=all.find(f=>f.nz>.95)!,h=liang.h
  g.floor(liang.p,h+.06,'#868581')
  for(const f of all){
    const u=f.len/2,n=Math.max(1,Math.round(f.len/5.51)),w=f.len/n
    f.face(wall,u,h/2,0,f.len,h,'#d4cab2',3.478)
    f.box(g,u,.338,.04,f.len,.675,.097,'#9f523e')
    f.box(g,u,h,.14,f.len+.31,.36,.834,ivory)
    f.box(iron,u,h+.156,.156,f.len+.36,.152,.81,olive)
    if(f.len<2.72)continue
    for(let i=0;i<n;i++){
      const x=(i+.5)*w,ww=w*.854
      window(f,x,1.867,.061,ww,2.73,true)
      f.box(finish,x,.502,.141,ww+.124,.104,.247,white)
      if(!i)continue
      f.box(g,x-w*.5,1.741,.148,.789,3.48,.267,'#a4533f')
      for(let j=0;j<10;j++){
        const a=j*.356
        f.line(finish,[x-w*.5-.39,a,.284],[x-w*.5+.39,a+.291,.284],.026,'#ce8965')
      }
    }
    if(f!==front)continue
    f.box(wall,u,4.48,.31,f.len+.11,2.12,.81,'#e0d5ba',3.9)
    f.box(iron,u,5.63,.52,f.len+.79,.103,1.496,olive)
    f.box(g,u,5.77,.6,f.len+1.08,.104,1.696,ivory)
    for(let i=0;i<=9;i++)f.box(finish,i*f.len/9,4.537,.765,.088,2.088,.09,'#bbb096')
    const x=29.59
    f.panel(signs,x,4.524,.903,8.82,1.788,'靓　 园',{color:'#343238',font:'KaiTi, STKaiti,serif',width:622})
    f.panel(signs,13.3,4.551,.913,11.54,1.41,'风 味 小 吃',{color:'#813741',width:512})
    doubleDoor(f,x,4.019)
  }
  far.split(root,94)
  const detail=new T.Group()
  close.split(detail,76)
  root.add(signs,detail)
  return {root,update(x:number,z:number,night:number){
    windowMat.emissiveIntensity=night*.734
    detail.visible=x>290&&x<769&&z>-481&&z<29
    for(const sign of signs.children)sign.visible=(x-sign.position.x)**2+(z-sign.position.z)**2<125**2
  }}
}
