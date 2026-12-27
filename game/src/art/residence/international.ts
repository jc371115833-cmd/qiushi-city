import {intl,portal,bridgeTop,lobbyAxis,roofStanchions,collegeHeight as H} from '../../world/buildings/international'
import {Front,fronts} from '../core/front'
import {type Zone,windowPane,steel,chalk,soot,letters,contact,ledStrip} from '../retail/shopfront'
import {verticalText} from '../retail/yuguMarket'
import {cos,sin,TAU,rng} from '../../math'

const rose='#a47e77',sand='#dccabc',white='#f1e8da',trim='#686968'
const f=new Front(intl.a,intl.b)
const {left:L,right:R,sill:S,top:T}=portal
const X=lobbyAxis
// Main elevation measured against the front door and the brick reveals in
// Yuquan campus 37. The perforated bridge has two exposed return walls.
function body(k:Zone){
  const {g,brick,stucco,finish,steel:alloy}=k
  const rand=rng(308)
  const wing=(a:Front,left:number,right:number,front=false)=>{
    const width=right-left,m=(left+right)/2
    if(width<.08)return
    a.face(stucco,m,1.879,.009,width,3.758,sand,3.34)
    a.face(brick,m,(H+3.731)/2,0,width,H-3.731,rose,2.547)
    a.box(g,m,3.776,.069,width,.208,.163,'#bcac9d')
    a.box(g,m,.246,.031,width,.482,.108,'#91877f')
    for(let i=1;i<6;i++)a.face(finish,m,.624*i,.028,width,.019,'#a59081')
    if(width<3.11)return
    const n=Math.max(1,Math.round((width-(front?1.432:0))/(front?3.317:3.414)))
    const l=left+(front?1.514:.453),step=(right-l-.493)/n
    for(const y of [5.24,18.194])a.face(stucco,(l+right)/2,y,.023,right-l,.704,white,1.838)
    for(let i=0;i<n;i++){
      const u=l+step*(i+.5),w=step*.761
      if(front||i%2===0){
        a.face(stucco,u,11.829,.014,.486,15.723,white,2.71)
        a.face(stucco,u,19.167,.033,.621,.512,'#e0d8ce',2.71)
      }
      for(const y of [5.24,18.194]){
        for(const s of [-1,1]){
          const q=u+s*w*.314
          a.face(g,q,y,.055,w*.412,.612,'#e7e3db')
          a.face(k.pane,q,y,.102,w*.361,.478,'#7e898e')
          if(rand()<.19)awning(a,k,q,y,w*.389,.534)
        }
      }
      if(front){
        const q=left+.857
        if(!i)for(const y of [11.63,14.915,18.193]){
          a.face(g,q,y,.044,.614,.614,chalk)
          a.face(k.pane,q,y,.052,.479,.475,'#394650')
        }
      }
      for(let j=0;j<5;j++){
        const y=[2.062,8.288,11.623,14.921,21.016][j],h=j===0?2.114:j===4?2.188:2.274
        const span=j===0?step*.797:w
        a.face(g,u,y,.048,span+.115,h+.109,'#f0efea')
        windowPane(a,k,u,y,.072,span,h,rand()>.53)
        if(!j)continue
        if(j===4){
          a.face(g,u,y,.104,.087,h,white);continue
        }
        a.face(g,u,y,.105,span,.059,chalk)
        for(const s of [-1,1]){
          a.face(g,u+s*.195*span,y,.112,.053,h,chalk)
          a.face(g,u,y+s*.362,.106,span,.059,chalk)
          if(rand()<.271)awning(a,k,u+s*.351*span,y+.751,span*.296,.741)
        }
        a.box(finish,u,y-.346,.217,span,.044,.049,'#bebeb3')
        const count=front?10:5
        for(let t=0;t<=count;t++)a.face(finish,u+(t/count-.5)*span,y-.733,.221,.019,.73,'#696e6f')
      }
    }
  }
  for(const [i,a] of fronts(intl.p).entries()){
    if(i===11){wing(a,0,L);wing(a,R,a.len,true)}
    else if(i===1){const rear=new Front(a.start,bridgeTop[2]);wing(rear,0,rear.len)}
    else wing(a,0,a.len)
    a.box(g,a.len/2,H-.077,.002,a.len+.245,.157,.32,'#b1a395')
    a.box(alloy,a.len/2,H-.329,.064,a.len,.069,.112,'#77726c')
  }
  g.floor(intl.p,H-.177,'#797772')
  g.floor(bridgeTop,S,'#939193')
  const rear=new Front(bridgeTop[2],bridgeTop[3])
  rear.face(stucco,rear.len/2,S/2,0,rear.len,S,sand,3.64)
  rear.face(g,rear.len/2,S-.2,.011,rear.len,.388,'#aba497')
  for(let i=0;i<6;i++)for(const y of [2.186,5.616])
    windowPane(rear,k,(i+.5)*rear.len/6,y,.058,1.551,1.922,true)
  // Brick parapet with paired rows of five narrow openings and wrought rails.
  for(const a of [f,rear]){
    const offset=a===f?L:0,span=a===f?R-L:rear.len,m=offset+span*.5
    a.face(brick,m,(H+T)*.5,0,span,H-T,rose,2.547)
    a.box(g,m,T,.031,span,.163,.344,'#abafaa')
    for(const s of [-1,1])for(let i=-2;i<=2;i++){
      const u=m+s*4.36+i*1.238
      a.face(g,u,21.191,.049,.681,1.727,'#6a504a')
      a.face(k.pane,u,21.238,.067,.596,1.598,'#d0e4ef')
      a.box(finish,u,21.446,.098,.614,.059,.059,soot)
      for(const q of [-.235,0,.235])a.face(finish,u+q,20.961,.111,.046,.919,soot)
      for(const b of [-1,1])a.line(k.metal,[u+b*.23,20.6,.124],[u-b*.23,21.351,.124],.024,soot,4)
    }
  }
  f.box(g,(L+R)*.5,T+.078,-6.154,R-L,.168,12.46,'#a0998f')
  for(const a of [new Front(bridgeTop[0],bridgeTop[3]),new Front(bridgeTop[2],bridgeTop[1])]){
    a.face(stucco,a.len/2,(T+S)/2,0,a.len,T-S,'#bcafa3',2.482)
    for(let i=1;i<4;i++)for(const y of [9.614,12.884,16.184]){
      windowPane(a,k,i*a.len/4,y,.054,1.944,1.96)
    }
  }
  for(const u of [L-.129,R-.129])f.box(g,u,(T+S)/2,.011,.115,T-S,.154,trim)
  arcade(k)
}
function awning(a:Front,k:Zone,u:number,y:number,w:number,h:number){
  const q=u-w*.5,p=q+w,t=y+h*.5,b=y-h*.5
  k.finish.quad(a.at(q,b,.361),a.at(p,b,.361),a.at(p,t,.131),a.at(q,t,.131),'#536167')
  a.box(k.finish,u,b,.361,w,.049,.053,chalk)
  for(const x of [q,p])a.line(k.finish,[x,b,.361],[x,t,.131],.028,chalk,5)
}
function arcade(k:Zone){
  const {g}=k
  for(const [j,d] of [0,-5.772,-11.419].entries()){
    const m=9.793
    for(const s of [-1,1])f.box(g,m+s*3.974,13.2,d,.567,11.237,.563,white)
    f.box(g,m,18.501,d,.294,.861,.273,white)
    const pt=(i:number,depth:number,high=false)=>{
      const x=i/8
      return f.at(m+3.823*x,(17.19-.83*x*x)+(high?j?.331:1.072:0),depth)
    }
    const a=d+.231,b=d-.236
    for(let i=-8;i<8;i++){
      g.quad(pt(i,a),pt(i+1,a),pt(i+1,a,true),pt(i,a,true),white)
      g.quad(pt(i+1,b),pt(i,b),pt(i,b,true),pt(i+1,b,true),white)
      g.quad(pt(i,b),pt(i+1,b),pt(i+1,a),pt(i,a),'#c9c2b6')
      g.quad(pt(i,a,true),pt(i+1,a,true),pt(i+1,b,true),pt(i,b,true),'#e4dfd4')
    }
    if(j===0){
      f.box(g,m,17.841,d,7.613,.573,.449,white)
      f.box(g,m,17.894,d+.231,7.531,.114,.065,'#f7f6eb')
    }
  }
  f.box(g,9.793,18.364,-5.878,.27,.317,11.918,'#b8b5a9')
}

