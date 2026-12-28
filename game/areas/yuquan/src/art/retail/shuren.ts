import {Front,fronts} from '../core/front'
import {letters,ledStrip,windowPane,aircon,steel,chalk,soot,type ShopKit,type Zone} from './shopfront'
import {coffeeShop} from './coffee'
import {retailBay} from './retail'
import {shuren,bull,dividerRuns,streetLamps,newBridgeHeight,type StreetFrame} from '../../world/streets/highStreet'
import {whiteRail} from '../core/rails'

function singleFloor(k:Zone,building:StreetFrame,H:number,tone:string){
  const f=new Front(building.a,building.b),{g,wall,finish,metal}=k
  g.floor(building.p,H-.176,'#737471')
  for(const side of fronts(building.p)){
    const length=side.len,mid=length/2
    side.box(g,mid,H-.164,.035,length+.107,.251,.262,'#c3c2b8')
    side.box(g,mid,H-.01,.035,length+.231,.086,.356,'#81969c')
    if(side.nx*f.nx+side.nz*f.nz>.874)continue
    side.face(wall,mid,(H-.257)/2,0,length,H-.212,tone,2.09)
    side.box(g,mid,.23,.072,length+.036,.437,.198,'#898881')
    const n=Math.round(length/3.919)
    for(let j=0;j<n;j++){
      if(side.nz>.87&&building===shuren)continue
      const u=(j+.5)*length/n
      if(j%6!==0||building===bull)windowPane(side,k,u,2.082,.051,1.94,1.798,false)
      else{
        side.box(g,u,1.304,.05,1.907,2.569,.172,soot)
        side.face(finish,u,1.483,.141,1.679,1.876,'#606e75')
        side.box(metal,u,1.271,.163,.074,2.477,.072,steel)
      }
      if(j%3===1)aircon(side,k,u+.56,3.614,.265)
    }
    for(let u=1.305;u<length;u+=12.934){
      side.box(metal,u,H/2,.147,.144,H-.445,.162,steel)
      side.box(metal,u,.159,.266,.163,.139,.375,'#838b8c')
    }
  }
  return f
}

