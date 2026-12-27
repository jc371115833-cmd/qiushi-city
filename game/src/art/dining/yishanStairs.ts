import {front,inner,outsideLanes,insideLanes,stairCount,yHeights,yDeck,floor} from '../../world/dining/yishan'
import {type Geo,type P3,tint} from '../core/mesh'
import {truss} from './yishanFinish'

const cement='#cdd1d1',light='#f3f2eb',rail='#98a5ad',dark='#706c64'
function lattice(g:Geo,a:number,b:number,z:number,height:number){
  const n=Math.round(Math.abs(a-b)/.322),step=(b-a)/n,m=Math.round(height/.322)
  for(let i=0;i<=n;i++)g.box(a+step*i,height/2,z,.067,height,.185,light)
  for(let i=0;i<=m;i++)g.box((a+b)/2,height*i/m,z,Math.abs(b-a)+.059,.064,.181,'#ecefe9')
}

// Real transverse switchbacks flank the south entrance. The two narrower
// stairs at the ends of the serving line run along the side walls.
export function yStairsModel(body:Geo,finish:Geo,exterior:boolean){
  const frame=exterior?front:inner,{start,end,outer}=frame
  const lanes=exterior?outsideLanes:insideLanes,{lo,mid,rise}=yHeights(exterior)
  const run=(end-start)/stairCount,railColour=exterior?'#636e71':'#947253'
  for(const s of [-1,1]){
    const at=(u:number,y:number,d:number):P3=>exterior?[s*u,y,-d]:[s*d,y,-u]
    const block=(g:Geo,u:number,y:number,d:number,w:number,h:number,l:number,c:string)=>
      g.box(...at(u,y,d),exterior?w:l,h,exterior?l:w,c,0,1.475)
    const minLane=exterior?front.edge:inner.edge,maxLane=exterior?front.back:inner.back
    const span=maxLane-minLane,top=mid+floor
    block(body,(end+outer)/2,top-.136,(maxLane+minLane)/2,outer-end+.046,.272,span,cement)
    block(finish,(end+outer)/2,top+.002,(maxLane+minLane)/2,outer-end,.008,span,'#d4d4d0')
    for(const j of [0,1]){
      const startHeight=j?mid:lo
      const lane=lanes[j],width=2*Math.abs(lane-frame.mid)
      const piece=(i:number)=>j?end-run*i:start+run*i
      const point=(i:number,h:number,offset=0)=>at(piece(i),startHeight+rise*i+floor+h,lane+offset)
      for(let i=0;i<stairCount;i++){
        const x=piece(i+.5),y=startHeight+rise*(i+1)+floor
        block(body,x,y-.16,lane,run+.004,.32,width,cement)
        block(finish,x,y-.013,lane,run+.023,.026,width-.024,'#dedfdd')
        block(finish,piece(i+.109),y+.002,lane,.034,.005,width-.139,dark)
      }
      truss(body,point(0,-.232),point(stairCount,-.232),width,.163,cement)
      for(const sign of [-1,1]){
        const off=sign*(width/2-.071)
        const qa=point(0,1.003,off),qb=point(stairCount,1.003,off)
        finish.rod(qa,qb,.039,.039,railColour,9)
        for(let p=0;p<=stairCount;p+=3)finish.rod(point(p,.031,off),point(p,1.003,off),.024,.024,rail,6)
        finish.rod(point(0,.547,off),point(stairCount,.547,off),.02,.02,rail,6)
        const outside=j?sign===(exterior?-1:1):sign===(exterior?1:-1)
        if(outside){
          finish.rod(j?qa:qb,at(outer-.181,top+1.003,lane+off),.039,.039,railColour,8)
          if(exterior&&j){
            // Side panel and stringers follow the stair incline. The
            // open steel frame leaves the perforated wall visible.
            const l=point(0,-.336,off-.12),r=point(stairCount,-.336,off-.12)
            truss(body,l,r,.231,.211,'#f0f4f3')
            body.tri(l,r,[l[0],r[1],l[2]],'#c4cccf')
          }
        }
      }
    }
    block(body,outer-.074,top+.463,(minLane+maxLane)/2,.161,1.02,span,cement)
    block(finish,outer-.069,top+1,(minLane+maxLane)/2,.207,.051,span,light)
    if(exterior){
      // Three layers of hollow blocks: landing, return wall, side screen.
      const l=s*5.425,r=s*start
      lattice(finish,l,r,-front.edge-.053,4.62)
      lattice(finish,r,s*outer,-front.mid,top-.123)
      for(let j=0;j<=8;j++)finish.box(l,2.31,2.74+j*.319,.24,4.62,.066,light)
      for(let j=0;j<=14;j++)finish.box(l,j*.329,4.018,.236,.068,2.613,'#e7ebea')
      body.box((l+r)/2,.152,5.269,Math.abs(l-r)+.196,.376,.333,cement)
      for(const u of [5.361,8.107,13.17,15.78])body.box(s*u,5.219,5.316,.079,1.602,.196,'#eaf0f1')
      body.box(s*14.511,top-.191,1.447,2.534,.404,2.698,cement)
      for(let j=0;j<7;j++){
        const dz=-.041*j
        finish.box(s*14.522,.36+j*.315,2.649+dz,2.518,.079,.149,tint(light,.874+j*.013))
      }
    }else{
      body.box(s*(inner.edge-.106),5.21,-26.28,.222,10.42,6.721,'#eae6e0')
      body.box(s*26.023,5.21,-29.716,4.034,10.42,.143,'#e4ded2')
      body.box(s*insideLanes[1],2.469,-22.959,1.786,4.919,.125,'#eae6e0')
      body.box(s*insideLanes[0],5.392,-22.954,1.738,1.06,.131,'#ece7dd')
      finish.box(s*insideLanes[0],5.973,-22.946,1.782,.102,.148,railColour)
    }
  }
  if(!exterior)return
  body.box(0,yDeck-.109,2.694,front.start*2,.364,-front.edge+.091,cement)
  // At grade the central bay stays open. On level two it becomes the
  // landing between the suites of glazed doors and the parapet.
  body.box(0,yDeck+.496,5.397,front.start*2+.123,1.162,.165,'#cdd3d6')
}
