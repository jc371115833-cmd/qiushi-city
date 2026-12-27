import * as T from 'three'
import {packets,packageCategory} from './packaging'
import {aisles,huang} from '../../world/streets/yuguShops'
import {rng,sample} from '../../math'
import {Front} from '../core/front'
import {canvasMap} from '../core/mesh'
import {contact,chalk,ledStrip,letters,steel,type Zone} from './shopfront'

const f=new Front(huang.a,huang.b),frame='#304247',teal='#136d6b'
export function verticalText(front:Front,k:Zone,u:number,y:number,d:number,w:number,h:number,
  text:string,ink:string,edge:string,brightness=.19){
  const tile=canvasMap(96,Math.min(1536,text.length*121),ctx=>{
    const spacing=ctx.canvas.height/text.length
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font='bold 86px "Microsoft YaHei",sans-serif'
    ctx.shadowBlur=3;ctx.shadowOffsetX=-3;ctx.shadowOffsetY=4;ctx.shadowColor='#122329b0'
    for(const [j,c] of Array.from(text).entries()){
      ctx.fillStyle=edge;ctx.fillText(c,46,(j+.535)*spacing)
      ctx.fillStyle=ink;ctx.fillText(c,48,(j+.506)*spacing)
    }
  })
  const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({
    map:tile,alphaTest:.3,emissive:0xffffff,emissiveMap:tile,emissiveIntensity:brightness
  }))
  face.position.set(...front.at(u,y,d));face.rotation.y=front.yaw
  k.signs.add(face)
}
const productColors=['#f2c05f','#c9503e','#995634','#579967','#4286a1','#ead5a5','#c8dfb3','#824855','#efa079','#40557b']
export function stock(k:Zone,layout?:{f:Front,aisles:number[],zones:string[],back:Front,left:Front,right:Front}){
  const f=layout?.f??new Front(huang.a,huang.b)
  const rand=rng(57613)
  const zones=layout?.zones??['文创','日用','零食','饮料','文具']
  for(const [a,u] of (layout?.aisles??aisles).entries()){
    const slot=packageCategory(zones[a])*8
    contact(f,k,u,.177,-10.24,2.347,8.161)
    f.box(k.inside,u,1.244,-10.24,.202,2.082,6.49,'#92928c')
    for(const d of [-6.958,-10.215,-13.506])for(const sign of [-1,1])
      f.box(k.metal,u+.485*sign,1.241,d,.072,2.094,.061,'#a3aba9')
    for(let level=0;level<5;level++){
      const y=.296+level*.399
      f.box(k.inside,u,y,-10.25,1.035,.058,6.613,chalk)
      for(const sign of [-1,1]){
        f.box(k.finish,u+.514*sign,y+.018,-10.25,.041,.066,6.617,'#f6b945')
        for(let n=0;n<10;n++){
          const d=-7.254-n*.661,h=.224+rand()*.128
          const color=productColors[(a*4+level*3+Math.floor(n*.5))%10]
          f.box(k.fixtures,u+.284*sign,y+.034+h*.5,d,.347,h,.628,color)
          packets(f,k.labels,u+.464*sign,y+.033,d,.63,h,slot+(level*2+Math.floor(n*.49))%7,slot<16?5:4,sign)
          f.box(k.little,u+.542*sign,y+.011,d,.006,.047,.142,chalk)
        }
      }
      f.box(k.fixtures,u,y+.19,-6.949,.861,.288,.149,sample(rand,productColors))
      packets(f,k.labels,u,y+.046,-6.867,.861,.289,slot+level,5)
      f.box(k.little,u,y,-6.904,1.063,.062,.064,teal)
    }
    f.box(k.inside,u,2.326,-10.234,1.122,.069,6.717,teal)
    f.box(k.finish,u,2.563,-7.913,1.109,.431,.068,teal)
    f.panel(k.signs,u,2.567,-7.874,1.042,.399,'0'+(a+1)+'   '+zones[a],{width:224,emissive:.49})
  }
  function cases(side:Front,count:number,depth:number){
    const pitch=side.len/count
    contact(side,k,side.len*.5,.177,-.253,side.len+1.084,1.917)
    for(let i=0;i<count;i++){
      const u=pitch*(i+.5)
      side.box(k.inside,u,1.429,-depth/2,pitch-.013,2.454,depth,'#f5f2e3')
      side.box(k.finish,u,1.346,.013,pitch-.082,1.921,.043,'#4d5652')
      side.box(k.bright,u,2.458,.033,pitch-.121,.221,.073,i%4?'#ebf9fa':'#caf2db')
      for(let j=0;j<5;j++){
        const color=sample(rand,productColors),y=.481+j*.36
        side.box(k.inside,u,y,.066,pitch-.12,.039,.095,chalk)
        for(let n=-1;n<=1;n++){
          side.box(k.fixtures,u+n*pitch*.245,y+.16,.08,pitch*.222,.261,.089,n<1?color:'#efe0d3')
          packets(side,k.labels,u+n*pitch*.245,y+.029,.131,pitch*.224,.261,(4*i+j)%15,2)
        }
      }
      side.box(k.finish,u+pitch*.32,1.39,.144,.022,.841,.022,steel)
      side.face(k.clear,u,1.382,.18,pitch-.064,1.934,'#8bafba')
    }
  }
  if(layout){cases(layout.back,17,.761);cases(layout.left,8,.71);cases(layout.right,8,.675);return}
  cases(new Front(huang.pt(70.42,-16.815),huang.pt(87.46,-16.815)),14,.738)
  cases(new Front(huang.pt(71.143,-5.384),huang.pt(71.143,-14.944)),8,.69)
  cases(new Front(huang.pt(86.917,-14.944),huang.pt(86.917,-5.384)),8,.463)
}
function register(k:Zone){
  for(const [u,width] of [[74.819,1.695],[82.311,2.097]]){
    f.box(k.inside,u,.586,-4.032,width,.809,.948,'#38645a')
    f.box(k.finish,u,1.008,-4.035,width+.081,.083,1.013,'#d4c096')
    for(let i=0;i<6;i++){
      const a=u+width*(i-2.5)/6
      f.box(k.fixtures,a,1.184,-4.032,width*.159,.292,.871,productColors[i])
      f.box(k.little,a,1.192,-3.581,width*.103,.17,.018,chalk)
    }
    f.panel(k.signs,u,.695,-3.541,width*.64,.396,width<2?'本周推荐':'求 是 好 物',{color:'#f5e6b2',width:256,emissive:.4})
  }
  const u=78.207
  f.box(k.g,u,.682,-4.077,3.413,.965,1.132,teal)
  f.box(k.inside,u,1.157,-4.077,3.651,.104,1.231,'#d8c698')
  f.box(k.inside,u,.631,-3.468,3.23,.704,.072,'#458b80')
  f.panel(k.signs,u,.653,-3.421,2.59,.458,'浙 大 超 市',{width:384,emissive:.48})
  f.box(k.finish,u+.596,1.288,-3.896,.381,.197,.435,frame)
  f.box(k.metal,u+.588,1.503,-3.91,.068,.499,.087,steel)
  f.box(k.finish,u+.588,1.693,-3.871,.702,.438,.081,frame)
  f.panel(k.signs,u+.588,1.694,-3.806,.635,.356,'欢迎光临',{width:172,bg:'#145f55',sub:'QIUSHI LIFE',emissive:.88})
  f.box(k.fixtures,u-.692,1.414,-3.772,.356,.401,.051,chalk)
  f.panel(k.signs,u-.692,1.417,-3.732,.326,.335,'收银',{bg:'#057469',width:120,emissive:.56})
  for(const d of [-4.06,-4.41])for(let j=0;j<4;j++){
    const [x,,z]=f.at(u-1.495+j*.181,0,d)
    k.fixtures.pole(x,1.197,z,.076,.078,.193,productColors[j],9)
    k.little.pole(x,1.391,z,.074,.062,.065,chalk,9)
  }
  for(const d of [-1.86,-6.14,-9.25,-12.69,-15.991])
    for(let i=0;i<5;i++)ledStrip(f,k,72.111+i*3.336,3.552,d,2.188,.21)
}
export function yuguMarket(k:Zone){
  const center=78.879
  f.box(k.g,center,.061,-8.441,17.58,.224,18.946,'#b9b8af')
  f.box(k.tile,center,.154,-8.446,17.53,.046,18.949,'#f4f0e6',4.585)
  f.box(k.inside,center,3.677,-8.779,17.45,.156,17.65,'#d3d3cb')
  f.box(k.inside,center,2.019,-17.703,17.41,3.85,.28,'#d0cfbc')
  for(const u of [70.267,87.526])f.box(k.wall,u,1.998,-8.447,.32,3.94,18.508,'#e5e5dc',3.14)
  stock(k);register(k)
  f.box(k.g,center,3.861,.579,17.548,.818,1.769,frame)
  f.box(k.g,center,4.566,1.27,17.537,1.756,.367,'#c55517')
  f.box(k.metal,center,5.478,1.21,17.731,.105,.727,'#ccc7b4')
  for(let i=0;i<137;i++)f.box(k.finish,70.195+.1277*i,4.59,1.473,.104,1.761,.083,i%4===1?'#da692e':'#d76624')
  f.box(k.metal,center,3.666,1.354,17.683,.103,.411,steel)
  f.box(k.finish,center,3.55,1.52,17.548,.153,.073,'#6d7773')
  letters(f,k,center,4.741,1.534,5.082,1.249,'浙大超市','#fffafa','#4f321e','900',.051)
  f.panel(k.signs,center,4.007,1.537,4.727,.329,'Z H E D A    S U P E R M A R K E T',{width:768,emissive:.42})
  for(const [a,b,n] of [[70.369,77.088,5],[79.9,84.747,4],[86.846,87.451,1]]){
    const w=(b-a)/n
    for(let j=0;j<n;j++){
      const u=a+w*(j+.5)
      f.face(k.clear,u,1.822,.098,w-.018,3.191,'#598787')
      f.box(k.metal,u-w*.5,1.835,.092,.052,3.264,.124,frame)
      f.box(k.finish,u,.285,.097,w,.21,.196,'#506d6c')
      f.box(k.inside,u,1.292,.104,w,.089,.036,'#2b716a')
      if(j%4===0)f.panel(k.signs,u,1.984,.164,Math.min(.61,w-.13),.873,'求是生活',{bg:'#bb5424',border:'#fff7d8',width:196,sub:'QIU SHI',emissive:.32})
    }
  }
  for(const [u,label] of [[70.352,'便利生活就在身边'],[87.422,'求是创新服务师生']] as const){
    f.box(k.g,u,1.808,.647,.359,3.384,1.368,teal)
    verticalText(f,k,u,1.81,1.352,.267,2.494,label,chalk,'#1f5347',.34)
  }
  for(const [u,w] of [[78.494,2.831],[85.793,2.108]]){
    f.box(k.finish,u,2.879,.068,w+.131,.222,.253,frame)
    for(const sign of [-1,1]){
      f.box(k.metal,u+w*.5*sign,1.731,.026,.127,3.271,.212,frame)
      f.box(k.metal,u+sign*(w*.5+.83),1.285,.263,.039,.72,.041,steel)
    }
    ledStrip(f,k,u,3.274,.945,w,.105)
    f.panel(k.signs,u,2.876,.214,1.021,.184,'欢 迎 光 临',{width:192})
    f.box(k.finish,u,.189,-.54,w-.27,.018,1.466,'#984341')
  }
  f.box(k.metal,center,3.39,.79,17.331,.083,1.534,steel)
  f.box(k.g,center,2.98,.075,17.191,.094,.145,frame)
  f.box(k.finish,75.39,3.335,1.647,10.12,.319,.142,'#21635f')
  f.panel(k.signs,75.39,3.339,1.723,7.203,.296,'求是生活     ·     玉 古 路 店',{width:524,emissive:.54})
}
