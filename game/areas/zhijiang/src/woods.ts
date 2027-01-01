import * as T from 'three'
import {createLandscape} from '../../../engine/scene/landscape.js'
import {clockTree,lawnBed,terrain,roadside,random,trees} from './campus'
import type {Art,painted} from './art'

const pi=Math.PI

export function buildWoods(a:Pick<Art,'scene'|'bark'|'part'|'stone'>,paint:typeof painted){
  const forest=createLandscape(a.scene,72)
  const rand=random(72)
  // Draw leaf clusters with transparent gaps, crossed in three dimensions.
  const leaf=paint(256,256,c=>{
    for(let j=0;j<64;j++){
      const t=rand()*2*pi,r=Math.sqrt(rand())*89
      const x=128+Math.sin(t)*r,y=128+Math.cos(t)*r
      for(let i=0;i<35;i++){
        const u=x+(rand()-.5)*46,v=y+(rand()-.5)*43
        const l=Math.floor(38+rand()*39-v*.083)
        c.fillStyle='hsl(60,12%,'+l+'%)'
        c.beginPath();c.ellipse(u,v,2+rand()*4,3+rand()*6,rand()*pi,0,pi*2);c.fill()
      }
    }
  })
  const canopy=new T.MeshLambertMaterial({map:leaf,side:T.DoubleSide,alphaTest:.4})
  const tree=(x:number,z:number,s:number,far=false)=>{
    const y=terrain(x,z)-.23
    const tint=Math.floor(rand()*8)
    // The distant ridge is steeper than the two-metre terrain grid.
    if(far){
      const root=2.6
      a.part('stem',x,y+3.75*s-root/2,z,s*.58,7.65*s+root,s*.58,'#e8ceb0',a.bark)
      const color=['#608849','#51864e','#346138','#78a846'][Math.floor(rand()*4)]
      for(let j=0;j<4;j++){
        const rot=new T.Quaternion().setFromEuler(new T.Euler(-.13,j*pi/4,tint===0?.13:-.15,'YXZ'))
        a.part('leaf',x,y+s*6,z,s*10,s*13,1,color,canopy,rot)
      }
      return
    }
    forest.tree(x,z,12.6*s,tint>=5?'autumn':'camphor',y)
    // The old canopy consumed four side branches × 39 draws and a crown
    // × 36. Keep the following shrubs, hillside, river road and flower beds
    // at the same coordinates while shared foliage uses its own stream.
    for(let i=0;i<4*39+36;i++)rand()
    for(let j=0;j<3;j++){
      const u=x+(rand()-.5)*2,v=z+(rand()-.5)*1.9
      const height=terrain(u,v)+.22
      a.part('rock',u,height,v,.86,.55,.76,'#4d742f')
      for(let j=0;j<3;j++)a.part('leaf',u,height,v,1.62,1.48,1,'#7aa93e',canopy,j*pi/3+x)
    }
  }
  for(const p of trees)tree(p.x,p.z,p.size)
  for(const x of [-35.1,-33.4,-13.5,-11.4])tree(x,207.5,1.46)
  for(let j=0;j<66;j++){
    const t=j*pi/33,x=316+Math.cos(t)*30.7,z=55+Math.sin(t)*52.4
    if(Math.abs(z-55)<8)continue
    tree(x,z,1.15+rand()*.66)
    for(let k=0;k<7;k++){
      const u=x+(rand()-.5)*4,v=z+(rand()-.5)*4,h=13+rand()*2
      for(let j=0;j<3;j++)a.part('leaf',u,h,v,5,4,1,['#4e995e','#7eaa5a','#a5be44'][k%3],canopy,j*pi/3+x)
    }
  }
  for(let i=0;i<620;i++){
    const x=rand()*1180-620,z=-160-rand()*100+Math.sin(x*.02)*19
    tree(x,z,1.2+rand()*1.8,true)
  }
  for(let i=0;i<84;i++){
    const x=-569+i*13+rand()*5
    const z=roadside(x).z-11
    if(Math.abs(x+23)<17||Math.abs(x+412)<20||Math.abs(x-158)<29)continue
    tree(x,z,.62+rand()*.34)
  }
  // Trees along the river road frame the view between the two shoulders.
  // Keep the centre clear and the groves beyond the campus boundary.
  for(let i=0;i<28;i++){
    const x=139+i*2.7,z=roadside(x).z-16-rand()*4
    if(x<163||x>191)tree(x,z,.48+rand()*.32)
  }
  const flowers=random(141)
  for(let i=0;i<95;i++){
    const x=148+flowers()*20,z=160.35+flowers()*1.97,y=terrain(x,z)
    const s=.34+flowers()*.35
    a.part('rock',x,y+s*.42,z,s*1.94,s*1.95,s*1.84,i%2?'#487133':'#7c923f')
    for(let j=0;j<3;j++)a.part('rock',x+flowers()*.36,y+s*1.27,z+flowers()*.35,.194,.14,.198,
      ['#fff0cc','#e38744','#e3ba3d','#f4d2bd'][i%4])
  }
  for(let i=0;i<85;i++)tree(-558+rand()*158,15+rand()*31,.56+rand()*.84,true)
  const {x,z,r}=lawnBed,y=terrain(x,z)
  a.part('post',x,y+.16,z,2*r-.17,.32,2*r-.17,'#ac946d',a.stone)
  a.part('post',x,y+.35,z,2*r,.1,2*r,'#eae2ca',a.stone)
  a.part('post',x,y+.41,z,2*r-.46,.14,2*r-.46,'#365225')
  // Keep the original two flower draws interleaved with the distant
  // hillside. Re-centre them in a single bed on the lawn axis.
  for(const s of [-1,1]){
    for(let i=0;i<120;i++)tree((s===1?485:-564)+s*rand()*40,rand()*410-196,1.2+rand(),true)
    for(let i=0;i<170;i++){
      const v=rand()*pi*2,d=Math.sqrt(rand())*(r-.42)
      a.part('rock',x+Math.sin(v)*d,y+.47+rand()*.2,z+Math.cos(v)*d,.34,.26,.32,
        d>2.13?'#ffd2be':['#ff6046','#ba343c','#e2322e','#ed7868','#eb5336'][i%5])
    }
  }
  // Append the landmark tree so it cannot reshuffle the old woods.
  const treeBase=terrain(clockTree.x,clockTree.z)
  forest.tree(clockTree.x,clockTree.z,clockTree.height,'camphor',treeBase-.12)
  for(let i=0;i<30;i++){
    const angle=i*pi*.763,d=Math.sqrt(i/30)*1.12
    a.part('rock',clockTree.x+d*Math.cos(angle),treeBase+.045,clockTree.z+d*Math.sin(angle),
      .6,.41-d*.24,.57,['#426623','#617a35','#425d30'][i%3])
  }
  forest.finish(undefined,false)
  return {canopy,update:forest.update}
}
