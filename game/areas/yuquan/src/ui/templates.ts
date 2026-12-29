import {airMarkup} from './games/airUI'
import {remoteMarkup} from './games/remoteUI'
import {defenseMarkup} from './games/defenseUI'
import {swimMarkup} from './games/swimUI'
import {courtMarkup} from './games/courtUI'
import {icon} from './icons'

const action=(key:string,label:string,ic:string)=>`<button data-act="${key}" class="tool" title="${label}" aria-label="${label}">${icon(ic,20)}</button>`
export const brand=`<svg class="swash" viewBox="0 0 630 88" aria-hidden="true"><path fill="#ffda43" d="M3 50Q100 8 323 15L306 17Q481 10 623 42L586 41 608 47Q418 28 272 39L336 32Q124 41 0 78L25 61 5 64 49 43Z"/><path fill="#ffda43" d="M78 67Q137 40 304 43Q151 48 55 77ZM128 20Q304 -5 470 10Q308 1 150 22Z"/></svg>`
export const brandPlane=`<svg aria-hidden="true" class="brand-plane" viewBox="0 0 115 97"><path fill="#ffdb43" d="M1 29 114 2 58 96 42 54 100 12 34 47Z"/><path fill="#f1a430" d="m43 54-6 27 13-12zM33 47l68-36-58 44-5 21Z"/></svg>`
export const shell=`
  <div id="shade"></div>
  <section id="title" class="layer">
    <div class="title-wash"></div>
    <div class="home-tools">
      <button data-act="lobby" class="life-back" aria-label="返回校园大厅" title="返回校园大厅">${icon('pin',17)}<span>校园大厅</span></button>
      ${import.meta.env.MODE==='portable'?'':`<button data-switch-area hidden>${icon('plane',17)}<span></span></button>`}
      ${action('world.character','角色与穿搭 K','person')}<button data-act="portrait" id="portrait-start" hidden><svg width="14" height="18" viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><rect x="2" y="1" width="12" height="18" rx="2.5"/><path d="M6 16h4"/></svg>竖屏玩</button>${action('mute','声音','speaker')}${action('full','全屏','full')}
    </div>
    <div class="home-main">
      <div class="mark">
        <h1 class="game-logo"><span>GTA：</span>求是之城</h1>
        ${brand}${brandPlane}
        <div class="roman">AFTER CLASS <i></i> YUQUAN</div>
        <div class="seal">玉泉</div>
      </div>
      <div class="home-nav">
        <button data-act="start" class="start cut"><b>${icon('play',21)}<span>进入校园</span></b><kbd>Enter</kbd></button>
        <div><button data-act="how">${icon('gamepad',21)}操作指南</button><b></b><button data-act="settings">${icon('gear',19)}游戏设置</button></div>
      </div>
    </div>
    <div class="home-foot"><button data-act="credits">非官方校园游戏&nbsp; · &nbsp;制作与来源</button><div>${icon('pin',17)} 杭州&nbsp; / &nbsp;浙江大学玉泉校区</div></div>
  </section>
  <section id="hud" class="layer" hidden>
    <div class="top-left">
      <button id="task" data-act="missions"></button>
      <div class="hud-shortcuts">
        <button id="library-lift" data-act="bookFloors" aria-label="电梯选层" aria-keyshortcuts="I" hidden>${icon('lift',18)}电梯选层<kbd>I</kbd></button>
        <button id="life-tracker" data-act="life" aria-label="校园生活 9" aria-keyshortcuts="9">${icon('plane',16)}<span>校园生活</span><kbd>9</kbd></button>
      </div>
      <div id="heat"></div>
    </div>
    <div class="hud-tools"><div class="top-readout"><span id="clock"></span><i></i><span class="points">${icon('stars',16)}<b id="score">0</b></span></div>
      ${action('photo','拍照 P','camera')}${action('pause','暂停 Esc','pause')}
    </div>
    <div id="projected"></div>
    <div id="lower-left"><button id="mini-hit" data-act="map" aria-label="校园地图 M"><canvas id="mini" width="430" height="430"></canvas><span class="map-key">M</span></button><button data-act="map" id="district"></button></div>
    <div id="context"></div><div id="prompt"></div>
    <div id="drive"></div><div id="tips"></div>
    <div id="approach" aria-hidden="true" hidden></div><div id="combo"></div><div id="lane-guide"></div>
    <div id="countdown"></div>
    <div id="locality"></div>
    <div id="messages"></div>
    <div id="touch">
      <div id="stick"><i></i></div>
      <div id="actions">
        <button class="touch-btn" data-key="KeyF"></button>
        <button class="touch-btn" data-key="Space"></button>
        <button class="touch-btn" data-key="ShiftLeft"></button>
        <button class="touch-btn" data-key="KeyQ"></button>
        <button class="touch-btn" data-key="KeyG"></button>
      </div>
      <div id="touch-bar">${action('perspective','切换视角','eye')}${action('garage','装备','bag')}${action('reset','脱困','retry')}</div>
    </div>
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
    <div id="atlas" hidden>
      <canvas id="big-map"></canvas>
      <div id="place-finder"></div>
      <div id="map-tools">${import.meta.env.MODE==='portable'?'':action('world.travel','跨校区旅行 Y','plane')}${action('zoomIn','放大','plus')}${action('zoomOut','缩小','minus')}${action('locate','定位','target')}${action('mapHome','全图','map')}${action('fitTrip','查看全程','route')}</div>
      <div id="map-box"></div>
      <div class="map-note"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · ODbL</a></div>
    </div>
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
