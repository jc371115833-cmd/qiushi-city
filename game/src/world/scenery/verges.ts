import seeds from '../../data/vergeSeeds.json'
import {chain,move,rng,sample,TAU} from '../../math'
import type {Road} from '../campus'

// Street plans index the two verges alternately along a centreline. A site
// stores its slot and the address of its random draws (offset from seed).
// This preserves the existing trees when a kerb, lamp or driveway blocks
// one of them, without embedding a second copy of the road geometry.
const rows:Record<string,{phase:number,sites:number[][]}>=seeds
type Plant=(x:number,z:number,s:number,kind:number,force:boolean,angle:number)=>void
const vergeSeed=0x7f856f38
export function vergeKey(road:Road){
  return road.id>0?String(road.id):road.p[0].join(',')
}

export function vergeTrees(road:Road,add:Plant){
  const row=rows[vergeKey(road)]
  if(row&&!row.sites.length)return
  // Custom roads have transient negative IDs. Tie new rows to their origin.
  const [x,z]=road.p[0]
  const seed=row?vergeSeed:vergeSeed^Math.imul(Math.round(x*100),2333)^Math.round(z*100)
  const points=chain(road.p,12,5+rng(seed,row?.phase??0)()*6)
  function place(slot:number,offset:number){
    const pos=points[slot>>1]
    if(!pos)return
    const roll=rng(seed,offset),side=slot%2?1:-1
    const pt=move(pos,pos.angle,0,side*(road.w*.5+2.6+roll()*.7))
    if(Math.abs(pt.x)<38&&pt.z> -450&&pt.z<45||roll()<=.28)return
    add(pt.x,pt.z,.7+roll()*.54,sample(roll,[0,0,0,1,2]),false,roll()*TAU)
  }
  if(row)for(const [slot,offset] of row.sites)place(slot,offset)
  else for(let i=0;i<points.length*2;i++)place(i,1+5*i)
}

// The two hand-spaced rows of Chongde Road predate the verge survey.
// Leave fixed gaps at the intersections and consume the rotation up front.
export function chongdeTrees(side:number,roll:()=>number,add:Plant){
  const gaps=side<0?[-89,-257,-269,-281,-293]:[-101,-293,-305,-317,-329,-341]
  for(let x=-53;x> -353;x-=12){
    const scale=1+roll()*.23
    if(!gaps.includes(x))add(x,-118+side*7.3,scale,0,false,roll()*TAU)
  }
}
