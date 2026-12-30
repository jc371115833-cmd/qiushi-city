import {Color} from 'three'
import {type Loop,type Sculpt,type Path,clamp,sin,cos,PI,abs,max,curve,tone,blend} from './peopleMesh'

const bell=(x:number)=>Math.exp(-x*x)
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t

// Extra detail is confined to the local student's head. Blend the nose into
// the cheek surface instead of intersecting a second mesh at the bridge.
export function portraitSkin(s:Sculpt,head:number,skin:number,base:Loop[],female:boolean){
  const rows:Loop[]=[]
  for(let i=0;i<base.length-1;i++){
    const a=base[i],b=base[i+1],before=base[Math.max(i-1,0)],after=base[Math.min(i+2,base.length-1)]
    const count=i===4||i===3?9:i===5?6:3
    for(let k=0;k<count;k++){
      const t=k/count
      const radius=(j:1|2|3)=>{
        const u=before[j]??0,v=a[j]??0,w=b[j]??0,q=after[j]??0
        return .5*(2*v+(w-u)*t+(2*u-5*v+4*w-q)*t*t+(-u+3*v-3*w+q)*t*t*t)
      }
      rows.push([lerp(a[0],b[0],t),radius(1),radius(2),radius(3)])
    }
  }
  rows.push(base.at(-1)!)
  const complexion=new Color(skin),flush=new Color(),rose=new Color(0xb64e44),lips=new Color(0x993d38)
  const softness=female?.925:1
  s.loft(head,skin,rows,84,1,(p,a,j)=>{
    // Concentrate triangles near the midline, where curvature changes fastest.
    const t=a-.52*sin(a),front=cos(t),row=rows[j],y=p.y*1000-1672
    p.x=row[1]*sin(t)
    p.z=(row[3]??0)+row[2]*curve(front,front>0?.78:1)
    flush.copy(complexion)
    if(front<=0)return .86
    const x=abs(p.x*1000),orbit=bell((x-32)/21)
    const highCheek=bell((x-43)/23)*bell((y+26)/23)
    const bridge=bell(x/10.4)*bell((y+15)/28)
    const tip=bell(x/9)*bell((y+31)/8.65)
    const wing=bell((x-10)/5.6)*bell((y+35)/6.5)
    const rim=bell((y+39)/3.45)*bell((x-7.8)/4)
    const philtrum=bell(x/3.25)*bell((y+49)/7.5)
    const medial=bell((x-12)/7)*bell((y+20)/19)
    const eye=orbit*bell((y-2)/9.1)
    const lipsLine=y+67.6-.006*x*x
    const mouth=bell(x/16)*bell(lipsLine/6)
    p.z+=.001*((9.75*bridge+10.7*tip+6.9*wing)*softness+1.08*highCheek+
      .62*orbit*bell((y+13)/11)-2.59*eye-.65*philtrum+1.14*mouth)
    if(y<-43)p.y+=.009*(1-front)*clamp((-y-43)/26)
    flush.lerp(rose,.19*highCheek+.096*tip+.03*bridge+.12*wing)
    flush.lerp(lips,.45*mouth)
    const temples=bell((x-65)/19)*bell((y-18)/19)
    return (.95+.05*front)*(1-.18*eye-.071*medial-.064*temples-.061*orbit*bell((y+6)/12)
      -.34*rim-.087*bell((y+39)/5.2)*bell(x/15)-.075*philtrum-.082*mouth-.14*bell((y+75)/6.9)*bell(x/14)
      -.10*bell((y-53)/19)-.24*clamp((-y-98)/20))
  },true,()=>flush)
  // Tiny nostril recesses and cupid's bow sit on the same deformed coordinates.
  for(const k of [-1,1]){
    s.oval(head,blend(skin,0x4e231e,.88),[k*.0083,1.6331,female?.1006:.1014],[.00315,.00113,.00122],12,5,[.23,k*.22,k*.14])
  }
  const upper:Path[]=[],lower:Path[]=[],line:Path[]=[]
  for(let i=-12;i<=12;i++){
    const f=i/12,edge=1-f*f,w=abs(f),x=.0213*f
    const y=1.604+.003*f*f-.0006*bell((w-.46)/.31)
    const z=.09133-.00512*f*f
    const peak=.00132*bell((w-.28)/.21)
    upper.push([x,y+edge*(.00174+peak),z,.00012+edge*(.0021+peak*.57),.0001+edge*.00148])
    lower.push([x,y-.00296*edge,z-.00032,.00009+edge*.00356,.0002+edge*.00188])
    line.push([x,y-.00021*edge,z+.00161*edge,.00018+edge*.00043])
  }
  const lip=blend(skin,0x9e3640,female?.63:.5)
  s.strand(head,tone(lip,.83),upper,7,[0,1,0])
  s.strand(head,tone(lip,1.06),lower,7,[0,1,0])
  s.strand(head,tone(lip,.39),line,5,[0,1,0])
}

