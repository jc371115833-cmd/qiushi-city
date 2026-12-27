import {outpatientHall} from './outpatientHall'
import {Front,fronts} from '../core/front'
import {entryU,medical,wing,wards} from '../../world/buildings/clinic'
import {windowPane,aircon,letters,ledStrip,type Zone} from '../retail/shopfront'
import {PI,sample,cos,sin} from '../../math'

export const hospitalFront=new Front(medical.a,medical.b)
const chalk='#e9e6de',aluminum='#d1d5d6',basalt='#544c49',dark='#283337'
export function outpatient(k:Zone){
  const {g,stone,wall,steel,finish,metal,little,signs}=k
  const f=hospitalFront
  const cream='#ded9d1'
  // Main volume, deep court and low side wing. Keep the upper parts of
  // the party wall, but never draw coincident windows inside the seam.
  for(const [j,slab] of wards.entries()){
    const {h,p}=slab,levels=j?2:3,story=h/levels
    g.floor(p,h,'#97958d')
    for(const side of fronts(p)){
      const l=side.len,m=l/2
      const a=medical.toLocal(...side.start),b=medical.toLocal(...side.end)
      const seam=Math.abs(a.u-wing)<.05&&Math.abs(b.u-wing)<.05
      const isEntrance=Math.abs(a.d)+Math.abs(b.d)<.059
      if(seam){
        if(!j)side.face(wall,m,(h+wards[1].h)/2,0,l,h-wards[1].h,cream,3.48)
        continue
      }
      if(isEntrance&&!j)side.face(wall,m,(h+4.36)/2,0,l,h-4.36,'#c7c2b7',3.48)
      else side.face(wall,m,h/2,0,l,h,cream,3.48)
      side.box(g,m,h,.027,l+.064,.122,.286,'#9b978d')
      if(!isEntrance||j)side.box(g,m,.177,.06,l,.35,.134,'#85827f')
      if(isEntrance||l<2.39)continue
      const count=Math.max(1,Math.round(l/3.6)),bay=l/count
      for(let floor=0;floor<levels;floor++){
        const y=floor*story+2.059
        if(floor)side.box(g,m,floor*story,.07,l,.149,.18,'#c4bcae')
        for(let i=0;i<count;i++){
          const u=(i+.5)*bay,w=bay*(j?.61:.66)
          windowPane(side,k,u,y,.076,w,1.917,false)
          side.box(finish,u,y+.422,.094,w,.059,.059,aluminum)
          side.box(finish,u,y,.089,.053,1.929,.067,aluminum)
          if(i%3===1)aircon(side,k,u+w*.635,y-.742,.21,.97)
        }
      }
    }
  }
  // Flat roof membranes, drainage joints, cap stones and service pipes.
  for(const [l,stop,d,e,h] of [[-12.26,-.61,-57.5,-8.72,12.51],[.04,38.02,-57.44,-47.59,12.51],
    [32.14,45.08,-46.98,-.53,12.51],[.23,10.22,-20.12,-.159,12.51],[10.69,25.08,-26.61,-.31,8.28]]){
    for(let j=d;j<e;j+=3.17)f.box(finish,(l+stop)/2,h+.012,j,stop-l,.021,.052,'#878681')
    for(let j=l;j<stop;j+=3.17)f.box(finish,j,h+.012,(d+e)/2,.048,.022,e-d,'#838480')
    for(let j=0;j<2;j++)f.line(finish,[l+.42+j*.294,h+.261,d+.32],[l+.42+j*.294,h+.261,e-.32],.073,'#a7a6a2')
    for(let j=d+.39;j<e-.21;j+=3.21)f.box(finish,l+.51,h+.156,j,1.06,.214,.135,'#706d67')
  }
  for(const [u,d] of [[-6.13,-17.15],[31.76,-50.06],[38.44,-22.35]]){
    f.box(g,u,13.12,d,4.13,1.27,3.82,'#aaa498')
    f.box(g,u,13.86,d,4.34,.262,4.08,'#c1bab2')
    for(const i of [-1,1]){
      f.box(finish,u+i,14.26,d,1.64,.778,1.91,'#dad4ca')
      const [x,z]=medical.pt(u+i,d)
      finish.pole(x,14.623,z,.688,.688,.067,'#464b49',9)
      for(let m=-4;m<=4;m++)f.box(little,u+i+.157*m,14.715,d,.027,.016,1.46,'#bfbeb6')
    }
  }
  // Continuous glazed bands on the two floors above the lobby.
  const mid=wing*.5
  for(let i=0;i<2;i++){
    const base=4.57+i*3.82
    f.box(g,mid,base+.88,.099,wing+.07,1.795,.35,'#c6beb3')
    f.box(g,mid,base+.055,.17,wing+.11,.116,.382,'#87857e')
    f.box(g,mid,base+2.637,.055,wing-.235,1.729,.137,dark)
    for(let j=0;j<5;j++){
      const u=.297+(j+.5)*1.985
      windowPane(f,k,u,base+2.628,.153,1.927,1.56,true)
      f.box(metal,u,base+2.679,.19,.048,1.51,.062,aluminum)
      f.box(metal,u,base+3.069,.196,1.99,.049,.065,aluminum)
      if((i+j)%3===1)for(let v=0;v<12;v++)f.box(little,u-.82+v*.143,base+2.645,.2,.015,1.522,.02,aluminum)
    }
    f.box(g,mid,base+3.61,.142,wing+.105,.431,.331,cream)
  }
  f.box(g,mid,12.213,.13,wing+.29,.673,.565,'#b6b0a5')
  f.box(g,2.61,12.665,-4.436,4.8,1.44,3.679,'#b9b3ac')
  f.box(g,2.61,13.436,-4.436,5.10,.18,3.859,'#989489')
  for(let j=0;j<2;j++){
    const u=.365+j*9.81
    f.box(g,u,7.01,.278,.148,5.949,.142,cream)
  }
  letters(f,k,5.226,5.514,.335,6.01,1.217,'浙大医院','#9e3e31','#6e413d','800',.24)
  letters(f,k,5.745,9.54,.321,3.076,.964,'门诊部','#fbf5e6','#86715a','600')
  f.panel(signs,5.725,8.921,.321,4.712,.335,'OUTPATIENT   SERVICE',{color:'#fefae6',width:560,emissive:.153})
  // Copper rosette and cross, with each part standing proud of the wall.
  const badge=(u:number,y:number)=>{
    const dot=(x:number,h:number,d:number,size:number,c:string)=>
      finish.rod(f.at(x,h,d),f.at(x,h,d+.034),size,size,c,18)
    for(let i=0;i<4;i++)dot(u+sin(i*PI*.5)*.319,y+cos(i*PI*.5)*.319,.292,.277,'#a67e52')
    dot(u,y,.331,.471,'#c2a780')
    f.box(finish,u,y,.403,.605,.207,.067,'#f3dea7')
    f.box(finish,u,y,.402,.214,.605,.067,'#f3dea7')
  }
  badge(3.196,9.249)
  aircon(f,k,9.596,8.876,.535)
  f.wire(little,9.55,10.41,8.745,.6,.489,.018,dark)

  // Low, polished dark stone plinth extends past the main stair tower.
  f.box(stone,2.88,3.984,.144,15.717,1.341,.692,basalt,2.594)
  for(const [u,v] of [[-4.978,entryU-2.512],[entryU+2.512,10.739]])
    f.box(stone,(u+v)/2,1.69,.136,v-u,3.385,.688,basalt,2.594)
  f.box(g,2.88,4.608,.456,15.795,.116,.317,'#443c38')
  for(let i=0;i<12;i++)if(i<6||i>8)f.box(finish,-4.73+i*1.347,2.301,.496,.018,4.52,.029,'#373534')
  for(const [u,w] of [[-1.517,5.817],[8.912,2.877]]){
    windowPane(f,k,u,1.891,.56,w,2.857,false)
    for(let j=-1;j<=1;j++)f.box(metal,u+.25*j*w,1.903,.609,.048,2.842,.069,'#565854')
  }
  const a=entryU
  outpatientHall(f,k)
  f.box(g,a,2.882,.726,5.373,.744,.149,'#2a2222')
  f.panel(signs,a,2.907,.815,5.127,.473,'患 者 至 上　求 是 创 新',{color:'#ff5436',emissive:.975,width:896})
  f.box(steel,a,3.534,1.523,6.882,.242,2.289,'#abaeac')
  f.box(g,a,3.681,1.578,6.995,.06,2.366,'#6f736f')
  for(const j of [-1,0,1]){
    f.line(metal,[a+j*2.826,3.65,2.528],[a+j*2.826,4.323,.543],.028,aluminum)
    ledStrip(f,k,a+j*2.003,3.381,1.679,.114,1.293)
  }
  for(let i=0;i<4;i++)f.box(g,a,.052+i*.029,1.228,7.11,.037,3.088-i*.258,i%2?'#c7c2bb':'#bcb9b2')
  f.panel(signs,a-2.822,1.662,.884,.335,.481,'门诊',{color:'#37617d',bg:'#f4f6f4',width:96})
  // The two-storey bay and the post-supported bicycle awning.
  const w=f.len-wing,center=wing+w/2
  f.box(g,center,4.108,.172,w,.346,.393,'#d1c9ba')
  f.box(steel,center,4.107,1.116,w+.587,.182,2.182,'#b3afaa')
  f.box(g,center,3.963,1.813,w+.612,.133,.663,'#807d74')
  for(const u of [11.24,17.78,24.21]){
    f.box(metal,u,2.009,1.72,.168,4.018,.171,'#9d9c93')
    f.line(metal,[u,3.719,.16],[u,4.024,2.115],.067,'#aaa6a3',5)
  }
  for(const [i,s] of [1.12,3.61,6.2,9.72,12.39,14.386].entries()){
    const u=wing+s,ww=[1.242,1.882,1.253,2.154,1.67,1.26][i]
    windowPane(f,k,u,6.24,.061,ww,1.774,false)
    f.box(finish,u,6.564,.125,ww,.051,.065,aluminum)
    f.box(finish,u,6.245,.125,.056,1.747,.059,aluminum)
    if(i===1||i===4){aircon(f,k,u-.396,2.4,.278);continue}
    windowPane(f,k,u,1.794,.067,ww,1.57,false)
    for(let j=-3;j<=3;j++)f.box(little,u+ww*j/8,1.813,.144,.024,1.514,.035,'#626761')
  }
  f.wire(metal,11.27,17.73,2.975,.73,.14,.018,'#43423c')
  f.box(g,15.644,1.354,.115,1.245,2.612,.219,'#3d4141')
  forecourt(k)
}

