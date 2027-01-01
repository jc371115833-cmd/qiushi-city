import {clips} from './suitClips'
import {resultRate,resultSignal} from './resultSound'
import {flightCruiseSpeed,flightBoostSpeed,type FlightOptions,type FlightPlayer,type FlightSuit} from './flightSuit'
import {moduleAsset,reportModuleError} from '../../platform/workshop/access'

type Flight = Pick<FlightSuit,'airborne'|'phase'|'boost'|'height'|'progress'>
type Velocity = Pick<FlightPlayer,'vx'|'vy'|'vz'>
const unit=(x:number)=>Math.min(1,Math.max(0,x))

// Wind follows actual airspeed, while the nozzles respond to lift even at rest.
// A short flare near the ground brakes the descent before the valves close.
export function jetMix(s:Flight,p:Velocity){
  // Gravity still updates the pilot while the nozzles are stowed.
  if(!s.airborne||s.phase==='shed'||s.phase==='fall'||s.phase==='refit')return null
  const speed=Math.hypot(p.vx,p.vz)
  const wind=unit(Math.hypot(speed,p.vy)/flightBoostSpeed)
  const flare=p.vy<0?unit(1-s.height/3.5):0
  const thrust=s.phase==='takeoff'?1-.3*s.progress:
    unit(.44*unit(speed/flightCruiseSpeed)+.56*s.boost+.53*unit(p.vy/9)+.22*unit(-p.vy/12)+.6*flare)
  return {wind,thrust}
}

// Only the enabled module's verified URL may supply the recording.
async function loadRecording(signal?:AbortSignal){
  if(typeof OfflineAudioContext==='undefined')return
  const response=await fetch(moduleAsset('lingxiao','suit.mp3'),{signal})
  if(!response.ok)throw Error('机甲音效载入失败')
  return new OfflineAudioContext(1,1,48000).decodeAudioData(await response.arrayBuffer())
}
type Clip=keyof typeof clips
type Voice={source:AudioBufferSourceNode,gain:GainNode}
type Suit=Pick<FlightSuit,'phase'|'progress'|'airborne'|'boost'|'height'|'shotId'|'shot'|
  'power'|'charge'|'weapon'|'shotWeapon'|'cinematic'|'call'>&{missiles?:{volley:number,cooldown:number}}

// Time each actuator from the visible fit, not wall time. Scrubbing forward,
// pausing or skipping a close-up must not queue an entire burst of latches.
const locks=[
  [.094,'dock',.8,1.1],[.169,'rack',.6,1.16],[.267,'dock',.51,.88],
  [.365,'rack',.7,.92],[.496,'seal',.84,1],[.598,'rack',.67,1.19],
  [.698,'dock',.65,.96],[.772,'rack',.64,1.27],[.864,'seal',.93,.85]
] as const
const quick=[[.045,'dock',.72,1.14],[.31,'rack',.74,1.12],[.64,'seal',.8,1.11]] as const
// Latest first. An interrupted removal can resume near the helmet lock,
// and the accelerated sequence near the ground can cross multiple cues.
const aerial=[[.64,'seal',.8,1.36],[.31,'rack',.66,1.32],[0,'dock',.72,1.38]] as const

export class ThrusterAudio{
  private buffer?:AudioBuffer
  private voices=new Set<Voice>()
  private engine?:Voice
  private ignition?:Voice
  private retract?:Voice
  private ramp?:Voice
  private sustain?:Voice
  private phase:Suit['phase']='off'
  private fit=-1
  private shotId=0
  private volley=0
  private alarm=''
  private results=new Map<boolean,AudioBuffer>()
  private announced=new WeakSet<NonNullable<Suit['call']>>()
  private charging?:Suit['weapon']
  private output:DynamicsCompressorNode
  private level:GainNode
  private volume=100

