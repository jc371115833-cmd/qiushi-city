// Two short diegetic HUD signals, generated locally without an asset fetch.
export const resultRate=24000
export function resultSignal(won:boolean){
  const samples=new Float32Array(Math.round(resultRate*(won?1.32:1.09)))
  const tau=2*Math.PI
  function sweep(at:number,duration:number,from:number,to:number,volume:number,decay:number,rough=false){
    const offset=Math.round(at*resultRate)
    let phase=0
    for(let i=0,n=Math.round(duration*resultRate);i<n&&i+offset<samples.length;i++){
      const t=i/resultRate,u=i/n
      const freq=to+(from-to)*(1-u)**3
      phase+=tau*freq/resultRate
      const level=Math.min(1,t/.008,(duration-t)/.042)*Math.exp(-decay*u)
      const wave=rough?Math.tanh(2*Math.sin(phase))*(.84+.16*Math.sin(tau*27*t)):
        Math.sin(phase)+.16*Math.sin(phase*2.03)
      samples[offset+i]+=volume*level*wave
    }
  }
  if(won){
    // Fast rising scanner, then a resonant, glassy confirmation with a short reflection.
    sweep(0,.27,390,1480,.23,2.1)
    sweep(.14,1.16,1330,1190,.24,4.9)
    sweep(.14,.81,2720,2550,.075,6)
    sweep(.23,1.07,1330,1190,.088,5)
  }else{
    // Two separate alarm pulses. Keep their upper partials audible on small speakers.
    sweep(0,.32,460,256,.31,1.25,true)
    sweep(.36,.57,346,137,.36,1.7,true)
    sweep(.37,.71,175,88,.23,3.25)
  }
  return samples
}
