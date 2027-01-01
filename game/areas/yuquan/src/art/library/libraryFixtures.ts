import {PI,sin,cos} from '../../math'
import type {Layout} from '../../world/buildings/library'
import {RoomKit as Kit,ink,ash,teak,timber,pale,jade,brass,flower} from './libraryKit'
import {articles,textbook} from './libraryShelves'

function steelGate(k:Kit,v:Layout){
  const {u,d,base:y,h,l}=v
  if(v.kind==='turnstile'){
    k.box(u,y+h*.5,d,.171,h,l,'#859299')
    for(const a of [-1,1]){
      k.box(u+a*.088,y+.517,d,.035,.933,l*.73,'#bfc3c2')
      k.box(u+a*.096,y+.552,d,.031,.761,l*.127,'#68767a')
    }
    k.box(u,y+.937,d,.215,.21,l+.013,'#344345')
    k.light(u,y+.931,d-.541,.118,.026,.012,'#69ffb8')
    k.box(u,y+1.063,d-.332,.164,.054,.229,ash)
    k.light(u,y+1.093,d-.332,.113,.013,.146,'#b8ffff')
    k.print(u,y+.71,d-.542,.087,.113,'↑','#63ffce',ink)
  }else{
    k.pole(u,y,d,.088,.978,'#a2aba8',.083)
    k.pole(u,y+.973,d,.089,.098,ink)
    k.glass.box(u,y+.579,-d,v.id===1?.972:.134,.757,v.id===1?.112:1.007,'#9fc3bb')
  }
  k.contact(u,y,d,.321,1.193)
}

function reception(k:Kit,v:Layout){
  const {u,d,w,l,base:y,h}=v
  const front=d-l*.5,local=v.kind==='sideDesk'
  k.box(u,y+.435,d,w-.096,.874,l-.04,local?teak:'#ccb799')
  k.box(u,y+.086,d,w-.018,.154,l,'#4f4338')
  for(let a=-w*.5+.136;a<w*.5-.121;a+=.136)k.box(u+a,y+.527,front,.073,.733,.07,local?timber:'#d8c2a2')
  k.box(u,y+h-.112,d,w,.131,l+.042,ash)
  k.box(u,y+h-.035,d,w+.11,.089,l+.109,'#f1e7d5')
  k.light(u,y+h-.157,front-.047,w-.133,.036,.044,'#ffe4ac')
  const label=local?v.id===411?'411  查收查引取件':v.id===1?'服务咨询':'入 馆 咨 询':'流 通 借 阅　 ·　200'
  k.print(u,y+.543,front-.046,local?1.968:3.459,.387,label,pale,local?ink:jade)
  for(const off of local?[.953]:[-3.63,-1.973,1.973,3.63]){
    k.box(u+off,y+h+.132,d+.225,.052,.232,.064,ink)
    k.box(u+off,y+h+.034,d+.223,.323,.035,.235,'#1f1f1e')
    k.box(u+off,y+h+.317,d+.222,.534,.324,.062,'#262929')
    k.light(u+off,y+h+.317,d+.257,.514,.311,.006,'#79939c')
    k.box(u+off,y+h+.324,d+.179,.11,.038,.024,'#b6c1ba')
    k.box(u+off,y+h+.05,d-.317,.229,.092,.367,'#485961')
    k.light(u+off,y+h+.098,d-.317,.096,.011,.132)
  }
  k.box(u-.35,y+h+.096,d-.299,.497,.183,.039,ash)
  k.print(u-.35,y+h+.096,d-.321,.495,.176,local?'请咨询':'借还书',ink,'#f0eae0')
  for(let j=0;j<3;j++)textbook(k,u+.371,y+h+.012+j*.05,d-.171,j,j*.26)
}

function foldingScreen(k:Kit,v:Layout){
  const {u,d,base:y}=v
  for(let i=-1;i<=1;i++){
    const a=i*.529
    const x=u+i*.817,z=d+i*i*.223
    for(const side of [-1,1])k.box(x+side*.419*cos(a),y+1.139,z+side*.419*sin(a),.054,2.183,.067,teak,a)
    for(const off of [.085,.459,1.45,2.194])k.box(x,y+off,z,.889,.069,.064,teak,a)
    k.box(x,y+1.823,z,.792,.722,.071,'#f4ead6',a)
    k.box(x,y+.274,z,.792,.326,.071,'#f4ead6',a)
    for(let j=-8;j<=8;j++){
      const offset=j*.046,t=.054*cos(j*.442)
      k.box(x+offset*cos(a),y+.947+t,z+offset*sin(a),.023,.971,.083,'#463426',a)
      for(const side of [-1,1])k.box(x+offset*cos(a),y+.947+t+side*.517,z+offset*sin(a),.046,.153,.083,teak,a)
    }
  }
}

