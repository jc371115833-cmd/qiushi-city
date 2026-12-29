import type {StackRun} from '../../activities/delivery/loader'
import type {Player} from '../../state'
import {clamp,abs} from '../../math'
import {icon} from '../../../../../ui/icons'

export function forkGuide(r:StackRun,p:Player,touch:boolean){
  const gap=r.gap(p),angle=r.direction(p),docked=r.ready(p)
  const action=r.carrying?'码放':'叉起'
  const title=r.leavingBay?'退出托盘':r.lifting?'正在起升':r.lowering?'正在码放':
    docked?(touch?'点「'+action+'」':'空格 · '+action):r.aligned(p)?'减速对准':r.carrying?'驶向黄台':'对准蓝框'
  const hint=r.moving?Math.round(r.lift*100)+' cm':gap<1?'偏差 '+Math.round(gap*100)+' cm':gap.toFixed(1)+' m'
  const accent=r.moving?'#fff3cf':docked?'#67ffd0':r.carrying?'#ffd16b':'#7bdfff'
  const a=r.moving||docked?icon('fork',25):'<span style="transform:rotate('+angle.toFixed(2)+'rad)">↑</span>'
  const score=r.ratingTime>0&&!r.moving?'<small>'+ (r.lastScore>=90?'精准':'对准')+' '+r.lastScore+'</small>':''
  const t=clamp(1-gap/4)
  return `<div class="dock-aid" style="--signal:${accent}"><b>${a}</b>
    <div><strong>${title}</strong><span>${hint}</span><i><u style="width:${Math.round(t*100)}%"></u></i></div>
    <em>${[2,1,0].map(i=>'<i class="'+(i<r.delivered?'set':i===r.delivered?'now':'')+'"></i>').join('')}</em>${score}</div>`
}
export function forkHint(r:StackRun,p:Player,touch:boolean,assist:boolean){
  if(r.moving||r.ready(p))return ''
  const angle=r.direction(p)
  if(r.aligned(p))return touch?'松开摇杆 · 等绿灯':'松开油门 · 等绿灯'
  if(assist)return touch?'上推跟线 · 左右接管方向':'按住 W 跟线 · A / D 接管方向'
  const turn=angle>0?'右':'左'
  return abs(angle)>.573?(touch?'往'+turn+'上方推摇杆':(angle>0?'D':'A')+' 向'+turn+'转 · S 倒车'):
    touch?'对准目标后点货叉':'W 前进 · A / D 转向 · S 倒车'
}
