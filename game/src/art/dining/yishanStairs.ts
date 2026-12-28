import {front,inner,outsideLanes,insideLanes,stairCount,yHeights,yDeck,floor} from '../../world/dining/yishan'
import {type Geo,type P3} from '../core/mesh'
import {truss} from './yishanFinish'

const cement='#cdd1d1',light='#f3f2eb',rail='#98a5ad',dark='#706c64'
// Square hollow blocks. The rear screen is in the shade of the upper
// flight. Clip each course to its soffit so it never rises onto a tread.
function lattice(g:Geo,a:number,b:number,z:number,under=false){
  const n=under?19:10,step=(b-a)/n,m=16,base=under?.296:.344,top=4.562
  const shade=under?'#76818a':'#aeb6b9',face=under?'#bdc3c5':'#f1f3f1'
  const slope=under?2.409:0
  for(let i=0;i<=n;i++){
    const x=a+step*i,h=top-slope*i/n-base
    g.box(x,base+h*.5,z,.081,h,.23,shade)
    g.box(x,base+h*.5,z+.121,.061,h,.021,face)
  }
  for(let j=0;j<=m;j++){
    const y=base+(top-base)*j/m,t=under?Math.min(1,(top-y)/slope):1
    if(!t)continue
    const x=a+(b-a)*.5*t,w=Math.abs(b-a)*t+.06
    g.box(x,y,z,w,.077,.229,shade)
    g.box(x,y,z+.121,w,.057,.019,face)
  }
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
            const corner:P3=[l[0],r[1],l[2]]
            if(s<0)body.tri(l,r,corner,'#c4cccf')
            else body.tri(l,corner,r,'#c4cccf')
            finish.box(s*11.428,3.893,5.404,3.326,.017,.024,'#929fa5')
          }
        }
      }
    }
    block(body,outer-.074,top+.463,(minLane+maxLane)/2,.161,1.02,span,cement)
    block(finish,outer-.069,top+1,(minLane+maxLane)/2,.207,.051,span,light)
    if(exterior){
      // Three layers of hollow blocks: landing, return wall, side screen.
      const l=s*5.425,r=s*start
      lattice(finish,l,r,-front.edge-.053)
      lattice(finish,r,s*end,-front.mid,true)
      body.box((r+s*end)/2,.125,-front.mid,end-start+.072,.354,.366,'#b3b9bb')
      body.box(s*(end+.061),1.169,-front.mid,.15,2.246,.402,cement)
      for(let j=0;j<=3;j++)finish.box(s*14.529,.169+j*.06,2.611-j*.343,2.487,.104,.363,'#adaeaa')
      for(let i=0;i<=9;i++)finish.box(s*(13.372+.251*i),.593,.691,.049,.752,.155,cement)
      for(let i=0;i<=3;i++)finish.box(s*14.5,.278+.241*i,.691,2.32,.059,.158,light)
      for(let j=0;j<=8;j++)finish.box(l,2.31,2.74+j*.319,.24,4.62,.066,light)
      for(let j=0;j<=14;j++)finish.box(l,j*.329,4.018,.236,.068,2.613,'#e7ebea')
      for(let i=0;i<=10;i++)finish.box(r,2.371,2.733+i*.257,.232,4.328,.062,'#ced5d2')
      for(let j=0;j<=16;j++)finish.box(r,.271+j*.266,4.011,.23,.063,2.613,'#d1d7d5')
      body.box(r,.144,4.016,.289,.33,2.691,cement)
      body.box((l+r)/2,.152,5.269,Math.abs(l-r)+.196,.376,.333,cement)
      for(const u of [5.361,8.107,13.17,15.78])body.box(s*u,5.219,5.316,.079,1.602,.196,'#eaf0f1')
      body.box(s*14.511,top-.191,1.447,2.534,.404,2.698,cement)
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
