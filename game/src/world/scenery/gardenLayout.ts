import {PI,sin,cos,rect,type Point,type V2} from '../../math'

// The map rings represent the area checked in the guide or in descriptions,
// not a measured error bound. Never use these as surveyed OSM points.
export type Garden=V2&{name:string,area:string,range:number}
export const academy:Garden={name:'求是书院界碑',area:'教十一前',x:32.694,z:-36.34,range:15}
export const pump:Garden={name:'源泉 · 抽油机',area:'教八东侧',x:-105.25,z:-480.7,range:13}
export const optics:Garden={name:'求是之光',area:'教三草坪',x:41.45,z:-314.3,range:29}
export const summer:Garden={name:'夏公亭',area:'体育馆前 · 鸣春园',x:230.51,z:-362.78,range:19}
export const estimatedPlots=[academy,pump,optics,summer]
export const summerPosts=Array.from({length:8},(_,j):Point=>{
  const angle=(j+.5)*PI/4
  return [summer.x+2.655*cos(angle),summer.z+2.655*sin(angle)]
})
export const pumpBase=rect(pump.x,pump.z,3.83,10.6)
export const pine={x:optics.x+3.3,z:optics.z-3.32}
export const gardenVisits=[
  {site:academy,x:26.739,z:-41.714,offset:.402},
  {site:pump,x:-91.4,z:-487.6,offset:.055},
  {site:optics,x:28.81,z:-310.32,offset:.125},
  {site:summer,x:229.44,z:-374.37,offset:-.085}
]
export function inView(x:number,z:number){
  if(z> -5||z< -524)return false
  if(x>21&&x<38&&z<=-33&&z>-49||x>25&&x<34.8&&z> -33&&z< -9)return true
  if(x>26&&x<45&&z< -304&&z> -318)return true
  if(x>225&&x<236&&z< -357&&z> -380)return true
  if(x> -109&&x< -84&&z< -471&&z> -492)return true
  if(x>177&&x<215&&z< -439&&z> -479)return true
  return false
}
