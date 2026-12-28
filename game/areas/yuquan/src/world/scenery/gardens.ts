import {redCamphor,eastCamphor} from '../buildings/zhiquan'
import {rect,type Point} from '../../math'
import {academy} from './gardenLayout'

export const boundaryStone=academy
// Local +z points toward the kerb, -x toward the northwest end. Fit the
// collision steps to the sloping slab instead of one invisible tall box.
const stone=(u:number,d:number,w:number,l:number,top:number)=>
  ({p:rect(academy.x-d,academy.z+u,l,w),top})
export const tabletLength=1.475,tabletWidth=.684,incline=.83
export const tabletTop=.626+.5*tabletLength*Math.cos(incline)
export const tabletSolids=[
  ...[-1,1].map(s=>stone(s*1.644,-.974,.398,1.622,.407)),
  stone(0,0,1.478,1.468,.157),
  stone(-.521,.08,.347,.872,.498),
  stone(.518,-.148,.365,.552,.919),
  ...Array.from({length:5},(_,i)=>{
    const t=.5-(i+.5)/5
    return stone(0,t*tabletLength*Math.sin(incline),tabletWidth,.262,tabletTop-(4-i)*tabletLength*Math.cos(incline)/5)
  })
]
export const academyWalk:Point[]=[
  [25.275,-69.9],[27.779,-69.87],[28.054,-26.7],[27.581,-19.06],
  [28.139,-3.68],[25.705,-3.81],[25.085,-19.04],[25.595,-26.7]
]
export const academyApproach:Point[]=[
  [27.865,-37.903],[35.568,-37.885],[35.562,-34.883],[27.861,-34.891]
]
export const academyPaving=[academyWalk,academyApproach]
// The university published the three tree dimensions in metres in March
// 2023 (diameters converted from cm). Positions and orientation are estimates.
export type CamphorRecord={
  x:number,z:number,id:string,height:number,spread:number,diameter:number,rot:number
  wall?:{distance:number,top:number}
}
export const oldCamphor:CamphorRecord={
  x:29.286,z:-33.346,id:'010631200004',height:20,spread:18,diameter:.8535,rot:2.602
}
export const ancientCamphors:CamphorRecord[]=[oldCamphor,eastCamphor,redCamphor]
export const ancientKind=8
export const highPine=ancientKind+ancientCamphors.length
export const camphorProfile=(kind:number):CamphorRecord|undefined=>ancientCamphors[kind-ancientKind]
// Younger companions on the same verge. The published dimensions only
// cover the labelled tree, not these smaller ones in the gate photograph.
export const gateCamphors=[
  {x:29.136,z:-22.231,rot:2.036,height:13.093,scale:.686,r:.291},
  {x:29.252,z:-12.988,rot:-2.757,height:14.15,scale:.742,r:.317}
]
export const entranceGarden:[number,number][]=[
  [27.57,-19.062],[39.514,-20.173],[47.2,-26.5],[49.72,-31.4],[49,-44.4],
  [43.7,-48.9],[27.875,-48.846],[28.054,-26.7]
]
