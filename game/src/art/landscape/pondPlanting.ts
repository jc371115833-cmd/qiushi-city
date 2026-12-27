import {type Color,type Geo,type P3,tint} from '../core/mesh'
import {redwoodRow,bankEdge,pondWalks,edgeDist,waterLevel} from '../../world/scenery/hollow'
import {groundY} from '../../world/relief'
import {type Point,sin,cos,TAU,chain,move,rng,inPoly,sample} from '../../math'

// Local understorey, clipped against the garden walks. Canopy rendering
// is instanced with the other trees and follows the campus autumn colour.
export function pondPlanting(wood:Geo,plant:Geo,low:Geo,detail:Geo){
  const rand=rng(40016)
  for(const {x,z,scale:s} of redwoodRow){
    const y=groundY(x,z),r=.306*s,h=1.34*s
    wood.pole(x,y-.232,z,r*1.423,r*1.061,h+.225,'#d6d3bf',11)
    for(let i=0;i<8;i++){
      const a=i*TAU/8+.316*rand(),dist=r*(1.37+.531*rand())
      detail.rod([x+r*cos(a)*.57,y+s*(.24+.53*rand()),z+r*sin(a)*.57],[x+cos(a)*dist,y-.063,z+sin(a)*dist],
        .147*s,.038*s,i%3?'#d6d1be':'#bcb7a2',5,false)
    }
  }
  const avoid=(x:number,z:number,r:number)=>pondWalks.some(path=>edgeDist(x,z,path)<r+.963)
  function hedge(p:Point[],r:number,h:number,tone:Color){
    for(const {x,z} of chain(p,r*1.23)){
      if(avoid(x,z,r)||inPoly(x,z,bankEdge))continue
      const y=groundY(x,z)
      plant.ellipsoid(x,y+.327*h,z,r*1.187,.548*h,r*1.153,tint(tone,.88+rand()*.19),7,5)
      for(let i=0;i<5;i++){
        const a=2.41*i,p=rand()*.885
        low.ellipsoid(x+cos(a)*p*r,y+h*(.591+.143*rand()),z+sin(a)*p*r,r*.587,.372*h,r*.562,tint(tone,.911+rand()*.358),6,3)
      }
    }
  }
  for(const [a,b] of [[-47,-23.36],[-15.68,-10.78],[-1.34,20.7],[30.161,58.11]]){
    hedge([[a,-569.989],[b,-570.073]],.654,.57,'#4b7934')
  }
  hedge([[-39.62,-584.55],[-32.859,-582.915],[-31.677,-581.746],[-31.09,-579.097]],.823,.735,'#694356')
  hedge([[-35.787,-588.827],[-33.456,-588.533],[-32.739,-589.861],[-32.029,-592.243]],.692,.674,'#608031')
  hedge([[-26.528,-592.781],[-23.56,-592.497],[-21.573,-591.66]],.42,.72,'#594135')
  hedge([[-23.093,-576.559],[-20.87,-575.346],[-16.84,-574.067],[-11.974,-573.82]],.702,.572,'#497c34')
  hedge([[2.83,-597.74],[7.23,-595.219],[9.362,-593.811]],.66,.873,'#536e27')
  hedge([[10.29,-574.295],[13.345,-575.897],[16.17,-578.27]],.824,.974,'#41632f')
  hedge([[83.712,-588.313],[84.92,-582.624],[84.779,-577.371]],.904,1.337,'#435f31')
  hedge([[-114.423,-551.538],[-113.343,-547.139]],.83,1.467,'#526c43')
  hedge([[-98.018,-554.737],[-93.343,-554.482]],.81,1.684,'#435c44')
  // Low fountains of leaves grow in crevices on the upper side of the shore.
  for(const v of chain([...bankEdge,bankEdge[0]],.627)){
    if(rand()>.741)continue
    const p=move(v,v.angle,0,.512+.597*rand())
    const {x,z}=inPoly(p.x,p.z,bankEdge)?move(v,v.angle,0,-.726):p
    if(avoid(x,z,.815))continue
    const y=Math.max(groundY(x,z),waterLevel+.045),r=.361+.355*rand()
    const tone=sample(rand,['#335622','#31623e','#416c2c','#689233'])
    plant.ellipsoid(x,y+.16*r,z,.716*r,.534*r,.716*r,tone,6,4)
    for(let i=0;i<35;i++){
      const a=rand()*TAU,dx=r*cos(a),dz=r*sin(a),h=rand()*.364+.378,span=.423+rand()*.772
      const q=(f:number,side:number):P3=>[x+dx*span*f-dz*side,y+r*(h*5.3*f*(1-f*.94)-.069),z+dz*span*f+dx*side]
      const c=tint(tone,rand()*.631+1.443)
      detail.quad(q(0,-.059),q(0,.059),q(.57,.046),q(.57,-.046),c)
      detail.tri(q(.57,-.046),q(.57,.046),q(1,0),tint(c,1.211))
    }
  }
}
