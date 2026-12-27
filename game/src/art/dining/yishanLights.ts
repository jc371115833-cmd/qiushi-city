import {Batch,Geo,type P3} from '../core/mesh'
import {type Finish,truss} from './yishanFinish'
import {PI,sin,cos,rng} from '../../math'
import {lightFrames,lightRows} from '../../world/dining/yishan'

const black='#22242a',trunk='#53565a',cove='#fff8df'
// Both ridges of the folded acoustic ceiling sit below the single
// external roof. Thin white ties carry the spot rails across the valley.
export function folded(b:Batch,f:Finish){
  const g=b.get(f.mat),light=b.get(f.lamp)
  const line=[
    [.162,9.246],[5.815,9.246],[8.19,11.467],[8.996,11.467],[11.293,9.52],[11.583,9.52],
    [13.88,11.467],[14.686,11.467],[17.061,9.246],[24.977,9.246]
  ]
  const put=(t:Geo,i:number,x:number,w:number,h:number,dy:number,c:string)=>{
    const [z1,y1]=line[i],[z2,y2]=line[i+1]
    truss(t,[x,y1+dy,-z1],[x,y2+dy,-z2],w,h,c)
  }
  for(let i=0;i<line.length-1;i++){
    put(g,i,0,55.996,.197,0,'#d5af83')
    for(let j=-7;j<=7;j++){
      const x=j*4
      put(g,i,x,.407,.149,-.138,'#f8e8cf')
      put(light,i,x,.267,.049,-.22,cove)
      if(i===3||i===5)put(light,i,x,.118,.047,-.246,'#fff5dc')
    }
  }
  g.box(0,9.109,-11.438,55.82,.184,.103,'#c6b8a4')
  for(let j=-6;j<=6;j++){
    const x=j*4
    g.box(x,8.945,-11.438,.263,.231,11.562,'#f8eddf')
    g.box(x,8.815,-11.438,.051,.034,11.396,'#a19181')
    g.box(x,9.104,-11.438,.304,.162,.283,'#bfb29f')
    for(let k=-2;k<=2;k++){
      const z=-11.438+2.217*k
      g.pole(x,8.681,z,.052,.042,.155,'#f4e3cf',7)
      light.pole(x,8.669,z,.048,.046,.022,'#fffce3',7)
    }
  }
  for(let j=-7;j<7;j++){
    const x=j*4+2
    for(const d of [5.469,17.407]){
      g.box(x,9.13,-d,3.17,.054,.295,'#705949')
      for(const k of [-1,0,1])g.box(x,9.103,-d+.063*k,3.169,.023,.021,'#403c39')
    }
    for(const d of [1.11,3.183,19.09,21.004,22.394])for(const s of [-1,1]){
      g.pole(x+s*.821,9.068,-d,.081,.077,.086,'#b4a596',8)
      light.pole(x+s*.821,9.059,-d,.044,.051,.021,'#fffae8',7)
    }
  }
  for(const s of [-1,1]){
    // Narrow high windows continue above the lower serving counters.
    const x=27.817*s
    for(let j=0;j<=8;j++)g.box(x,7.191,-7.439-j,.069,4.489,.057,'#f3ead8')
    for(const y of [5.093,6.17,7.221,8.294,9.3])g.box(x,y,-11.431,.083,.047,8.167,'#eeeadd')
    g.box(x,9.322,-11.433,.203,.237,23.131,'#fcf9eb')
  }
  g.box(0,8.572,-23.061,48.11,1.829,.277,'#eae3d4')
  g.box(0,8.651,-22.893,47.983,.72,.036,'#aac4cb')
  for(let k=-12;k<=12;k++)g.box(k*2,8.647,-22.86,.078,.81,.096,'#eee8db')
}
function pendant(b:Batch,f:Finish,p:P3,r:number){
  const g=b.get(f.mat),lit=b.get(f.lamp),shell=b.get(f.glass)
  const [u,y,z]=p
  g.pole(u,y,z,.005,.005,4.176-y,'#979ca6',4)
  g.pole(u,y-r*.136,z,.045,.03,r*.862,'#d9d6cc',7)
  lit.ellipsoid(u,y,z,.062,.089,.062,'#f1f5ff',7,4)
  // Blue fluted bell shades. Slightly offset meridians suggest the
  // fine glints from individual strands around the glass.
  const pt=(a:number,t:number):P3=>[u+r*cos(a)*sin(t),y+r*(cos(t)*1.132-.447),z+r*sin(a)*sin(t)]
  for(let i=0;i<16;i++){
    const a=i*PI/8,step=PI/8
    for(let j=0;j<3;j++){
      const h=j*.517,k=h+.517
      shell.quad(pt(a,h),pt(a+step,h),pt(a+step,k),pt(a,k),i%2?'#748fec':'#3850a4')
      const color=i%3===0?'#c5ccff':i%2?'#536fbc':'#7765b3'
      g.quad(pt(a,h),pt(a+.014,h),pt(a+.014,k),pt(a,k),color)
    }
  }
}
export function blackCeiling(b:Batch,f:Finish){
  const g=b.get(f.mat),concrete=b.get(f.floor),lit=b.get(f.lamp),random=rng(6483)
  g.box(0,4.408,-11.478,55.997,.244,22.934,black)
  g.box(0,4.416,-23.879,48.459,.252,1.934,black)
  for(const d of [1.338,4.71,7.166,11.198,15.253,18.845,21.734]){
    g.box(0,4.169,-d,55.783,.199,.178,trunk)
    for(const o of [-.319,.384])g.rod([-27.8,4.121,o-d],[27.8,4.121,o-d],.043,.043,'#717277',7)
    for(let j=-7;j<7;j++)if(d<7||d>16){
      const x=j*4+1.5
      g.pole(x,3.927,-d,.103,.12,.243,trunk,7)
      lit.pole(x,3.916,-d,.088,.086,.015,'#fffbed',7)
    }
  }
  for(let j=-6;j<=6;j++){
    const x=j*4
    g.box(x,4.078,-11.514,.253,.411,22.92,black)
    for(const d of [3.126,19.676]){
      const end=d>12
      g.box(x+.874,4.107,-d,1.171,.229,1.127,'#333740')
      g.box(x+.874,3.991,-d,.789,.037,.746,'#12131a')
      for(const k of [-1,1]){
        g.box(x+.865,3.695,-d+k*.63,2.659,.053,.044,'#888184')
        g.box(x+.865+k*.983,3.701,-d,.051,.049,1.809,'#838789')
        g.box(x+.865+k*.983,3.979,-d,.022,.561,.024,trunk)
        if(end)for(const side of [-1,1]){
          const u=x+.865+k*1.217,z=-d+side*.63
          g.pole(u,3.489,z,.064,.061,.192,'#66686c',6)
          lit.pole(u,3.48,z,.054,.061,.018,'#fffbed',6)
        }
      }
    }
  }
  const [l,r]=lightRows,mid=(l+r)/2
  for(const x of lightFrames){
    g.box(x,4.047,-mid,.826,.491,r-l+.124,black)
    for(const d of [l,r]){
      concrete.box(x,2.278,-d,.471,4.604,.479,'#a4988a',0,.542)
      const z=-d+(d<mid?-.356:.356)
      g.box(x,1.676,z,.317,3.352,.253,'#e4e3ec')
      for(const s of [-1,1])lit.box(x+s*.162,1.618,z,.021,3.122,.125,'#fffdee')
      lit.box(x,1.618,z+(d<mid?-.134:.134),.254,3.122,.036,'#fff9dc')
    }
    g.box(x,3.33,-mid,.354,.226,r-l-.516,'#dddde6')
    for(const s of [-1,1])lit.box(x+s*.179,3.277,-mid,.022,.079,r-l-.556,'#fffde6')
    lit.box(x,3.217,-mid,.155,.037,r-l-.526,'#fff9e0')
  }
  for(let i=1;i<lightFrames.length;i++){
    const x=(lightFrames[i-1]+lightFrames[i])/2
    for(const dz of [-2.315,2.315]){
      for(const a of [0,1.257,2.513,3.77,5.027]){
        pendant(b,f,[x+cos(a)*.917,2.867+.827*random(),dz-mid+sin(a)*.719],.284+random()*.148)
      }
      pendant(b,f,[x,3.226,dz-mid],.383)
    }
  }
}
