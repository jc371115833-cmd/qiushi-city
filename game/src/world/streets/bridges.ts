import type {Campus} from '../campus'
import {gatesAt} from './entries'
import type {Point} from '../../math'
export const xinqiao=gatesAt.find(v=>v.key==='xinqiao')!
export const xiaoqiao=gatesAt.find(v=>v.key==='xiaoqiao')!
export const xinqiaoBooth=[-5.803,-1.62,1.788,2.678] as const
export const checkLanes=[-4.626,-3.264,-1.872]
export const footLanes=[-2.191,-.797,.797,2.191]
export const bridgeAprons=[
  xinqiao.patch(-2.66,-.941,15.16,9.81),
  xinqiao.patch(7.485,-6.522,6.558,20.38),
  xiaoqiao.patch(.041,-3.582,7.018,8.016)
]
export const riversideTrees:Point[]=[
  [473.261,2.283],[476.914,4.375],[480.08,7.863],[458.949,1.377],
  [296.978,4.162],[298.329,-1.252],[306.299,2.493],[309.22,5.814],[294.413,-6.973]
]
export function bridgeWalls(world:Campus){
  for(const f of [xiaoqiao,xinqiao])for(const u of [-f.edge,f.edge]){
    world.solid(f.patch(u,0,.517,.582),2.622,'桥门立柱')
  }
  const {patch:p}=xiaoqiao
  // The scanner rails narrow every gap. A car touches both sides at once.
  world.solid(p(0,-1.51,5.653,2.124),1.251,'小桥门闸机',-1,.683)
  for(const u of footLanes)world.solid(p(u,-1.51,.241,2.124),1.251,'人行闸机')
  for(const u of [-2.431,2.431])world.solid(p(u,-1.922,.146,3.836),2.498,'闸机立柱')
  world.solid(p(0,-1.828,5.348,4.354),2.879,'雨棚',2.473)
  world.solid(p(3.961,-1.217,2.104,2.383),2.692,'小桥门岗亭')
  const {patch:q}=xinqiao
  world.solid(q(-8.843,3.246,5.911,3.133),3.648,'新桥门门房')
  world.solid(q(-8.152,3.161,7.987,3.624),3.796,'门房挑檐',3.119)
  world.solid(q(...xinqiaoBooth),2.774,'桥头值班室')
  world.solid(q(-3.225,-.848,3.498,4.335),2.753,'人行通道',2.437)
  for(const u of checkLanes)world.solid(q(u,-.712,.227,1.932),1.225,'人行闸机')
  for(const d of [-2.819,1.207])world.post(...xinqiao.pos(-1.718,d),.063,2.557,'通道支撑')
  world.solid(q(-1.718,0,.429,.573),2.527,'桥门门柱')
  world.solid(q(-3.286,-.718,3.129,1.979),1.239,'人行闸机',-1,.674)
  world.post(...xinqiao.pos(4.062,1.311),.081,3.286,'交通标志')
  for(const u of [-6.134,6.129])world.solid(q(u,20.863,.416,.446),.521,'桥头石墩')
}
