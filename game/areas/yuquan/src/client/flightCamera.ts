import type {PerspectiveCamera} from 'three'
import {clamp,cos,lerp,sin,smooth} from '../math'
import type {Flight} from '../activities/flight/flight'

// Fixed boom and camera gimbal. During takeoff the camera tracks from
// beside the landing pad to the tail, then cuts to the underlying lens.
export function flightCamera(camera:PerspectiveCamera,f:Flight){
  const {x,y,z,pitch,yaw}=f
  const phone=camera.aspect<.87
  const tracking=f.rising||f.landing||f.chase
  if(tracking){
    const u=smooth((f.launchProgress-.085)/.774)
    const a=yaw+(1-u)*1.269
    const angle=lerp(.357,clamp(pitch+.163,.076,1.423),u)
    const reach=lerp(1.576,2.49,u)*(phone?1.484:1)
    camera.position.set(x-sin(a)*reach*cos(angle),y+reach*sin(angle),z+cos(a)*reach*cos(angle))
    camera.rotation.set(-angle+.136,-a,0,'YXZ')
    camera.fov=lerp(47,clamp(f.fov+8,50,77),u)
  }else{
    camera.position.set(x,y,z)
    camera.rotation.set(-pitch,-yaw,0,'YXZ')
    // Widen a portrait lens without cropping a lane, wing or gate.
    camera.fov=clamp(f.fov*(phone?1.428:1),21,94)
  }
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld(true)
}