  constructor(private ctx:BaseAudioContext,bus:AudioNode,private settings?:FlightOptions,signal?:AbortSignal){
    this.output=ctx.createDynamicsCompressor()
    this.output.threshold.value=-6
    this.output.knee.value=5
    this.output.ratio.value=9
    this.output.attack.value=.002
    this.output.release.value=.14
    this.level=ctx.createGain()
    this.level.gain.value=(this.volume=settings?.volume??100)/100
    this.output.connect(this.level)
    this.level.connect(bus)
    signal?.addEventListener('abort',()=>{
      this.stop()
      this.output.disconnect()
      this.level.disconnect()
      this.buffer=undefined
    },{once:true})
    void loadRecording(signal).then(buffer=>{
      if(!signal?.aborted&&buffer)this.buffer=buffer
    }).catch(error=>{
      if(!signal?.aborted)reportModuleError('lingxiao',error)
    })
  }
  private play(clip:Clip,level:number,rate=1,loop=false,delay=0,skip=0){
    if(!this.buffer)return
    const [start,length]=clips[clip]
    return this.start(this.buffer,start,length,level,rate,loop,delay,skip)
  }
  private result(job:Suit['call']){
    if(!job?.showResult||this.announced.has(job))return
    this.announced.add(job)
    let audio=this.results.get(job.finished)
    if(!audio){
      const samples=resultSignal(job.finished)
      audio=this.ctx.createBuffer(1,samples.length,resultRate)
      audio.getChannelData(0).set(samples)
      this.results.set(job.finished,audio)
    }
    this.start(audio,0,audio.duration,.78,1,false,0,0)
  }
  private start(buffer:AudioBuffer,start:number,length:number,level:number,rate:number,loop:boolean,delay:number,skip:number){
    const {ctx}=this,at=ctx.currentTime+delay
    const voice={source:ctx.createBufferSource(),gain:ctx.createGain()}
    const {source,gain}=voice
    source.buffer=buffer
    source.playbackRate.value=rate
    source.loop=loop
    source.loopStart=start
    source.loopEnd=start+length
    gain.gain.value=level
    if(loop||skip>0){
      gain.gain.setValueAtTime(0,at)
      gain.gain.linearRampToValueAtTime(level,at+.023)
    }
    source.connect(gain).connect(this.output)
    this.voices.add(voice)
    source.onended=()=>{
      this.voices.delete(voice)
      source.disconnect()
      gain.disconnect()
    }
    source.start(at,start+skip,loop?undefined:length-skip)
    return voice
  }
  private fade(voice?:Voice){
    if(!voice||!this.voices.has(voice))return
    const now=this.ctx.currentTime
    voice.gain.gain.cancelScheduledValues(now)
    voice.gain.gain.setTargetAtTime(0,now,.007)
    voice.source.stop(now+.045)
    this.voices.delete(voice)
  }
  private charge(s:Suit){
    const heavy=s.weapon==='chest'
    if(!s.charge||s.weapon!==this.charging){
      this.fade(this.ramp)
      this.fade(this.sustain)
      this.ramp=this.sustain=this.charging=undefined
    }
    if(!s.charge)return
    if(!this.charging&&s.charge<.94){
      const clip=heavy?'core':'coil'
      this.ramp=this.play(clip,heavy?.64:.55,1,false,0,Math.max(0,s.charge-.04)*clips[clip][1])
    }
    this.charging=s.weapon
    // A held trigger can outlast the rising coil. Keep a quiet live field
    // until release. On pause both sources are explicitly stopped.
    if(s.charge>=.94)this.sustain??=this.play('sustain',heavy?.49:.37,heavy?.83:1.51,true)
  }
  impact(s:Pick<Suit,'shotWeapon'>,level:number){
    const heavy=s.shotWeapon==='chest'
    this.play(heavy?'rupture':'strike',Math.min(.93,Math.sqrt(level)*.96),
      .94+Math.random()*.12,false,.061+.115*(1-unit(level)))
  }
  update(s:Suit,p:Velocity){
    if(this.settings&&this.volume!==this.settings.volume){
      this.volume=this.settings.volume
      this.level.gain.setTargetAtTime(this.volume/100,this.ctx.currentTime,.025)
    }
    if(s.phase==='off'){
      if(this.phase!=='off')this.stop()
      return
    }
    this.result(s.call)
    if(!this.buffer)return
    if(s.phase==='equip'){
      const cues=s.cinematic?locks:quick
      for(const [at,clip,gain,rate] of cues){
        if(at>this.fit&&at<=s.progress&&s.progress-at<.12)this.play(clip,gain,rate)
      }
      this.fit=s.progress
    }else if(s.phase==='refit'){
      for(const [at,clip,gain,rate] of aerial){
        if(at<=this.fit||at>s.progress)continue
        if(this.phase!=='off'||s.progress-at<.12)this.play(clip,gain,rate)
        break
      }
      this.fit=s.progress
    }else this.fit=-1
    if(this.phase!==s.phase){
      if(s.phase==='shed'||s.phase==='fall'||s.phase==='refit'){
        this.fade(this.ignition)
        this.ignition=undefined
      }
      if(this.phase==='shed'){
        this.fade(this.retract)
        this.retract=undefined
      }
      if(s.phase==='shed'&&s.progress<.95)
        this.retract=this.play('retract',.8,1.53,false,0,s.progress*clips.retract[1])
      if(s.phase==='takeoff'&&s.progress<.24)this.ignition=this.play('lift',.86)
      if(s.phase==='release'&&s.progress<.95)this.play('retract',.81,1,false,0,s.progress*.92)
      this.phase=s.phase
    }
    this.charge(s)
    const enemy=s.call?.boss
    const alert=enemy&&!s.call?.ended?enemy.stage:''
    if(alert!==this.alarm){
      if(alert==='tracking')this.play('coil',.31,.85)
      if(alert==='fixed')this.play('seal',.46,1.65)
      if(alert==='beam')this.play('blast',.62,.77)
      this.alarm=alert
    }
    if(s.missiles&&s.missiles.volley!==this.volley){
      this.volley=s.missiles.volley
      if(s.missiles.cooldown>2.45){
        this.play('rack',.40,1.48)
        this.play('lift',.46,1.63,false,.13)
        this.play('lift',.41,1.92,false,.23)
      }
    }
    if(s.shotId!==this.shotId){
      this.shotId=s.shotId
      if(s.shot>0){
        const heavy=s.shotWeapon==='chest'
        this.play(heavy?'blast':'pulse',(heavy?.96:.85)*(.68+.32*s.power),1.08-.13*s.power)
      }
    }
    const mix=jetMix(s,p)
    if(mix){
      this.engine??=this.play('turbine',.27,.85,true)
      if(!this.engine)return
      const {wind,thrust}=mix,now=this.ctx.currentTime
      const duck=s.call?.showResult&&s.call.settled<1.95?.36:(s.charge||s.shot) ? .57 : 1
      this.engine.source.playbackRate.setTargetAtTime(.84+.39*thrust+.19*wind,now,.115)
      this.engine.gain.gain.setTargetAtTime((.29+.31*thrust+.19*wind)*duck,now,.053)
    }else if(this.engine){
      this.fade(this.engine)
      this.engine=undefined
      if(s.phase==='land')this.play('brake',.88)
    }
  }
  stop(){
    this.alarm=''
    for(const voice of this.voices)this.fade(voice)
    this.ramp=this.engine=this.sustain=this.ignition=this.retract=this.charging=undefined
    this.phase='off'
    this.fit=-1
  }
}