// Street furniture helps distinguish the small driveway from a second street.
function forecourt(k:Zone){
  const {finish,metal,little,g,clear,signs,random:r}=k
  const f=hospitalFront
  for(const u of [-.653,9.878])f.box(g,u,.071,5.784,.159,.189,4.694,'#b5afa2')
  // Glazed public phones beside the bulletin board.
  for(let j=0;j<2;j++){
    const x=-2.372+j*1.02,d=7.177
    for(const side of [-1,1]){
      for(const v of [-.514,.514])f.box(metal,x+side*.498,1.229,d+v,.055,2.435,.056,'#657f86')
      f.box(clear,x+side*.494,1.156,d,.018,2.179,1.015,'#90c7d7')
    }
    f.box(clear,x,1.229,d-.518,.973,2.297,.038,'#72afbd')
    f.box(k.steel,x,2.364,d,1.065,.271,1.179,'#718687')
    f.box(finish,x,1.351,d-.359,.399,.632,.228,'#577275')
    f.box(little,x-.102,1.376,d-.205,.078,.339,.06,dark)
    f.box(little,x+.061,1.489,d-.209,.131,.083,.055,'#a4b7a3')
    f.panel(signs,x,2.362,d+.606,.918,.198,'公用电话',{color:'#466689',bg:chalk,width:196})
  }
  for(const [u,d] of [[-.66,3.22],[10.17,3.92]]){
    for(const s of [-1,1])f.box(metal,u+s*1.378,1.148,d,.106,2.306,.134,'#899390')
    f.box(metal,u,2.251,d,2.923,.164,.516,'#667b77')
    f.box(finish,u,1.561,d,2.757,1.182,.123,'#356b6a')
    for(let j=0;j<3;j++){
      const x=u-.848+j*.848
      f.box(finish,x,1.546,d+.074,.809,1.018,.037,j===1?'#e2eee2':'#eef2ed')
      f.box(little,x,1.941,d+.095,.512,.077,.014,'#49717b')
      for(let m=0;m<9;m++)f.box(little,x-.242+r()*.118,1.839-m*.081,d+.095,.333+r()*.223,.015,.017,'#848884')
    }
  }
  f.box(g,10.27,.49,7.924,.478,.939,.478,'#5b5d59')
  f.box(g,10.27,1.04,7.924,.513,.074,.524,'#414945')
  for(let j=0;j<6;j++)f.box(finish,10.08+j*.074,.438,8.162,.05,.758,.046,'#bd9557')
  const [x,z]=medical.pt(10.63,7.39)
  finish.pole(x,0,z,.098,.051,3.186,'#314244',8)
  finish.pole(x,3.153,z,.104,.344,.258,'#393c37',8)
  finish.pole(x,3.376,z,.343,.437,.502,'#f3ecd2',8)
  finish.pole(x,3.878,z,.491,.134,.168,'#2d3840',8)
  for(let i=0;i<4;i++){
    const a=PI*i*.5
    metal.rod([x+.331*cos(a),3.387,z+.331*sin(a)],[x+.456*cos(a),3.922,z+.456*sin(a)],.019,.024,dark,5)
  }
  for(const [u,d,w,h] of [[-4.685,3.28,.89,1.04],[8.413,1.568,.6,.81],[11.94,7.22,.784,1.17],
    [13.47,6.98,.892,1.04],[18.59,7.176,1.187,1.152],[24.21,6.41,1.131,1.611]]){
    const [a,b]=medical.pt(u,d)
    for(let j=0;j<17;j++)finish.ellipsoid(a+(r()-.5)*w*1.46,h*(.344+r()*.389),b+(r()-.5)*w,
      w*.416,h*.404,w*.432,sample(r,['#4f6d30','#577833','#638439','#3a5b2e']),6,4)
  }
}
