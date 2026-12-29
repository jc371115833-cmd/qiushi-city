import type {Game} from './game'
import {byId,type Place} from './campus'
import {atHouse,houses,nextHouse,sketch,type House} from './sketches'
import {hillside,thumbnail} from './house-art'
import './sketchbook.css'

type Host={
  show:(title:string,html:string,kind?:string)=>void,close:()=>void,journal:()=>void,
  observe:()=>void,travel:(place:Place)=>void,save:()=>void,map:(place:Place)=>void
}
export function sketchbook(panel:HTMLElement,g:Game,host:Host){
  const done=g.journal.sketches
  const find=(id:string)=>panel.querySelector<HTMLElement>('#'+id)!
  const go=(house:House)=>{host.close();host.travel(byId(house.id))}
  function print(){
    if(nextHouse(done))return
    host.show('月轮山居图',
      '<canvas id="hillside" aria-label="绿房、白房、下红房、上红房和灰房的插图"></canvas>'+
      '<button class="gold" id="keepHill">保存长卷</button><button id="allHouses">回到写生簿</button>','hill-print')
    const canvas=find('hillside') as HTMLCanvasElement
    hillside(canvas)
    find('keepHill').onclick=()=>{
      const a=document.createElement('a')
      a.download='之江校区-月轮山居图.png';a.href=canvas.toDataURL();a.click()
    }
    find('allHouses').onclick=index
  }
  function index(){
    const complete=!nextHouse(done)
    host.show('山居速写',`
      <div class="summary">写生簿　${done.length} / ${houses.length}　·　${complete?'已集齐五座山居':'集齐五处，解锁《月轮山居图》'}</div>
      <p>选一站直达，或沿地图上山。站在屋前按 E 或点「速写」，选出和眼前老房子相符的一幅。</p>
      <div class="houses">${houses.map((h,i)=>{
        const p=byId(h.id),got=done.includes(h.id)
        return '<div><button data-house="'+h.id+'"><span style="--swatch:'+h.tint+'">'+
          (got?'✓':'0'+(i+1))+'</span><strong>'+p.name+'</strong><small>'+h.old+'</small>直达 ›</button>'+
          '<button data-route="'+h.id+'" aria-label="查看'+p.name+'路线">地图</button></div>'
      }).join('')}</div>
      ${complete?'<button class="gold" id="panorama">查看月轮山居图</button>':''}
      <button id="backToBook">返回手记</button>
    `,'sketchbook')
    for(const h of houses){
      panel.querySelector<HTMLElement>('[data-house="'+h.id+'"]')!.onclick=()=>go(h)
      panel.querySelector<HTMLElement>('[data-route="'+h.id+'"]')!.onclick=()=>host.map(byId(h.id))
    }
    if(complete)find('panorama').onclick=print
    find('backToBook').onclick=host.journal
  }
  function result(h:House){
    const next=nextHouse(done,h),p=byId(h.id)
    host.show(p.name+' · '+h.old,`
      <div class="house-study">
        <canvas id="study" aria-label="${p.name}正立面"></canvas>
        <div><strong>写生簿　${done.length} / 5</strong><p>${p.note}</p></div>
      </div>
      ${next?'<button class="gold" id="nextHouse">直达'+byId(next.id).name+'</button>':
        '<button class="gold" id="panorama">查看月轮山居图</button>'}
      <button id="redo">再画一次</button><button id="allHouses">写生簿</button>
    `,'sketchbook')
    thumbnail(find('study') as HTMLCanvasElement,h,h.answer)
    if(next)find('nextHouse').onclick=()=>go(next)
    else find('panorama').onclick=print
    find('redo').onclick=()=>choose(h)
    find('allHouses').onclick=index
  }
  function choose(h:House){
    host.show(byId(h.id).name+' · '+h.question,`
      <div class="swatches">${h.options.map((name,i)=>'<button data-sketch="'+i+'">'+
        '<canvas aria-hidden="true"></canvas>'+name+'</button>').join('')}</div>
      <div id="feedback" role="status">对照眼前的楼，选出相符的画。</div>
    `,'drawing')
    host.observe()
    panel.querySelectorAll<HTMLButtonElement>('[data-sketch]').forEach((btn,i)=>{
      thumbnail(btn.querySelector('canvas')!,h,i)
      btn.onclick=()=>{
        if(!sketch(done,g,h.id,i)){
          btn.disabled=true
          find('feedback').textContent='还差一点，抬头再看一眼。'
          return
        }
        host.save();result(h)
      }
    })
  }
  function start(){
    const h=atHouse(g)
    if(!h||g.inVehicle||g.room)return
    if(done.includes(h.id))result(h)
    else choose(h)
  }
  return {index,start}
}