function collection(k:Zone,f:Front){
  const {g,wall,signs,finish,pane,metal,little}=k
  f.face(wall,9.436,2.34,0,18.872,4.681,'#edf0e9',1.87)
  f.box(g,9.436,.173,.063,18.872,.321,.175,'#898981')
  f.box(g,9.476,3.254,.176,18.975,.173,.551,'#b2b3ad')
  f.box(g,10.023,3.703,.154,16.899,.885,.298,'#cc593b')
  f.box(g,10.023,4.16,.155,17.039,.065,.413,'#e8ddcf')
  letters(f,k,10.89,3.741,.324,9.871,.624,'浙江大学  新桥门收发室','#ffedc4','#88452f','700',.21)
  for(let j=0;j<6;j++){
    const u=1.799+j*3.059,door=j===3||j===1||j===0
    if(door){
      f.box(g,u,1.488,.029,1.84,2.736,.145,soot)
      for(const s of [-1,1]){
        f.box(finish,u+s*.433,1.338,.123,.831,2.336,.134,'#63696a')
        f.face(pane,u+s*.433,1.548,.197,.678,1.437,'#a5bfc1')
        f.box(metal,u+s*.075,1.209,.229,.048,.478,.071,steel)
        f.box(finish,u+s*.433,.53,.213,.718,.412,.027,'#525b56')
      }
      f.box(finish,u,2.676,.125,1.771,.291,.092,'#8d9998')
      f.box(g,u,.085,.343,2.258,.142,.681,'#b9b6ac')
      if(j===3){
        f.panel(signs,u,2.671,.187,1.295,.243,'报刊信件',{bg:'#356e5f',width:288})
        f.panel(signs,u+.918,1.739,.226,.574,.857,'收发时间',{bg:'#eee5d0',border:'#4f6167',color:'#344e50',width:177})
      }
    }else{
      windowPane(f,k,u,1.921,.074,2.245,1.813,false)
      for(let l=-7;l<=7;l++)f.box(little,u+.142*l,1.914,.24,.022,1.912,.023,'#404c4c')
      for(let i=-1;i<=1;i++)f.box(metal,u,1.917+.638*i,.249,2.308,.03,.031,steel)
      f.box(finish,u,.987,.225,2.327,.105,.46,'#bfc1b9')
      if(j===5)for(let i=0;i<3;i++){
        f.box(finish,u+(i-1)*.606,1.278,.14,.571,.419,.187,'#216545')
        f.box(little,u+(i-1)*.606,1.359,.237,.372,.046,.022,'#202c21')
      }
    }
  }
  for(const u of [3.444,12.529,18.529])f.box(metal,u,1.646,.135,.078,3.15,.15,'#d6d8d4')
}
function telecom(f:Front,k:Zone){
  const {g,finish,inside,signs,wall,metal,clear}=k
  const a=18.872,b=28.32,x=(a+b)/2
  f.box(g,x,1.629,-2.11,b-a,3.241,.26,'#a3b4bd')
  f.box(wall,x,3.146,-.532,b-a,.213,3.279,'#eeeade',2.363)
  f.box(wall,x,.076,-.715,b-a,.153,3.331,'#69675e',2.417)
  f.box(g,x,3.814,.251,b-a,1.485,.668,'#bbcc36')
  f.box(g,x,3.014,.328,b-a,.146,.512,'#344453')
  f.box(g,x,4.603,.198,b-a,.088,.776,'#b4bdab')
  f.box(g,x,4.182,-.146,b-a,1.226,.237,chalk)
  letters(f,k,21.145,3.943,.619,2.835,.795,'中国电信','#175793','#73887f')
  f.panel(signs,21.168,3.53,.624,2.334,.243,'CHINA TELECOM',{color:'#0c4879',width:338})
  letters(f,k,23.957,3.826,.618,1.786,.748,'天翼','#fc9c35','#fbf7cb')
  f.panel(signs,26.435,3.817,.627,2.386,.78,'玉泉高校园',{sub:'专  营  店',width:312,color:chalk})
  for(const u of [19.055,20.64,22.915,25.346,28.033]){
    f.box(finish,u,1.538,.066,.204,2.94,.289,'#3e4a52')
    if(u<20||u>27)f.box(g,u,1.508,.209,.478,2.933,.219,'#ff9a49')
  }
  f.face(inside,x,1.634,-1.933,b-a-.124,2.921,'#dde3e0')
  f.box(g,25.533,.638,-.761,4.57,.98,.671,'#eac24a')
  f.box(finish,25.533,1.135,-.748,4.639,.072,.722,'#fbfbeb')
  for(let i=0;i<6;i++){
    const t=23.653+i*.724
    f.box(inside,t,1.256,-.623,.162,.211,.108,'#3c4040')
    f.face(k.bright,t,1.254,-.562,.117,.173,i%2?'#92c3da':'#a3d6c5')
  }
  f.panel(signs,25.311,2.119,-1.761,2.92,.627,'智慧校园',{bg:'#2369a2',width:352})
  f.face(clear,x,1.536,.092,b-a-.227,2.791,'#adb6cf')
  f.box(g,21.761,1.488,.09,.064,2.726,.152,soot)
  for(const s of [-1,1])f.box(metal,21.751+s*.112,1.381,.207,.062,.716,.115,steel)
  f.box(metal,x,2.788,.101,b-a,.11,.186,soot)
  f.face(finish,21.77,1.137,.19,2.063,.144,'#b43327')
  f.panel(signs,19.907,1.527,.196,1.031,2.101,'天翼校园',{bg:'#ece9dc',sub:'CAMPUS',width:214,color:'#315c93',border:'#5e9caf'})
  ledStrip(f,k,x,2.934,-.571,6.798,.225)
}

export function bridgeStores(kit:ShopKit){
  kit.zone(new Front(shuren.a,shuren.b),k=>{
    const f=singleFloor(k,shuren,newBridgeHeight,'#ecefe8')
    collection(k,f);telecom(f,k);coffeeShop(k,0)
    for(const [a,b] of dividerRuns)whiteRail(k.g,a,b,.962,0,true)
    for(const [x,z] of [[463.97,-51.985],[467.766,-52.471]]){
      for(let j=-5;j<=5;j++){
        k.g.box(x+j*.336,.094,z+j*.005,.337,.073,.486,j%2?'#f1b62b':'#393938',-.016)
        if(j%2)k.finish.box(x+j*.336,.138,z+j*.005,.11,.021,.147,chalk)
      }
    }
    for(const [x,z] of streetLamps){
      k.g.pole(x,0,z,.113,.069,4.996,'#464644',7)
      k.g.pole(x,.021,z,.183,.145,.534,soot,7)
      k.finish.pole(x,4.931,z,.154,.435,.182,soot,8)
      k.bright.pole(x,5.085,z,.409,.282,.405,'#f1e9cf',8)
      k.finish.pole(x,5.494,z,.471,.195,.134,soot,8)
    }
  },83)
  kit.zone(new Front(bull.a,bull.b),k=>{
    const f=singleFloor(k,bull,5.414,'#e6d8c6')
    f.face(k.wall,f.len/2,2.533,0,f.len,5.157,'#d7cab7',2.416)
    retailBay(f,k,.221,13.789,['紫牛社','#523b54','#f7ebd2','food','COFFEE'])
    f.box(k.g,7.014,4.723,.431,14.131,.161,1.476,'#635545')
    for(let i=0;i<8;i++){
      const x=1.341+i*1.606
      f.line(k.metal,[x,5.122,0],[x,4.78,1.034],.022,steel)
    }
  },75)
}
