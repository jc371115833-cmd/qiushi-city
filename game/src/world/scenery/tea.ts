import {type Point,lerp,inPoly,line,clamp,rng} from '../../math'

// Hand-placed strips between the residence fence and woodland. They don't
// imply a public path or another entrance through the university boundary.
// Lower-left, lower-right, upper-right, upper-left in campus coordinates.
export const teaPlots:Point[][]=[
  [[309,-595],[361,-585],[358,-625],[325,-632]],
  [[364,-583],[420,-573],[422,-623],[362,-624]],
  [[425,-573],[472,-564],[468,-614],[426,-622]],
  [[476,-564],[514,-559],[515,-605],[472,-612]],
  [[520,-560],[542,-539],[558,-598],[520,-605]],
  [[546,-522],[582,-526],[580,-555],[552,-553]],
  [[558,-558],[618,-566],[619,-600],[563,-597]],
  [[585,-526],[624,-534],[618,-563],[585,-558]],
  [[627,-537],[655,-542],[659,-560],[623,-563]],
  [[622,-566],[659,-564],[670,-606],[623,-601]],
  [[661,-546],[703,-585],[682,-617],[675,-609]]
]
export const planted=(x:number,z:number)=>x>306&&x<706&&z< -520&&z> -636&&teaPlots.some(p=>inPoly(x,z,p))
export function rowsOfTea(){
  const r=rng(23342),rows:Point[][]=[]
  for(const [a,b,c,d] of teaPlots){
    const count=Math.max(7,Math.round((a[1]+b[1]-c[1]-d[1])/3.62))
    const bend=(r()-.5)*2.381
    for(let i=0;i<count;i++){
      const t=(i+.41)/count,p=line(a,d,t),q=line(b,c,t)
      const n=Math.max(9,Math.ceil((q[0]-p[0])/2.891)),row:Point[]=[]
      const l=r()*.04,h=1-r()*.042
      for(let j=0;j<=n;j++){
        const u=lerp(l,h,clamp(j/n+.035*(r()-.5)))
        row.push([lerp(p[0],q[0],u),lerp(p[1],q[1],u)+bend*4*u*(1-u)+(r()-.5)*.153])
      }
      rows.push(row)
    }
  }
  return rows
}
