import assert from 'node:assert/strict'
import test from 'node:test'
import {clips} from '../engine/flight/suitClips'
import {jetMix,ThrusterAudio} from '../engine/flight/thrusterAudio'
import {resultRate,resultSignal} from '../engine/flight/resultSound'
import {FlightCall} from '../engine/flight/flightCall'

test('音效分段留有解码余量，两个蓄力片段与武器时长一致',()=>{
  let end=0
  for(const [offset,length] of Object.values(clips)){
    assert.ok(offset-end>.07&&length>0)
    end=offset+length
  }
  assert.equal(clips.coil[1],.85)
  assert.equal(clips.core[1],1.25)
  assert.ok(clips.rupture[1]>clips.strike[1])
})

const hover={airborne:true,phase:'fly',progress:1,height:12,boost:0} as const
const rest={vx:0,vy:0,vz:0}

test('悬停维持引擎，前飞和助推增加推力与气流，转向不改变音量',()=>{
  const idle=jetMix(hover,rest)!
  const cruise=jetMix(hover,{...rest,vz:-25})!
  const boost=jetMix({...hover,boost:1},{...rest,vz:-300/3.6})!
  assert.ok(idle&&idle.wind===0)
  assert.ok(idle.thrust<cruise.thrust&&cruise.thrust<boost.thrust)
  assert.ok(idle.wind<cruise.wind&&cruise.wind<boost.wind)
  assert.deepEqual(jetMix(hover,{...rest,vx:25}),cruise)
  assert.equal(boost.thrust,1)
  assert.equal(boost.wind,1)
  assert.ok(jetMix(hover,{...rest,vz:-38})!.wind<1,'高速风声不能在旧极速提前饱和')
})

test('起飞和垂直升降改变推力，降落临地减速，触地及卸甲停止引擎',()=>{
  const launch=jetMix({...hover,phase:'takeoff',progress:0},rest)!
  const climb=jetMix(hover,{...rest,vy:9})!
  const land={...hover,phase:'land'} as const
  const descending={...rest,vy:-6}
  const high=jetMix(land,descending)!
  const low=jetMix({...land,height:1},descending)!
  assert.ok(launch.thrust>climb.thrust&&climb.thrust>high.thrust&&high.thrust>0)
  assert.ok(low.thrust>high.thrust)
  for(const phase of ['land','release','off','equip','ready'] as const){
    assert.equal(jetMix({...hover,phase,airborne:false},rest),null)
  }
})

test('空中卸甲、自由下坠和穿甲期间，即使近地高速下降也不触发引擎',()=>{
  for(const phase of ['shed','fall','refit'] as const)
    assert.equal(jetMix({...hover,phase,height:.1,boost:1},{vx:12,vy:-21,vz:-9}),null)
})

// Track actual source starts and stops without decoding the MP3 in Node.
function monitor(){
  type Sound={offset:number,stopped:boolean}
  const played:Sound[]=[]
  const param={setValueAtTime(){},setTargetAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}}
  const ctx={
    currentTime:0,
    createBuffer:(_:number,n:number,rate:number)=>({duration:n/rate,getChannelData:()=>new Float32Array(n)}),
    createDynamicsCompressor:()=>({threshold:{},knee:{},attack:{},release:{},ratio:{},connect(){}}),
    createGain:()=>({gain:param,connect(){}}),
    createBufferSource(){
      const sound={offset:0,stopped:false}
      return {
        playbackRate:param,connect:(node:GainNode)=>node,
        start(_:number,offset:number){sound.offset=offset;played.push(sound)},
        stop(){sound.stopped=true},
      }
    },
  }
  const audio=new ThrusterAudio(ctx as unknown as BaseAudioContext,{} as AudioNode)
  Object.defineProperty(audio,'buffer',{value:{}})
  const tick=(phase:Parameters<ThrusterAudio['update']>[0]['phase'],progress:number)=>{
    ctx.currentTime+=.03
    audio.update({...hover,phase,progress,shot:0,shotId:0,charge:0,power:0,
      weapon:'palm',shotWeapon:'palm',cinematic:true},rest)
  }
  return {played,tick,audio}
}

test('结算音效波形有余量，成功与失败各只响一次，暂停恢复后不重播',()=>{
  const {played,audio}=monitor()
  for(const won of [false,true]){
    const signal=resultSignal(won)
    const peak=signal.reduce((high,sample)=>Math.max(high,Math.abs(sample)),0)
    assert.equal(signal.length/resultRate,won?1.32:1.09)
    assert.ok(peak>.15&&peak<.95)
    const call=Object.assign(Object.create(FlightCall.prototype),{
      kind:'relay',done:won?5:2,total:5,elapsed:won?92:120,settled:.05,
    })
    const tick=()=>audio.update({...hover,phase:'ready',airborne:false,shot:0,shotId:0,charge:0,power:0,
      weapon:'palm',shotWeapon:'palm',cinematic:false,call},rest)
    tick();tick();audio.stop();tick()
    assert.equal(played.length,won?2:1)
  }
})

test('空中卸甲关停原点火和喷口，反向穿甲只扣当前锁，重新起飞只点火一次',()=>{
  const {played,tick,audio}=monitor()
  tick('takeoff',0)
  tick('shed',0)
  assert.ok(played[0].stopped&&played[1].stopped)
  tick('shed',.25)
  tick('refit',.75)
  assert.ok(played[2].stopped)
  tick('refit',.97)
  tick('takeoff',0)
  tick('takeoff',.12)
  tick('fly',1)
  assert.deepEqual(played.map(s=>s.offset),
    ['lift','turbine','retract','seal','lift','turbine'].map(k=>clips[k as keyof typeof clips][0]))
  audio.stop()
  assert.ok(played.every(s=>s.stopped))
})

test('完全卸甲进入下坠后无引擎残音，低帧率重穿不补播跳过的锁扣',()=>{
  const {played,tick}=monitor()
  tick('fly',1)
  tick('shed',0)
  tick('fall',0)
  assert.ok(played.every(s=>s.stopped))
  tick('refit',.04)
  tick('refit',.8)
  tick('takeoff',.01)
  assert.deepEqual(played.map(s=>s.offset),[clips.turbine[0],clips.retract[0],clips.dock[0],
    clips.seal[0],clips.lift[0],clips.turbine[0]])
})
