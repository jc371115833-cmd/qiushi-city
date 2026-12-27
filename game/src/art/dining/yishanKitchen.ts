import * as T from 'three'
import {type Finish} from './yishanFinish'
import {type Geo,type Batch,canvasMap,basicMat,tint} from '../core/mesh'
import {xiaolehui} from '../retail/xiaolehui'
import {PI,rng,cos,sin} from '../../math'
import {yDeck,yStalls,queueBays,inner,rearEast,rearWest} from '../../world/dining/yishan'

const steel='#aab5b9',chrome='#d7e1e3',coal='#303033',panel='#f9f7f1'
const colours=['#b76128','#c7521c','#7b9f39','#eabe62','#ddb759','#a93020','#e0dac3','#589246']
export function kitchenSigns(){
  const map=canvasMap(1024,1024,c=>{
    yStalls.forEach(({name,upper},i)=>{
      const x=i%2*512,y=Math.floor(i/2)*160
      const local=name==='小乐惠',grd=c.createLinearGradient(x,y,x,y+160)
      grd.addColorStop(0,upper?'#ffb311':'#143952')
      grd.addColorStop(.57,upper?'#ffca1e':'#176481')
      grd.addColorStop(1,upper?'#ffd551':'#307fa4')
      if(local){
        const gold=c.createLinearGradient(x,y,x,y+160)
        gold.addColorStop(0,'#ffc01a');gold.addColorStop(.46,'#e79305');gold.addColorStop(1,'#ffd420')
        c.fillStyle=gold;c.fillRect(x,y,512,160)
        c.fillStyle='#79410026'
        for(let i=0;i<512;i+=2)c.fillRect(x+i,y,.68,160)
        c.save()
        c.textAlign='center';c.textBaseline='middle';c.font='bold 89px KaiTi, STKaiti, serif'
        c.shadowColor='#ffffb8';c.shadowBlur=11;c.fillStyle='#fffdeb'
        c.save();c.translate(x+256,y+87);c.scale(.481,1)
        c.fillText('小 乐 惠',0,0,336)
        c.restore();c.restore();return
      }
      c.fillStyle=grd;c.fillRect(x,y,512,160)
      c.fillStyle='#ffffff25';c.beginPath()
      c.moveTo(x,y+140);c.lineTo(x+464,y);c.lineTo(x+496,y)
      c.lineTo(x+337,y+83);c.lineTo(x+104,y+160);c.fill()
      c.textAlign='center';c.textBaseline='middle'
      c.fillStyle=upper?'#633316':'#f3feff'
      c.font='bold 62px "Microsoft YaHei",sans-serif'
      c.fillText(name.split('').join(' '),x+256,y+82,397)
      c.fillRect(x+29,y+79,24,3);c.fillRect(x+459,y+79,24,3)
    })
    // Reuse the empty atlas corner for the counter terminal.
    c.fillStyle='#f0ffff';c.fillRect(0,800,1024,224)
    c.fillStyle='#397a9c';c.fillRect(783,810,237,28)
    c.fillStyle='#564536'
    for(let i=0;i<10;i++){
      const x=785+i%5*46,y=865+Math.floor(i/5)*69
      c.fillStyle='#ded4ba';c.fillRect(x,y-18,43,38)
      c.beginPath();c.ellipse(x+21,y,18,14,0,0,PI*2)
      c.fillStyle=colours[i%colours.length];c.fill()
      c.fillStyle='#49535b';c.fillRect(x+6,y+26,30,4)
      c.fillStyle='#d4993d';c.fillRect(x+15,y+35,12,3)
    }
    c.fillStyle='#194a69';c.font='bold 74px "Microsoft YaHei"'
    c.fillText('￥',134,872);c.font='bold 46px "Microsoft YaHei"';c.fillText('收 银 台',134,956)
    c.fillStyle='#306278';c.fillRect(290,805,481,211)
    c.fillStyle='#f0fff7';c.font='bold 54px "Microsoft YaHei"';c.fillText('餐 具 回 收',537,916)
  })
  return basicMat({map,fog:false})
}
function station(b:Batch,f:Finish,y:number,x:number,seed:number){
  const g=b.get(f.mat),bright=b.get(f.lamp),glass=b.get(f.glass),rnd=rng(1523+seed*392)
  const up=y>0
  const box=(du:number,h:number,d:number,w:number,l:number,r:number,col:string)=>
    g.box(x+du,y+h,-d,w,l,r,col)
  box(0,1.46,26.195,3.992,2.803,.223,'#edeae2')
  for(let i=-5;i<=5;i++)box(i*.351,1.626,26.075,.009,2.569,.027,'#bfc0b6')
  for(let i=0;i<6;i++)box(0,.78+i*.344,26.069,3.976,.008,.016,'#bfbdba')
  box(0,1.014,25.814,3.903,.103,.593,steel)
  box(-.483,2.136,25.784,2.749,.56,.661,steel)
  box(-.483,1.892,25.791,2.776,.034,.686,chrome)
  for(let j=0;j<6;j++)box(-1.631+j*.343,1.997,25.452,.276,.113,.013,'#747570')
  for(const u of [-1.385,-.75,.594]){
    const h=.274+rnd()*.227
    g.pole(x+u,y+1.08,-25.719,.207,.229,h,steel,10)
    g.pole(x+u,y+1.08+h,-25.719,.237,.083,.064,chrome,10)
    box(u,1.16+h,25.719,.114,.044,.05,coal)
  }
  box(1.301,1.359,25.942,.769,2.61,.732,'#969c9e')
  for(let i=0;i<2;i++){
    box(1.301,.692+i*1.121,25.566,.705,1.074,.049,'#7d868a')
    box(1.053,.68+i*1.121,25.503,.036,.461,.049,chrome)
  }
  box(0,.552,24.672,3.99,.949,.904,'#f1eee6')
  box(0,.163,24.596,3.993,.145,.762,'#686456')
  box(0,1.045,24.648,3.994,.096,1.003,steel)
  box(0,1.01,24.115,3.997,.039,.161,chrome)
  box(0,.769,24.152,3.998,.021,.096,chrome)
  box(0,1.726,24.539,3.867,.044,.538,steel)
  for(const u of [-1.611,0,1.611])box(u,1.392,24.322,.039,.662,.041,chrome)
  glass.box(x,y+1.493,-24.335,3.247,.428,.014,'#ceebf0')
  for(let j=0;j<3;j++){
    const u=(j-1)*.748
    g.pole(x+u,y+1.968,-24.501,.011,.014,.441,coal,5)
    g.pole(x+u,y+1.87,-24.501,.173,.058,.186,up?'#e29c40':steel,12)
    bright.pole(x+u,y+1.861,-24.501,.138,.133,.027,'#fff2c7',12)
  }
  bright.box(x,y+1.683,-24.575,2.773,.022,.068,'#ffefc3')
  for(let k=0;k<6;k++){
    const u=-1.345+k*.439
    const dish=colours[(k+seed*3)%colours.length]
    box(u,1.124,24.571,.428,.061,.545,chrome)
    box(u,1.156,24.571,.385,.011,.486,'#777471')
    box(u,1.174,24.571,.361,.036,.479,dish)
    for(let a=0;a<11;a++){
      const xx=x+u+(rnd()-.5)*.268,z=-24.556+(rnd()-.5)*.393
      g.box(xx,y+1.197+rnd()*.034,z,.064+rnd()*.043,.052,.083,
        a<9?tint(dish,.638+rnd()*.735):a===10?'#74a64c':'#e8b644',rnd()*PI)
    }
    g.rod([x+u,y+1.221,-24.664],[x+u-.041,y+1.266,-24.977],.021,.014,chrome,5)
  }
  // Cash register, card reader and a short stack of trays.
  box(1.298,1.186,24.197,.392,.093,.318,coal)
  box(1.298,1.315,24.242,.073,.235,.057,steel)
  box(1.298,1.452,24.182,.38,.229,.093,'#30343b')
  bright.box(x+1.298,y+1.452,-24.132,.339,.181,.009,'#295674')
  for(let i=0;i<3;i++)bright.box(x+1.23,y+1.401+i*.046,-24.121,.116+i*.051,.013,.009,'#84cad5')
  for(let i=0;i<7;i++)box(1.393,1.116+i*.026,24.751,.386,.017,.487,i%2?chrome:'#8e9697')
  for(const u of [-1.51,1.516])bright.box(x+u,y+2.354,-24.616,.764,.052,.096,'#fff4dc')
}
function belt(g:Geo,u:number,y:number){
  for(const s of [-1,1]){
    const x=u+1.118*s
    for(const d of [22.313,23.895]){
      g.pole(x,y+.086,-d,.187,.162,.033,coal,12)
      g.pole(x,y+.117,-d,.03,.025,.885,coal,8)
      g.pole(x,y+.972,-d,.055,.055,.135,coal,8)
    }
    g.box(x,y+1.035,-23.102,.021,.072,1.604,'#212020')
  }
}

