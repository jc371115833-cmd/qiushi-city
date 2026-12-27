import * as T from 'three'
import {Batch,Geo,type P3,textPlate} from '../core/mesh'
import {type PingFinish} from './pingSurface'
import {pingEquipment} from './pingTables'
import {firstD,rowD,pitch,half,hallEnd,passWidth,depth,floorY,benches,wallHeight} from '../../world/sports/pingHall'
import {sin,cos,PI,TAU} from '../../math'

const cream='#edece9',pipe='#c2c9cc',frame='#878d97',base='#52708c',post='#dde1e6'
const end=(depth+hallEnd)*.5,long=depth-hallEnd
function rubber(b:Batch,m:PingFinish){
  const red=b.get(m.floor),g=b.get(m.room)
  red.box(0,floorY-.236,-end,half*2-.09,.472,long+.127,'#c24e48',0,2.181)
  red.flat(0,floorY+.004,-end,2.223,long,'#9b3437',0,2.178)
  for(const side of [-1,1]){
    g.flat(side*1.093,floorY+.005,-end,.028,long,'#762e31')
    red.flat(side*8.988,floorY+.008,-end,.879,long,'#af423a',0,2.036)
    for(let i=-1;i<14;i++){
      const d=firstD+(i+.5)*pitch
      g.flat(side*8.637,floorY+.006,-d,.739,.026,'#f4bc65')
    }
  }
  for(const d of [hallEnd+.932,depth-1.342])g.flat(0,floorY+.006,-d,17.911,.018,'#df9681')
}
function bench(g:Geo,x:number,d:number){
  const s=x<0?-1:1
  for(const k of [-1,1]){
    g.box(x,.323,-d+k*1.107,.069,.471,.049,'#536779')
    g.box(x,.111,-d+k*1.107,.493,.064,.089,'#415663')
    g.box(x+.197*s,.535,-d+k*1.107,.047,.787,.044,'#748291')
  }
  for(const k of [-1,0,1]){
    g.box(x+.137*k,.534,-d,.126,.063,3.193,'#c48755')
    g.box(x+s*.209,.834+.106*k,-d,.047,.089,3.193,'#bc8051')
  }
}
function wallFans(g:Geo,x:number,d:number,s:number){
  const hub=3.393,r=.359
  g.box(x+s*.271,hub-.171,-d,.651,.073,.132,'#f2efe4')
  g.box(x+s*.143,hub,-d,.242,.179,.176,frame)
  g.rod([x-.003*s,hub,-d],[x-.071*s,hub,-d],.091,.059,'#e0dfd8',10)
  const pt=(k:number,rad:number,dx=0):P3=>[x+dx*s,hub+rad*cos(k),-d+rad*sin(k)]
  for(let i=0;i<18;i++){
    const a=i*TAU/18
    g.rod(pt(a,r),pt(a+TAU/18,r),.014,.014,cream,5,false)
    g.rod(pt(a,.068,-.069),pt(a,r),.005,.005,'#ebedee',3,false)
  }
  for(let i=0;i<4;i++){
    const a=i*PI/2
    g.quad(pt(a,.069),pt(a+.1,r*.867,.036),pt(a+.675,r*.926,.055),pt(a+.437,.074),'#9ba4a8')
  }
}
function wallRoom(b:Batch,m:PingFinish){
  const g=b.get(m.room),light=b.get(m.lit)
  const rows=13
  for(const sign of [-1,1]){
    const side=sign*(half-.19)
    g.box(side,2.916,-end,.119,5.844,long+.277,'#dadfe1')
    g.box(side-sign*.069,1.341,-end,.084,2.622,long,'#6589a7')
    for(const y of [.157,1.189,2.616])g.box(side-sign*.112,y,-end,.07,y===.157?.143:.053,long,base)
    for(let i=0;i<rows;i++){
      const d=rowD(i)
      g.box(side-sign*.141,3.792,-d,.049,1.921,4.433,'#7c8386')
      for(let j=0;j<4;j++){
        const z=-d+(j-1.5)*1.068
        g.box(side-sign*.171,3.795,z,.045,1.793,1.024,j%2?'#b6cbd7':'#c4d7df')
        g.box(side-sign*.213,3.657,z,.052,.045,1.024,cream)
        const h=.787+.141*sin(i*4.235+sign)+.18*cos(i*3.7+j)
        g.box(side-sign*.247,4.733-h*.5,z,.064,h,1.047,'#898c9f')
        g.box(side-sign*.279,4.757-h,z,.068,.041,1.073,'#707489')
      }
      g.box(side-sign*.205,4.751,-d,.154,.098,4.457,'#cccdd2')
      g.box(side-sign*.24,2.811,-d,.314,.121,4.449,cream)
      const z=-d-pitch/2
      g.box(side-sign*.197,2.84,z,.283,5.687,.486,post)
      g.box(side-sign*.197,.361,z,.314,.629,.525,'#b9c0c2')
      if(i%2===0)wallFans(g,side-.808*sign,-z,sign)
      if(i%3===1){
        g.box(side-sign*.371,1.574,z,.102,1.037,.567,'#b54c45')
        g.box(side-sign*.427,1.641,z,.015,.426,.422,'#d99b83')
        light.box(side-sign*.423,.474,z,.032,.186,.396,'#7ac7a4')
      }
    }
  }
  for(const {u,d} of benches)bench(g,u,d)
  for(const d of [hallEnd+.254,depth-.237]){
    const front=d<end,gap=front?passWidth+.034:0
    for(const k of [-1,1]){
      const x=k*(half+gap)*.5
      g.box(x,2.872,-d,half-gap,5.771,.178,'#e5e5de')
      g.box(x,1.344,-d,half-gap,2.699,.205,'#7195ac')
      g.box(x,2.653,-d,half-gap,.058,.243,'#4e6d85')
      g.box(k*5.492,3.518,-d+(front?-.134:.134),4.147,1.064,.163,base)
      for(let j=0;j<3;j++){
        const z=-d+(front?-.222:.222)
        g.box(k*5.483,3.211+.308*j,z,3.817,.047,.032,'#9eb9c4')
      }
    }
    if(front){
      g.box(0,4.393,-d,passWidth*2+.099,3.132,.218,cream)
      light.box(0,3.068,-d-.115,.671,.215,.058,'#379974')
    }
  }
}
function ceiling(b:Batch,m:PingFinish){
  const g=b.get(m.room),light=b.get(m.lit)
  g.box(0,wallHeight-.026,-end,19.218,.124,long+.109,'#d2d5d7')
  for(const sign of [-1,1]){
    const x=sign*5.534
    g.rod([x,5.09,-hallEnd],[x,5.09,-depth],.319,.319,pipe,16)
    for(let i=0;i<=26;i++){
      const d=firstD+(i-1)*pitch*.5
      g.rod([x,5.09,-d],[x,5.09,-d-.054],.328,.328,frame,14,false)
      if(i%2===1){
        for(const s of [-1,1])g.box(x+.334*s,5.253,-d,.022,.901,.039,'#74919d')
        g.box(x,4.748,-d,.753,.036,.047,'#748292')
        g.rod([x,5.478,-d],[sign*9.337,5.478,-d],.186,.186,'#9eabb0',10)
      }
    }
    for(const u of [2.851,7.903])g.box(u*sign,5.362,-end,.086,.236,long,'#a09b87')
    for(let j=0;j<3;j++){
      const u=sign*(j+.5)*3.242
      for(let i=0;i<26;i++){
        const d=firstD+(i-.5)*pitch*.5
        g.box(u,4.913,-d,.188,.103,2.364,'#879291')
        light.box(u,4.843,-d,.157,.054,2.319,'#fffffa')
        for(const k of [-1,1])g.box(u,5.315,-d+.944*k,.016,.811,.017,'#6e7b86')
      }
    }
  }
  g.box(0,5.296,-end,.13,.377,long,'#818a8f')
  for(let i=-1;i<13;i++){
    const z=-firstD-(i+.5)*pitch
    g.box(0,5.497,z,19.151,.402,.329,cream)
    for(const j of [-1,1])g.box(0,5.261,z+j*.196,18.77,.054,.053,'#aa7755')
    if(i%2===0){
      g.box(0,4.622,z,17.824,.118,.158,'#424955')
      for(const x of [-8.45,-3.49,3.49,8.45])g.box(x,5.008,z,.041,.757,.055,frame)
    }
  }
}
export function pingInterior(root:T.Group,m:PingFinish){
  const room=new T.Group(),b=new Batch()
  room.name='乒乓球房 · 双排球台'
  rubber(b,m);wallRoom(b,m);ceiling(b,m);b.finish(room,false,false)
  pingEquipment(room,m)
  const banner=textPlate('浙江大学  ·  玉泉校区',6.218,1.176,{color:'#e3efe5',bg:'#24608b',width:768,emissive:.766})
  banner.position.set(0,3.623,.386-depth);room.add(banner)
  root.add(room);return room
}