function directory(k:Kit,v:Layout){
  const {u,d,base:y,w}=v
  k.box(u,y+1.133,d,w,2.262,.199,'#7c7361')
  k.box(u,y+1.119,d-.098,w-.028,2.254,.031,'#d6cab7')
  k.box(u,y+1.476,d-.121,w-.091,1.409,.014,'#faf4da')
  for(let i=0;i<7;i++)for(let j=0;j<7;j++){
    if((i+j)%2)continue
    k.pole(u+(i-3)*.061,y+.191+j*.061,d-.116,.015,.019,ash,.02,5)
  }
  for(const [i,label] of ['5F　报 刊','4F　参 考','3F　自 修','2F　借 还','1F　入 口'].entries()){
    k.print(u,y+2.045-i*.253,d-.139,.539,.129,label,ink,'#ede4cf')
    for(const n of [0,1])k.box(u-.024*n,y+1.958-i*.253-n*.035,d-.131,.401-n*.054,.011,.012,ash)
  }
}

function elevator(k:Kit,v:Layout){
  const {u,d,base:y,w,l,h,level}=v
  // The ground floor opens into the entrance hall. Upper storeys open
  // the other way, with the call panel on the reader's right on each.
  const dir=level===1?-1:1,face=d+dir*l*.5,angle=level===1?0:PI
  const call=u-dir*1.403,marker=u+dir*1.404
  k.box(u,y+h*.5,d,w,h,l,'#c5b7a4')
  k.box(u,y+1.111,face+dir*.014,2.169,2.222,.039,'#2f383b')
  for(const side of [-1,1]){
    const x=u+side*.506
    // Separate door leaves, a dark centre seam and folded metal jambs.
    k.box(x,y+1.107,face+dir*.037,.994,2.171,.032,'#9da6a7')
    k.box(x+side*.465,y+1.107,face+dir*.056,.05,2.17,.009,'#b6c0bf')
    k.box(x-side*.475,y+1.107,face+dir*.056,.018,2.17,.009,'#778488')
    k.box(x,y+.111,face+dir*.059,.986,.119,.018,'#7a8386')
    k.box(u+side*1.084,y+1.12,face+dir*.066,.103,2.24,.144,ash)
    k.box(u+side*1.081,y+1.12,face+dir*.141,.091,2.24,.016,'#b0b2aa')
    k.box(u+side*1.16,y+1.126,face+dir*.032,.017,2.25,.068,brass)
  }
  k.box(u,y+.014,face+dir*.089,2.161,.026,.194,'#636867')
  k.box(u,y+2.232,face+dir*.077,2.289,.091,.16,'#a8adac')
  k.light(u,y+2.183,face+dir*.106,1.992,.025,.075,'#fff2c9')
  k.box(u,y+2.405,face+dir*.023,1.311,.244,.058,ink)
  k.print(u,y+2.405,face+dir*.058,1.272,.231,'电梯  1–5F','#c0fff4',ink,angle)
  k.box(marker,y+1.68,face+dir*.032,.701,.437,.072,brass)
  k.print(marker,y+1.68,face+dir*.075,.664,.39,level+'F',pale,jade,angle)
  k.box(call,y+1.212,face+dir*.033,.213,.573,.079,ash)
  k.box(call,y+1.212,face+dir*.076,.178,.537,.015,'#9da6a7')
  k.light(call,y+1.391,face+dir*.089,.106,.052,.015,'#75ffeb')
  for(const side of [-1,1]){
    if(level===1&&side<0||level===5&&side>0)continue
    const button=y+1.158+.079*side
    k.box(call,button,face+dir*.091,.116,.11,.024,ink)
    k.light(call,button,face+dir*.107,.069,.059,.011,'#fff7d3')
  }
  k.glowPatch(u,y+.019,face+dir*.683,2.712,1.317,'#ffead3')
}

