import {sites} from '../survey'
import {cos,sin,PI,type Point} from '../../math'

const q=sites.qin
export const qinPosts:Point[]=Array.from({length:6},(_,i)=>[
  q.x+cos(i*PI/3)*2.63,q.z+sin(i*PI/3)*2.63
])
export const tablet={x:sites.trailHead.x-2.87,z:sites.trailHead.z+1.12}
// Both peak nodes in OSM are off the traversed ridge. Reconstruct
// the two clearings on the paths themselves instead of at those pins.
export const clearings=[
  {x:451.53,z:-885.58,w:8.09,d:6.41,yaw:-.563},
  {x:241.34,z:-937.412,w:10.28,d:5.59,yaw:-.228}
]
export const hillSeats=[
  {x:449.899,z:-883.01,yaw:.563},{x:453.085,z:-888.04,yaw:.563-PI},
  {x:244.826,z:-939.011,yaw:.228-PI}
]
export const trailSigns=[
  {x:454.99,z:-885.787,yaw:-2.09,top:'老和山',base:'沿山脊去秦亭'},
  {x:87.81,z:-729.65,yaw:.23,top:'秦亭山',base:'沿求是小路上山'},
  {x:116.56,z:-993.14,yaw:.17,top:'秦亭山   →',base:'←   将军山方向'},
  {x:235.16,z:-952.01,yaw:-.885,top:'秦亭',base:'老和山游步道'},
  {x:537.4,z:-792.68,yaw:-1.14,top:'衍庆寺遗址',base:'老和山'}
]
export function vistaClear(x:number,z:number){
  if(z>-684)return false
  if(z< -835&&(Math.hypot(x-451,z+885)<6.72||Math.hypot(x-241,z+937)<7.7))return true
  for(const [u,v,dx,n] of [[117,-996,.16,69],[236,-944,-.25,65]]){
    const t=z-v
    if(t> -6&&t<n&&Math.abs(x-u-dx*t)<7.3+.318*t)return true
  }
  return Math.abs(x-89)<10.3&&z>-731&&z< -716
}