// The sclera, iris, pupils and highlights share a curved surface bounded by
// the two lids. The same joint then closes the entire eye during a blink.
export function portraitFeatures(s:Sculpt,head:number,eyes:number,skin:number,hair:number,female:boolean){
  const pearl=blend(0xf7f3ef,skin,.16),iris=new Color(0x70432a),dark=new Color(0x1a1517)
  const color=new Color(),brow=blend(hair,0x201817,.38),ear=blend(skin,0xb94e45,.28)
  const front=(x:number)=>max(.02,1-(x/.079)**2)**.39
  const shape=(f:number)=>{
    const x=.032+.0163*f,edge=max(0,1-f*f)**.82
    const y=1.6717+.0012*f+.00045*edge
    const z=.002+.095*front(x)+.00165*edge
    const up=edge*(female?.0056:.00495)*(1-.16*f)
    const down=edge*(female?.0048:.00445)*(1+.21*f)
    return {x,y,z,edge,up,down}
  }
  const rings:Loop[]=Array.from({length:57},(_,i)=>[i,1,1])
  const section=rings.map((_,i)=>shape(i/28-1))
  for(const k of [-1,1]){
    s.oval(head,ear,[k*.078,1.647,-.003],[.013,.03,.017],19,12,[0,k*.26,-k*.19])
    s.oval(head,tone(ear,.67),[k*.0885,1.648,.001],[.0031,.017,.01],15,9)
    s.oval(head,skin,[k*.087,1.642,.01],[.0037,.008,.0041],12,7)
    const helix:Path[]=[]
    for(let i=0;i<=18;i++){
      const a=-2.1+i*.216
      helix.push([k*(.088+.003*cos(a)-.003*sin(a)),1.65+.021*cos(a),-.003+.01*sin(a),.0016+.00135*sin(PI*i/18)])
    }
    s.strand(head,ear,helix,7)
    s.loft(eyes,pearl,rings,44,1,(p,a,j)=>{
      const {x,y,z,up,down,edge}=section[j]
      const v=-k*sin(a),dx=(x-.03165)*1000
      const h=(v>=0?up:down)*v,dy=1000*(y+h-1.67285)
      const r=Math.hypot(dx,dy)
      p.set(k*x,y+h,z+edge*(.00215*cos(a)-.00093))
      color.copy(pearl).multiplyScalar(.76+.23*edge-.18*max(0,v))
      if(r<6.38){
        const fibre=.096*cos(32*Math.atan2(dy,dx)+r*.46)
        const shade=clamp((6.38-r)*2.2)
        color.lerp(iris,shade).multiplyScalar(1-shade*clamp(.15+.093*dy+fibre,-.26,.76))
        color.lerp(dark,clamp((3.12-r)*2.15)+.91*bell((r-5.69)/.52))
        const sparkle=bell((k*dx+1.75)/.93)*bell((dy-1.45)/.9)
        const glint=bell((k*dx-2.22)/.69)*bell((dy+1.46)/.57)
        color.addScalar(sparkle*1.95+glint*.46)
      }
    },true,()=>color)
    const upper:Path[]=[],lower:Path[]=[],crease:Path[]=[],arch:Path[]=[]
    for(let j=0;j<=24;j++){
      const t=j/24,f=2*t-1
      const {x,y,z,edge,up,down}=shape(f)
      const width=.00024+edge*(female?.00085:.00068)*(.71+.61*t)
      upper.push([k*x,y+up,z-.00052*edge,width,.00047+width])
      lower.push([k*x,y-down,z-.00019*edge,.00012+.00061*edge,.00047+.00043*edge])
      crease.push([k*x,y+up+.0036+.00025*f,.003+.0958*front(x),.00004+.00036*edge])
      const bx=.0135+.0458*t
      const by=1.692+.0039*sin(t*PI)-.0038*t**5+(female?.0018:0)
      const thick=(female?.00225:.00285)*clamp((1-t)*5)*clamp(.15+t*7)*(.96-.24*t)
      arch.push([k*bx,by,.0029+.0996*front(bx),.00015+thick,.00024+thick*.54,.78+.46*t])
    }
    s.strand(eyes,0x38211c,upper,7,[0,1,0])
    s.strand(eyes,blend(skin,0x732f29,.58),lower,6,[0,1,0])
    s.strand(head,tone(skin,.62),crease,5)
    s.strand(head,brow,arch,7,[0,1,0])
  }
}

