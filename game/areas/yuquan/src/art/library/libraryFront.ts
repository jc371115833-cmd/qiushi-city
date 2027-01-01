import {rng} from '../../math'
import {Front} from '../core/front'
import {Geo,canvasMap,flatMat} from '../core/mesh'

// One atlas for the three separately mounted granite tablets and the small
// in-game floor guide. Keep the latter on the fixed pane outside door travel.
const width=768,height=224,stride=196
export const libraryFace=new Front([-20.3,-503.8],[24.2,-504.2])
// A central glazed bay directly below 书, flanked by ten on either side.
export const lobbyBays=21

export function plateGeometry(steel:Geo){
  const face=libraryFace,mid=face.len/2,plates=new Geo()
  function plate(dx:number,y:number,z:number,w:number,h:number,depth:number,stone:string,left:number,right:number,top:number){
    const u=mid+dx
    face.box(steel,u,y,z-depth/2,w,h,depth,stone)
    const at=(i:number,j:number)=>face.at(u+i*w/2,y+j*h/2,z+.004)
    plates.quad(at(-1,-1),at(1,-1),at(1,1),at(-1,1),'#ffffff',
      [left/width,top/height,right/width,1-top/height])
  }
  for(let i=0;i<3;i++){
    const x=i*stride
    plate((i-1)*2*face.len/lobbyBays,9.448,.914,1.328,1.319,.261,'#21201f',x+2,x+194,16)
  }
  plate(6.75,2.39,.214,1.204,1.51,.063,'#7d7665',592,764,4)
  return plates
}

export function librarySigns(steel:Geo){
  const map=canvasMap(width,height,c=>{
    const r=rng(64072),stone=c.createLinearGradient(0,0,35,height)
    stone.addColorStop(0,'#393937')
    stone.addColorStop(.32,'#252527')
    stone.addColorStop(1,'#111215')
    c.fillStyle=stone;c.fillRect(0,0,width,height)
    for(let i=0;i<3800;i++){
      c.fillStyle=r()<.65?'#bfbbaa22':'#00000042'
      c.fillRect(r()*588,r()*height,1+r(),1+r())
    }
    const gold=c.createLinearGradient(0,30,10,192)
    gold.addColorStop(0,'#e3ab53')
    gold.addColorStop(.4,'#ffe5a5')
    gold.addColorStop(.83,'#f1bd69')
    gold.addColorStop(1,'#e1a143')
    c.textAlign='center';c.textBaseline='middle'
    c.font='165px Brush'
    for(const [i,letter] of Array.from('图书馆').entries()){
      const x=(i+.5)*stride
      c.fillStyle='#0c0d10';c.fillText(letter,x-2,112,170)
      c.fillStyle=gold;c.fillText(letter,x,115,170)
    }
    c.fillStyle='#19333a';c.fillRect(588,0,180,height)
    c.fillStyle='#deb570';c.fillRect(592,4,172,7)
    c.font='bold 35px "Microsoft YaHei", sans-serif'
    c.fillStyle='#ffdd92';c.fillText('← 入 口',678,42)
    c.fillStyle='#ffffff';c.fillText('阅览室',678,101)
    c.fillText('电  梯',678,186)
    c.font='bold 27px Arial';c.fillText('1 – 5 F',678,139)
  })
  const mesh=plateGeometry(steel).mesh(flatMat({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.34}),false,false)
  mesh.name='玉泉分馆 · 馆名与入馆索引'
  return mesh
}
