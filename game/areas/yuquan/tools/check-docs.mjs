import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {JOBS,JOB_TARGET,rideOrder} from '../src/content.ts'
import {CATS,PHOTOS,PLACES,SEALS} from '../src/world/places.ts'
import {portalNames} from '../src/world/streets/perimeter.ts'
import {views} from './views/index.mjs'
const sceneryFlags=new Set(['--pair','--terrain','--people','--list','--all','bench'])

export function checkAreaDocs(pages){
  const guide=pages.get('docs/player/guide.md').split('## 玉泉放学路线')[1]?.split('\n## ')[0]
  assert.ok(guide,'缺少玉泉游玩路线')
  assert.ok(readFileSync('game/areas/yuquan/index.html','utf8').includes('<title>GTA：求是之城</title>'))

  assert.ok(guide.includes(`完成 ${JOB_TARGET} 项不同的常规委托`),'请核对毕业巡游解锁条件')
  for(const [items,label] of [
    [PLACES,'个地点'],[portalNames,'处校门'],[rideOrder,'种载具'],[JOBS,'项委托'],
    [CATS,'只校园猫'],[SEALS,'枚纪念章'],[PHOTOS,'个取景点']
  ]){
    const expected=items.length+' '+label
    assert.ok(new RegExp('(?<![0-9])'+expected).test(guide),'请核对玉泉游玩路线中的 '+expected)
  }

  for(const [file,raw] of pages){
    for(const [,tool,args] of raw.matchAll(/\bnode +(?:game\/)?areas\/yuquan\/tools\/(scenery|arrivals)\.mjs +([\w .-]+)/g)){
      for(const arg of args.trim().split(/ +/)){
        if(tool==='scenery'){
          assert.ok(sceneryFlags.has(arg)||views.has(arg),file+' 未注册的机位或参数 '+arg)
        }else{
          const id=/^(shot)?(0|[1-9]\d*)$/.exec(arg)
          assert.ok(arg==='all'||arg==='album'||(id&&+id[2]<(id[1]?PHOTOS:PLACES).length),file+' 无效的地点或机位 '+arg)
        }
      }
    }
  }
  console.log(views.size,'玉泉摄影机位')
}
