import * as T from 'three'
import {Art,painted,pi} from './art'
import {ground} from './campus'
import {staff,stories,type Desk,type Issue} from './gazette'

const wood='#82472c',cedar='#ac7445',brass='#dbab64',ink='#1b3736',ivory='#fff1ce'
const green='#236358',wine='#96392a'
const type='"Songti SC",STSong,SimSun,serif'

// The same choices that appear in the archive determine the two broadsides
// pinned to the stand. A replacement is hung only on actual publication.
function broadside(i:number,issue?:Issue){
  const story=stories[i?'bookcart':'promptbook']
  return painted(416,544,c=>{
    const accent=i?'#285754':'#9b3722'
    c.fillStyle=ivory;c.fillRect(0,0,416,544)
    c.strokeStyle=accent;c.lineWidth=4;c.strokeRect(14,14,388,516)
    c.fillStyle=accent;c.textAlign='center'
    c.font='bold 65px '+type;c.fillText('山 窗',207,86)
    c.fillRect(32,104,352,4)
    c.font='bold 27px '+type
    c.fillText('第 '+story.issue+' 期　·　'+story.section,207,148)
    if(!issue){
      c.setLineDash([8,9]);c.strokeRect(48,188,320,274)
      c.font='bold 51px '+type;c.fillText('征 稿',208,292)
      c.font='bold 32px '+type;c.fillText(story.name+'  采访中',208,373)
      return
    }
    const headline=story.answers[issue.reply].headline[issue.title]
    c.fillStyle=ink
    const vertical=issue.layout===1,left=vertical?118:38,top=vertical?182:257
    c.font='bold 46px '+type
    if(vertical)Array.from(headline).forEach((a,j)=>c.fillText(a,73,218+45*j))
    else c.fillText(headline,208,224,354)
    const w=380-left,h=vertical?172:123
    c.fillStyle=accent;c.fillRect(left,top,w,h)
    c.save()
    c.translate(left+w/2,top+h/2);c.scale(Math.min(w*.003,h*.006),h*.006)
    c.fillStyle=ivory
    if(i){
      c.fillRect(-133,-36,266,90)
      c.beginPath();c.moveTo(-64,-30);c.lineTo(0,-78);c.lineTo(64,-30);c.fill()
      c.fillStyle=accent
      for(let n=-3;n<=3;n++)c.fillRect(n*36-10,-19,20,73)
    }else{
      c.fillRect(-71,-28,142,92);c.fillRect(83,-54,45,118)
      c.beginPath();c.moveTo(-81,-28);c.lineTo(0,-73);c.lineTo(81,-28);c.fill()
      c.fillStyle=accent
      c.beginPath();c.arc(0,10,32,pi,0);c.fill();c.fillRect(-32,10,64,54)
    }
    c.restore()
    const head=top+h+29
    c.fillStyle=ink
    for(let k=0;k<2;k++)for(let j=0;head+j*16<501;j++)
      c.fillRect(left+k*(w+14)/2,head+j*16,w/2-(j%4?9:32),6)
  })
}

