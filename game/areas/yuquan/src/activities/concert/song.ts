import {encoreLength} from './encore'
import {recording} from '../../audio/recordings'
import {clamp,max,min} from '../../math'

// Current playback time drives the judgement clock as well as the band.
// The fallback is a silent metronome, used only if the browser cannot play.
export class ConcertAudio{
  private player?:HTMLAudioElement
  private began=0
  private offset=0
  private anchor=0
  private generation=0
  silent=false
  muted=false
  prepare(){
    if(this.player||!recording('theatre'))return
    const el=this.player=new Audio(recording('theatre'))
    el.preload='auto'
    el.load()
  }
  mix(volume:number){
    if(!this.player)return
    this.player.muted=this.muted||!volume
    this.player.volume=clamp(volume*.916)
  }
  play(t:number,volume:number){
    this.prepare()
    const player=this.player,n=++this.generation
    this.mix(volume)
    this.silent=!player||!!player.error
    this.began=performance.now()
    this.anchor=this.offset=t
    if(player&&!this.silent){
      try{
        player.currentTime=t
        player.play().catch(()=>{
          if(n===this.generation)this.fallback()
        })
      }catch{this.fallback()}
    }
  }
  private fallback(){
    this.player?.pause()
    this.silent=true
    this.offset=this.anchor
    this.began=performance.now()
  }
  get time(){
    const player=this.player
    if(this.silent)return this.offset+(performance.now()-this.began)*.001
    if(!player)return 0
    if(player.ended)return encoreLength
    if(player.currentTime>this.anchor+.0001){this.anchor=player.currentTime;this.began=performance.now()}
    else if(player.error||performance.now()-this.began>2900)this.fallback()
    return min(encoreLength,max(this.offset,this.anchor))
  }
  stop(){
    this.generation++
    this.player?.pause()
  }
}
