import {jade,pond,spouts,landing,jetFlight} from '../../world/scenery/jadePond'
import {padY} from '../../world/grades'
import {TAU} from '../../math'

// Footprints in the jade fountain run inside the existing shared water pass,
// including its planar mirror.
export const jadeUniforms=`
  uniform vec2 jadeJets;
  uniform vec4 footprints[5];
  uniform float jadeRain;
  float ripple(float d,float age,float speed){
    float k=d-speed*age;
    return sin(k*36.)*(1.-smoothstep(.01,.248,abs(k)));
  }
`
export const jadeRipple=`
  vec2 offset=uvWater-vec2(${jade.x},${jade.z});
  bool inJade=dot(offset,offset)<${(pond.inner+.14)**2} && abs(vSurface.y-${(padY(jade.x,jade.z)+pond.line).toFixed(5)})<.021;
  float jadeFoam=0.;
  if(inJade){
    wave*=.39+jadeRain*.56;
    float r=length(offset);
    float pressure=step(jadeJets.x,${jetFlight+.058})*step(${jetFlight+.058},jadeJets.y);
    if(pressure>.5&&abs(r-${landing})<1.2){
      // Find the nearest ballistic landing without looping over all jets.
      const float sector=${TAU/spouts.n};
      float k=floor(atan(offset.y,offset.x)/sector+.5);
      vec2 v=offset-${landing}*vec2(cos(k*sector),sin(k*sector));
      float d=length(v);
      float phase=42.*d-14.58*t+2.4*k;
      wave+=v/max(.031,d)*(.111*sin(phase)+.073*sw)*(1.-smoothstep(.14,.92,d));
      jadeFoam=(1.-smoothstep(.049,.164+.04*sw,d))*(.47+.263*cos(phase));
    }
    for(int i=0;i<5;i++){
      vec4 stepAt=footprints[i];
      float age=t-stepAt.z;
      if(age>=0.&&age<1.36&&stepAt.w>.0){
        vec2 v=offset-stepAt.xy;
        float d=length(v),rise=stepAt.w*(1.-smoothstep(.157,1.36,age));
        float strength=ripple(d,age,1.736)+.516*ripple(d,age-.175,1.579);
        wave+=v/max(.021,d)*(.23*strength*rise);
        jadeFoam+=rise*max(strength,0.)*.357;
      }
    }
    if(jadeRain>.5){
      vec2 cell=floor(offset*1.89);
      vec2 key=fract(vec2(dot(cell,vec2(.21467,.36709)),dot(cell,vec2(.62927,.49317))));
      vec2 p=fract(offset*1.89)-.5+(key-.5)*.287;
      float age=fract(t*1.27+key.x+key.y);
      float d=length(p);
      wave+=p/max(.029,d)*(.091*ripple(d,age,.675)*(1.-smoothstep(.132,.504,d)));
    }
  }
`
