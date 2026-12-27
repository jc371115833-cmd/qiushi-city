import levels from '../data/levels.json'

// Vertical datum of the architectural plans. Horizontal coordinates are
// still the same projected metres. One packed, offline grid supports both
// height queries and the GPU mesh. No map or altitude requests at runtime.
const {x:x0,z:z0,width,depth,scale}=levels
export const benchSeam=-684
export const westBench=levels.west
const binary=atob(levels.heights)
const samples=new Float64Array(width*depth)
for(let i=0;i<samples.length;i++){
  const v=binary.charCodeAt(i*2)+256*binary.charCodeAt(i*2+1)
  samples[i]=(v>=32768?v-65536:v)*scale
}
// Join every second vertex to the coarser western hillside at the seam.
for(let i=1,j=(benchSeam-z0)/3*width;i<width-1;i+=2)
  samples[j+i]=(samples[j+i-1]+samples[j+i+1])*.5

export function padY(x:number,z:number){
  const grain=z<benchSeam?2:1
  const a=Math.max(0,Math.min((width-1)/grain-1e-7,(x-x0)/(3*grain)))
  const b=Math.max(0,Math.min((depth-1)/grain-1e-7,(z-z0)/(3*grain)))
  const i=a|0,j=b|0,k=(j*width+i)*grain
  const h0=samples[k],h1=samples[k+grain],h2=samples[k+grain*width],h3=samples[k+grain*(width+1)]
  if(h0===h3&&h0===h2&&h0===h1)return h0
  const u=a-i,v=b-j
  // The same southwest / northeast diagonal as the terrain index buffer.
  return u>v?h0+u*(h1-h0)+v*(h3-h1):h0+v*(h2-h0)+u*(h3-h2)
}
export const abovePad=(p:{x:number,y:number,z:number})=>p.y-padY(p.x,p.z)
