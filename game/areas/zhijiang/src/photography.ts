import {byId,clock,clockDial,dist,ground} from './campus'

// Positions on the local meshes, not measured architectural dimensions.
// Start at the matching public viewpoint. Camera axes follow Game: yaw
// clockwise from -Z and positive pitch downwards.
export const subjects=[
  {id:'gate',title:'石壁题名',clue:'进校时留意左手边浅色石牌的第二行。',
    note:'旧题字里有「之江学院」四字。向外侧走几步，还能看见门柱顶端的叶形装饰。',
    x:-29.37,y:1.66,z:206.81,fov:46},
  {id:'clock',title:'罗马字钟',clue:'越过穿堂拱门和竖匾，找罗马数字围成的圆。',
    note:'同怀堂有一座四面钟。站在草坪望向钟楼，表盘下方的竖匾写着「经济学馆」。',
    x:clock.x,y:ground(clock.x,clock.z)+clockDial.height,z:clock.z-clockDial.offset,fov:31},
  {id:'main',title:'白柱上的英文',clue:'看四根柱子托起的门廊，栏杆下藏着主楼的英文堂名。',
    note:'门廊檐口写有 SEVERANCE HALL。退回草坪，能同时看到白柱、石栏和二层中央的拱窗。',
    x:82,y:ground(82,32)+4.61,z:43.62,fov:26},
  {id:'chapel',title:'石墙拱窗',clue:'避开一旁的方塔，寻找山墙中央的拱窗。',
    note:'小礼堂又称都克堂、育英堂。石砌墙身、山墙与偏向一侧的塔楼，让它有别于草坪周围的砖楼。',
    x:125,y:ground(125,-44)+8.45,z:-29.1,fov:30},
  {id:'library',title:'阳台高窗',clue:'沿台阶向上找，取景框对准小阳台后面那扇高窗。',
    note:'图书馆的正面有一列高窗。入口上方的阳台向外挑出，栏杆在窗前投下细细的影子。',
    x:188,y:ground(188,-20)+8.15,z:-9.8,fov:32},
  {id:'villa',title:'红砖拱廊',clue:'寻找一层三道砖拱，把中间那道拱的顶端对准圆心。',
    note:'上红房又名北太平洋楼。照片里可辨一层连续的砖拱，二层外廊的栏杆与柱子在同一排。',
    x:-12,y:ground(-12,-101)+4.08,z:-91.92,fov:38}
]
export type Subject=typeof subjects[number]
type Camera={x:number,z:number,yaw:number,pitch:number}

export function aim(camera:Camera,subject:Subject){
  const x=subject.x-camera.x,z=camera.z-subject.z
  const yaw=Math.atan2(x,z)
  const pitch=-Math.atan2(subject.y-ground(camera.x,camera.z)-1.61,Math.hypot(x,z))
  const dx=Math.atan2(Math.sin(yaw-camera.yaw),Math.cos(yaw-camera.yaw))
  const dy=pitch-camera.pitch
  const error=Math.hypot(dx*Math.cos(pitch),dy)
  const tolerance=subject.fov*Math.PI/180*.078
  const ready=dist(camera,byId(subject.id))<.2&&error<=tolerance
  const tip=ready?'已对准 · 按快门':Math.abs(dx)>Math.abs(dy)?
    dx>0?'向右转 →':'← 向左转':dy>0?'向下看 ↓':'向上看 ↑'
  return {ready,tip,yaw,pitch,dx,dy}
}

export function collect(book:string[],camera:Camera,subject:Subject){
  if(!aim(camera,subject).ready)return false
  if(!book.includes(subject.id))book.push(subject.id)
  return true
}
