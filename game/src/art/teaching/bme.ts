import {bio,bmeRooms,passagePosts,bmeHeight,westPortico} from '../../world/buildings/bme'
import {Front} from '../core/front'
import {type Zone,type ShopKit,letters} from '../retail/shopfront'
import {labRibbon,framedGlass,glassMarquise} from './labGlass'
import {bioCourt} from './bioCourt'
import {opticsPrints} from './opticsPosters'
import {helixDisplay} from '../science/helixDisplay'

const frame=new Front(bio.a,bio.b)
const white='#fffaf0',terra='#d2a387',bronze='#895b46',edge='#ead6b3'
function upperScreen(k:Zone){
  const f=frame
  // The street elevation has deep square perforations either side of a full
  // height open window. Recess each hole behind a narrow brick reveal.
  function grille(a:number,b:number,left:number,n:number,dx:number,right=false){
    f.box(k.wall,(a+b)/2,13.437,-.801,b-a,13.015,1.602,terra,4.84)
    for(let j=0;j<4;j++)for(let i=0;i<n;i++){
      const u=left+i*dx,y=8.791+j*2.428
      if(right&&u>37.6&&u<46.24&&y>11)continue
      f.face(k.g,u,y,.011,.717,.761,'#734b35')
      f.face(k.g,u,y+.015,.016,.551,.589,'#303339')
      f.face(k.finish,u,y-.308,.024,.573,.068,'#cd9971')
      f.box(k.finish,u-.303,y,.042,.064,.72,.081,'#9d6e53')
      f.box(k.finish,u,y+.343,.043,.695,.083,.082,bronze)
    }
  }
  grille(6.52,22.64,8.067,8,1.864)
  grille(30.08,49.91,31.32,10,1.886,true)
  for(const [y,h] of [[7.514,1.212],[18.396,3.11]])f.box(k.wall,26.36,y,-.802,7.44,h,1.62,terra,4.84)
  f.box(k.g,25.97,19.991,-.337,48.04,.119,.817,edge)
  for(const u of [22.654,30.066]){
    const side=new Front(bio.pt(u,u<26?0:-6.22),bio.pt(u,u<26?-6.22:0))
    side.face(k.g,3.11,12.47,.042,6.224,8.72,bronze)
    side.box(k.steel,3.12,16.68,.033,6.32,.133,.173,'#49545c')
  }
  f.box(k.g,26.36,8.119,-3.05,7.368,.176,6.2,'#847367')
  for(let i=0;i<8;i++)f.box(k.steel,22.751+i*1.025,16.764,-3.043,.118,.189,6.23,'#646f70')
  for(let i=0;i<2;i++)labRibbon(f,k,22.79,29.91,10.32+i*3.99,-6.214,3.756,4,'#b3b8b9')
  letters(f,k,13.74,18.483,.179,15.711,1.356,'生物医学工程与仪器科学学院','#f8f6ec','#715f5a','800',.081)
  // Aluminium-framed glass box projecting from the right half.
  const x=41.955
  f.box(k.stucco,x,16.51,.658,7.91,10.942,1.66,white,4.1)
  f.box(k.g,x,16.477,1.507,6.62,9.88,.102,'#4b5152')
  for(let i=0;i<4;i++)labRibbon(f,k,38.803,45.096,12.931+2.377*i,1.562,2.283,3,'#e4eff1','#4e5b60')
  for(const u of [38.343,45.561])f.box(k.stucco,u,16.51,1.612,.649,10.96,.64,white,4)
  for(const y of [11.31,21.71])f.box(k.stucco,x,y,1.61,7.93,.567,.66,white,4)
  f.box(k.g,x,11.006,.719,7.889,.095,2.363,'#928d86')
}
function porch(k:Zone){
  const f=frame
  for(const u of passagePosts){
    f.box(k.wall,u,3.492,-.778,.918,6.971,1.783,terra,4.84)
    f.box(k.stone,u,.275,-.765,.998,.494,1.826,'#c2b8aa',2.86)
    f.box(k.steel,u,3.548,.039,.937,.217,.247,'#42505a')
  }
  f.box(k.wall,3.32,11.744,-1.052,6.63,15.695,1.359,'#d8a27c',4.84)
  f.box(k.wall,3.309,1.906,-1.057,6.589,3.97,1.346,'#edeae4',4.81)
  f.box(k.g,3.3,3.94,-.37,6.72,.14,.22,'#aaa8a3')
  for(let i=0;i<passagePosts.length-1;i++){
    const a=passagePosts[i],b=passagePosts[i+1]
    if(b-a>4.1)continue
    const u=(a+b)/2
    for(const y of [1.64,5.358])framedGlass(f,k,u,y,-1.588,2.991,2.788)
    f.box(k.g,u,3.63,-.85,b-a,.32,1.532,'#988575')
    f.box(k.bright,u,3.446,-.917,.451,.041,.149,'#ffe7c2')
  }
  glassMarquise(f,k,6.892,49.63,3.81,.079,2.994,11)
  f.box(k.steel,26.36,3.678,-1.417,7.741,.751,.428,'#485050')
  letters(f,k,26.36,3.66,-1.179,5.88,.55,'周亦卿科技大楼','#e8ce96')
  for(const [u,words] of [[21.93,'生仪学院'],[30.65,'浙江大学']] as const){
    f.box(k.metal,u,1.69,.152,.687,.441,.083,'#c7a574')
    f.panel(k.signs,u,1.702,.202,.646,.377,words,{color:'#342819',width:224,sub:'ZHEJIANG UNIVERSITY'})
  }
  f.box(k.steel,26.36,3.247,-1.74,7.374,.165,.161,'#424348')
  // Open centre with sidelights and two glass leaves parked against the jambs.
  for(const u of [23.491,29.229]){
    f.box(k.clear,u,1.65,-1.993,1.686,3.19,.019,'#98abb1')
    f.box(k.finish,u,1.169,-1.961,1.687,.12,.037,'#216f83')
    for(const sign of [-1,1])f.box(k.metal,u+sign*.811,1.661,-1.965,.059,3.26,.066,'#67767e')
    f.line(k.metal,[u+(u>26?-.557:.557),.84,-1.79],[u+(u>26?-.557:.557),1.833,-1.79],.025,'#c3c7c6')
  }
  for(let j=0;j<7;j++)f.box(k.metal,23.233+j*1.04,5.34,-1.674,.057,2.42,.102,'#5a676d')
  f.box(k.clear,26.36,5.34,-1.739,7.33,2.79,.026,'#879fa9')
}
function wings(k:Zone){
  const f=frame
  for(const [a,b,c,d,y,h] of bmeRooms){
    const face=k.stucco
    f.box(face,(a+b)/2,(y+h)/2,(c+d)/2,b-a,h-y,d-c,white,4.813)
    if(h>19.82)f.box(k.g,(a+b)/2,h+.033,(c+d)/2,b-a,.067,d-c,'#99958a')
  }
  for(const [u,sgn] of [[0,-1],[50.38,1]]){
    const front=(a:number,b:number)=>new Front(bio.pt(u,sgn<0?a:b),bio.pt(u,sgn<0?b:a))
    const wall=front(-45.64,0)
    for(const [a,b] of [[1.66,14.56],[18.76,41.83]]){
      wall.box(k.wall,(a+b)/2,11.93,.045,b-a,15.81,.169,terra,4.84)
      const count=Math.round((b-a)/2.807)
      for(let j=0;j<6;j++)for(let i=0;i<count;i++){
        const x=a+(i+.5)*(b-a)/count,y=2.19+3.793*j
        if(!j&&x>17&&x<29)continue
        framedGlass(wall,k,x,y,.155,j===5?1.038:1.683,j===5?1.781:2.312)
      }
    }
    wall.box(k.wall,16.67,13.935,.49,4.226,18.913,1.113,white,4)
    for(let i=0;i<5;i++)labRibbon(wall,k,14.69,18.65,6.613+i*3.59,1.09,3.384,2)
    for(const y of [4.071,19.848,23.66])wall.box(k.g,22.81,y,.011,45.71,.117,.45,'#d6d2c9')
    const low=front(-22.26,-3.04),far=front(-45.64,-27.64)
    for(const end of [low,far])end.box(k.g,end.len/2,.357,.044,end.len,.63,.179,'#b5ac9e')
  }
  const back=new Front(bio.pt(50.38,-45.64),bio.pt(0,-45.64))
  for(let i=0;i<6;i++)for(let j=0;j<15;j++){
    const x=2.073+j*3.299
    if((i===0&&x>=24&&x<33)||(i===5&&x>14.22&&x<34.74))continue
    framedGlass(back,k,x,2.127+i*3.81,.033,2.393,2.187)
  }
  const [l,r]=westPortico
  f.box(k.steel,(l+r)/2,4.692,-48.72,r-l,.396,6.369,'#887c6e')
  f.box(k.g,(l+r)/2,4.923,-48.72,r-l+.23,.129,6.517,'#d1c8b8')
  for(const side of [l+.28,r-.28])f.box(k.stucco,side,2.265,-51.47,.537,4.53,.556,'#f1efe8',3.53)
  back.box(k.steel,28.526,3.718,.088,6.943,.661,.172,'#494f4e')
  letters(back,k,28.526,3.706,.198,4.31,.446,'周亦卿科技大楼')
  // Setbacks leave the front edge of the brick screen silhouetted.
  for(const [a,b] of [[0,16.14],[35.86,50.38]]){
    f.box(k.g,(a+b)/2,bmeHeight+.122,-3.03,b-a,.156,.409,'#d8d5cb')
    for(let j=0;j<6;j++)framedGlass(f,k,a+1.276+j*(b-a-2.552)/5,21.431,-3.018,1.062,1.593)
    for(let i=0;i<3;i++){
      f.box(k.steel,a+3.04+i*2.371,bmeHeight+.375,-31.03,1.613,.613,2.061,'#bbbab0')
      f.box(k.g,a+3.04+i*2.371,bmeHeight+.716,-31.03,1.323,.064,1.68,'#626763')
    }
  }
}
function forecourt(k:Zone){
  const f=frame
  for(const start of [6.5,34.22]){
    for(let i=0;i<=5;i++){
      const x=start+i*3.079
      k.g.stripe(bio.pt(x,4.13),bio.pt(x,9.49),.082,.061,'#e4d4a2')
      if(i===5)break
      for(const s of [-1,1]){
        const u=x+1.539+s*.732
        f.box(k.finish,u,.123,4.492,.607,.141,.151,'#423f38')
        f.box(k.finish,u,.202,4.493,.188,.042,.146,'#eab457')
      }
    }
    for(const d of [4.118,9.54])for(let j=0;j<5;j++)
      k.g.stripe(bio.pt(start+j*3.079,d),bio.pt(start+(j+1)*3.079,d),.086,.063,'#e4d4a2')
  }
  // Shallow forecourt ramps slope towards the moving traffic south of the entrance.
  for(const [a,b] of [[0,22.1],[30.47,50.76]])for(let x=a;x<b-1;x++){
    const c=x%2?'#a7a398':'#bbb6ad'
    f.box(k.finish,x+.5,.069,3.14,.986,.131,.269,c)
  }
}
export function bmeBuilding(shops:ShopKit){
  const prints=opticsPrints(shops.root)
  shops.zone(frame,k=>{wings(k);upperScreen(k);porch(k);forecourt(k);bioCourt(frame,k,prints)},91)
  prints.finish()
  const display=helixDisplay(shops)
  return (x:number,z:number,night:number,dt:number)=>{
    prints.update(x,z,night)
    display(x,z,night,dt)
  }
}
