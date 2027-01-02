import type {CallKind,FlightCall} from '../../engine/flight/flightCall'
import './missionResult.css'

const thanks:Record<CallKind,[string,string]>={
  storm:['备用电源保住了，师生全部平安！谢谢你守住校园！','Shelter power secured. Everyone is safe. Thank you!'],
  cargo:['三台水泵都到了！谢谢你，赶在大雨前帮了大忙！','All three pumps are here! Thanks for beating the storm!'],
  relay:['信号回来了！谢谢你，让大家又能报平安了！','We’re back online! Now we can let our families know we’re safe.'],
  intercept:['谢谢你，同学！多亏有你，校园又安全了！','Thanks for looking out for us! Our campus is safe again.'],
}

// The sleeves pivot at the shoulders. The teacher brings both hands
// together while students jump and wave at different tempos.
function spectator(i:number){
  const teacher=i===2
  const [coat,trim,skin,hair]=[
    ['#438eeb','#95daff','#ecaa7e','#242f48'],
    ['#ff9950','#ffdb95','#ffd1a4','#4e2e35'],
    ['#193854','#367693','#f3b686','#364151'],
    ['#1da896','#7de3bc','#ffcca1','#2f2431'],
    ['#895dda','#cabcff','#dc9267','#2d2537'],
  ][i]
  const arm=(s:number)=>`
    <g transform="scale(${s} 1) translate(26 17)">
      <g class="${teacher?'lx-clap':'lx-wave'}" style="--beat:${teacher?.36:.58+.09*i}s;--lag:${teacher?0:-.41*i-.13*s}s">
        <path d="M0 0 Q18 -9 19 -35" fill="none" stroke="${coat}" stroke-width="19" stroke-linecap="round"/>
        <path d="M19 -34L19 -49M19 -44L10 -50" stroke="${skin}" stroke-linecap="round" stroke-width="8"/>
        <path class="lx-fingers" d="M12 -42V-57 M17 -43V-61 M22 -42V-59 M27 -44V-54" stroke="${skin}" stroke-linecap="round" stroke-width="4.5"/>
        <rect x="11" y="-53" width="17" height="17" rx="7" fill="${skin}"/>
        <path d="M9 -33L28 -30" stroke="${trim}" stroke-width="7"/>
      </g>
    </g>`
  return `<g transform="translate(${[94,220,350,480,606][i]} ${[125,112,98,111,121][i]})">
    <g class="lx-fan" style="--beat:${teacher?1.05:.77+.07*i}s;--lag:${-.37*i}s">
      ${i===1?'<circle cx="-23" cy="-47" r="19" fill="'+hair+'"/>':''}
      ${i===3?'<rect x="-37" y="-55" width="74" height="94" rx="32" fill="'+hair+'"/>':''}
      ${teacher?'':arm(-1)+arm(1)}
      <path d="M-37 86L-35 24Q-35 4 -15 3H15Q35 4 35 24L37 86" fill="${coat}"/>
      <path d="M-19 4L0 47L19 4" fill="${teacher?'white':trim}"/>
      <path d="M-9 -7V7Q0 20 9 7V-7" fill="${skin}"/>
      ${teacher?'<path d="M0 12L6 17L3 22L6 35L0 48L-6 35L-3 22L-6 17Z" fill="#e26946"/>':
        '<path d="M-21 9L-4 21L-17 28M21 9L4 21L17 28" fill="'+trim+'"/><path d="M-11 24V46M11 24V46" stroke="white" opacity=".79" stroke-width="3"/>'}
      <g transform="rotate(${[8,-8,0,6,-7][i]} 0 -23)">
        <circle cy="-31" r="33" fill="${hair}"/>
        <path d="M-29 -28H29" stroke="${skin}" stroke-width="14" stroke-linecap="round"/>
        <rect x="-28" y="-54" width="56" height="55" rx="25" fill="${skin}"/>
        <path d="${i%2?'M-30 -25Q-11 -36 -9 -50Q6 -38 29 -34L31 -48Q-6 -84 -31 -48Z':'M-29 -29Q-26 -48 -8 -42L5 -45L0 -40L19 -45L30 -30L30 -49Q12 -73 -23 -54L-35 -55Z'}" fill="${hair}"/>
        ${teacher?'<path d="M-29 -32L-18 -39M29 -32L18 -39" stroke="#c6d3df" stroke-width="5"/><path d="M-24 -33h21v6q0 7 -10 7t-11 -7z M3 -33h21v6q0 7 -10 7t-11 -7z M-3 -29h6" stroke="#193049" fill="none" stroke-width="2.3"/>':''}
        <path d="M-18 -27q5 -7 10 0 M8 -27q5 -7 10 0" stroke="#302834" fill="none" stroke-width="2.7" stroke-linecap="round"/>
        <g class="lx-smile">
          <path d="M-10 -17Q0 -14 10 -17C8 -3 -8 -3 -10 -17" fill="#9a3939"/>
          <path d="M-8 -16Q0 -14 8 -16L6 -13H-6Z" fill="white"/>
        </g>
        <path class="lx-encourage" d="M-6 -14Q0 -10 6 -14" fill="none" stroke="#953f36" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M-23 -20h5 M18 -20h5" stroke="#ed8368" stroke-linecap="round" stroke-width="4"/>
      </g>
      ${teacher?arm(-1)+arm(1):''}
    </g>
  </g>`
}

