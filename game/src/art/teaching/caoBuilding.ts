import {buildings,type Building} from '../../world/campus'
import {CAO,CAO_WEST,caoLevels,caoBricks} from '../../world/buildings/cao'
import {rng,sample,sin,cos,PI} from '../../math'
import {Front,fronts} from '../core/front'
import {letters,windowPane,aircon,ledStrip,type ShopKit,type Zone} from '../retail/shopfront'

const rose='#ac9386',lightRose='#c4ada2',umber='#725d54',cream='#ebeae4',lightGrey='#c7c6c0'
const metal='#848681',shadow='#4e4948',steel='#929d9f',brass='#b6a068',china='#eeeee7'
export function researchBuildings(shops:ShopKit){
  for(const b of buildings)if(caoLevels[b.id]){
    const facets=fronts(b.p)
    const main=b.id===CAO,index=main?17:b.id===CAO_WEST?19:15
    const face=facets[index]||facets[0]
    shops.zone(face,k=>{
      structure(k,b,facets)
      if(main){
        entrance(face,k)
        plaza(k)
      }else{
        const title=b.id===CAO_WEST?'曹光彪西楼':'曹光彪东楼'
        sideEntry(face,k,title)
      }
    },121)
  }
}
function sideEntry(f:Front,k:Zone,title:string){
  const x=f.len/2
  f.box(k.g,x,1.896,.719,6.369,3.737,.82,'#74665d')
  f.box(k.wall,x,3.622,1.372,7.381,.622,2.738,'#c4b3a7',1.813)
  f.box(k.g,x,3.992,1.362,7.543,.132,2.851,'#726659')
  for(const s of [-1,1]){
    f.box(k.stone,x+s*2.967,1.821,1.342,.641,3.617,1.602,rose,1.622)
    f.box(k.g,x+s*3.016,.386,1.656,.827,.686,1.048,umber)
  }
  for(let i=0;i<6;i++){
    const u=x+(i-2.5)*.855
    f.box(k.g,u,1.754,1.197,.846,2.792,.165,i%3?'#334657':'#44565f')
    f.box(k.metal,u,2.619,1.314,.845,.051,.032,sillColor)
    f.box(k.metal,u+.397,1.74,1.337,.044,2.751,.062,sillColor)
    if(i>0&&i<5)f.box(k.metal,u+(i%2===1?.267:-.267),1.427,1.355,.037,.857,.087,'#bcad85')
  }
  f.box(k.g,x,.176,1.644,5.531,.267,1.803,'#b6b0a6')
  f.box(k.g,x,.122,2.765,5.635,.142,.458,'#a2988f')
  f.box(k.g,x,3.713,2.757,5.814,.582,.052,'#6d6059')
  ledStrip(f,k,x,3.272,2.385,3.268,.122)
  letters(f,k,x,3.711,2.799,3.366,.475,title,'#edd8a4','#684530')
}
const sillColor='#b1afb3'
function structure(k:Zone,b:Building,faces:Front[]){
  const {g,wall,finish,metal:al,stone}=k
  const main=b.id===CAO,r=rng(b.id),h=b.h,levels=caoLevels[b.id]
  const step=(h-1.391)/levels
  g.floor(b.p,h-.735,'#838581')
  for(const [idx,f] of faces.entries()){
    const wing=main&&(idx===15||idx===19)
    const inner=main&&idx>=16&&idx<=18
    const u=f.len/2,cladding=inner?rose:main?'#efeee7':b.id===CAO_WEST?'#e8e7e5':'#e6e2d9'
    f.face(wall,u,h*.5,0,f.len,h,cladding,2.44)
    f.box(wall,u,h-.352,-.116,f.len+.043,.876,.255,cladding,2.1)
    f.box(g,u,h+.038,-.091,f.len+.184,.13,.378,metal)
    f.box(g,u,h-1.037,.061,f.len+.104,.375,.346,lightGrey)
    f.box(g,u,.395,.031,f.len,.839,.094,'#97938f')
    if(inner||f.len<5.5)continue
    const n=wing?6:Math.max(1,Math.round(f.len/5.341))
    const span=f.len/n
    const open=wing||f.nx>.35&&main
    for(let i=0;i<=n;i++){
      const v=span*i,first=i===0,last=i===n
      const pilaster=first||last?.57:wing?.308:.452
      f.box(wall,v,h*.482,.237,pilaster,h*.964,.527,cladding,2.88)
      if(wing){
        f.box(g,v,h-.828,.369,pilaster+.127,.837,.392,cream)
        f.box(g,v,h-1.418,.298,pilaster+.072,.083,.487,'#aaaa9f')
      }
      if(last)break
      const mid=v+span/2,ww=span-.381
      for(let j=0;j<levels;j++){
        const y=j*step+.297
        if(!j&&open){
          arch(f,k,mid,span,step,rose)
          continue
        }
        const color=sample(r,[china,cream,'#e2dfd8','#d1cec3'])
        const full=wing||j&&open
        const width=full?ww-.066:ww*.784
        const duct=j>0&&span>4.25&&r()<.813
        const bay=duct?width-1.028:width,xc=mid+(duct?.485:0)
        const wy=y+step*.547
        const tall=j===0?2.45:1.994
        f.box(g,mid,wy,.052,width+.151,tall+.144,.118,shadow)
        for(let side=0;side<2;side++){
          const cx=xc+(side-.5)*bay*.502
          windowPane(f,k,cx,wy,.126,bay*.493,tall,r()<.581)
          f.box(finish,cx,wy,.182,.054,tall,.07,'#b5b8b3')
        }
        f.box(finish,xc,wy,.159,.076,tall,.125,lightGrey)
        f.box(finish,xc,wy+.503,.188,bay,.066,.078,metal)
        if(j||main)f.box(wall,mid,y+.484,.324,span-.14,1.078,.408,color,2.181)
        if(duct){
          const dx=mid-width*.5+.494
          f.box(g,dx,wy,.18,.994,tall,.103,'#4c4b47')
          if(wing||r()<.647)aircon(f,k,dx,wy-.621,.409,.907)
          f.box(finish,dx,wy-.558,.67,1.039,.073,.064,steel)
          for(let j=0;j<6;j++)f.box(finish,dx+j*.17-.428,wy-.814,.65,.03,.511,.053,steel)
        }
        if(wing){
          f.box(finish,xc,wy-.35,.286,bay,.032,.034,'#c3c5bf')
          if(j%3===2&&i===n-1)f.wire(al,v-span*.21,v+span,wy,.593,.818,.021,shadow)
        }
      }
    }
    if(wing){
      f.box(stone,u,step+.368,.683,f.len+.093,.688,1.634,'#ab9d90',1.927)
      f.box(g,u,step+.821,.536,f.len+.112,.093,2.049,'#928783')
      for(let i=0;i<n;i++){
        const x=(.5+i)*span
        f.box(finish,x,step+1.146,1.486,span,.049,.072,umber)
        for(let j=0;j<15;j++)f.box(finish,x+(j-7)*span/15,step+.994,1.429,.037,.495,.076,umber)
      }
    }
  }
}
function arch(f:Front,k:Zone,u:number,span:number,y:number,tone:string){
  const {g,stone,finish}=k
  f.box(g,u,y*.512,.031,span-.216,y,.158,'#343735')
  for(let j=-1;j<=1;j++){
    windowPane(f,k,u+j*span*.283,1.531,.173,span*.25,2.601,false)
    f.box(finish,u+j*span*.283,2.287,.219,span*.27,.062,.114,metal)
  }
  f.box(stone,u-span/2,y*.486,.313,.69,y,.917,tone,1.707)
  f.box(g,u-span/2,.437,.361,.835,.916,.993,umber)
  for(let i=0;i<15;i++){
    const a=PI*i/15,c=PI*(i+1)/15
    const arch=(t:number,d:number)=>f.at(u-(span*.5-.268)*cos(t),y-.885+.509*sin(t),d)
    const top=(t:number)=>f.at(u-(span*.5-.268)*cos(t),y+.067,.789)
    g.quad(arch(a,.789),arch(c,.789),top(c),top(a),tone)
    g.quad(arch(a,.078),arch(c,.078),arch(c,.789),arch(a,.789),umber)
    finish.rod(arch(a,.79),arch(c,.79),.051,.051,lightRose,5,false)
  }
}
function entrance(f:Front,k:Zone){
  const {g,finish,stone,metal:m,inside,wall}=k
  const pitch=f.len/2
  // Rose granite tiles frame the central horseshoe strip of silver glass.
  f.box(g,pitch,10.039,.111,12.042,20.068,.293,'#4d555a')
  for(let col=0;col<10;col++)for(let row=0;row<15;row++){
    f.box(stone,pitch+(col-4.5)*.825,4.357+row*1.009,.323,.817,.998,.148,(col+row)%4===1?'#aa897e':'#a4857b',1.355)
  }
  for(const sign of [-1,1]){
    for(let j=0;j<9;j++){
      const y=4.461+j*1.061
      f.box(m,pitch+sign*1.987,y,.421,1.364,1.056,.052,j%3===0?'#b5c0c3':'#c3cacc')
    }
    for(let j=0;j<13;j++){
      const y=4.523+j*1.1
      f.box(m,pitch+sign*4.809,y,.327,1.183,1.088,.102,j%6===0?'#889296':'#454e56')
    }
    const u=pitch+sign*4.524
    f.box(g,u,10.69,3.091,1.352,16.802,1.411,umber)
    for(let j=0;j<8;j++){
      const y=4.92+1.898*j
      f.box(stone,u,y,3.092,1.399,1.865,1.445,rose,1.904)
      f.box(g,u,y+.941,3.111,1.434,.035,1.463,'#78675d')
    }
    f.box(stone,u,2.167,3.119,1.844,3.994,1.89,'#786359',1.767)
    for(const y of [1.31,3.998])f.box(g,u,y,3.115,2.114,.311,2.093,'#604f47')
    f.box(g,u,4.138,3.119,2.222,.122,2.177,rose)
    const plate=pitch+sign*2.779
    f.box(m,plate,3.633,.522,.872,1.394,.076,brass)
    for(let j=0;j<7;j++)f.box(finish,plate,4.026-j*.124,.576,j? .629:.318,.021,.034,shadow)
    for(let j=0;j<13;j++){
      const d=4.371+(12-j)*.417,y=.13+j*.152
      f.box(g,pitch+sign*5.762,y/2,d,5.771,y,.421,'#91827b')
      f.box(stone,pitch+sign*5.762,y+.022,d,5.787,.079,.443,'#b2a096',1.919)
    }
    f.box(stone,pitch+sign*6.154,1.012,2.088,5.218,2.047,4.458,rose,2.219)
  }
  for(let j=0;j<28;j++){
    const p=(i:number,r:number)=>f.at(pitch+r*cos(i*PI/28),13.513+r*sin(i*PI/28),.468)
    m.quad(p(j,1.289),p(j,2.689),p(j+1,2.689),p(j+1,1.289),j%2?'#a6b1b7':'#acb6ba')
  }
  f.box(g,pitch,1.153,4.299,6.366,2.287,8.619,'#6e605a')
  for(let j=0;j<3;j++)f.box(g,pitch,2.1,.893+j*2.872,6.678,.499,2.911,'#867369')
  f.box(stone,pitch,1.722,8.881,4.947,2.578,.672,'#694240',1.588)
  letters(f,k,pitch,1.957,9.233,4.282,.531,'曹光彪高科技大楼','#dfc08d','#65412f','600',.153)
  f.panel(k.signs,pitch,1.459,9.233,2.186,.194,'浙江大学',{color:'#e7c18d',width:256})
  for(let i=-1;i<=1;i++){
    f.box(inside,pitch+i*1.37,3.318,.521,1.29,2.203,.161,'#354449')
    f.box(finish,pitch+(i+.236)*1.37,3.353,.664,.036,.564,.044,brass)
  }
  f.box(wall,pitch,21.209,2.048,11.979,4.552,4.108,'#c9b4ac',1.811)
  for(let j=0;j<7;j++)f.box(g,pitch,19.298+j*.592,4.143,11.921,.055,.129,'#947970')
  for(const u of [-5.938,-2.983,2.983,5.938])f.box(g,pitch+u,21.18,4.137,.047,4.401,.114,umber)
  for(const sign of [-1,1]){
    g.tri(f.at(pitch-sign*4.861,22.956,3.935),f.at(pitch+sign*4.861,22.956,3.935),
      f.at(pitch,25.834,3.935),rose)
    for(let j=0;j<3;j++)f.line(m,[pitch,25.786-j*.689,3.966],[pitch+sign*(4.831-1.12*j),22.976,3.966],.064,umber)
  }
  for(let i=0;i<5;i++)f.box(g,pitch,18.864,i*.947+.161,11.684,.192,.21,'#796963')
  for(let i=-2;i<=2;i++)f.box(g,pitch+i*2.122,18.786,2.111,.174,.192,4.279,'#908079')
  for(const d of [1.534,3.345])ledStrip(f,k,pitch,18.763,d,6.218,.216)
}
function plaza(k:Zone){
  const {g,stone,finish}=k
  for(const [x,z] of caoBricks){
    stone.box(x,.62,z,.838,1.228,.811,rose,0,1.436)
    g.box(x,.124,z,.927,.247,.881,'#968171')
    for(const sign of [-1,1])finish.box(x+.419*sign,.95,z,.029,.109,.106,'#493c33')
  }
}