export function kitchen(b:Batch,f:Finish,signs:T.Material,upper:boolean){
  const g=b.get(f.mat),display=b.get(signs),bright=b.get(f.lamp)
  const y=upper?yDeck:0,span=upper?8:12
  const card=(x:number,mid:number,z:number,w:number,h:number,l:number,t:number,r:number,bottom:number)=>{
    const a=x-w/2,v=y+mid-h/2
    display.quad([a,v,z],[a+w,v,z],[a+w,v+h,z],[a,v+h,z],'#ffffff',
      [l/1024,1-bottom/1024,r/1024,1-t/1024])
  }
  for(const [i,t] of yStalls.entries()){
    if(upper!==!!t.upper)continue
    const x=t.u,u=i%2*512,v=Math.floor(i/2)*160
    if(t.name==='小乐惠')xiaolehui(b,f,x,card)
    else station(b,f,y,x,i)
    g.box(x,y+2.63,-24.356,3.982,.546,.381,upper?'#bc7612':coal)
    g.box(x,y+2.889,-24.157,3.976,.044,.111,coal)
    card(x,2.615,-24.144,3.923,.487,u+3,v+3,u+509,v+157)
    if(i%2===0){
      g.box(x+1.968,y+2.657,-22.508,.053,.633,.611,'#b7bcbc')
      g.box(x+1.846,y+2.678,-22.162,.572,.596,.105,panel)
      card(x+1.846,2.678,-22.106,.566,.592,6,802,259,1019)
    }
  }
  for(const x of queueBays)if(upper)belt(g,x,y)
  const fascia=upper?3.142:3.421
  g.box(0,y+fascia,-23.977,48.449,upper?.461:1.018,2.549,'#f0f1eb')
  g.box(0,y+2.906,-23.702,47.995,.054,2.143,panel)
  for(let k=-11;k<=11;k++){
    const x=k*2
    g.box(x,y+fascia,-22.697,.013,upper?.584:1.092,.019,'#aea898')
    if(Math.abs(x)%4!==0){
      g.pole(x,y+2.788,-23.459,.072,.071,.056,steel,8)
      bright.pole(x,y+2.776,-23.459,.053,.052,.027,'#fff9e3',8)
    }
  }
  for(const sign of [-1,1]){
    const a=span,b=upper&&sign===1?rearEast:!upper&&sign===-1?-rearWest:inner.edge
    const u=sign*(a+b)/2
    g.box(u,y+1.543,-25.811,b-a,3.105,2.238,panel)
    g.box(u,y+.136,-24.641,b-a,.118,.133,coal)
    // Retrieval bay and return cart just to either side of the hot line.
    const x=sign*(a+1.947)
    g.box(x,y+.616,-24.313,3.124,1.049,.736,upper?'#a39a88':'#605957')
    g.box(x,y+1.143,-24.298,3.204,.084,.827,steel)
    g.box(x,y+1.686,-24.698,2.979,.988,.156,'#686762')
    card(x,2.46,-24.587,1.963,.496,293,808,769,1011)
    for(let j=-4;j<=4;j++){
      const u=x+.331*j
      g.box(u,y+1.236,-24.398,.274,.077,.391,chrome)
      g.pole(u,y+1.272,-24.401,.139,.113,.043,panel)
    }
    if(b-a<7)continue
    g.box(sign*(a+5.99),y+1.259,-24.612,2.161,2.358,.164,'#a3adb1')
    for(const s of [-1,1]){
      const v=sign*(a+5.99)+s*.498
      g.box(v,y+1.241,-24.516,.977,2.308,.051,'#6e7575')
      g.box(v,y+1.669,-24.483,.836,1.242,.036,'#354650')
      g.box(v-s*.35,y+1.168,-24.379,.029,.616,.035,chrome)
    }
    g.box(sign*(a+5.99),y+2.625,-24.564,.573,.176,.152,'#298555')
    for(const k of [-1,0,1])bright.box(sign*(a+5.99)+k*.144,y+2.615,-24.475,.064,.053,.029,'#b4edbe')
  }
  if(!upper){
    // The western annex is partitioned from the main hot line.
    g.box((rearWest-14.92)/2,2.246,-23.643,-rearWest-14.92,4.495,1.328,'#ebebdf')
    for(let i=0;i<4;i++){
      g.box(-18.926+i*1.015,1.822,-22.923,.936,2.271,.132,'#bfccc9')
      for(let j=0;j<9;j++)g.box(-18.926+i*1.015,.768+j*.26,-22.849,.933,.025,.05,chrome)
    }
  }
}

