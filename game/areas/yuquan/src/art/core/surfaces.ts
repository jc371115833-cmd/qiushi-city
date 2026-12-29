import * as T from 'three'
import type {Textures} from './assets'
import {masonry} from './masonry'
import {leafAtlas} from '../landscape/foliage'
import {cherries,gardenLamps} from '../../world/scenery/cherryBank'
import {camphorProfile} from '../../world/scenery/gardens'
import {gateSolids} from '../../world/streets/mainEntrance'
import {standBox,banks} from '../../world/sports/stadium'
import {buildings,type Campus} from '../../world/campus'
import {rng,TAU,sin,cos,type Point} from '../../math'
import {flatMat,basicMat,canvasMap,tileTexture,standardMat} from './mesh'
function aoMap(world:Campus){
  const result=canvasMap(3072,2752,c=>{
    c.fillStyle='#fff';c.fillRect(0,0,3072,2752)
    c.scale(2,2);c.translate(550,1152)
    const random=rng(654)
    function spot(x:number,z:number,r:number,d:number,b:number){
      const g=c.createRadialGradient(x,z,0,x,z,r)
      g.addColorStop(0,`rgba(0,0,0,${d})`);g.addColorStop(.58,`rgba(0,0,0,${d*b})`);g.addColorStop(1,'rgba(0,0,0,0)')
      c.fillStyle=g;c.fillRect(x-r,z-r,r*2,r*2)
    }
    for(let i=0;i<2300;i++)spot(random()*1500-550,random()*1000-800,random()*33+2,random()*.2,.4)
    for(const t of world.trees){
      const broad=t.kind===5||!!camphorProfile(t.kind)
      spot(t.x,t.z,(broad?8.48:6.8)*t.scale,broad?.51:.43,.5);spot(t.x,t.z,1.8*t.scale,.86,.21)
    }
    for(const t of cherries){
      spot(t.x,t.z,6.77*t.scale,.36,.41);spot(t.x,t.z,1.265*t.scale,.83,.29)
    }
    for(const l of gardenLamps)spot(l.x,l.z,.76,.82,.18)
    for(const l of world.lamps)spot(l.x,l.z,.87,.7,.1)
    c.lineJoin='round';c.lineCap='round'
    const trace=(p:Point[])=>{
      c.beginPath();p.forEach(([x,z])=>c.lineTo(x,z));c.closePath()
    }
    for(const b of buildings){
      trace(b.p)
      if(b.courtyard){
        b.courtyard.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z));c.closePath()
      }
      for(const [w,d] of [[21,.06],[13,.12],[7,.19],[3,.26],[1.4,.53]]){
        c.lineWidth=w;c.strokeStyle=`rgba(0,0,0,${d})`;c.stroke()
      }
    }
    for(const [x,z,w,l] of gateSolids){
      for(const [pad,d] of [[1,.11],[.6,.15],[.24,.42]]){
        c.fillStyle=`rgba(0,0,0,${d})`;c.fillRect(x-w/2-pad,z-l/2-pad,w+pad*2,l+pad*2)
      }
    }
    for(const [l,r,a,b] of [[-20.6,20.6,50.158,73.91],...banks.map(t=>[t.start,t.end,49.857,54.49])]){
      trace(standBox(l,r,a,b))
      c.fillStyle='rgba(0,0,0,.413)';c.fill()
      for(const [w,alpha] of [[6,.11],[2.4,.176],[1.23,.287]]){
        c.lineWidth=w;c.strokeStyle=`rgba(0,0,0,${alpha})`;c.stroke()
      }
    }
    spot(0,0,12,.41,.68)
  },false)
  result.channel=1;result.anisotropy=2
  return result
}
function leafTexture(){
  const rand=rng(92)
  return canvasMap(512,512,c=>{
    c.fillStyle='#aaaa9e';c.fillRect(0,0,512,512)
    c.translate(256,256)
    for(let i=0;i<8300;i++){
      const a=rand()*TAU,r=361*Math.sqrt(rand())
      c.save();c.translate(cos(a)*r,sin(a)*r);c.rotate(rand()*TAU)
      const l=6+rand()*15
      c.beginPath();c.moveTo(0,-l)
      c.quadraticCurveTo(-l*.85,-l*.1,0,l)
      c.quadraticCurveTo(l*.95,0,0,-l)
      const k=Math.floor(125+rand()*131);c.fillStyle=`rgb(${k},${k},${k*.94})`;c.fill()
      c.restore()
    }
  })
}
// Granite squares separated by a double row of small, warmer tiles, as in the gate forecourt.
function courtTiles(){
  const r=rng(935)
  return tileTexture(canvasMap(1024,1024,c=>{
    c.fillStyle='#706c68';c.fillRect(0,0,1024,1024)
    const tile=(x:number,y:number,w:number,h:number,k:number,isBand=false)=>{
      const value=Math.floor(k+(r()-.5)*(isBand?25:18))
      c.fillStyle=isBand?`rgb(${value+10},${value},${value-4})`:`rgb(${value},${value+2},${value+4})`
      c.fillRect(x+.75,y+.75,w-1.45,h-1.45)
      c.fillStyle='rgba(255,255,255,.25)';c.fillRect(x+.85,y+.85,w-2,1.6)
      c.fillRect(x+.85,y+.85,1.6,h-2)
    }
    for(let v=0;v<6;v++)for(let u=0;u<6;u++)tile(32+u*160,32+v*160,160,160,153)
    for(const edge of [0,992]){
      for(let i=0;i<32;i++)tile(i*32,edge,32,32,184,true)
      for(let i=1;i<31;i++)tile(edge,i*32,32,32,184,true)
    }
    for(let i=0;i<360;i++){
      const x=r()*1024,y=r()*1024,b=5+r()*38
      const grad=c.createRadialGradient(x,y,0,x,y,b)
      grad.addColorStop(0,r()<.5?'#595a5813':'#ffffe316');grad.addColorStop(1,'#c6c5bb00')
      c.fillStyle=grad;c.fillRect(x-b,y-b,b*2,b*2)
    }
    const img=c.getImageData(0,0,c.canvas.width,c.canvas.height)
    for(let i=0;i<img.data.length;i+=4){
      const k=(r()+r()-.97)*43
      for(let j=0;j<3;j++)img.data[i+j]+=k
    }
    c.putImageData(img,0,0)
  }),8)
}
export class Surfaces {
  readonly facing=masonry()
  readonly plain=flatMat()
  readonly metal=standardMat({roughness:.52,metalness:.19})
  readonly glass=standardMat({roughness:.23,metalness:.38})
  readonly lit=basicMat()
  readonly trim=flatMat({side:T.DoubleSide})
  readonly sprigs=flatMat({map:leafAtlas(),side:T.DoubleSide,alphaTest:.302})
  readonly bushes=flatMat({map:tileTexture(leafTexture()),alphaTest:.16})
  readonly windowLight=basicMat()
  readonly water=standardMat({roughness:.23,metalness:.26})
  readonly asphalt
  readonly paving
  readonly court
  readonly lawn
  readonly lawnStreets:T.Material[]=[]
  readonly floor
  readonly track
  readonly trackBase
  readonly trackPaint
  readonly lines
  readonly gravel
  readonly masonry
  readonly stone
  readonly bark
  readonly brick
  readonly sky:T.Texture
  readonly ao:T.Texture
  // Share the colour tiles with the height sampler. Switching back drops the
  // bump lookups and restores the original filter on each shared texture.
  private readonly defaults=new Map<T.Texture,number>()
  finish(fine:boolean,limit:number,gate:T.MeshLambertMaterial){
    this.facing.finish(fine,limit)
    const tiles:[T.MeshLambertMaterial,number][]=[
      [this.stone,.078],[gate,.083],[this.masonry,.026],[this.bark,.092],
      [this.brick,.082],[this.court,.039],[this.asphalt,.061],[this.paving,.055],[this.gravel,.057]
    ]
    for(const [mat,depth] of tiles){
      const tile=mat.map
      if(!tile)continue
      if(!this.defaults.has(tile))this.defaults.set(tile,tile.anisotropy)
      const filter=fine?Math.max(1,Math.min(12,limit)):this.defaults.get(tile)!
      if(tile.anisotropy!==filter){tile.anisotropy=filter;tile.needsUpdate=true}
      if(mat.bumpMap!==(fine?tile:null)){
        mat.bumpScale=depth
        mat.bumpMap=fine?tile:null
        mat.needsUpdate=true
      }
    }
  }
  constructor(public maps:Textures,world:Campus){
    this.ao=aoMap(world)
    const ground=(map:T.Texture|null,layer:number,color:T.Color=new T.Color(1,1,1))=>flatMat({
      map,aoMap:this.ao,color,polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-layer
    })
    this.lawn=ground(maps.grass,0,new T.Color(.475,.949,.59))
    this.gravel=ground(maps.paving,1,new T.Color(1.18,1.38,1.65))
    this.court=ground(courtTiles(),6)
    this.paving=ground(maps.paving,3,new T.Color(1.8,2.06,2.47))
    this.asphalt=ground(maps.asphalt,5,new T.Color(.30,.48,.79))
    this.trackBase=ground(maps.plaster,6,new T.Color(3.58,4.14,5.35))
    this.track=ground(maps.plaster,8,this.trackBase.color)
    this.trackPaint=ground(maps.plaster,10,this.trackBase.color)
    this.floor=ground(null,8)
    this.lines=ground(null,12)
    this.stone=flatMat({map:maps.stone,color:new T.Color(9.7,9.94,11.12)})
    this.masonry=flatMat({map:maps.plaster,color:new T.Color(3.01,3.48,4.51)})
    this.brick=flatMat({map:maps.brick,color:new T.Color(3.83,3.42,3.72)})
    this.bark=flatMat({map:maps.bark})
    this.sky=maps.sky
  }
}
