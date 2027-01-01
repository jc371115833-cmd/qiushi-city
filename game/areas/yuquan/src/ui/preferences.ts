import type {CampusSettings,LocalSwitch} from '../../../../ui/preferences'
import type {SaveStatus} from '../save'
import {isQuality,qualityNames} from '../environment'
import type {Game} from '../game'

const aids=[
  ['arrowWalk','方向键移动','关闭后用方向键转动视角。'],
  ['mouseLook','鼠标跟随','按住 Alt 点按钮。关闭后按住鼠标拖动环视。'],
  ['assist','路线辅助','指引方向，辅助爬坡与叉车对位。'],
  ['shake','镜头震动','碰撞时轻微晃动。'],
  ['touch','显示触屏按键','触屏设备默认开启。'],
] as const

export function yuquanSettings(game:Game,save:(quality:boolean)=>SaveStatus,status:SaveStatus):CampusSettings{
  const {options}=game
  return {
    graphics:{
      current:options.quality,choices:qualityNames,
      change(value){
        if(!isQuality(value))return 'blocked'
        options.quality=value
        return save(true)
      },
    },
    switches:aids.map<LocalSwitch>(([id,label,hint])=>({
      id,label,hint,on:options[id],group:'controls',
      change(on){options[id]=on;return save(false)},
    })),
    clockLock:game.active?.job.id==='finale'?'毕业巡游期间使用固定时间。':undefined,
    status:status==='blocked'?'无法写入存档，本次进度只能保留至关闭页面。':
      status==='changed'?'其他页面已更新存档。为保留新进度，本页暂停保存。请刷新读取最新存档。':'',
  }
}
