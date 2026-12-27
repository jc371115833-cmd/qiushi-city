import * as T from 'three'
import {canvasMap} from '../core/mesh'
import inscription from '../../data/inscription.json'
import type {Front} from '../core/front'

// The stone lettering and the main gate use the same four outline paths.
// The small roundel is a simplified, original line drawing for distant views.
export function stoneInscription(root:T.Group,f:Front,u:number,y:number,d:number,w:number,h:number){
  const W=1536,H=256
  const map=canvasMap(W,H,c=>{
    const draw=(color:string,dx:number,dy:number)=>{
      c.save();c.translate(dx,dy);c.fillStyle=c.strokeStyle=color
      inscription.forEach(({d,bounds:[x0,y0,x1,y1]},i)=>{
        const scale=183/Math.max(x1-x0,y1-y0)
        c.save();c.translate(439+316*i,126);c.scale(scale,-scale);c.translate(-(x0+x1)/2,-(y0+y1)/2)
        c.fill(new Path2D(d));c.restore()
      })
      c.translate(132,128)
      for(const r of [112,102,75]){
        c.lineWidth=r===112?5:3;c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.stroke()
      }
      c.font='bold 19px Georgia';c.textAlign='center';c.textBaseline='middle'
      const label='ZHEJIANG UNIVERSITY'
      Array.from(label).forEach((t,i)=>{
        c.save();c.rotate((i-9)*.227);c.fillText(t,0,-89);c.restore()
      })
      c.font='bold 22px Georgia';c.fillText('1897',0,88)
      for(const side of [-1,1]){
        c.save();c.scale(side,1)
        c.fill(new Path2D('M 0 -11 Q 15 -28 62 -42 Q 58 -22 28 -12 L 57 -19 Q 55 -5 24 1 L 48 -3 Q 42 10 15 13 L 26 26 L 7 22 L 17 48 L 0 58 Z'));c.restore()
      }
      c.fill(new Path2D('M -8 8 L -8 -28 Q -5 -41 17 -34 L 28 -23 L 11 -24 L 8 8 Z'))
      c.restore()
    }
    c.shadowColor='#20130b8c';c.shadowBlur=5;draw('#776c59',-3,5);c.shadowBlur=0
    draw('#26251f',0,0)
  })
  const plate=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map,transparent:true,alphaTest:.07}))
  plate.position.set(...f.at(u,y,d));plate.rotation.y=f.yaw
  root.add(plate)
}
