import {hudShell} from '../../../../ui/hud/shell'
import {atlasView} from '../../../../ui/map/atlas'
import {airMarkup} from './games/airUI'
import {remoteMarkup} from './games/remoteUI'
import {defenseMarkup} from './games/defenseUI'
import {swimMarkup} from './games/swimUI'
import {courtMarkup} from './games/courtUI'
import {icon} from '../../../../ui/icons'
import {homeMarkup} from '../../../../ui/menu/home'

const action=(key:string,label:string,ic:string)=>`<button data-act="${key}" class="tool" title="${label}" aria-label="${label}">${icon(ic,20)}</button>`
export const shell=`
  <div id="shade"></div>
  ${homeMarkup('yuquan','玉泉','杭州')}
  <section id="hud" class="layer" data-qs-ui hidden>
    ${hudShell({
      task:'<button id="task" class="hud-task" data-act="missions"></button>',
      alerts:`<div class="hud-shortcuts">
        <button id="library-lift" data-act="bookFloors" aria-label="电梯选层" aria-keyshortcuts="I" hidden>${icon('lift',18)}电梯选层<kbd>I</kbd></button>
        <button id="life-tracker" data-act="life" aria-label="校园生活" aria-keyshortcuts="9" title="校园生活 9">${icon('plane',16)}<span>校园生活</span><kbd>9</kbd></button>
      </div>
      <div id="heat"></div>`,
      scoreLabel:'灵感',
      photo:'data-act="photo"',
      pause:'data-act="pause"',
      map:{button:'id="mini-hit" data-act="map"',canvas:'mini',caption:'id="district" data-act="map"'},
      scene:`<div id="projected"></div><div id="approach" aria-hidden="true" hidden></div>
        <div id="combo"></div><div id="lane-guide"></div><div id="countdown"></div>
        <div id="locality"></div><div id="messages"></div>`,
      interactions:'<div id="context" class="hud-context"></div><div id="prompt"></div>',
      drive:'<div id="drive"></div><div id="tips"></div>',
      stick:'<div id="stick" class="hud-stick"><i></i></div>',
      actions:`<button class="touch-btn" data-key="KeyF"></button>
        <button class="touch-btn jump" data-key="Space"></button>
        <button class="touch-btn sprint" data-key="ShiftLeft"></button>
        <button class="touch-btn" data-key="KeyQ"></button>
        <button class="touch-btn" data-key="KeyG"></button>`,
      shortcuts:action('perspective','切换视角','eye')+action('garage','装备','bag')+action('reset','脱困','retry'),
    })}
  </section>
  ${courtMarkup}
  ${swimMarkup}
  ${defenseMarkup}
  ${remoteMarkup}
  ${airMarkup}
  <section id="life" class="layer" role="dialog" aria-modal="true" aria-labelledby="life-heading" hidden></section>
  <section id="panel" class="layer" hidden>
    <div class="overlay-shade"></div>
    <div id="panel-root"></div>
    <div id="atlas" hidden role="dialog" aria-label="校园地图">${atlasView('玉泉校区',{
      preview:true,extraMarks:[['委托','#ffa55a'],['纪念章','#ffba3b'],['猫','#ffa4d1'],['约位','#ffda90']]
    })}</div>
  </section>
  <section id="photo" class="layer" hidden>
    <div class="viewfinder"><i></i><i></i><i></i><i></i><b></b></div>
    <div class="lens-info">${icon('camera')} 玉泉相机 <small id="focal"></small></div>
    <div id="photo-target"></div><div id="photo-help">拖动取景 · 滚轮调距 · 空格拍照</div>
    <div id="spring-tools" hidden>
      <button data-act="springPose" title="切换动作（E）">${icon('person',18)}<span id="photo-pose"></span><kbd>E</kbd></button>
      <button data-act="springLight" title="切换光线（T）">${icon('sun',18)}<span id="photo-light"></span><kbd>T</kbd></button>
      <button data-act="springWind" title="吹起花瓣（R）">${icon('stars',18)}起风<kbd>R</kbd></button>
    </div>
    <div id="photo-tools">${action('avatar','显示或隐藏人物','person')}${action('photoMinus','广角','minus')}${action('photoPlus','长焦','plus')}<button class="shutter" data-act="snap" aria-label="拍照"></button></div>
    <div class="photo-exit">${action('photoBack','退出相机','close')}</div>
  </section>
  <section id="album" class="layer" hidden></section>
  <div id="curtain" hidden><div>毕业快乐<small>YUQUAN · AFTER CLASS</small></div><aside><button data-act="groupSave">${icon('download')} 保存合影</button></aside><button class="btn" data-act="skip">跳过</button></div>
  <div id="hint"></div>
  <div id="fade"></div>
`
