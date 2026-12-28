import * as T from 'three'
import {Batch,type Geo,tint,textPlate} from '../core/mesh'
import {door,ethnic,startBay} from '../../world/dining/ethnic'
import {rng,PI} from '../../math'
import {yFinish} from './yishanFinish'

const lighting=`
  vec3 n=normalize(mealN)*(gl_FrontFacing?1.:-1.);
  vec3 eye=normalize(mealEye);
  float d=-mealP.z,u=abs(mealP.x-16.51),h=mealP.y;
  float cc=max(0.,min(min(d,abs(d-12.44)),8.04-u));
  float contact=abs(h-.074);
  float occ=.56+.44*smoothstep(0.,.721,cc+.57*contact);
  float glow=exp(-.368*max(0.,d))*(1.-mealNight);
  float cove=exp(-abs(d-12.)*.67);
  float line=exp(-.43*u*u);
  float spread=.98+.247*n.y+.121*n.z+.071*n.x;
  float lateral=pow(.5+.5*cos(1.879*u),3.)*(.6+.4*cos(d*1.92));
  vec3 power=vec3(.707,.675,.634)+vec3(1.,.826,.567)*(.472*cove+.22*lateral+.164*line);
  power+=glow*vec3(.817,1.19,1.412)*(.776+.224*max(0.,n.z));
  outgoingLight*=power*occ*spread;
  outgoingLight/=1.+.179*outgoingLight;
  if(contact<.018&&n.y>.85){
    float shine=pow(max(0.,1.-abs(dot(eye,normalize(mealWorldN)))),3.);
    outgoingLight+=shine*(vec3(.157,.191,.227)*glow+vec3(.098,.085,.072)*(.59*lateral+.28*line+.65*cove));
  }
  #include <opaque_fragment>
`
const stainless='#aeb9b9',tile='#eeeee3',dark='#2a3d3d',teal='#24615d',copper='#ba8251'
function hotLine(g:Geo,light:Geo,glass:Geo){
  const rand=rng(5317)
  const palette=['#b74721','#cb8a48','#619c4c','#e7b672','#9b5935','#cdd280','#e8dfa5']
  const x=door
  g.box(x,1.804,-15.738,16.62,3.683,.351,tile)
  for(let j=-18;j<=18;j++)g.box(x+j*.438,1.544,-15.558,.009,3.186,.016,'#c3c6c4')
  for(let i=0;i<6;i++)g.box(x,1.047+i*.426,-15.556,16.49,.011,.019,'#c3c6c4')
  g.box(x,.539,-15.042,14.863,.996,.956,stainless)
  g.box(x,1.068,-15.009,14.963,.096,1.162,'#d0d8d9')
  g.box(x,2.426,-14.924,14.762,.522,1.272,stainless)
  g.box(x,2.145,-14.841,14.811,.094,1.598,'#7a8686')
  g.box(x,.537,-12.939,13.216,1.012,.928,tile)
  g.box(x,1.073,-12.928,13.274,.074,1.139,stainless)
  g.box(x,.962,-12.431,13.244,.055,.135,'#dee2d9')
  for(const side of [-1,1]){
    const v=x+side*7.314
    g.box(v,1.811,-13.821,1.473,3.681,2.874,'#ede6d3')
    g.box(v,1.258,-12.311,1.134,2.354,.122,'#b1b9b5')
    g.box(v,1.684,-12.236,.798,.803,.029,'#395b61')
    g.box(v+side*.438,1.237,-12.191,.031,.393,.046,'#d5dedb')
  }
  for(let i=-3;i<=3;i++){
    const u=x+i*1.882
    g.pole(u,1.113,-14.909,.32,.335,.369,'#747f81',12)
    g.pole(u,1.479,-14.909,.354,.112,.087,stainless,12)
    g.box(u,1.601,-14.909,.17,.063,.046,dark)
    if(i%2===0){
      g.box(u,1.146,-12.566,.281,.077,.231,dark)
      g.box(u,1.301,-12.501,.061,.201,.062,stainless)
      g.box(u,1.431,-12.513,.367,.214,.046,dark)
      light.box(u,1.433,-12.483,.333,.172,.014,'#336385')
      for(let j=-1;j<=1;j++)light.box(u+.023,1.432+j*.042,-12.467,.101+j*.028,.013,.007,'#cfedf4')
    }
  }
  for(let i=0;i<26;i++){
    const u=x+(i-12.5)*.482,v=palette[i%palette.length]
    g.box(u,1.152,-12.998,.453,.066,.493,'#e0e5e1')
    g.box(u,1.187,-12.998,.416,.033,.462,v)
    for(let j=0;j<12;j++){
      const xx=u+(rand()-.5)*.319,z=-13.007+(rand()-.5)*.376
      g.box(xx,1.208+rand()*.044,z,.091,.047,.061,j===3?'#81a34c':tint(v,.73+rand()*.619),rand()*PI)
    }
  }
  g.box(x,1.726,-12.78,13.264,.056,.761,stainless)
  glass.box(x,1.532,-12.59,13.102,.357,.022,'#b1d4cf')
  light.box(x,1.686,-12.782,13.117,.023,.065,'#fff2ca')
  for(let j=-4;j<=4;j++){
    g.box(x+j*1.633,1.431,-12.594,.027,.588,.032,stainless)
    if(j===-4)continue
    const v=x+(j-.5)*1.633
    g.pole(v,2.027,-12.917,.012,.011,.441,dark,5)
    g.pole(v,1.922,-12.917,.148,.051,.152,copper,12)
    light.pole(v,1.909,-12.917,.139,.136,.024,'#ffe4a8',12)
  }
}
export function ethnicRoom(room:T.Group){
  const f=yFinish(lighting,'ethnic'),b=new Batch(),g=b.get(f.mat),lit=b.get(f.lamp),wood=b.get(f.oak)
  const x=door,w=ethnic.w-startBay
  b.get(f.floor).box(x,-.038,-7.997,w,.224,16.006,'#c5c5b7',0,3.36)
  g.box(x,3.559,-7.946,w,.423,16.042,'#efede4')
  g.box(x,3.346,-6.189,3.186,.068,12.314,'#b79873')
  for(const s of [-1,1]){
    const u=x+s*8.031
    g.box(u,1.746,-7.93,.227,3.473,15.935,'#efeae0')
    wood.box(u-s*.124,.616,-6.21,.075,1.098,12.369,'#b49671',0,1.111)
    g.box(u-s*.137,1.171,-6.211,.139,.069,12.367,teal)
    for(let j=0;j<=28;j++)g.box(u-s*.17,.612,-.294-j*.415,.021,.984,.019,'#845f43')
    for(let j=0;j<4;j++){
      const d=1.952+j*2.799
      g.box(u-s*.145,2.268,-d,.071,1.279,1.159,'#d2ac74')
      g.box(u-s*.184,2.268,-d,.016,1.206,1.092,j%2?'#246666':'#3b7b74')
      for(let k=0;k<4;k++)for(const a of [-1,1])
        g.rod([u-s*.212,2.261+a*.464,-d],[u-s*.212,2.261,-d+a*(.434-k*.109)],.013,.013,'#f3cc91',4,false)
    }
  }
  for(let i=-2;i<=2;i++){
    const u=x+i*3.287
    for(let j=0;j<4;j++){
      const z=-1.821-3*j
      if(i){
        g.box(u,3.308,z,1.182,.096,.34,'#c6beb2')
        lit.box(u,3.252,z,1.101,.026,.301,'#fffceb')
      }else{
        g.pole(u,2.735,z,.017,.017,.578,dark,6)
        g.pole(u,2.536,z,.23,.06,.251,teal,16)
        g.pole(u,2.494,z,.237,.231,.048,copper,16)
        lit.pole(u,2.483,z,.216,.217,.021,'#ffefca',16)
      }
    }
  }
  hotLine(g,lit,b.get(f.glass))
  wood.box(x,2.874,-12.522,16.159,1.038,1.078,'#a77448',0,1.834)
  for(let i=-1;i<=1;i++){
    const u=x+i*4.442
    g.box(u,2.724,-11.973,4.401,.571,.083,teal)
    for(const h of [2.426,3.021])lit.box(u,h,-11.93,4.425,.026,.036,'#ffe9b4')
    const sign=textPlate(['民 族 风 味','大 众 菜 品','风 味 窗 口'][i+1],1.815,.307,
      {color:'#fff2cb',emissive:.762,width:318})
    sign.position.set(u,2.72,-11.916);room.add(sign)
  }
  b.finish(room,false,false)
  return f
}
