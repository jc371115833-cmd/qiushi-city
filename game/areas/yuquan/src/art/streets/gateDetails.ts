import * as T from 'three'
import {inscription} from '../../../../../engine/scene/inscription'
import {rng} from '../../math'
import {type Batch,canvasMap,flatMat,tileTexture} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'

// Joints are already modelled in the gate masonry. The generic granite tile
// repeats a second grid across them, so use a small seamless aggregate here.
export function gateStone(){
  const size=128,pixels=new Uint8Array(size*size*4),r=rng(1478)
  for(let i=0;i<pixels.length;i+=4){
    const tone=211+23*r()+10*r()-(r()<.057?45:0)
    pixels[i]=tone
    pixels[i+1]=tone+r()*3
    pixels[i+2]=tone+3
    pixels[i+3]=255
  }
  const map=tileTexture(new T.DataTexture(pixels,size,size))
  map.repeat.set(2,2)
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.needsUpdate=true
  return flatMat({map})
}

// The middle row sits between the centres of the outer two. Only the
// diffusers glow at dusk, the metal rings remain in the ambient light.
export function gateLights(batch:Batch,s:Surfaces){
  const opal=flatMat(),lens=batch.get(opal),rim=batch.get(s.metal)
  for(const row of [-1,0,1]){
    const z=row*2.52,half=row?2:1.5
    for(let i=-half;i<=half;i++){
      const x=i*2.68
      rim.rod([x,6.018,z],[x,6.066,z],.404,.43,'#635d51',24,false)
      lens.pole(x,6.002,z,.36,.405,.019,'#dddcd6',24)
    }
  }
  return opal
}

export function gatePlates(batch:Batch,s:Surfaces){
  // One atlas for both plates. Resolve the arched name from the same four
  // outlines as the stone relief so it doesn't depend on installed fonts.
  const map=canvasMap(512,672,c=>{
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillStyle='#06265e'
    c.fillRect(0,0,512,336)
    c.strokeStyle='#edf2ed'
    c.lineWidth=6
    c.strokeRect(12,12,488,312)
    c.fillStyle='#f6f8e4'
    c.font='bold 63px sans-serif'
    c.fillText('浙   大   路',256,63)
    c.fillStyle='#e5f2a4'
    c.font='bold 164px Arial, sans-serif'
    c.fillText('38',256,181)
    c.font='bold 36px sans-serif'
    c.fillText('邮政编码   310027',256,283)

    c.translate(0,336)
    const brass=c.createLinearGradient(0,0,512,231)
    brass.addColorStop(0,'#b58a44')
    brass.addColorStop(.38,'#e2c377')
    brass.addColorStop(.7,'#c6a458')
    brass.addColorStop(1,'#b08b43')
    c.fillStyle=brass
    c.fillRect(0,0,512,336)
    c.strokeStyle='#806128'
    c.lineWidth=5
    c.strokeRect(5,5,502,326)
    c.fillStyle='#802d1e'
    inscription.forEach(({d,cx,cy,span},i)=>{
      const offset=i-1.5,scale=67/span
      c.save()
      c.translate(256+offset*109,83+offset*offset*26)
      c.rotate(offset*.31)
      c.scale(scale,-scale)
      c.translate(-cx,-cy)
      c.fill(new Path2D(d))
      c.restore()
    })
    c.font='bold 47px sans-serif'
    c.fillStyle='#352317'
    c.fillText('玉 泉 校 区',256,244)
  })
  const label=batch.get(new T.MeshLambertMaterial({map,vertexColors:true,emissiveMap:map,emissive:0x575757}))
  const backing=batch.get(s.metal)
  for(const side of [-1,1]){
    const blue=side<0,x=side*7.76,y=3.38,z=4.86
    const w=blue?.37:.54,h=blue?.24:.36,v=blue?.5:0
    backing.box(x,y,z-.025,w*2+.016,h*2+.016,.046,blue?'#35485b':'#75511e')
    label.quad([x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z],'#fff',[0,v,1,v+.5])
  }
}
