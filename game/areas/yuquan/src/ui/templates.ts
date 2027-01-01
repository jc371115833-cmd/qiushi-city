import {photoMarkup} from '../../../../ui/photo/view'
import {selfieButton} from '../../../../ui/hud/gestures'
import {hudShell} from '../../../../ui/hud/shell'
import {atlasView} from '../../../../ui/map/atlas'
import {airMarkup} from './games/airUI'
import {remoteMarkup} from './games/remoteUI'
import {defenseMarkup} from './games/defenseUI'
import {swimMarkup} from './games/swimUI'
import {courtMarkup} from './games/courtUI'
import {icon} from '../../../../ui/icons'
import {homeMarkup} from '../../../../ui/menu/home'
import {parseHillChallenge} from '../activities/sports/downhillChallenge'
import {PAGE_TARGET,totalPages} from '../activities/sports/downhill'

// Keep the challenge separate from the default Enter / saved-game flow.
export function downhillShortcut(title:HTMLElement){
  const button=document.createElement('button')
  button.type='button'
  button.dataset.act='downhill'
  button.innerHTML=`<svg aria-hidden="true" viewBox="0 0 64 54" width="64" height="54" fill="none">
    <g transform="rotate(-18 32 30)">
      <path d="M2 24h18m-8-6h12M2 37h9" stroke="#78e7db" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M10 28q4 6 10 6h30q6 0 11-6" stroke="#ffdb43" stroke-width="5" stroke-linecap="round"/>
      <circle cx="21" cy="41" r="4.5" fill="#fcf8e6"/><circle cx="50" cy="41" r="4.5" fill="#fcf8e6"/>
    </g>
    <path d="m28 2 16 5-5 17-16-5z" fill="#fcf8e6"/><path stroke="#168b89" stroke-width="2" d="m30 8 9 3m-10 1 7 2"/>
  </svg><span><b></b><small></small></span>${icon('chevron',18)}`
  let challenge=parseHillChallenge(location.hash)
  function refresh(){
    challenge=parseHillChallenge(location.hash)
    button.classList.toggle('invited',!!challenge)
    button.querySelector('b')!.textContent=challenge?'长板下坡 · 接受挑战':'长板下坡'
    button.querySelector('small')!.textContent=challenge
      ?`同学捡了 ${challenge.pages} 页 · ${(challenge.centiseconds/100).toFixed(2)} 秒`
      :`追回 ${totalPages} 页讲义 · 捡到 ${PAGE_TARGET} 页过关`
    button.title=challenge?'先比页数，同页比用时':'从图书馆滑到正大门'
  }
  refresh()
  title.append(button)
  window.addEventListener('hashchange',refresh)
  return ()=>({challenge:challenge??undefined})
}

export const shell=`
  <div id="shade"></div>
  ${homeMarkup('yuquan')}
  <section id="hud" class="layer" data-qs-ui hidden>
    ${hudShell({
      task:'<button id="task" class="hud-task" data-act="missions"></button>',
      campusTools:`
        <button id="library-lift" data-act="bookFloors" aria-label="电梯选层" aria-keyshortcuts="I" hidden>${icon('lift',18)}电梯选层<kbd>I</kbd></button>`,
      scoreLabel:'灵感',
      photo:'data-act="photo"',
      pause:'data-act="pause"',
      map:{button:'id="mini-hit" data-act="map"',canvas:'mini',caption:'id="district" data-act="map"'},
      scene:`<div id="projected"></div>
        <div id="lane-guide"></div><div id="countdown"></div><div id="locality"></div>
        <div id="hud-feedback"><div id="messages"></div><div id="combo"></div></div>`,
      interactions:'<div id="context" class="hud-context"></div><div id="prompt"></div>',
      drive:`<div id="drive"></div><div id="social">${selfieButton()}</div>`,
      stick:'<div id="stick" class="hud-stick"><i></i></div>',
      actions:`<button class="touch-btn" data-key="KeyF"></button>
        <button class="touch-btn jump" data-key="Space"></button>
        <button class="touch-btn sprint" data-key="ShiftLeft"></button>
        <button class="touch-btn" data-key="KeyQ"></button>
        <button class="touch-btn" data-key="KeyG"></button>`,
      toolbar:{thirdView:'远景',local:'progress'},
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
      rooms:false,extraMarks:[['委托','#ffa55a'],['纪念章','#ffba3b'],['猫','#ffa4d1'],['约位','#ffda90']]
    })}</div>
  </section>
  ${photoMarkup('玉泉',`
    <div id="spring-tools" hidden>
      <button data-act="springPose" title="切换动作（E）">${icon('person',18)}<span id="photo-pose"></span><kbd>E</kbd></button>
      <button data-act="springLight" title="切换光线（T）">${icon('sun',18)}<span id="photo-light"></span><kbd>T</kbd></button>
      <button data-act="springWind" title="吹起花瓣（R）">${icon('stars',18)}起风<kbd>R</kbd></button>
    </div>`)}
  <div id="curtain" hidden><div>毕业快乐<small>YUQUAN · AFTER CLASS</small></div><aside><button data-act="groupSave">${icon('download')} 保存合影</button></aside><button class="btn" data-act="skip">跳过</button></div>
  <div id="hint"></div>
  <div id="fade"></div>
`
