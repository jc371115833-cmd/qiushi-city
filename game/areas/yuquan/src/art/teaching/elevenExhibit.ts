import * as T from 'three'
import {oldFoyer as hall} from '../../world/buildings/gateHalls'
import {campusPortrait} from './yuquanPrint'
import type {Front} from '../core/front'
import type {Zone} from '../retail/shopfront'

// The physical exhibit and the playable print use the same original canvas.
export function exhibitBoard(f:Front,k:Zone){
  const {u,d}=hall.exhibit,y=hall.top+1.63
  const image=campusPortrait()
  const width=4.365,height=width*image.height/image.width
  f.box(k.inside,u,y,d-.042,width+.137,height+.137,.095,'#b1afa6')
  f.box(k.metal,u,y,d+.013,width+.064,height+.064,.055,'#a4977d')
  const map=new T.CanvasTexture(image)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mat=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.359})
  const board=new T.Mesh(new T.PlaneGeometry(width,height),mat)
  board.position.set(...f.at(u,y,d+.043));board.rotation.y=f.yaw
  board.userData.reach=34
  k.signs.add(board)
}
