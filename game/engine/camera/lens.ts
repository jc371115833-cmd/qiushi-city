// Equivalent focal lengths for the sensor diagonal of a 35 mm camera.
// Use the current frame aspect, including when the phone is rotated.
const sensor=(aspect:number)=>Math.hypot(36,24)/2/Math.hypot(1,aspect)
export const lensMm=(fov:number,aspect:number)=>sensor(aspect)/Math.tan(fov*Math.PI/360)
export const lensAngle=(mm:number,aspect:number)=>Math.atan(sensor(aspect)/mm)*360/Math.PI
export function changeLens(fov:number,aspect:number,dir:number,unlocked:boolean){
  const current=lensMm(fov,aspect),limit=lensMm(20,aspect)
  if(unlocked&&(fov<19.999||dir<0&&fov<=20)){
    const stops=[limit,70,93,135,170,200].filter(n=>n>=limit).sort((a,b)=>a-b)
    const next=dir<0?stops.find(n=>n>current+.1)??stops.at(-1)!:
      stops.reverse().find(n=>n<current-.1)??limit
    return next===limit?20:lensAngle(next,aspect)
  }
  return Math.min(96,Math.max(20,fov+dir*7))
}

// A long lens magnifies angular motion. Keep the same drag response across camera rigs.
export const photoTurnRate=(fov:number,sensitivity:number)=>
  .0043*sensitivity*.79*Math.min(1,Math.max(.092,fov/54))
