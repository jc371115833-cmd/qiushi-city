import type {Campus} from './campus'
import {gatesAt} from './entries'
import {type Point,vec,heading} from './math'

export const westGate=gatesAt.find(t=>t.key==='west')!
const {pos,patch,edge}=westGate
export const utility=526831000
const landing=vec(pos(-.456,11.01))
export const westLanding={...landing,name:'西门',yaw:heading(landing,westGate.anchor),site:'west' as const,zone:'石虎山路 · 五人制球场'}
export const bollards=[-2.128,-.718,.718,2.128]
export const stonePath=patch(-2.661,-6.318,1.128,25.699)
export const westGreen:Point[]=[
  [-193.342,-601.468],[-191.866,-589.051],[-191.759,-579.761],[-193.73,-572.126],
  [-193.18,-567.61],[-194.158,-557.513],[-193.89,-546.628],[-193.35,-536.544],
  [-204.006,-565.962],[-204.441,-554.949],[-204.434,-543.693],[-204.735,-528.762],
  [-217.082,-572.433],[-224.268,-569.638],[-233.364,-565.934],[-260.048,-572.749],
  [-283.099,-577.736],[-269.713,-573.84],[-249.874,-560.212],[-237.858,-579.629]
]
export const westernFence:Point[]=[[-195.58,-578.5],[-195.583,-568.517],[-193.752,-566.867],[-193.481,-553.431],[-193.827,-532.871],[-193.106,-522.137]]
export const wallEdge:[Point,Point]=[[-206.892,-560.378],[-207.284,-523.365]]
export function westSolids(w:Campus){
  for(const u of [-edge,edge]){
    w.solid(patch(u,.012,.739,.756),2.499,'西门立柱')
    w.solid(patch(u*.856,-1.079,.206,2.531),1.936,'折叠门')
  }
  for(const u of bollards)w.post(...pos(u,.09),.079,.781,'车止柱')
  w.solid(patch(0,.09,6.491,.159),.782,'车止柱',-1,.642)
  for(let i=1;i<westernFence.length;i++){
    const [x,z]=westernFence[i-1],[xx,zz]=westernFence[i]
    const dx=xx-x,dz=zz-z,len=Math.hypot(dx,dz),a=.139*dz/len,b=.139*dx/len
    w.solid([[x-a,z+b],[xx-a,zz+b],[xx+a,zz-b],[x+a,z-b]],1.746,'实验楼小院')
  }
  w.solid(patch(-2.948,4.505,.241,.241),3.496,'院灯')
  w.solid(patch(2.881,-4.587,.261,.261),3.641,'院灯')
}
