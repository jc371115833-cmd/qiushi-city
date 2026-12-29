import {RouteNetwork} from '../../engine/navigation/network'
import type {Permit,Road,Wall} from '../../engine/navigation/terrain'
import type {Position} from '../../engine/navigation/geometry'

export type MapFrame=Position&{size:number}
export function bounds({x,z,size}:MapFrame){
  return {left:x-size/2,right:x+size/2,back:z-size/2,front:z+size/2}
}

type LandCampus={
  frame:MapFrame
  data:{roads:Road[],drivable:Permit}
  surfaceHeight:(x:number,z:number)=>number
  colliders:Wall[]
  permitted:Permit
}

// Keep every traversable stretch of arterial roads, including the road
// between two disconnected neighbourhoods. Permission clips the ends.
export function createLandNetwork({frame,data,surfaceHeight,colliders,permitted}:LandCampus){
  return new RouteNetwork({
    ground:{
      bounds:bounds(frame),permitted,drivable:data.drivable,
      walls:colliders,height:surfaceHeight,roads:data.roads
    }
  })
}
