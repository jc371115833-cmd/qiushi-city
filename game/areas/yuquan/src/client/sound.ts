import {ambienceMix} from '../../../../platform/ambience'
import {paperSignal,vehicleSignal,type PaperSound} from '../../../../platform/signals'
import type {ThrusterAudio} from '../../../../engine/flight/thrusterAudio'
import {poolShow,works as poolSculptures} from '../world/buildings/libraryPools'
import {jade} from '../world/scenery/jadePond'
import {abovePad} from '../world/grades'
import {indoors} from '../world/shelter'
import breeze from '../audio/garden.mp3'
import ride from '../audio/summer.mp3'
import rush from '../audio/rush.mp3'
import type {Game} from '../game'
import type {Sfx} from '../state'
import {clamp,sin,cos,heading,lerp,dist,min,max} from '../math'
type Loop={el:HTMLAudioElement,level:number}
function track(url:string):Loop{
  const el=new Audio(url)
  el.loop=true;el.volume=0;el.preload='none'
  return {el,level:0}
}
// The three recorded loops are packaged locally. Every small sound follows the physics
// clock through an envelope; engine pitch never changes the speed of a music loop.
export class AudioBus{
  private ctx?:AudioContext
  private master?:GainNode
  private buffer?:AudioBuffer
  private engine?:OscillatorNode
  private accent?:OscillatorNode
  private motor?:GainNode
  private jets?:ThrusterAudio
  private makeJets?:(ctx:AudioContext,master:GainNode)=>ThrusterAudio
  setFlightAudio(factory?:(ctx:AudioContext,master:GainNode)=>ThrusterAudio){
    this.jets?.stop()
    this.makeJets=factory
    this.jets=factory&&this.ctx&&this.master?factory(this.ctx,this.master):undefined
  }
  private road?:GainNode
  private skid?:GainNode
  private drizzle?:GainNode
  private radio=track(ride)
  private fast=track(rush)
  private wind=track(breeze)
  private unlocked=false
  private alarm?:{level:GainNode,panner:StereoPannerNode,osc:OscillatorNode,filter:BiquadFilterNode}
  private lastImpact=-1
  private reverseAt=0
  private forkLift=0
  private quiet=false
  constructor(private game:Game){}
  unlock(){
    if(!this.ctx){
      try{
        const ctx=this.ctx=new AudioContext()
        const master=this.master=ctx.createGain()
        master.gain.value=this.game.options.volume
        const limiter=ctx.createDynamicsCompressor()
        master.connect(limiter);limiter.connect(ctx.destination)
        const buffer=this.buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),a=buffer.getChannelData(0)
        for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
        this.jets=this.makeJets?.(ctx,master)
        const motor=this.motor=ctx.createGain();motor.gain.value=0;motor.connect(master)
        const filter=ctx.createBiquadFilter()
        filter.type='lowpass';filter.frequency.value=480;filter.connect(motor)
        const osc=this.engine=ctx.createOscillator()
        osc.type='sawtooth';osc.frequency.value=50;osc.connect(filter);osc.start()
        const accent=this.accent=ctx.createOscillator()
        accent.type='triangle';accent.frequency.value=66;accent.connect(filter);accent.start()
        this.drizzle=this.noiseLoop(3250,'lowpass')
        this.road=this.noiseLoop(410,'lowpass')
        this.skid=this.noiseLoop(1840,'bandpass')
        if(ctx.createStereoPanner){
          const level=ctx.createGain(),panner=ctx.createStereoPanner(),osc=ctx.createOscillator(),low=ctx.createBiquadFilter()
          level.gain.value=0;osc.type='triangle'
          osc.connect(low);low.connect(level);level.connect(panner);panner.connect(master)
          osc.start()
          this.alarm={level,panner,osc,filter:low}
        }
      }catch{}
    }
    if(this.ctx?.state==='suspended')void this.ctx.resume().catch(()=>{})
    if(this.unlocked)return
    this.unlocked=true
    for(const t of [this.wind,this.fast,this.radio])void t.el.play().catch(()=>{})
  }
  private noiseLoop(hz:number,type:BiquadFilterType){
    const c=this.ctx!,src=c.createBufferSource(),filter=c.createBiquadFilter(),level=c.createGain()
    src.buffer=this.buffer!;filter.type=type;filter.frequency.value=hz
    src.loop=true;level.gain.value=0
    src.connect(filter);filter.connect(level);level.connect(this.master!);src.start()
    return level
  }
  private tone(f:number,to:number,len:number,gain:number,type:OscillatorType='sine',after=0){
    if(!this.ctx)return
    const c=this.ctx,t=c.currentTime+after,osc=c.createOscillator(),v=c.createGain()
    osc.type=type;osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(to,t+len*.87)
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(max(.0002,gain),t+min(.011,len*.18))
    v.gain.exponentialRampToValueAtTime(.0001,t+len)
    osc.connect(v);v.connect(this.master!);osc.start(t);osc.stop(t+len+.05)
    osc.onended=()=>{osc.disconnect();v.disconnect()}
  }
  private noise(hz:number,len:number,gain:number,type:BiquadFilterType='lowpass'){
    if(!this.ctx)return
    const c=this.ctx,t=c.currentTime,source=c.createBufferSource(),filter=c.createBiquadFilter(),v=c.createGain()
    source.buffer=this.buffer!;filter.type=type;filter.frequency.value=hz
    source.connect(filter);filter.connect(v);v.connect(this.master!)
    v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(gain,t+.009);v.gain.exponentialRampToValueAtTime(.0001,t+len)
    source.start(t,Math.random()*.56);source.stop(t+len+.05)
    source.onended=()=>{source.disconnect();filter.disconnect();v.disconnect()}
  }
  paper(cue:PaperSound){
    if(this.master&&this.game.options.volume&&!this.quiet)paperSignal(cue,1,this.master)
  }
  play(name:Sfx,vol=1){
    if(!this.ctx||!this.game.options.volume||this.quiet)return
    const tone=(a:number,b:number,t:number,v:number,w:OscillatorType='sine',delay=0)=>this.tone(a,b,t,v*vol,w,delay)
    const noise=(hz:number,t:number,v:number,w:BiquadFilterType='lowpass')=>this.noise(hz,t,v*vol,w)
    switch(name){
      case 'clap':noise(1760,.079,.61,'bandpass');noise(5900,.062,.172,'highpass');tone(242,108,.053,.162);break
      case 'tap':tone(790,440,.097,.097);noise(2080,.032,.078);break
      case 'start':tone(240,1080,.28,.16,'triangle');tone(1060,1540,.16,.054,'sine',.082);break
      case 'collect': case 'ring':tone(730,960,.26,.15);tone(1470,1580,.36,.094,'sine',.088);break
      case 'success':tone(530,960,.24,.193,'triangle');tone(1030,1490,.35,.149,'sine',.135);tone(1390,1890,.7,.121,'sine',.24);noise(6250,.4,.066,'bandpass');break
      case 'fail':tone(353,137,.56,.18,'triangle');tone(246,86,.69,.17,'sine',.15);break
      case 'pop':case 'land':case 'crash':case 'kick':case 'step':{
        if(name==='pop'&&this.ctx.currentTime-this.lastImpact<.033)return
        this.lastImpact=this.ctx.currentTime
        const big=name==='crash'
        tone(119+Math.random()*43,big?28:48,big?.31:.176,name==='step'?.16:.34)
        noise(big?3490:1040,big?.38:.19,big?.47:.3)
        if(name==='kick')noise(2950,.069,.29,'bandpass')
        break
      }
      case 'impact':if(this.game.suit)this.jets?.impact(this.game.suit,vol);break
      case 'boost':case 'whoosh':case 'shoot':noise(2097,.43,.27,'bandpass');tone(123,444,.35,.089,'triangle');break
      case 'cat':tone(624,1033,.165,.068,'triangle');tone(994,489,.4,.078,'triangle',.112);break
      case 'horn':case 'bell':vehicleSignal(name==='bell',vol,this.master);break
      case 'alarm':tone(627,990,.44,.099,'triangle');tone(998,485,.416,.102,'triangle',.38);break
      case 'firework':noise(1190,.76,.89);tone(98,23,.65,.47);noise(5290,.92,.27,'highpass');break
      case 'bounce':tone(216,113,.133,.34);tone(335,136,.089,.205,'triangle');noise(1336,.11,.34);break
      case 'rim':tone(528,489,.269,.21,'triangle');tone(284,278,.193,.18);noise(2211,.139,.54,'bandpass');break
      case 'swoosh':noise(1206,.22,.26,'highpass');break
      case 'splash':{
        const f=387+Math.random()*169
        noise(3807,.284,.376,'bandpass');noise(973,.196,.393)
        tone(f,f*2.039,.081,.072,'sine',.019);tone(f*.817,f*1.427,.166,.038,'sine',.071)
        break
      }
      case 'swish':noise(4458,.298,.52,'bandpass');noise(1412,.219,.3);break
      case 'whistle':tone(1396,1764,.29,.132);tone(1544,1780,.44,.09,'sine',.085);break
      case 'photo':case 'shutter':noise(3010,.087,.49);tone(990,251,.073,.126);tone(507,73,.138,.15,'triangle',.066);break
    }
  }
  silence(quiet:boolean){
    this.quiet=quiet
    if(quiet)this.jets?.stop()
    for(const t of [this.radio,this.fast,this.wind]){
      if(quiet)t.el.pause()
      else if(this.unlocked)void t.el.play().catch(()=>{})
    }
    if(quiet)this.ctx?.suspend().catch(()=>{})
    else this.ctx?.resume().catch(()=>{})
  }
  update(dt:number,paused:boolean,yaw=this.game.p.yaw,weather=this.game.options.weather){
    if(!this.ctx||this.quiet)return
    const g=this.game,c=this.ctx,time=c.currentTime,p=g.p
    const target=(param:AudioParam,v:number)=>param.setTargetAtTime(v,time,.081)
    target(this.master!.gain,g.options.volume)
    const sheltered=indoors(p)
    const court=poolShow(g.overrideHour??g.hour,p)&&!sheltered?
      clamp((31-Math.hypot(Math.min(dist(p,poolSculptures[0]),dist(p,poolSculptures[1])),abovePad(p)-1))/24)*(.077+.012*sin(time*1.754)):0
    const mist=g.spray>0&&!sheltered?
      clamp((21-Math.hypot(dist(p,jade),abovePad(p)-1))/17)*(.093+.007*sin(time*3.61)):0
    const {rain,wind}=ambienceMix(weather,sheltered,paused)
    target(this.drizzle!.gain,g.concert?0:Math.hypot(rain,paused?0:mist,paused?0:court))
    const rover=g.rc.run&&!g.rc.run.paused&&!g.rc.run.end?g.rc.run.car:null
    const chase=!!rover&&!!g.rc.run?.track||g.heat>0||g.active?.job.id==='race'||!!g.active?.descent
    const value=g.options.volume*(paused?.34:1)
    for(const t of [this.radio,this.fast,this.wind]){
      const level=g.concert?0:t===this.wind?wind:!g.options.music?0:t===this.radio?chase?0:.32:chase?.28:0
      t.level=lerp(t.level,level,1-Math.exp(-dt*3.83));t.el.volume=clamp(value*t.level)
    }
    const flight=g.aerial,spin=flight?clamp(flight.launchProgress*6):0
    const car=p.ride?.kind,speed=flight?flight.speed:rover?Math.abs(rover.speed):g.currentSpeed,k=clamp(speed/33)
    const low=car==='van'||car==='coupe',idle=car==='board'||car==='bike'
    const height=car==='fork'?g.active?.cargo?.lift??g.fork.lift:0
    const pump=car==='fork'?clamp((height-this.forkLift)/Math.max(dt,.005),-1,1):0
    this.forkLift=height
    if(car==='fork'&&!paused&&p.speed<-.439&&time>this.reverseAt){
      this.reverseAt=time+.749
      this.tone(913,914,.239,.037)
    }
    const suit=g.suit
    if(paused||!g.options.volume||!suit)this.jets?.stop()
    else this.jets?.update(suit,p)
    const hz=flight?82+spin*(115+28*k+7*sin(time*19)):rover?135+speed*21:car==='fork'?131+speed*17+pump*53:low?40+52*((speed%9)/9)+k*45:86+speed*8
    target(this.engine!.frequency,hz);target(this.accent!.frequency,hz*(low?.54:2.004))
    target(this.motor!.gain,paused||suit?.active?0:flight?spin*(flight.chase?.012:.006):rover?Math.min(.048,speed*.0054):!car||idle?0:car==='fork'?.004+k*.147+Math.abs(pump)*.047:low?.078+k*.128:.011+k*.044)
    target(this.road!.gain,paused||suit?.active?0:flight?spin*(.051+k*.068):p.gliding?.129:rover?k*.194:car?k*.115:0)
    target(this.skid!.gain,!paused&&(rover?rover.drift:p.sliding)?.146:0)
    if(this.alarm){
      const {level,panner,osc,filter}=this.alarm
      let d=68,nearest
      if(!paused&&g.heat>0)for(const v of g.crowd.police){
        const gap=dist(p,v)
        if(gap<d){nearest=v;d=gap}
      }
      if(nearest){
        const a=heading(p,nearest)
        const closing=sin(a)*p.vx-cos(a)*p.vz-nearest.v*cos(a-nearest.yaw)
        const phase=(g.clock+(nearest.id*.23))%1.51
        const siren=phase<.382?543+phase*1240:1017-clamp((phase-.382)/.732)*566
        const envelope=clamp(phase*11)*clamp((1.146-phase)*3.82)
        target(osc.frequency,siren*clamp(1+closing/334,.866,1.156))
        target(filter.frequency,nearest.visible?2380:sheltered?470:824)
        target(panner.pan,sin(a-yaw)*.91)
        target(level.gain,envelope*(nearest.visible?.097:.047)*Math.pow(1-d/68,1.76))
      }else target(level.gain,0)
    }
  }
}