// Local u runs left to right as seen by a visitor. v points at the visitor.
// Flat plinths stop wheels and feet from hanging over the slope by the library.
function stall(a:Art,s:Desk){
  const y=ground(s.x,s.z),angle=s.face>0?0:pi
  const frame=(u:number,h:number,v:number)=>[s.x+u*s.face,y+h,s.z+v*s.face]
  function box(u:number,h:number,v:number,w:number,height:number,d:number,color:string,mat?:T.Material){
    const [x,t,z]=frame(u,h,v)
    a.box(x,t,z,w,height,d,color,mat)
  }
  function rod(p:number[],q:number[],d:number,color:string){a.rod(p,q,d,color)}
  function panel(u:number,h:number,v:number,w:number,height:number,map:T.Texture){
    const [x,t,z]=frame(u,h,v)
    const material=a.panel(x,t,z,w,height,map,angle)
    material.transparent=false
    material.emissive.set('#555448')
    material.emissiveMap=map
    return material
  }
  function book(u:number,h:number,v:number,w:number,height:number,d:number,color:string){
    box(u,h+height*.5,v,w,height,d,ivory)
    for(const k of [0,height])box(u,h+k,v,w+.013,.009,d+.013,color)
    box(u,h+height*.5,v+d/2,w+.01,height,.01,color)
    box(u-w*.26,h+height*.5,v+d/2+.009,w*.07,height,.006,brass)
  }
  function placard(text:string,u:number,h:number,v:number,w:number,height:number,color:string){
    panel(u,h,v,w,height,painted(640,144,c=>{
      c.fillStyle=color;c.fillRect(0,0,640,144)
      c.fillStyle=c.strokeStyle=ivory;c.lineWidth=4;c.strokeRect(10,10,620,124)
      c.font='bold 82px '+type;c.textAlign='center';c.textBaseline='middle'
      c.fillText(text,320,77,546)
    }))
  }
  box(0,-.14,0,s.w,.32,s.d,'#817760',a.stone)
  box(0,.018,0,s.w-.02,.025,s.d-.02,cedar)
  for(let j=1;j<10;j++)box((j/10-.5)*s.w,.034,0,.008,.008,s.d,wood)
  const press=s.id==='press',stage=s.id==='promptbook'
  const accent=press?green:stage?wine:'#204859'
  if(!press){
    const x=-.72,width=1.53
    for(const k of [-1,1])for(const v of [-.29,.29]){
      const u=x+k*.641
      box(u,.49,v,.073,.84,.075,ink)
      if(stage)continue
      a.part('post',s.x+u,y+.128,s.z+v,.195,.075,.195,ink,a.solid,
        new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),pi/2))
      box(u,.14,v,.06,.084,.107,brass)
    }
    for(const h of [.25,.82])box(x,h,0,width,.061,.81,cedar)
    box(x,.66,.366,width,.264,.046,accent)
    placard(stage?'山窗  ·  剧社':'山窗  ·  书车',x,.66,.392,1.17,.234,accent)
    if(stage){
      // A clapboard, sheaf of cue cards and bound prompt book.
      box(-1.18,1.068,-.113,.434,.35,.061,ink)
      for(let j=0;j<7;j++)box(-1.36+j*.06,1.278,-.113,.06,.063,.065,j%2?ivory:ink)
      for(let j=0;j<4;j++)box(-1.18,1.174-j*.065,-.079,.364,.009,.006,ivory)
      for(const h of [.9,.935,.97])box(-.758,h,.173,.25,.026,.266,ivory)
      book(-.382,.86,.02,.35,.07,.51,wine)
      for(let k=0;k<3;k++)book(-.54,.284+.065*k,.01,.59,.062,.45,[ink,green,wood][k])
      for(let k=0;k<3;k++)rod(frame(-1.32+k*.11,.32,-.23),frame(-1.32+k*.11,.32,.31),.101,ivory)
    }else{
      for(const h of [.285,.86])for(let k=0;k<(h<.5?18:12);k++){
        const u=-1.35+k*.062,height=.23+(k*17%9)*.013
        box(u,h+height/2,-.047,.059,height,.427,[wine,ink,green,'#b97645','#446b78'][k%5])
        for(const y of [.048,.186])box(u,h+y,.1715,.052,.008,.01,brass)
      }
      for(let i=0;i<3;i++)book(-.363,.86+.061*i,.025,.462,.052,.324,[green,ink,wine][i])
      for(const v of [-.31,.31])rod(frame(-1.36,.82,v),frame(-1.6,1.11,v),.052,brass)
      rod(frame(-1.6,1.11,-.31),frame(-1.6,1.11,.31),.057,wood)
    }
    // A folding sign, with the event name printed on each site.
    for(const u of [1.19,1.55])for(const v of [-.15,.41])
      rod(frame(u,.04,v),frame(u,.99,.13),.04,wood)
    box(1.37,.687,.224,.48,.673,.065,accent)
    panel(1.37,.69,.262,.445,.638,painted(240,344,c=>{
      c.fillStyle=accent;c.fillRect(0,0,240,344)
      c.fillStyle=ivory;c.font='bold 44px '+type;c.textAlign='center'
      c.fillText(stage?'剧社':'读书会',120,71)
      c.fillRect(22,96,196,3);c.fillText(stage?'今日':'旧书',120,166)
      c.font='bold 65px '+type;c.fillText(stage?'彩排':'交换',120,249)
      c.fillStyle=brass;c.fillRect(30,292,180,7)
    }))
    return
  }
  for(const k of [-1,1])for(const v of [-.76,.73]){
    box(k*1.836,1.249,v,.083,2.48,.079,wood)
    for(const h of [.19,2.18])box(k*1.836,h,v,.106,.108,.109,brass)
    rod(frame(k*1.836,2.029,v),frame(k*1.451,2.425,v),.058,cedar)
    rod(frame(k*1.836,2.394,v),frame(k*1.836,2.88,-.12),.074,wood)
  }
  // Striped pitched canopy, folded seams and brass tie-offs.
  for(const k of [-1,1]){
    const tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),s.face*k*.453)
    for(let i=-8;i<=8;i++){
      const u=i*.238,color=i%4===0?'#f0dfb2':i%2?green:'#2c7768'
      const [x,t,z]=frame(u,2.675,k*.519)
      a.box(x,t,z,.24,.054,1.195,color,a.solid,tilt)
      box(u,2.313,k*1.034,.24,.209,.047,color)
    }
    box(0,2.229,k*1.034,4.06,.029,.055,brass)
    box(k*1.84,2.43,0,.071,.085,2.04,cedar)
  }
  box(0,2.95,0,4.13,.069,.075,wood)
  box(0,2.254,1.075,1.98,.402,.068,ink)
  placard('山 窗　校 刊',0,2.254,1.116,1.93,.37,ink)
  box(0,2.178,-.795,3.65,.122,.06,green)
  box(-.844,1.09,-.265,1.76,1.845,.103,wood)
  for(let i=0;i<10;i++)box(-1.643+i*.177,1.09,-.198,.17,1.82,.041,cedar)
  for(const v of [.23,.72])for(const k of [-1,1])box(.83+k*.831,.457,v,.086,.857,.089,wood)
  box(.83,.86,.49,1.79,.087,.68,cedar)
  box(.83,.462,.749,1.74,.73,.07,wood)
  placard('乔禾　·　编辑台',.83,.489,.79,1.41,.3,green)
  for(let j=0;j<4;j++)book(1.36,.909+j*.043,.419,.399,.037,.409,[green,wine][j%2])
  box(.563,.911,.582,.36,.009,.322,ivory)
  rod(frame(.41,.927,.651),frame(.725,.927,.537),.014,wine)
  rod(frame(.113,.89,.52),frame(.113,1.374,.52),.03,brass)
  rod(frame(.113,1.374,.52),frame(.283,1.504,.52),.027,brass)
  a.part('stem',s.x+s.face*.283,y+1.493,s.z+s.face*.52,.233,.146,.211,green)
  a.part('orb',s.x+s.face*.283,y+1.414,s.z+s.face*.52,.132,.083,.123,'#fff2c3',a.lantern)
  for(let j=0;j<3;j++)for(let k=0;k<2;k++){
    const u=-1.47+.54*j,v=.288+k*.345
    // Bundles of folded papers, bound crosswise with coloured twine.
    const n=[4,3,5][j],top=.045+n*.147,tie=[wine,ink,green][j]
    for(let i=0;i<n;i++){
      box(u,.113+i*.147,v,.471,.137,.301,i%2?'#d6c69f':'#e5d7b9')
      box(u,.185+i*.147,v,.482,.012,.309,ivory)
    }
    box(u,top/2+.02,v,.025,top-.021,.317,tie)
    box(u,top/2+.02,v,.49,top-.02,.022,tie)
    box(u+.129,top-.074,v+.154,.132,.075,.01,tie)
    for(const h of [.063,.087])box(u+.129,top-h,v+.162,.096,.009,.008,ivory)
  }
  const pinned=[0,1].map(i=>{
    for(const k of [-1,1])box(-1.25+i*.813+k*.26,1.883,-.109,.054,.063,.063,brass)
    return {face:panel(-1.25+i*.813,1.395,-.16,.764,1,broadside(i)),last:undefined as Issue|undefined}
  })
  return (issues:Issue[])=>{
    pinned.forEach((pin,i)=>{
      const issue=issues.find(v=>v.topic===staff[i+1].id)
      if(issue===pin.last)return
      pin.last=issue
      pin.face.map?.dispose()
      pin.face.map=pin.face.emissiveMap=broadside(i,issue)
    })
  }
}
export function newsstand(a:Art){
  const post=stall(a,staff[0])!
  stall(a,staff[1]);stall(a,staff[2])
  return post
}
