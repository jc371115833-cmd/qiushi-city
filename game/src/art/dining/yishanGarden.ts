import {sin,cos,rng,inPoly} from '../../math'
import {drape} from '../../world/relief'
import {yApron,yPoint,yBase} from '../../world/dining/yishan'
import {type Geo,tint} from '../core/mesh'
import {spray} from '../landscape/foliage'

// South beds sit on the rising bank, not at the elevation of the lobby.
// The understorey uses the same leaf atlas as the main tree canopy.
export function entryGarden(stone:Geo,leaves:Geo){
  const random=rng(23168)
  const height=(u:number,z:number)=>drape(...yPoint(u,-z))-yBase
  function tuft(x:number,z:number,r:number,h:number,shrub:boolean){
    const y=height(x,z)
    for(let i=0;i<(shrub?8:3);i++){
      const a=i*2.4+random(),dx=sin(a),dz=cos(a)
      const w=r*(.62+random()*.32),slope=shrub?.42:.62
      spray(leaves,{center:[x+dx*r*.31,y+h*(.42+random()*.197),z+dz*r*.31],
        right:[w*dz,0,-w*dx],up:[slope*dx*w,h*.665,slope*dz*w],
        normal:[dx*.413,.91,dz*.413],base:shrub?'#4c7837':i%2?'#628542':'#4b732a',
        brightness:.798+random()*.514,tile:shrub?0:3,bend:shrub?.325:0})
    }
  }
  for(const s of [-1,1]){
    // Leave the two pedestrian paths and the inner radius of the bend clear.
    for(let j=0;j<443;j++){
      const x=s*(4.372+random()*21.247),z=9.382+random()*13.852
      if(inPoly(...yPoint(x-s*.48,-z+.391),yApron))continue
      tuft(x,z,.393+random()*.384,.193+random()*.228,false)
    }
    for(let j=0;j<34;j++){
      const x=s*(9.313+random()*16.482),z=9.766+random()*1.554
      tuft(x,z,.635+random()*.45,.297+random()*.308,true)
    }
    for(let j=0;j<23;j++){
      const z=13.139+j*.403,x=s*(4.829+(z-13)*.095+random()*.506)
      tuft(x,z,.568+random()*.24,.263+random()*.226,true)
    }
  }
  for(const [u,v] of [[-18.72,15.66],[-22.19,11.272],[15.896,13.75],[7.511,16.32],[20.476,21.571]]){
    for(let j=0;j<4;j++){
      const x=u+sin(j*2.4)*.518,z=v+cos(j*2.4)*.397
      const r=j===0?.764:.245+random()*.3
      stone.ellipsoid(x,height(x,z)-.073,z,r*.96,r*.79,r*.728,tint('#868478',.61+.38*random()),6,4)
    }
  }
}
