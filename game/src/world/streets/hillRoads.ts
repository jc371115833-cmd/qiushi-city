import data from '../../data/yuquan.json'
import {type Point,boxOf,distance,nearestAlong,lerp,smooth,clamp,segmentDistance,inPoly,eachEdge} from '../../math'

// The radar surface follows the treetops over the two switchbacks. Grade
// the carriageway along its OSM station line, then blend cuts and fills
// across the verge. Heights are reconstructed, not survey benchmarks.
function centreLine(id:number,stations:Point[],reverse=false){
  const plan=(data.roads.find(r=>r.id===id)!.p as Point[]).slice()
  if(reverse)plan.reverse()
  const lengths=[0]
  for(let i=1;i<plan.length;i++)lengths.push(lengths[i-1]+distance(plan[i],plan[i-1]))
  // Monotone cubic slopes keep the summit from acquiring a false dip.
  const secants=stations.slice(1).map(([d,h],i)=>(h-stations[i][1])/(d-stations[i][0]))
  const tangents=stations.map((_,i)=>{
    if(!i)return secants[0]
    if(i===secants.length)return secants[i-1]
    const a=secants[i-1],b=secants[i]
    return a*b<=0?0:2*a*b/(a+b)
  })
  function profile(s:number){
    let i=0
    while(i<stations.length-2&&stations[i+1][0]<s)i++
    const [a,h]=stations[i],[b,k]=stations[i+1],t=clamp((s-a)/(b-a))
    return lerp(h,k,smooth(t))+(b-a)*t*(1-t)*lerp(tangents[i],-tangents[i+1],t)
  }
  return (x:number,z:number)=>{
    let gap=Infinity,s=0
    for(let i=1;i<plan.length;i++){
      const a=plan[i-1],b=plan[i],t=nearestAlong(x,z,a,b)
      const d=(x-lerp(a[0],b[0],t))**2+(z-lerp(a[1],b[1],t))**2
      if(d<gap){gap=d;s=lerp(lengths[i-1],lengths[i],t)}
    }
    return {d:Math.sqrt(gap),s,h:profile(s)}
  }
}
// Distance in metres from the first bend, climbing from Qingzhiwu.
// Spread the radar rise across the approach, instead of a cliff behind
// the flat building pads. Retain the gentler section along the contour.
const shihu=centreLine(340656385,[
  [550,17.4],[657,17.4],[670,17.43],[710,20.175],[783,28.643],[815,31.8],
  [871,34.213],[925,36.811],[969,40.747],[1005,44.71]
],true)
const trailApproach=centreLine(340272702,[
  [165.6,14.576],[172,14.774],[180.6,15.501],[208.6,18.926],[216.8,19.564],
  [224.6,20.088],[243,22.236],[269.2,25.165],[288.3,26.964],[292,27.024]
])
const gardenBend=centreLine(494814578,[
  [0,19.564],[14,19.611],[22,19.791],[49,21.27],[81.2,21.514],
  [104,21.711],[124,21.813],[136.4,22.151]
])
const terraces=data.buildings.map(b=>({...boxOf(b.p as Point[]),p:b.p as Point[]})).filter(b=>b.z1< -581&&b.x1<128&&b.x2> -398)
function padWeight(x:number,z:number){
  let d=10
  for(const b of terraces){
    const gap=Math.max(b.x1-x,x-b.x2,b.z1-z,z-b.z2)
    if(gap>=d)continue
    if(gap<=0&&inPoly(x,z,b.p))return 0
    eachEdge(b.p,(a,c)=>{d=Math.min(d,segmentDistance(x,z,a,c))},true)
  }
  return smooth((d-2.13)/2.01)
}
export function embankment(x:number,z:number,raw:number){
  if(z> -581||x< -402||x>125)return raw
  if(x< -97&&z< -640&&z>=-960){
    const road=shihu(x,z)
    if(road.d>44||road.s<571)return raw
    const amount=padWeight(x,z)*smooth((road.s-565)/24)*smooth((-z-640)/14)*smooth((44-road.d)/39)
    // The very short access lane ends on the building terrace. Its outer
    // kerb cannot be raised with the main bend above it.
    const ramp=smooth((x+164.45)/7.84)+smooth((z+756.6)/8.5)+smooth((-z-769.6)/7.8)+smooth((-x-173)/5)
    return lerp(raw,road.h,amount*clamp(ramp))
  }
  if(x< -30||z< -742)return raw
  const a=trailApproach(x,z),b=gardenBend(x,z)
  // Keep the junction level across both lanes and round the transition
  // onto the side road instead of imprinting two conflicting heightfields.
  const apron=smooth((a.s-168)/14)*smooth((19.8-a.d)/15.4)
  const spur=smooth((19.8-b.d)/15.4)
  const t=smooth((a.d-1.9)/10.3)*smooth((a.d-b.d+6)/12)
  const h=lerp(a.h,b.h,t)
  return lerp(raw,h,padWeight(x,z)*Math.max(apron,spur)*smooth((z+742)/14))
}
