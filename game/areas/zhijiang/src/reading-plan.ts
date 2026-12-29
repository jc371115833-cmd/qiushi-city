import {roomPoint,roomDepth,type Building} from './campus'

type Fixture='shelf'|'table'|'rack'|'press'|'cabinet'
export function readingPlan(b:Building){
  const items:{kind:Fixture,u:number,v:number,w:number,d:number}[]=[]
  const add=(kind:Fixture,u:number,v:number,w:number,d:number)=>items.push({kind,u,v,w,d})
  const science=b.room==='science'
  if(science){
    add('rack',0,-roomDepth(b)/2+2.32,4.93,1.26)
    for(const s of [-1,1]){
      for(const v of [-6.66,-.76,5.14])for(const u of [7.8,12.5])
        add('shelf',s*u,v,1.21,4.44)
      for(const v of [-6,1,7])add('table',s*3.49,v,3.11,2.53)
    }
  }else if(b.room==='seminar'){
    add('press',0,-roomDepth(b)/2+2.17,4.45,1.6)
    for(const s of [-1,1]){
      for(const u of [4.48,9.78])for(const v of [-1.33,3.35])add('table',s*u,v,3.63,2.52)
      add('cabinet',s*8.1,-5.54,6.93,.86)
    }
  }
  return items
}

export function readingObstacles(b:Building){
  return readingPlan(b).map(({u,v,w,d})=>({
    ...roomPoint(b,u,v),...(b.room==='science'?{w:d,d:w}:{w,d})
  }))
}
