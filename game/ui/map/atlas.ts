import {icon} from '../icons'
import './atlas.css'

const tools=[['zoomIn','放大','plus'],['zoomOut','缩小','minus'],['locate','我的位置','target'],['mapHome','全图','map'],['fitTrip','查看全程','route']]
const tabs=[['landmarkTab','地点','pin'],['buildingTab','楼宇','gate'],['fleetTab','找车','car']]
const travel=`<button id="worldTravel" data-map-travel data-act="world.travel" title="跨校区旅行">${icon('plane',18)}旅行</button>`
const marks=[
  ['我','#70e1bf','player'],['目标','#ffda43','goal'],['地点','#caf0ed','landmark'],
  ['楼宇','#70e1bf','building'],['载具','#e0f1f7','fleet']
]
type AtlasOptions={rooms?:boolean,extraMarks?:[string,string][]}

// The game panel and the native dialog keep their respective focus and
// pause lifecycles. Their map contents and input vocabulary are identical.
export function atlasView(name:string,{rooms=true,extraMarks=[]}:AtlasOptions={}){
  return `<header class="atlas-head">
      <strong>${icon('map',21)}${name}</strong>
      <div class="tabs" role="group" aria-label="校园导览">
        ${tabs.map(([id,text,symbol],i)=>`<button id="${id}" aria-pressed="${!i}">${icon(symbol,18)}${text}</button>`).join('')}
        <button data-map-panel="missions" data-act="missions" title="本校任务">${icon('flag',18)}任务</button>
        <button data-map-panel="journal" data-act="progress" title="探索足迹">${icon('medal',18)}足迹</button>
        ${import.meta.env.MODE==='portable'?'':travel}
      </div>
      <button class="atlas-close" aria-label="关闭地图" title="返回" data-act="back">${icon('close',21)}</button>
    </header>
    <div class="atlas-content">
      <div class="atlas-side">
        <div id="place-finder">
          <button id="find-open" aria-controls="find-area" aria-expanded="false" aria-label="查找地点">${icon('search',18)}查找地点<kbd>/</kbd></button>
          <div id="find-area" hidden>
            <div class="find-bar">${icon('search',19)}<input id="find-query" type="search" spellcheck="false" maxlength="48" aria-label="输入地点或别名" autocomplete="off" placeholder="地名、别名或载具" enterkeyhint="search" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="find-rows"><button id="find-close" aria-label="关闭地点搜索">收起</button></div>
            <div class="find-tags"></div>
            <div class="find-caption"><span id="find-count" aria-live="polite"></span><span>直线距离</span></div>
            <div id="find-rows" role="listbox" aria-label="地点"></div>
          </div>
        </div>
        <div id="landmarkList" class="atlas-list">
          <div class="find-caption"><span>选择地点预览路线</span><span>直线距离</span></div>
          <div id="places"></div>
        </div>
        <div id="entryPanel" class="atlas-list" hidden>
          <div class="find-bar">${icon('search',19)}<input id="findEntry" type="search" aria-label="查找楼宇或房间" placeholder="搜索楼宇${rooms?'或房间':''}" maxlength="48" autocomplete="off"></div>
          <div class="find-caption"><span>选择楼宇预览路线</span></div>
          <div id="entryList"></div>
        </div>
        <div id="fleetPanel" class="atlas-list" hidden>
          <div class="find-caption"><span>${rooms?'快旅到车旁 · 行驶车辆临停 10 秒':'选择车辆预览路线'}</span></div>
          <div id="fleet"></div>
        </div>
        <div id="map-box" aria-live="polite"></div>
      </div>
      <div class="atlas-paper">
        <canvas id="big-map" tabindex="0" aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Plus Minus" aria-label="校园地图，可拖动、缩放或点击标记。方向键平移，加减键缩放"></canvas>
        <div id="legend">${[...marks,...extraMarks].map(([label,color,symbol])=>`<span data-symbol="${symbol??'extra'}"><i style="--dot:${color}"></i>${label}</span>`).join('')}</div>
        <div id="map-tools">${tools.map(([action,text,symbol])=>`<button data-act="${action}" title="${text}" aria-label="${text}">${icon(symbol,20)}</button>`).join('')}</div>
        <div class="map-note">${rooms?'<span>室内按用途模拟，建筑高度与景观为估算。 </span>':''}<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors · ODbL</a></div>
      </div>
    </div>`
}
