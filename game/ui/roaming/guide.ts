import {keyLabel,onControlChange} from '../../engine/controls'
import {guideIntro,guideTable,guideControls,type GuideSection} from '../guide'
import {icon} from '../icons'
import {isModuleEnabled,moduleSettings,onModulesChanged} from '../../platform/workshop/access'

export function flightGuide():GuideSection{
  if(!isModuleEnabled('lingxiao'))return ['凌霄机甲',['8','打开求是创意工坊，下载或启用机甲后即可穿甲']]
  const key=moduleSettings('lingxiao').hotkey
  return ['凌霄机甲',[key==='F7'||key==='F9'?key:'8','室外穿甲，再按起飞，空中再按卸甲下坠'],['G','下坠时穿甲拉起，地面卸甲'],['7','切换机甲涂装'],['空格 / X','升高或下降'],['Shift','助推，前进最高 300 km/h'],['2 / 1','切换头盔或跟随视角'],
      ['F2','校园救援，按 1 / 2 / 3 接单，或按 4 选择风暴守校难度'],
      ['5','转动视角用中央准星索敌，左键发射，再按 5 可取消'],
      ['Q / 左键','掌心炮，按住蓄力，松开发射'],['4 / 中键','胸炮，按住蓄力，松开发射'],['右键','点按蓄力，再点发射']]
}

function keys(){
  return guideTable([
    ['步行与互动',['WASD','或用方向键移动'],['Shift','按住奔跑'],['空格','跳跃，持球时蓄力投篮'],
      ['E','交谈、进门或捡球'],[keyLabel('boost'),'使用加速包'],[keyLabel('item'),'步行投纸飞机'],['G','和路人打招呼'],[keyLabel('punch'),'挥拳'],['L','飞踢']],
    ['驾驶与骑行',[keyLabel('mount')+' / 0','上下车船、接管车流或扶起载具'],['W / S','加速、倒车或倒划'],['A / D','转向'],['Shift','骑行时按住加速'],['空格','长板起跳，其他载具制动'],['R','就近复位']],
    ['镜头与起点',['鼠标','默认锁定环视，按住 Alt 点按钮。单击画面恢复锁定，滚轮调距离。触屏拖动环视'],['反引号','锁定或释放鼠标，按数字 1 左侧的键'],[keyLabel('perspective'),'在跟随和第一人称间切换。1 跟随、2 第一人称，3 开关航拍'],
      ['6','人像近景，拖动构图'],['P','打开取景框，滚轮或 ＋ / − 变焦，空格拍照'],[keyLabel('hideHud'),'显示或隐藏界面'],[keyLabel('pin'),'保存步行位置，Shift+R 返回']],
    flightGuide(),
    guideControls('取用随身载具，或点「本校用车」找车'),
  ])
}

export function bindGuide(){
  const panel=document.querySelector<HTMLDialogElement>('#guide')!
  const tips=panel.querySelector<HTMLElement>('.guide')!
  const heading=panel.querySelector<HTMLElement>('.bar')!
  heading.innerHTML='<h2>操作指南</h2><button class="close" aria-label="关闭">'+icon('close')+'</button>'
  panel.setAttribute('data-qs-ui','')
  heading.insertAdjacentHTML('afterend',guideIntro(tips.dataset.title!,tips.dataset.description!))
  const group=document.createElement('div')
  group.style.display='contents'
  const refresh=()=>{group.innerHTML=keys()}
  refresh()
  onControlChange(refresh)
  onModulesChanged(refresh)
  const mobile=matchMedia('(pointer:coarse)').matches
  if(!mobile)tips.prepend(group)
  tips.insertAdjacentHTML('beforeend',`
    <article class="key-card"><h3>触屏操作</h3>
      <p>左侧摇杆移动，右侧滑动环视，双指缩放。航拍时可以自由移动，切回步行后回到人物所在位置。</p>
      <p>在工坊中启用凌霄机甲后，点「机甲」穿甲，按屏幕提示起飞和开炮。空中卸甲后可点「穿甲拉起」。点小地图搜索地点、楼宇或车辆。选中后可查看路线、开始导航或快速旅行。点右上角暂停可查看任务、换装、调整设置或回标题。</p>
    </article>
    <article class="key-card"><h3>赶路与探索</h3>
      <p>室外用加速包可冲刺 8 秒，停步暂停计时。靠近闪电标志可拾取，每 20 秒自动补充一包，最多三包。</p>
      <p>从楼宇门口步行进出，或按 E 进入、离开。沿门厅指示牌走，按 4 / 5 可去两侧房间。</p>
      <p>地图「找车」可选单车、小电驴、长板、郭少的 M4 和五款超跑。滑长板时点「起跳」，落地后再下板。按 2 看驾驶舱。</p>
    </article>
    <article class="key-card"><h3>课间篮球</h3>
      <p>前往球场，按 E 捡球或放球。近距离轻按空格投篮，远投按住蓄力，在绿色区松开。</p>
    </article>`)
  if(mobile)tips.append(group)
  document.getElementById('help')!.onclick=()=>{
    panel.showModal()
    panel.scrollTop=0
  }
  panel.querySelector<HTMLButtonElement>('.close')!.onclick=()=>panel.close()
  panel.onclick=e=>{if(e.target===panel&&!panel.matches(':hover'))panel.close()}
}
