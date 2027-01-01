import {invitationURL} from '../../../../../gameplay/travel'
import {bindInviteLink} from '../../../../../ui/invitation/link'
import {hillComparison,hillTarget,type HillChallenge} from '../../activities/sports/downhillChallenge'
import type {Result} from '../../state'
import {btn,download} from '../ui'

const tr=(zh:string,en:string)=>document.documentElement.lang==='en'?en:zh
const score=({pages,centiseconds}:HillChallenge)=>pages+tr(' 页 · ',' pages · ')+(centiseconds/100).toFixed(2)+tr(' 秒',' s')

// Use the same public-origin rules as campus invitations. Only the numeric
// target is carried in the fragment. A challenge is never a travel command.
export function hillInvite(result:Result,base:string){
  if(import.meta.env?.MODE==='portable'||!result.win||!result.hill)return
  const target=hillTarget(result.hill.pages,Math.round(result.time*100))
  if(!target)return
  const href=invitationURL({area:'yuquan',name:'玉泉校区',href:base},'library',base)
  if(!href)return
  const link=new URL(href)
  link.search=''
  link.hash=`downhill=1.${target.pages}.${target.centiseconds}`
  return {url:link.href,target}
}

export function hillVerdict(result:Result){
  const hill=result.hill,target=hill?.challenge
  if(!target)return ''
  const {outcome,margin}=hillComparison(target,hill.pages,result.time,result.win)
  const verdict={
    more:tr(`多接 ${margin} 页，你赢了！`,`You win by ${margin} ${margin===1?'page':'pages'}!`),
    fewer:tr(`少接 ${margin} 页`,`${margin} ${margin===1?'page':'pages'} behind`),
    faster:tr(`同页快 ${margin.toFixed(2)} 秒，你赢了！`,`You win by ${margin.toFixed(2)} s!`),
    slower:tr(`同页慢 ${margin.toFixed(2)} 秒`,`${margin.toFixed(2)} s behind`),
    tie:tr('平手！','A tie!'),
    incomplete:tr('未及时冲线','Time ran out'),
  }[outcome]
  return `<div class="hill-verdict" data-verdict="${outcome}"><span>${tr('同学目标','Target')}　${score(target)}</span><b>${verdict}</b></div>`
}

export function invitePanel(){
  return `<section class="hill-invite">
    <img hidden alt="${tr('玉泉长板下坡挑战卡','Yuquan longboard challenge')}">
    <div class="hill-actions">
      <strong>${tr('先比页数，同页比用时','Most pages wins. Time breaks ties.')}</strong>
      <small>${tr('单人挑战。链接只含页数和用时。','Solo runs. Only your page count and time are shared.')}</small>
      <button class="btn primary" data-invite-copy>${tr('复制挑战链接','Copy challenge link')}</button>
      <button class="btn" hidden data-invite-share>${tr('分享链接','Share link')}</button>
      <button class="btn" hidden data-invite-save>${tr('保存挑战卡','Save card')}</button>
      ${btn('back',tr('返回结算','Back to results'),'close')}
      <small role="status"></small>
      <input type="text" hidden readonly>
    </div></section>`
}

export async function showHillInvite(root:HTMLElement,invite:NonNullable<ReturnType<typeof hillInvite>>){
  if(import.meta.env?.MODE==='portable')return
  const {url,target}=invite,english=document.documentElement.lang==='en'
  const campus=tr('玉泉 · 长板下坡','Yuquan · Longboarding'),stop=score(target)
  const copy=root.querySelector<HTMLButtonElement>('[data-invite-copy]')!
  const share=root.querySelector<HTMLButtonElement>('[data-invite-share]')!
  const fallback=root.querySelector('input')!,message=root.querySelector('[role=status]')!
  const notify=(text:string)=>{message.textContent=text}
  const active=()=>copy.isConnected
  bindInviteLink({copy,share,fallback,notify,active},url,campus+' · '+stop,english)
  // Game shortcut handling intentionally ignores focused text fields.
  fallback.onkeydown=event=>{
    if(event.key==='Escape')root.querySelector<HTMLButtonElement>('[data-act=back]')?.click()
  }
  copy.focus({preventScroll:true})
  try{
    const {invitationCard}=await import('../../../../../ui/invitation/card')
    if(!active())return
    const {png,scannable}=invitationCard({area:'yuquan',campus,stop,edition:'sunset',url,english,
      challenge:{title:tr('同学挑战','Friend challenge'),action:tr('扫码接招','Scan to challenge')}})
    if(!scannable)throw new Error('QR unavailable')
    const preview=root.querySelector('img')!,save=root.querySelector<HTMLButtonElement>('[data-invite-save]')!
    preview.src=png
    save.onclick=()=>download(png,`Qiushi-City-Yuquan-${target.pages}-${target.centiseconds}.png`)
    preview.hidden=save.hidden=false
  }catch{
    if(active()&&!message.textContent)notify(tr('无法生成挑战卡，可直接复制链接。','Card unavailable. You can still copy the link.'))
  }
}
