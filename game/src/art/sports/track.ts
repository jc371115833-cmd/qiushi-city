import * as T from 'three'
import {Batch,canvasMap,flatMat} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {meshHeight} from '../../world/sports/swimming'
import {FENCES} from '../../world/places'
import {equipment,finishNumbers} from './fieldGear'
import {boundaryEquipment} from './fieldBoundary'
import {stadiumStand} from './stadiumStand'

export function trackDetails(root:T.Group,s:Surfaces){
  const b=new Batch(),m=b.get(s.metal)
  stadiumStand(b,s)
  // Fences are in short runs, with accessible gaps at the four corners.
  const grid=canvasMap(128,128,c=>{
    c.beginPath()
    for(let i=-128;i<=256;i+=24){
      c.moveTo(i,0);c.lineTo(i+128,128)
      c.moveTo(i,0);c.lineTo(i-128,128)
    }
    c.lineWidth=2.15;c.strokeStyle='#fffffa';c.stroke()
  })
  grid.wrapS=grid.wrapT=T.RepeatWrapping
  const fence=b.get(flatMat({map:grid,alphaTest:.25,side:T.DoubleSide}))
  const fencePanel=(x:number,z:number,x1:number,z1:number,h:number)=>{
    const pool=h===meshHeight,wire=pool?'#b6b9b4':'#566a58'
    m.pole(x,.06,z,pool?.038:.061,pool?.032:.055,h,pool?wire:'#476858',7)
    m.rod([x,h,z],[x1,h,z1],.04,.04,wire,5)
    m.rod([x,.26,z],[x1,.26,z1],.042,.042,wire,5)
    fence.quad([x,.28,z],[x1,.28,z1],[x1,h,z1],[x,h,z],wire,[0,0,4,h])
  }
  for(const fence of FENCES)fencePanel(...fence)
  boundaryEquipment(b,s,fence)
  equipment(b,s)
  b.split(root,112)
  finishNumbers(root)
}