function reception(k:Zone){
  const {g,finish,pane,metal,clear,inside,signs}=k
  const tint='#abc4bf'
  f.box(g,(L+R)/2,S/2,.031,R-L,S,.078,'#263941')
  f.box(k.stucco,(L+R)/2,7.37,.325,R-L+.167,.76,.795,sand,3.01)
  f.box(g,X,3.323,.315,14.694,6.748,.117,'#253435')
  for(let i=-4;i<=4;i++){
    const u=X+i*1.547
    f.face(pane,u,4.934,.41,1.51,3.207,'#384d59')
    f.face(pane,u,1.76,.41,1.51,3.022,'#4a5559')
    for(const j of [0,1,2,3]){
      const y=1.563*j+1.504
      f.box(metal,u-.754,y+.25,.587,.036,2.116,.072,'#617d7d')
      f.box(finish,u,y,.619,1.538,.054,.037,'#657477')
      f.box(metal,u-.747,y,.628,.134,.081,.073,steel)
    }
  }
  f.box(g,X,1.725,.479,6.252,3.085,.169,'#1c272c')
  for(const s of [-1,1]){
    f.box(metal,X+s*3.115,1.64,.671,.242,3.098,.394,'#818981')
    f.box(metal,X+s*.069,1.594,.761,.039,2.711,.087,steel)
    f.face(clear,X+s*1.512,1.598,.761,2.947,2.673,'#92b7ba')
    f.box(metal,X+s*1.506,1.63,.73,.052,2.675,.091,steel)
    f.line(metal,[X+s*3.367,.15,1.513],[X+s*3.367,1.147,1.513],.09,steel,12)
  }
  f.box(g,X,3.099,.664,6.493,.361,.413,'#abb0ae')
  f.box(metal,X,3.084,.881,.209,.098,.092,soot)
  f.box(inside,X,1.742,.571,3.211,1.172,.049,'#404b82')
  f.panel(signs,X,1.886,.615,2.963,.522,'浙江大学 国际教育学院',
    {color:'#edeff4',sub:'ICZU   International College Zhejiang University',width:435})
  f.box(g,X,1.259,.785,5.938,.332,.031,'#36659e')
  for(const s of [-2,-1,0,1,2])f.panel(signs,X+s*1.176,1.249,.82,1.018,.186,'国际教育学院',{color:'#cadbe7',width:173})
  f.box(finish,X,3.941,.649,5.552,.661,.169,'#371e1e')
  f.panel(signs,X,3.952,.756,4.428,.356,'欢迎来到浙江大学',{color:'#ff7257',emissive:.972,width:385})
  f.box(g,X,3.515,.706,1.426,.311,.183,'#bd9763')
  for(const u of [4.351,13.951]){
    const [x,,z]=f.at(u,0,1.345)
    g.pole(x,.096,z,.466,.466,7.092,tint,20)
    for(let j=0;j<6;j++)metal.pole(x,.451+j*1.125,z,.478,.478,.041,'#748986',20)
    contact(f,k,u,.095,1.345,2.334,2.224)
  }
  for(let j=0;j<3;j++){
    const y=.093+j*.052
    f.box(k.stone,X,y,.93+(2-j)*.149,12.454,.106,2.023+(2-j)*.29,'#b7a698',1.933)
  }
  f.box(finish,X,.265,1.316,3.832,.024,1.246,'#922335')
  f.box(k.stone,16.14,.773,1.647,3.288,.837,.396,'#2e3d3d',2.18)
  f.box(k.stone,16.14,.208,1.647,3.332,.325,.547,'#9f9988',1.274)
  letters(f,k,16.14,.83,1.853,2.837,.352,'竺可桢国际教育大楼','#f5dfae','#533d28','600')
  const end=new Front(intl.pt(0,8.87),intl.pt(0,0))
  end.box(g,4.652,1.539,.387,.92,2.71,.418,'#49463b')
  verticalText(end,k,4.652,1.524,.611,.428,2.369,'留学生宿舍','#ece8d9','#362b27')
  for(const q of [1.253,2.616,3.432]){
    end.box(finish,q,.538,.716,1.072,.757,1.074,'#7f6958')
    const [x,,z]=end.at(q,1,.716)
    k.green.ellipsoid(x,.843,z,.721,.486,.613,'#769234',10,6)
  }
}
function portico(k:Zone){
  const {g,metal,finish,steel:alloy}=k
  for(const u of roofStanchions){
    const [x,,z]=f.at(u,0,8.773)
    k.stone.pole(x,.07,z,.342,.342,5.364,'#c9b5aa',18,2.613)
    g.pole(x,5.404,z,.163,.125,1.175,'#838482',12)
    for(let i=0;i<6;i++)finish.pole(x,.392+i*.894,z,.35,.35,.018,'#998778',18)
    for(const s of [-1,1]){
      f.line(alloy,[u,5.531,8.773],[u+s*.924,6.636,8.773],.084,'#92928e')
      f.line(metal,[u,5.779,8.773],[u+s*.53,6.527,8.216],.063,'#aaaba7')
    }
    contact(f,k,u,.087,8.773,2.134,2.116)
  }
  // Skylight above the doorway slopes down to the steel truss.
  for(const [start,end,y0,y1] of [[.16,3.698,7.493,6.823],[3.698,15.128,8.611,6.823],[15.128,40.711,7.493,6.823]]){
    const point=(u:number,d:number,h=0)=>f.at(u,y0+(y1-y0)*d/9.685+h,d)
    const n=Math.round((end-start)/1.638)
    const step=(end-start)/n
    g.quad(point(start,9.685),point(end,9.685),point(end,0),point(start,0),'#819596')
    g.quad(point(start,0,-.076),point(end,0,-.076),point(end,9.685,-.076),point(start,9.685,-.076),'#566c6e')
    for(let j=0;j<=n;j++){
      const u=start+j*step
      for(const y of [.02,-.114])alloy.rod(point(u,0,y),point(u,9.685,y),.053,.053,trim,5)
      f.box(metal,u,6.426,4.821,.074,.079,9.689,steel)
      for(let i=0;i<6;i++){
        const a=i*1.605,b=(i+1)*1.605
        metal.rod(point(u,a,-.111),f.at(u,6.421,(a+b)/2),.029,.029,'#8a9291',5)
        metal.rod(point(u,b,-.111),f.at(u,6.421,(a+b)/2),.029,.029,'#8a9291',5)
      }
    }
    for(let j=0;j<7;j++)metal.rod(point(start,j*1.61,.03),point(end,j*1.61,.03),.038,.038,trim,5)
  }
  for(const d of [1.119,5.741,9.422]){
    for(const y of [6.371,6.761])f.box(alloy,20.405,y,d,40.517,.139,.173,trim)
    for(let i=0;i<74;i++){
      const u=.171+i*.545
      f.line(metal,[u,i%2?6.722:6.427,d],[u+.552,i%2?6.427:6.722,d],.033,'#a9aeab',5)
    }
    for(let u=2.719;u<40;u+=5.22)ledStrip(f,k,u,6.316,d,1.433,.135)
  }
  f.box(metal,20.405,6.846,9.642,40.613,.17,.159,'#707875')
  for(const u of [6.664,10.928,19.813,24.641]){
    const d=8.872,[x,,z]=f.at(u,0,d)
    f.line(finish,[u,6.403,d],[u,4.735,d],.022,'#863936')
    g.ellipsoid(x,4.703,z,.654,.486,.662,'#ad1824',22,12)
    for(let i=0;i<16;i++){
      const a=i*TAU/16
      const p=(n:number)=>{
        const b=(n-4)*.329
        return f.at(u+.658*cos(a)*cos(b),4.703+.493*sin(b),d+.664*sin(a)*cos(b))
      }
      for(let t=0;t<8;t++)finish.rod(p(t),p(t+1),.008,.008,'#e54b31',4,false)
    }
    for(const h of [4.172,5.152])finish.pole(x,h,z,.21,.21,.096,'#c99e43',10)
    for(let i=-2;i<=2;i++)finish.pole(x+i*.03,3.969,z,.029,.013,.246,'#b01d23',5)
  }
}
export function internationalHall(k:Zone){
  body(k)
  f.box(k.tile,20.432,.031,9.011,40.746,.112,18.601,'#ded0be',1.671)
  for(let i=0;i<=12;i++)f.box(k.finish,.173+i*3.366,.089,9.064,.28,.009,18.563,'#918984')
  for(let j=0;j<6;j++){
    const d=1.158+j*3.291
    f.box(k.finish,20.481,.089,d,40.613,.01,.296,'#9e9086')
    for(let i=0;i<12;i++)for(const s of [-1,1])f.box(k.finish,1.863+i*3.366+s*1.236,.092,d,.631,.008,.652,'#b38f81')
  }
  reception(k)
  portico(k)
}
