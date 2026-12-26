import * as T from 'three'
import {type Surfaces} from './surfaces'
import {Batch,Geo,type P3,flatMat,tint,textPlate} from './mesh'
import {buildings} from '../campus'
import {rng,min,max,sample,PI,sin,cos,lerp,type Point} from '../math'
import {fronts,Front} from './front'
export const DORM=28537705
// 大 U. The two return wings intentionally have unequal lengths. Their orientation
// comes from the map. The end façade follows the five-storey archival photograph.
export function largeU(s:Surfaces){
  const root=new T.Group(),detail=new T.Group()
  root.name='第一学生宿舍 · 大 U'
  const b=buildings.find(b=>b.id===DORM)!
  const rand=rng(1078),base=new Batch(),near=new Batch()
  const g=base.get(s.plain),stone=base.get(s.masonry),trim=near.get(s.plain),metal=near.get(s.metal)
  const glass=base.get(s.glass),lit=base.get(s.windowLight)
  const crown=near.get(s.bushes)
  const rose='#e7c0b9',border='#e5dfd7',concrete='#93918c',gap='#4e4a47'
  const H=b.h,step=(H-.45)/5
  const faces=fronts(b.p)
  for(const face of faces){
    const f=face,L=f.len
    const foot=L>16.25&&L<19&&f.nz<-.71
    const west=f.nz<-.71
    const bX=f.start[0],side=L>35&&Math.abs(f.nx)>.8
    const bays=foot?4:max(2,Math.round((L-1.4)/3.94))
    const pad=foot?(L-12.46)*.5:side?.89:.62,unit=(L-2*pad)/bays
    f.face(stone,L*.5,H*.5,0,L,H,rose,3.98)
    f.box(g,L*.5,.4,.08,L+.12,.78,.22,'#ded8c9')
    f.box(g,L*.5,.18,.18,L+.18,.31,.21,'#898177')
    f.box(g,L*.5,H-.44,.066,L+.42,.61,.42,'#957e72')
    f.box(stone,L*.5,H-.11,.235,L+1.14,.32,.82,'#e8d6d3',3.5)
    f.box(g,L*.5,H+.03,.12,L+.88,.084,1.04,'#756964')
    // Drainpipes and protective concrete piers.
    for(const at of [.24,L-.24]){
      f.box(g,at,H*.5,.094,.24,H-.05,.25,'#cdaaa5')
      f.line(trim,[at,.21,.29],[at,H-.26,.29],.055,concrete)
      for(let k=0;k<6;k++)f.box(trim,at,k*2.71+1,.28,.15,.061,.16,'#5b5c58')
    }
    for(let i=0;i<bays;i++){
      const x=pad+(i+.5)*unit,w=min(2.64,unit*.746),entry=foot&&i===1
      f.box(g,x,H*.5,.027,w+.16,H-.42,.15,'#d1d7d4')
      f.box(g,x-w*.5-.165,H*.53,.124,.196,H*.88,.24,'#dcb3ae')
      for(let k=0;k<5;k++){
        const lower=.39+k*step,center=lower+step*.492
        const height=k===0?2.23:1.78
        if(entry&&!k)continue
        const dark=rand()<.72
        f.face(g,x,center,.111,w+.085,height+.16,'#37393c')
        f.face(dark?glass:lit,x,center,.118,w,height,dark?sample(rand,['#70838d','#8498a7','#525c64','#646d72']):'#f7e8cc')
        f.box(g,x,center,.187,.151,height+.24,.14,'#d5d4cb')
        f.face(g,x,center+height*.241,.153,w,.079,'#393737')
        f.face(g,x,center+.15+height*.33,.128,w,.32,'#272622')
        f.box(trim,x,center-height*.51,.2,w+.23,.112,.3,'#c2b9ac')
        for(const sign of [-1,1]){
          const d=x+sign*w*.25
          f.face(trim,d,center,.132,.055,height,'#37373a')
          if(rand()<.31&&k>0)
            f.face(trim,d+sign*w*.044,center-.12,.138,.44,height*.7,sample(rand,['#877977','#a8a392','#938f83','#85969a']))
          if(!k)for(let j=0;j<=5;j++){
            f.face(trim,d+(j-2.5)*w*.076,center,.228,.024,height,'#656763')
          }
        }
        if(k>0){
          // Metal drying brackets, a thin clothesline and occasional laundry.
          for(const sign of [-1,1]){
            const u=x+sign*w*.49
            f.line(metal,[u,center+.082,.18],[u,center+.226,.839],.021,'#635d57',4)
            f.line(metal,[u,center-.383,.18],[u,center+.172,.734],.016,'#806957',4)
          }
          f.line(trim,[x-w*.49,center+.23,.826],[x+w*.49,center+.23,.826],.013,'#575650',4)
          if(!foot&&rand()<(side?.27:.15)){
            const color=sample(rand,['#a85f53','#e5dfd1','#4a6a81','#8eafb7','#3f4b57','#d8ceb8'])
            f.box(trim,x-.25,center-.003,.836,.43,.647,.044,color)
            f.box(trim,x-.25,center+.147,.836,.66,.21,.055,color)
            f.box(trim,x+.44,center-.172,.82,.36,.88,.055,'#cab998')
          }
        }
      }
    }
    // Black utility conduits running below the first set of windows.
    for(let n=0;n<3;n++){
      const yy=3.29+n*.071
      f.box(trim,L*.5,yy,.328,L+.36,.059,.053,'#433e3d')
      if(n)for(let k=0;k<2;k++)f.wire(trim,k*L*.5,(k+1)*L*.5,yy,.388,.21*rand()+.025,.019,'#383437')
    }
    if(foot){
      const x=pad+unit*1.5
      f.box(g,x,1.63,.245,3.16,3.14,.464,border)
      f.face(g,x,1.72,.49,2.69,2.67,'#343332')
      f.face(glass,x,1.6,.51,2.28,2.33,'#414a4c')
      for(const v of [-1,0,1])f.box(trim,x+v*1.17,1.7,.56,.084,2.43,.19,concrete)
      f.box(trim,x,2.58,.56,2.42,.08,.125,concrete)
      for(const u of [-.16,.16])f.line(metal,[x+u,1.14,.63],[x+u,1.7,.63],.022,border)
      f.box(g,x,3.15,.997,3.89,.172,2.31,'#bdb8b0')
      f.box(g,x,3.27,1.94,3.975,.091,.428,'#716f69')
      f.box(g,x,3.011,1.19,3.44,.13,1.86,'#848483')
      f.box(lit,x,2.92,1.29,.83,.054,.18,'#ffe9bb')
      for(let k=0;k<3;k++)f.box(g,x,.086+.106*k,1.06-k*.15,3.61,.14,1.96-.31*k,concrete)
      f.panel(detail,x,2.785,.676,1.54,.255,'第一学生宿舍',{bg:'#214874',color:'#e6ecee',width:320})
      f.panel(detail,1.5,5.02,.214,.69,.469,'1 舍',{bg:'#17467b',color:'#f9f2e8',border:'#fcf7ef',width:180})
      for(const side of [-1,1]){
        const u=side<0?.16:x+2.24,v=side<0?x-2.24:L-.16
        f.box(g,(u+v)/2,.263,.94,v-u,.494,1.38,'#917864')
        f.box(trim,(u+v)/2,.496,.94,v-u+.096,.094,1.463,'#aca18f')
        for(let a=u+.41;a<v;a+=.47){
          const p=f.at(a,.58,1)
          crown.ellipsoid(...p,.549,.35+rand()*.16,.504,rand()<.52?'#7b5140':'#655239',8,5)
        }
      }
      // One orange slatted waste basket outside each entrance.
      const u=L-3.63
      f.box(trim,u,.463,1.981,.771,.861,.531,'#35494b')
      for(let k=0;k<9;k++)f.box(trim,u-.314+k*.079,.439,2.251,.058,.558,.04,'#bd6742')
      f.box(trim,u,.911,1.981,.827,.132,.593,'#5f6960')
    }
  }
  stone.floor(b.p,H+.041,'#86817d',3.52)
  for(const f of faces){
    const L=f.len
    f.box(g,L*.5,H+.197,-.231,L+.11,.29,.183,'#ae9791')
    if(L>40)for(let i=0;i<3;i++){
      const u=L*.18+i*L*.27
      f.box(g,u,H+.43,-3.11,1.36,.81,1.61,'#a6a299')
      f.box(g,u,H+.855,-3.11,1.51,.112,1.77,'#625f5b')
    }
  }
  base.finish(root);near.finish(detail)
  root.add(detail)
  return {root,update(x:number,z:number){detail.visible=(x-378)**2+(z+221)**2<152**2}}
}
