/** One campus day takes 28 min 48 s. Activity lighting is a display override. */
export function advanceHour(hour:number,seconds:number){
  return (hour+seconds/72)%24
}
