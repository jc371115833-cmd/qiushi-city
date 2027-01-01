// Imported by the title screen before any world geometry is needed. Version 1
// is tied to the 17-page library descent; bump it if the route or rules change.
export type HillChallenge=Readonly<{pages:number,centiseconds:number}>

export function hillTarget(pages:number,centiseconds:number):HillChallenge|undefined{
  // A 534 m course capped at 17.62 m/s cannot finish in under 30 s.
  if(!Number.isInteger(pages)||pages<8||pages>17||
    !Number.isInteger(centiseconds)||centiseconds<3000||centiseconds>6800)return
  return {pages,centiseconds}
}

export function parseHillChallenge(hash:string):HillChallenge|null{
  const match=/^#downhill=1\.([1-9]\d?)\.(\d{4})$/.exec(hash)
  return match?hillTarget(Number(match[1]),Number(match[2]))??null:null
}

// Round once, to the same precision as the stopwatch on the scorecard.
export function hillComparison(target:HillChallenge,pages:number,seconds:number,cleared:boolean){
  if(!cleared&&pages>=target.pages)return {outcome:'incomplete',margin:0} as const
  const gap=pages-target.pages
  if(gap)return {outcome:gap>0?'more':'fewer',margin:Math.abs(gap)} as const
  const diff=target.centiseconds-Math.round(seconds*100)
  return {outcome:diff===0?'tie':diff>0?'faster':'slower',margin:Math.abs(diff)/100} as const
}
