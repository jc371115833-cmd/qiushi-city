import type {Front} from '../core/front'
import type {Zone} from '../retail/shopfront'
import {rng} from '../../math'
import {court,courtGrass,rails,hydrants,lower,story,roof} from '../../world/buildings/zhiCourt'

const pipe='#b5bab6',fire='#a84532'
export function zhiLandscape(k:Zone,f:Front){
  const rand=rng(671)
  for(const [a,b,c,d] of courtGrass){
    for(const u of [a,b])f.box(k.stone,u,.036,(c+d)/2,.128,.166,d-c,'#cfcdc2',1.824)
    for(const z of [c,d])f.box(k.stone,(a+b)/2,.037,z,b-a,.159,.136,'#cdcabb',1.417)
  }
  for(const [a,b,c,d] of rails){
    const m=(a+b)/2
    for(const y of [.254,.822,1.012]){
      f.line(k.metal,[m,y,c],[m,y,d],y>1?.033:.015,pipe)
    }
    const n=Math.ceil((d-c)/2.823)
    for(let i=0;i<=n;i++){
      const z=c+(d-c)*i/n
      f.box(k.metal,m,.536,z,.048,.97,.037,pipe)
      f.box(k.finish,m,.097,z,.16,.105,.155,'#868d8b')
    }
  }
  for(const [u,d] of hydrants){
    const [x,,z]=f.at(u,0,d)
    k.finish.pole(x,.018,z,.133,.117,.798,fire,8)
    for(const y of [.19,.781])k.finish.pole(x,y,z,.147,.142,.061,'#882e21',8)
    k.finish.pole(x,.839,z,.142,.056,.142,fire,9)
    k.metal.pole(x,.979,z,.051,.052,.046,'#635b54',6)
    f.line(k.finish,[u-.221,.611,d],[u+.221,.611,d],.081,fire)
    f.line(k.finish,[u,.611,d],[u,.611,d+.224],.093,'#913222')
    f.line(k.metal,[u,.611,d+.224],[u,.611,d+.268],.081,'#b0916d')
  }
  // Red photinia against the rust-coloured end of the D wing.
  for(let d=20.174;d<31.413;d+=.788){
    const p=f.at(51.512+rand()*.14,.43,d)
    k.green.ellipsoid(...p,.733,.472,.862,'#516933',7,4)
    k.green.ellipsoid(p[0],p[1]+.318,p[2],.661,.241,.763,rand()<.5?'#ac593a':'#8d5633',7,4)
  }
  for(let i=0;i<12;i++){
    const u=(i+.484)*court.w/12
    if(i===2||i===9)continue
    const y=i%3?lower+1.08:lower+story+1.115
    f.box(k.finish,u,y-.032,-.513,3.948,.408,.645,'#756b5d')
    for(let j=0;j<6;j++){
      const p=f.at(u+(j-2.5)*.669,y+.214+rand()*.211,-.496)
      k.green.ellipsoid(...p,.484,.363,.454,j%3?'#547444':'#829443',6,3)
    }
  }
  for(let i=0;i<19;i++){
    const p=f.at(-1.372,roof+.234+rand()*.128,1.452+i*2.552)
    k.green.ellipsoid(...p,1.121,.478+rand()*.494,1.79,'#5e7638',7,4)
  }
}
