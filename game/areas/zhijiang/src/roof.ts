import * as T from 'three'

// U runs along the eave. V measures distance up the actual incline, so
// the tile courses keep their size on both long and triangular faces.
export function hipRoof(width:number,depth:number,rise:number){
  const w=Math.max(width,depth)/2+.78,d=Math.min(width,depth)/2+.78
  const ridge=w-Math.min(w*.58,d*.84)
  const vertices=[
    [-w,0,d],[w,0,d],[w,0,-d],[-w,0,-d],[-ridge,rise,0],[ridge,rise,0],
  ]
  const position:number[]=[],uv:number[]=[]
  const panels=[[0,1,5,0,5,4],[1,2,5],[2,3,4,2,4,5],[3,0,4]]
  panels.forEach((indices,side)=>{
    const length=Math.hypot(rise,side%2?w-ridge:d)
    for(const index of indices){
      const [x,y,z]=vertices[index]
      position.push(x,y,z)
      uv.push((side%2?z:x)/3.6,y>0?length/3:0)
    }
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.computeVertexNormals()
  return {geometry,w,d,ridge,turned:depth>width}
}

// One reusable grayscale relief for the fired clay. Mipmaps average the
// narrow edges when a roof is seen across the lawn or from the river.
export function courses(c:CanvasRenderingContext2D,rng:()=>number){
  const w=40,h=40
  c.fillStyle='#aaa'
  c.fillRect(0,0,480,400)
  for(let row=0;row<10;row++)for(let j=0;j<12;j++){
    const x=j*w,y=row*h
    const v=210+Math.floor(rng()*31)
    const g=c.createLinearGradient(x,0,x+w,0)
    g.addColorStop(0,'#a9a9a9')
    g.addColorStop(.14,'#fafafa')
    g.addColorStop(.36,`rgb(${v},${v},${v})`)
    g.addColorStop(.92,'#bfbfbf')
    g.addColorStop(1,'#acaead')
    c.fillStyle=g;c.fillRect(x,y,w,h)
    c.fillStyle='#fafafa70';c.fillRect(x,y+h-5,w,2)
    c.fillStyle='#58392755';c.fillRect(x,y+h-3,w,3)
    c.fillStyle='#44332d30'
    for(let k=0;k<8;k++)c.fillRect(x+Math.floor(rng()*38),y+Math.floor(rng()*38),1+2*rng(),1)
  }
}
