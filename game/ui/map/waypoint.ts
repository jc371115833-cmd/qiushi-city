import type {Location,StreetGrid,Wall} from '../../engine/navigation/terrain'
import type {Destination} from '../../gameplay/navigation/guidance'

type MapVehicle={name:string,position:Location,body:Wall}

// A preview must never pause traffic. Snapshot a walkable spot beside the
// car and carry the distinction through the HUD and arrival notification.
// Only quick travel asks the driver to stop and waits for a takeover.
export function vehicleWaypoint({name,position,body}:MapVehicle,grid:StreetGrid,own?:Wall,
  label=body.autonomous?'标记时位置 · '+name:name):Destination{
  const {x,z,y}=position
  const c=Math.cos(body.rot??0),s=Math.sin(body.rot??0)
  const side=body.w/2+1,nose=body.d/2+1
  grid.refreshParking(own)
  for(const [u,v] of [[side,0],[-side,0],[0,nose],[0,-nose]]){
    const a=x+u*c+v*s,b=z-u*s+v*c
    if(grid.open(a,b,.54))return {x:a,z:b,y,label}
  }
  return {x,z,y,label}
}
