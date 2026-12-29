import * as T from 'three'
import {rng,clamp} from '../../math'
import {flatMat} from './mesh'

// Diffuse colour and relief are independent. The mortar can be lighter
// than a fired brick while still sitting below its bevelled face.
function courses(style:'clay'|'stone'|'glaze'){
  const brick=style==='clay',stone=style==='stone'
  const n=brick?768:512,cols=brick?10:stone?4:16,rows=brick?32:stone?8:32
  const span=n/cols,rise=n/rows,r=rng(n*7+cols)
  const albedo=new Uint8Array(n*n*4),height=new Float32Array(n*n)
  const shade=Array.from({length:cols*rows},()=>[r()-.5,r()-.5,r()-.5])
  const base=brick?[169,98,72]:stone?[234,232,225]:[235,232,224]
  const grain=new Float32Array(n*n)
  for(let i=0;i<grain.length;i++)grain[i]=r()+r()-1
  // Repeatable, bilinearly filtered noise at pore, fleck and firing scales.
  function cloud(x:number,y:number,step:number){
    const a=Math.floor(x/step),b=Math.floor(y/step),dx=x/step-a,dy=y/step-b
    const i=a*step,j=b*step,k=(i+step)%n,m=(j+step)%n
    return (grain[j*n+i]*(1-dx)+grain[j*n+k]*dx)*(1-dy)+(grain[m*n+i]*(1-dx)+grain[m*n+k]*dx)*dy
  }
  const bed=brick?1.51:stone?.89:.56,bevel=brick?1.57:stone?1.28:.86
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,row=Math.floor(y/rise),x0=x+(row%2&&style!=='glaze'?span*.5:0)
    const [heat,tone,depth]=shade[row*cols+Math.floor(x0/span)%cols]
    const pore=grain[i],fleck=cloud(x,y,4),wash=cloud(x,y,32)
    const dx=x0%span+.5,dy=y%rise+.5
    const edge=Math.min(dx,span-dx,dy,rise-dy)+(pore*.3+fleck*.41)*(brick?1:.55)
    const top=clamp((edge-bed)/bevel),fade=clamp(edge-bed+.64)
    const rough=pore*15+fleck*14+wash*18
    const value=heat*(brick?41:19)+rough*(brick?1.05:stone?.81:.28)+tone*6
    const joint=(brick?150:stone?128:143)+pore*27+wash*12
    const pit=pore<-.76&&style!=='glaze'?-.28:0
    height[i]=(top*(2-top))*(brick?2.36:stone?1.41:1.1)+depth*.21+pit+(pore*.1+fleck*.12)*(stone?1:brick?.82:.16)
    for(let c=0;c<3;c++){
      const clay=brick?tone*[9,17,19][c]:0
      const face=(base[c]+value+clay+pit*130)*(.86+.14*top)
      albedo[i*4+c]=Math.max(0,Math.min(255,(joint-c*6)*(1-fade)+face*fade))
    }
    albedo[i*4+3]=255
  }
  function texture(data:Uint8Array){
    const map=new T.DataTexture(data,n,n)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.magFilter=T.LinearFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=true
    map.anisotropy=4
    map.needsUpdate=true
    return map
  }
  const map=texture(albedo)
  map.colorSpace=T.SRGBColorSpace
  const material=flatMat({name:'玉泉 · '+style,map,side:T.DoubleSide})
  // Only allocate the tangent normal map on first use of high quality.
  let normals:T.DataTexture|undefined
  function relief(){
    const data=new Uint8Array(n*n*4)
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=4*(y*n+x)
      const a=height[n*y+(x+n-1)%n]-height[n*y+(x+1)%n]
      const b=height[n*((y+n-1)%n)+x]-height[n*((y+1)%n)+x]
      const s=127/Math.sqrt(a*a+b*b+4)
      data[i]=128+a*s;data[i+1]=128+b*s;data[i+2]=128+2*s;data[i+3]=255
    }
    return texture(data)
  }
  function finish(fine:boolean,limit:number){
    const target=fine?(normals??=relief()):null
    for(const tex of [map,target]){
      const filter=Math.min(fine?12:4,Math.max(1,limit))
      if(tex&&tex.anisotropy!==filter){tex.anisotropy=filter;tex.needsUpdate=true}
    }
    if(material.normalMap!==target){
      material.normalMap=target
      material.needsUpdate=true
    }
  }
  return {material,finish}
}

export function masonry(){
  const clay=courses('clay'),stone=courses('stone'),glaze=courses('glaze')
  return {clay:clay.material,stone:stone.material,glaze:glaze.material,finish(fine:boolean,limit:number){
    for(const wall of [clay,stone,glaze])wall.finish(fine,limit)
  }}
}