export function fitting(k:Kit,v:Layout){
  const {u,d,level,w,l,h,base:y,kind,id}=v
  const near=d-l*.5,front=near-.026
  if(kind==='shelf'||kind==='chairTable'||kind==='group'||kind==='newspaper'){articles(k,v);return}
  if(kind==='partition'){
    if(id===2||id===3)return
    if(id===1){
      k.glass.box(u,y+h*.5,-d,w,h,l,'#aaccd2')
      for(let j=0;j<=5;j++)k.box(u,y+h*.5,near+j*l/5,.13,h,.057,ink)
      for(const a of [.17,1.056,h-.174])k.box(u,y+a,d,.13,.044,l,ink)
      return
    }
    // The two long side partitions terminate inside the slanted lobby wall.
    // Keep their far ends and the physical boundary of the closed bays.
    const trim=level===1&&near<0&&l>w ? .23-near : 0
    const centre=d+trim/2,length=l-trim
    k.box(u,y+h*.5,centre,w,h,length,'#eae5d9')
    k.box(u,y+.096,centre,w+.024,.191,length+.024,'#574942')
    k.box(u,y+h-.244,centre,w+.046,.083,length+.046,'#c5bcae')
    return
  }
  if(kind==='balcony'){
    if(w<.2&&h>2)return // side of a flight, rendered as a sloping rail
    const n=Math.ceil((w+l)/1.226)
    const dx=w>l?(w-.031)/n:0,dz=w>l?0:(l-.031)/n
    for(let i=0;i<=n;i++)k.pole(u+dx*(i-n*.5),y,d+dz*(i-n*.5),.034,h,ash)
    k.box(u,y+h,d,w+.02,.079,l+.02,teak)
    k.box(u,y+.153,d,w,.237,l,'#c5b5a0')
    k.glass.box(u,y+h*.556,-d,w,.828,l,'#90b2ae')
    return
  }
  if(kind==='column'){
    k.box(u,y+h*.5,d,w,h,l,'#e0cfc0')
    for(let i=0;i<3;i++){
      k.box(u,y+.21+.934*i,d,w+.017,.034,l+.017,'#cdb7a4')
      k.box(u,y+h-.144-.061*i,d,w+.064,.042,l+.064,ash)
    }
    k.box(u,y+.089,d,w+.057,.178,l+.057,'#433739')
    k.contact(u,y,d,w,l);return
  }
  if(kind==='turnstile'||kind==='stand'){steelGate(k,v);return}
  if(kind==='pot'){flower(k,u,y,d,h);k.contact(u,y,d,w,l);return}
  if(kind==='desk'||kind==='sideDesk')reception(k,v)
  if(kind==='directory')directory(k,v)
  if(kind==='screen')foldingScreen(k,v)
  if(kind==='sofa'||kind==='bench'){
    const n=Math.round(w/.836),color=level===1?'#865340':level===2?'#637986':'#7c5a50'
    for(let j=0;j<n;j++){
      const x=u+(j-(n-1)*.5)*w/n
      for(const a of [-1,1])for(const b of [-1,1])k.pole(x+a*.272,y,d+b*.3,.027,.146,'#85827c')
      k.box(x,y+.253,d,w/n-.012,.367,l-.052,level===1?'#5f3c32':ash)
      k.box(x,y+.421,d-.074,w/n-.031,.116,l-.126,color)
      k.box(x,y+.703,d+.278,w/n-.027,.541,.271,color)
      k.box(x,y+.897,d+.311,w/n-.035,.176,.234,color)
    }
  }
  if(kind==='case'){
    k.box(u,y+h*.308,d,w,h*.616,l-.082,'#816047')
    k.box(u,y+h*.596,d,w+.022,.063,l,'#d4b683')
    k.glass.box(u,y+h*.803,-d,w,h*.397,l,'#a1c4cd')
    for(const a of [-1,1])for(const b of [-1,1])k.box(u+a*(w*.5-.019),y+h*.8,d+b*(l*.5-.018),.033,h*.397,.033,brass)
    for(let i=-3;i<=3;i++)textbook(k,u+i*.392,y+h*.626,d,Math.abs(i+id),i*.121)
    k.print(u,y+.369,front,1.486,.262,level===1?'玉 泉 记 忆':'馆 藏 推 荐',pale,teak)
  }
  if(kind==='lift')elevator(k,v)
  if(kind==='printer'||kind==='catalogue'){
    const printer=kind==='printer'
    k.box(u,y+.489,d,w,.957,l-.104,printer?'#cfceca':'#a69885')
    k.box(u,y+.856,d,w+.047,.083,l,ink)
    for(const a of printer?[0]:[-.457,.457]){
      k.box(u+a,y+1.236,d,.672,.473,.124,ash)
      k.light(u+a,y+1.236,d-.074,.618,.426,.03,'#b7e2ea')
      k.print(u+a,y+1.259,d-.092,.574,.143,printer?'自助打印':'馆藏查询',pale,jade)
      k.box(u+a,y+.924,d-.281,.492,.057,.152,ink)
      k.box(u+a,y+.52,near-.008,.477,.143,.059,ink)
    }
  }
  if(kind==='board'){
    for(const s of [-1,1])k.pole(u+s*.45,y,d,.054,1.354,ash)
    k.box(u,y+1.387,d,w,1.233,.118,teak)
    k.print(u,y+1.758,d-.07,1.459,.284,'入 馆 须 知',ink,pale)
    for(let n=0;n<6;n++)k.box(u,y+1.473-.104*n,d-.063,1.226-n*.047,.047,.021,'#cfae7e')
  }
  if(kind==='stanchion'){
    for(const s of [-1,1]){
      k.pole(u+s*w/2,y,d,.201,.056,ash)
      k.pole(u+s*w/2,y+.03,d,.047,.901,brass)
    }
    k.box(u,y+.821,d,w,.063,.033,'#932f35')
  }
  k.contact(u,y,d,w,l)
}