export function portraitGlasses(s:Sculpt,head:number){
  const rim=0x272527
  for(const k of [-1,1]){
    const path:Path[]=[]
    for(let i=0;i<=44;i++){
      const a=2*PI*i/44,u=curve(cos(a),.55),v=curve(sin(a),.6)
      path.push([k*(.0336+.0252*u*(1+.047*v)),1.6708+.0166*v+.00091*u,
        .1087-.00536*u-.00138*u*u,.00142+.00045*v,.0017])
    }
    s.strand(head,rim,path,7,[0,0,1])
    s.strand(head,rim,[[.058*k,1.681,.101,.0024],[.073*k,1.681,.094,.0023],
      [.082*k,1.678,.048,.0017],[.086*k,1.675,-.004,.0019],[.086*k,1.664,-.026,.0016]],7)
    s.oval(head,0xb8a27e,[k*.0584,1.681,.103],[.00105,.00079,.00086],8,5)
  }
  s.strand(head,rim,[[-.009,1.676,.112,.0016],[0,1.678,.114,.00146],[.009,1.676,.112,.0016]],7)
}

// A continuous swept cap with tapered, individually shaded locks.
// Use the same head joint as the original outfit and leave room for glasses.
export function portraitHair(s:Sculpt,head:number,hair:number,cut:number){
  const side=cut===1,tied=cut===2||cut===3||cut===5
  const surface=(a:number,t:number)=>{
    const u=cos(a),b=sin(a),temple=bell((abs(b)-.975)/.131)
    const part=bell((a-.32)/.31)
    const front=clamp((u+.06)*1.37)
    const fringe=cut===4?.064+.006*sin(17*a):tied?.102:side?.085:.092
    const start=1.604+.044*temple+.026*clamp(u+1)+
      front*(fringe+.009*part+.0025*sin(9*a+.4)+.0013*cos(a*29))
    const top=side?1.807:1.802
    const sweep=side?-.188:-.113
    const alpha=a+sweep*sin(t*PI)*front+.063*b*sin(t*PI)
    const rise=sin(t*PI/2),z=cos(alpha),x=sin(alpha)
    const height=lerp(start,top,rise)
    const y=(height-1.687)/.12
    const r=Math.sqrt(max(.0001,1-y*y))
    const factor=(.935+.065*sin(PI*t)+.0041*sin(33*a+.43))*(1-.025*front)
    return [(.095+.002*front)*x*r*factor-.009*rise,
      height+.0013*sin(13*a)*sin(PI*t),
      -.007+.121*z*r*factor+(front*.0075+.006*temple)*(1-t)] as const
  }
  const n=20,rows:Loop[]=Array.from({length:n+1},(_,i)=>[i/n,1,1])
  s.loft(head,hair,rows,100,1,(p,a,j)=>{
    const t=j/n
    const [x,y,z]=surface(a,t)
    p.set(x,y,z)
    return (.86+.33*t+.068*sin(15*a)+.083*cos(29*a))*clamp(t*7+.7)
  },true)
  for(let i=0;i<61;i++){
    const base=(i-30)*2*PI/61
    const variation=sin(i*71.125),front=clamp((cos(base)-.32)*1.56)
    const width=(.0066+.0017*sin(i*3.16))*(tied?.62:1)
    const lock:Path[]=[],fine:Path[]=[]
    const end=side?clamp(.022+.009*variation-.022*bell((base-.32)/.21),.004,.031):tied?.003:.005+.003*variation
    for(let k=0;k<=12;k++){
      const t=.94-k*.94/12
      const a=base+.32*sin(t*PI)+.052*variation*(1-t)
      const [x,y,z]=surface(a,t)
      const u=cos(a),v=sin(a)
      const edge=sin((k+.3)/12.4*PI)
      const f=1+.042*edge+.012*variation
      const lift=end*front*clamp(1-t*6)
      const w=width*edge**.62
      const tip=lift*(side?.61:.79)*front
      lock.push([x*f-v*lift*.14-tip,y-lift+.004*edge,z*f+front*lift*.098,w,w*.52,.94+.24*edge])
      fine.push([x*f+v*w*.43-tip,y-lift+.0046*edge,z*f+u*w*.53+front*lift*.108,.00054*edge])
    }
    s.strand(head,tone(hair,1.17+.36*variation),lock,6,[cos(base),0,-sin(base)])
    s.strand(head,tone(hair,2.41+.54*variation),fine,3)
  }
  for(const k of [-1,1]){
    s.strand(head,hair,[[.065*k,1.748,.036,.003],[.076*k,1.718,.034,.012],
      [.081*k,1.699,.035,.011,.008],[.081*k,1.682,.029,.008,.006],
      [.08*k,1.674,.023,.005],[.079*k,1.661,.021,.0006]],9,[0,0,1])
    if(tied)for(let i=0;i<4;i++){
      const d=i*.002
      const fall:Path[]=[]
      for(let j=0;j<=20;j++){
        const t=j/20
        fall.push([k*(.056+.022*(1-(1-t)**6)+.0034*sin(t*PI*2.2+i*.45)),1.76-(.177-d*3)*t,
          .065+.012*sin(2*PI*t+.6)-.014*t+d,.0003+.005*sin((.09+t*.91)*PI)**.81*(1-.45*t)])
      }
      s.strand(head,tone(hair,1.22+i*.15),fall,7)
    }
  }
  if(cut===5){
    for(let i=-13;i<=13;i++){
      const u=i/13,a=2.06*u,tip=1.568+.012*cos(3*a)+.006*sin(8*a)
      const x=.088*sin(a),z=-.117*cos(a)
      s.strand(head,tone(hair,1.13+.18*cos(i*2.1)),[
        [x*.77,1.751,z*.68,.012],[x*.98,1.70,z*.95,.018,.02],
        [x*1.04,1.64,z-.01,.019,.024],[x,tip+.018,z-.006,.015,.014],
        [x*.94,tip,z+.006,.003],
      ],7)
    }
  }else if(cut===3){
    // A fan behind the neck, with tapered ends following the shoulders.
    for(let i=-9;i<=9;i++){
      const u=i/9,x=.069*u,out=.097*u,v=cos(i*4.32)
      const bottom=1.499+.026*v+.02*u*u,z=-.123+.085*u*u
      s.strand(head,tone(hair,1.04+.13*v),[
        [x*.7,1.765,-.048,.011],[x,1.715,z*.79,.023,.022],
        [out*.86,1.653,z,.022,.026],[out*.97,1.582,z-.014,.019,.022],
        [out,1.544,z-.023,.017,.018],[out*.98,bottom,z-.034,.003],
      ],7)
    }
  }else if(tied){
    s.oval(head,hair,[0,1.728,-.111],[.044,.034,.054],18,9,[.35,0,0])
    s.oval(head,0x985347,[0,1.712,-.142],[.033,.014,.025],16,7,[.53,0,0])
    for(let i=-6;i<=6;i++){
      const x=i*.0045,w=1-abs(i)*.064
      s.strand(head,tone(hair,1+.34*cos(i*2.4)),[[x*.76,1.719,-.138,.008],[x,1.705,-.154,.013],
        [x*1.46+.007,1.654,-.171,.018,.026],[x*1.42+.014,1.565,-.183,.017,.029],
        [x*1.51+.008,1.503,-.191,.013,.018],[x*.96-.014,1.475-.04*w,-.205,.002]],7)
    }
  }
}
