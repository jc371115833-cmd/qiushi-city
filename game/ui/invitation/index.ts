import {campusName,campuses} from '../../gameplay/campuses'
import {times,type Edition} from '../../gameplay/postcards'
import {invitationURL,type Destination} from '../../gameplay/travel'
import {invitationCard} from './card'
import {worldEnglish} from '../worldEnglish'
import './style.css'

type Notify=(text:string,error?:boolean)=>void
export function showInvitation(body:HTMLElement,here:string,links:Destination[],english:boolean,notify:Notify){
  const tr=(zh:string,en?:string)=>english?en??worldEnglish(zh):zh
  const choices=new Map(links.map(d=>[d.area,d]))
  choices.set(here,{area:here,name:campusName(here),href:location.href})
  const element=<T extends keyof HTMLElementTagNameMap>(tag:T,label='')=>{
    const el=document.createElement(tag)
    el.textContent=label
    return el
  }
  const root=element('section')
  root.className='qw-invite'
  const fields=element('div'),styles=element('div'),actions=element('div')
  fields.className='qw-invite-fields'
  styles.className='qw-invite-styles'
  actions.className='qw-invite-actions'
  const area=element('select'),stop=element('select')
  area.dataset.inviteArea=''
  stop.dataset.inviteStop=''
  area.setAttribute('aria-label',tr('校区','Campus'))
  stop.setAttribute('aria-label',tr('到达地点','Arrival stop'))
  for(const {id} of campuses)if(choices.has(id))area.add(new Option(tr(campusName(id)),id))
  if(campuses.some(c=>c.id===here))area.value=here
  function loadStops(){
    stop.replaceChildren()
    const target=campuses.find(c=>c.id===area.value)
    for(const point of target?.anchors??[])stop.add(new Option(tr(point.name),point.id))
  }
  loadStops()
  let edition:Edition='sunset'
  const versions=times.map((time,i)=>{
    const node=element('button',tr(['晨光','晚霞','夜色'][i],['Dawn','Dusk','Night'][i]))
    node.type='button'
    node.dataset.inviteEdition=time
    node.onclick=()=>{if(edition!==time){edition=time;render()}}
    styles.append(node)
    return node
  })
  styles.setAttribute('role','group')
  styles.setAttribute('aria-label',tr('卡片配色','Card colours'))
  fields.append(area,stop,styles)
  const preview=element('img'),note=element('p'),fallback=element('input')
  fallback.readOnly=true
  fallback.setAttribute('aria-label',tr('玩家链接','Game link'))
  fallback.onclick=()=>fallback.select()
  const save=element('a'),copy=element('button',tr('复制链接','Copy link')),share=element('button',tr('分享链接','Share link'))
  save.dataset.inviteSave=''
  copy.dataset.inviteCopy=''
  share.dataset.inviteShare=''
  copy.type=share.type='button'
  actions.append(save,copy,share)
  root.append(fields,preview,actions,note,fallback)
  body.append(root)
  let revision=0
  function render(){
    const current=++revision
    const active=()=>current===revision&&root.isConnected
    const campus=area.selectedOptions[0].text,place=stop.selectedOptions[0].text
    const title=campus+' · '+place
    const url=invitationURL(choices.get(area.value)!,stop.value,location.href)
    notify('')
    fallback.hidden=true
    fallback.value=url??''
    copy.hidden=share.hidden=!url
    versions.forEach((node,i)=>node.setAttribute('aria-pressed',String(times[i]===edition)))
    try{
      const {png,scannable}=invitationCard({area:area.value,campus,stop:place,edition,url,english})
      save.hidden=preview.hidden=false
      preview.src=save.href=png
      preview.alt=title+' · '+tr(scannable?'游戏邀请卡':'校园纪念卡',scannable?'Game invitation':'Campus keepsake')
      save.download='Qiushi-City-'+area.value+'-'+stop.value+'-'+edition+'.png'
      save.textContent=tr(scannable?'保存邀请卡':'保存纪念卡',scannable?'Save invite':'Save card')
      note.textContent=scannable?tr('扫码或打开链接，从这站开始单人游戏。也可以长按保存图片。','Scan or open the link to start a solo game here. Hold the image to save it.'):
        url?tr('卡片不含二维码，请另发链接。','No QR code on this card. Send the link separately.'):
          tr('本机地址仅供自己使用，可保存纪念卡。','Local game. Save a keepsake without a link.')
    }catch{
      save.hidden=preview.hidden=true
      preview.removeAttribute('src')
      save.removeAttribute('href')
      note.textContent=tr('生成卡片失败，请切换配色重试。','Could not draw the card. Choose another colour to retry.')
    }
    if(!url){copy.onclick=share.onclick=null;return}
    copy.onclick=async()=>{
      try{
        await navigator.clipboard.writeText(url)
        if(active())notify(tr('已复制本站链接','Link copied'))
      }catch{
        if(!active())return
        fallback.hidden=false
        notify(tr('长按或按 Ctrl+C 复制链接。','Press and hold or use Ctrl+C to copy.'))
        fallback.focus()
        fallback.select()
        fallback.scrollIntoView({block:'nearest'})
      }
    }
    const data={title:tr('GTA：求是之城','Qiushi City'),text:title,url}
    try{
      share.hidden=!navigator.share||navigator.canShare?.(data)===false
    }catch{share.hidden=true}
    share.onclick=async()=>{
      try{await navigator.share(data)}catch(error){
        if(active()&&!(error instanceof Error&&error.name==='AbortError'))
          notify(tr('分享未完成，可以复制链接再试。','Sharing unavailable. Copy the link instead.'),true)
      }
    }
  }
  area.onchange=()=>{loadStops();render()}
  stop.onchange=render
  render()
  area.focus({preventScroll:true})
}
