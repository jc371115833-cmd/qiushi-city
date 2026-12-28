import {sevenLane,sevenBays,type Dorm} from '../../world/buildings/dormRoutes'
import type {Front} from '../core/front'
import {type Zone,windowPane,aircon} from '../retail/shopfront'

const white='#f1f1ec',apron='#efd28d',rust='#ac6653',steel='#465561'

export function sevenParking(k:Zone){
  for(const {u,half} of sevenBays){
    const f=sevenLane
    for(const x of [u-half+.035,u+half-.035]){
      k.g.stripe(f.pt(x,-2.509),f.pt(x,2.604),.077,.064,white)
    }
    k.g.stripe(f.pt(u-half,-2.509),f.pt(u+half,-2.509),.098,.069,white)
    k.finish.stripe(f.pt(u-.94,-2.054),f.pt(u+.94,-2.054),.16,.07,'#d8b03a')
  }
}

// Seen across the pool, small windows form narrow yellow columns between
// white piers. The short ends of the two cross wings are nearly blank.
export function sevenWall(k:Zone,f:Front,d:Dorm,index:number){
  const {g,finish,little}=k,h=d.wall,m=f.len/2,step=(h-.428)/d.floors
  const entry=index===d.face,wingEnd=[7,9,15,17].includes(index)
  f.face(k.stucco,m,(h-.33)/2,0,f.len,h+.33,white,3.612)
  f.box(k.stone,m,.123,.044,f.len+.058,.746,.114,'#999187',2.17)
  f.box(g,m,h-.204,.079,f.len+.12,.248,.279,'#674639')
  f.box(finish,m,h-.352,.067,f.len+.035,.065,.18,'#98644c')
  if(f.len<7.45)return
  const n=wingEnd?2:Math.max(2,Math.round((f.len-1.162)/3.683))
  const spacing=wingEnd?3.906:(f.len-1.162)/n
  const w=wingEnd?1.426:Math.min(2.094,spacing*.567)
  for(let i=0;i<n;i++){
    const u=m+(i+.5-.5*n)*spacing
    const nearDoor=entry&&Math.abs(u-d.t*f.len)<.5*d.breadth+1.35
    const y0=nearDoor?4.418:.531
    f.face(k.stucco,u,(y0+h-.267)/2,.019,w+.106,h-.267-y0,apron,2.327)
    for(const sign of [-1,1]){
      const x=u+sign*(w+.186)/2
      f.box(g,x,(y0+h-.27)/2,.047,.112,h-.27-y0,.105,rust)
    }
    for(let j=nearDoor?1:0;j<d.floors;j++){
      const y=step*(j+.602)+.124
      f.face(g,u,y,.047,w+.088,2.028,steel)
      windowPane(f,k,u,y,.064,w-.085,1.866,(j+i*5)%7>2)
      f.face(finish,u,y+.437,.078,w,.067,steel)
      f.face(finish,u,y,.085,.057,1.908,steel)
      if(!j){
        for(let a=-4;a<=4;a++)f.face(little,u+a*w*.103,y,.156,.024,1.879,steel)
        f.box(finish,u,y-.221,.143,w+.021,.046,.05,steel)
      }
      if(!j||nearDoor&&j===1)continue
      const side=wingEnd&&i?1:-1,x=u+side*(w*.5+.287)
      aircon(f,k,x,y-.786,.303,.884)
      f.line(little,[x+.336*side,y-.786,.312],[x+.397*side,y-.164,.083],.024,'#dad7cf',5)
    }
    if(!nearDoor&&i%4===0){
      const x=u+spacing*.45
      f.box(finish,x,h*.49,.068,.091,h-.389,.117,'#9c7b68')
      for(let j=0;j<d.floors;j++)f.face(little,x,1.54+j*step,.134,.146,.077,steel)
    }
  }
}