// Five ink-colour panels in the western snack room. Original schematic
// campus silhouettes, using the palette of the post-renovation mural.
export function westPanels(){
  const r=rng(445)
  const map=canvasMap(1280,512,c=>{
    const palette=['#2f728f','#218064','#bb6f8a','#eab31d','#ce6130']
    for(let i=0;i<5;i++){
      const v=palette[i]
      c.save();c.translate(256*i,0);c.beginPath();c.rect(0,0,256,512);c.clip()
      c.fillStyle=v;c.fillRect(0,0,256,512)
      c.fillStyle='#fff1d5aa';c.beginPath();c.arc(168,125,54,0,Math.PI*2);c.fill()
      for(let j=0;j<4;j++){
        c.beginPath();c.moveTo(-10,462)
        for(let x=-8;x<282;x+=8)c.lineTo(x,154+38*j+78*sin((x+70*j+i*120)*.013)+r()*17)
        c.lineTo(292,460);c.fillStyle=j%2?'#e5eeeb70':'#183c4860';c.fill()
      }
      const spire=i%2===0
      for(let j=0;j<(spire?3:1);j++){
        const h=327-j*65,u=224-j*52,l=126-u*.5
        c.fillStyle=i===4?'#914331':'#e4d0a9';c.fillRect(l,h-49,u,78)
        c.fillStyle='#2d3e43'
        for(let x=l+11;x<l+u-14;x+=19)c.fillRect(x,h-31,11,36)
        c.beginPath();c.moveTo(l-24,h-43);c.lineTo(l+25,h-69)
        c.lineTo(126,h-89);c.lineTo(l+u-24,h-68);c.lineTo(l+u+24,h-43);c.fill()
      }
      for(let j=0;j<350;j++){
        const x=r()*256,y=360-r()*102*cos(x*.013)**2+57*r()
        c.fillStyle=j%2?v:'#37523dc4';c.beginPath();c.arc(x,y,3+8*r(),0,Math.PI*2);c.fill()
      }
      c.fillStyle='#fffbd9';c.font='bold 28px KaiTi, serif';c.textAlign='center'
      c.fillText(['紫金港','玉泉','西溪','华家池','之江'][i],128,462)
      c.restore()
    }
  })
  return basicMat({map})
}
export function westRoom(b:Batch,f:Finish,art:Geo){
  const g=b.get(f.mat),metal='#626f70'
  art.quad([-27.26,1.077,-16.083],[-19.38,1.077,-16.083],[-19.38,3.976,-16.083],[-27.26,3.976,-16.083],'#ffffff')
  for(let j=0;j<=5;j++)g.box(-27.26+1.576*j,2.521,-16.076,.017,2.948,.046,'#d9d4c7')
  for(let j=0;j<16;j++)g.box(-15.551,2.144,-7.139-j*.586,.056,4.174,.049,metal)
  for(let j=0;j<9;j++)g.box(-15.555,.277+.479*j,-11.582,.063,.044,9.276,metal)
  for(const t of [-25.729,-22.705,-19.681,-17.134]){
    g.box(t,2.021,-4.874,2.148,2.952,.041,metal)
    g.box(t,2.013,-4.912,2.071,2.778,.044,'#344949')
    for(let i=0;i<9;i++)g.box(t-.088,3.011-i*.231,-4.945,1.278+.387*cos(t*i),.035,.014,'#ded5a4')
  }
  for(const x of [23.215,25.471,27.136]){
    g.box(x,1.568,-16.107,1.272,2.99,.138,metal)
    g.box(x,1.51,-16.019,1.118,2.885,.055,'#abac9d')
    g.box(x-.443,1.177,-15.958,.023,.464,.062,chrome)
    g.box(x,2.293,-15.971,.244,.32,.038,'#275061')
  }
}