function crowd(){
  return `<svg viewBox="0 0 700 165" aria-hidden="true">
    <path fill="#204861" d="M0 165V91h75v18h35V75h35v45h82V68h100V30h46v38h96v40h41V87h60v38h57V84h73v81Z"/>
    <path stroke="#fff4ad" opacity=".6" stroke-width="8" stroke-dasharray="8 10" d="M0 135H700M230 85H470M230 102H470"/>
    ${[0,4,1,3,2].map(spectator).join('')}
    ${Array.from({length:37},(_,i)=>`<g transform="translate(${(i*3497+9)%694} 0)">
      <rect class="lx-paper" y="-12" width="5" height="11" fill="${['#ffcc52','#56eedf','#ff8176','#ffffca'][i%4]}"
       style="--beat:${2+i%9*.12}s;--lag:-${(i*.73)%3}s"/>
    </g>`).join('')}
  </svg>`
}

export function mountResult(root:HTMLElement){
  const el=document.createElement('div')
  el.id='lx-result'
  el.hidden=true
  el.setAttribute('role','status')
  el.innerHTML='<small></small><strong></strong><p></p><div></div>'
  root.append(el)
  const art=el.querySelector('div')!
  let showing:FlightCall|undefined,language=false
  return (task:FlightCall|undefined,title:string,en:boolean,time:string)=>{
    if(!task?.showResult){
      el.hidden=true
      showing=undefined
      return
    }
    el.hidden=false
    if(showing===task&&language===en)return
    showing=task
    language=en
    el.dataset.outcome=task.failed?'failed':'won'
    el.querySelector('small')!.textContent=title+'　/　'+time
    el.querySelector('strong')!.textContent=task.failed?(en?'Mission failed':'任务失败'):(en?'Mission complete':'任务完成')
    el.querySelector('p')!.textContent=task.timedOut?
      (en?'Time is up. We believe in you! Press F2 to retry.':'时间耗尽。别灰心，同学！按 F2 再试一次。'):task.failed?
      (task.kind==='storm'?(en?'Armor depleted. Press F2 → 4 to regroup.':'装甲耗尽，防守中断。整备后按 F2 → 4 重新挑战！'):
      (en?'Armor depleted. We’re with you! Press F2 → 3 to retry.':'装甲耐久耗尽。我们给你加油！按 F2 → 3 重新挑战。')):thanks[task.kind][en?1:0]
    if(!art.firstChild)art.innerHTML=crowd()
  }
}
