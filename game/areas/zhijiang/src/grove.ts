import type {Point} from './campus'

// Tree species, public inventory numbers and relative sites are from the
// campus newspaper. The two existing forest positions are game coordinates.
export const grove=[
  {id:'sweetgum',name:'坡道枫香',species:'枫香',latin:'Liquidambar formosana',number:'018630100190',
    x:-25.21,z:134.8,width:.92,height:25,spread:12,stop:{x:-36,z:137},
    site:'曾宪楼北侧坡道',note:'从曾宪楼北侧往坡道望去，树干笔直，秋天会变红。掌状的叶片通常分成三裂。',
    feature:'三处叶尖向外伸展，叶脉从叶柄附近分开。',ink:'#b54a23'},
  {id:'camphor',name:'三号楼古樟',species:'香樟',latin:'Cinnamomum camphora',number:'018630100227',
    x:174.6,z:92.22,width:2,height:18,spread:30,stop:{x:166,z:77},
    site:'三号楼前绿地',note:'三号楼前有一顶宽大的常绿树冠。看卵状椭圆的叶片，靠近叶柄的两条侧脉沿叶缘向上弯。',
    feature:'叶尖收窄，两条有弧度的侧脉从主脉下部分出。',ink:'#24725c'}
] as const
export type Specimen=typeof grove[number]
export type LeafId=Specimen['id']
export function leafRecords(raw:unknown):LeafId[]{
  return Array.isArray(raw)?grove.filter(t=>raw.includes(t.id)).map(t=>t.id):[]
}
// A short, off-centre follow shot clears the plaque behind the player.
// Blend back to the normal view when walking on or turning away. This
// changes neither the walking direction nor the player's saved heading.
export function treeFraming(p:Point,yaw:number){
  for(const t of grove){
    const d=(p.x-t.stop.x)**2+(p.z-t.stop.z)**2
    if(d>=36)continue
    const angle=Math.atan2(t.x-p.x,p.z-t.z)
    const aim=Math.max(0,(Math.cos(yaw-angle)-.6)/.4)
    return (1-d/36)**2*aim*aim
  }
  return 0
}
export function nearbyTree(p:Point){
  return grove.find(t=>Math.hypot(p.x-t.x,p.z-t.z)<5||Math.hypot(p.x-t.stop.x,p.z-t.stop.z)<6)
}
