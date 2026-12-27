export const pad=(v:number)=>('0'+Math.floor(v)).slice(-2)
export const timeOfDay=(hour:number)=>pad(hour)+':'+pad(hour*60%60)
export function duration(ss:number,precise=false){
  const t=precise?Math.round(ss*100):Math.floor(ss)*100
  return pad(t/6000)+':'+pad(t/100%60)+(precise?'.'+pad(t%100):'')
}
export const meters=(d:number)=>d>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m'
