import * as T from 'three'
import {PI,TAU,cos,sin,rng} from '../../math'
import {Geo,type P3,tint,flatMat} from '../core/mesh'
import {guests,type DiningChair} from '../../activities/dining/tables'
import {floor} from '../../world/dining/yishan'
import type {Canteen} from '../../activities/dining/canteen'

const ceramic='#e9f0ea',rim='#b3d3d7',white='#fff1d2',rice='#fff8e8',sesame='#f7d387'

// Table and carry poses share the very same serving. Model axes match
// the character rig, +z across the table and -x on the right-hand side.
export function servingMesh(order:number,utensils=true){
  const g=new Geo(),r=rng(48121+order*179)
  const hot=order===0,dumpling=order===1,wide=order===2,salad=order===3
  const pasta=wide||order===5
  const hue=order<6?'#268c8c':'#aa6146'
  g.box(0,.006,0,.443,.012,.268,hue)
  for(const s of [-1,1]){
    g.box(s*.218,.018,0,.01,.024,.275,hue)
    g.box(0,.018,s*.135,.437,.019,.009,hue)
    g.box(s*.218,.022,0,.025,.015,.125,hue)
  }
  const x=-.044
  function bowl(x:number,z:number,w:number,h:number,contents:string){
    g.pole(x,.012,z,w*.623,w*.717,.012,rim,18)
    g.pole(x,.024,z,w*.719,w,h-.018,ceramic,24)
    g.pole(x,h+.003,z,w*1.008,w*1.013,.008,rim,24)
    g.pole(x,h+.01,z,w*.925,w*.925,.004,contents,24)
  }
  function egg(u:number,y:number,v:number){
    g.ellipsoid(u,y,v,.04,.016,.036,white,10,5)
    g.ellipsoid(u,y+.012,v,.022,.012,.022,'#ffb125',10,4)
  }
  function garnish(n:number,height:number,radius:number,green=true){
    for(let k=0;k<n;k++){
      const a=r()*TAU,d=radius*Math.sqrt(r()),size=.005+r()*.005
      g.box(x+cos(a)*d,height,sin(a)*d,size,.005,size*1.46,
        !green?sesame:k%3?'#569d2f':'#b6da51',a)
    }
  }
  if(hot){
    // A stainless pot with twin handles and a tomato-coloured broth.
    g.pole(x,.014,0,.089,.112,.094,'#78848a',24)
    g.pole(x,.109,0,.111,.112,.007,'#c3d4d2',24)
    g.pole(x,.116,0,.104,.104,.003,'#953c16',24)
    for(const s of [-1,1])g.box(x+s*.119,.096,0,.036,.015,.069,'#383637')
    for(let i=0;i<13;i++){
      const a=i*2.396,d=.021+i*.00491
      g.box(x+cos(a)*d,.123,sin(a)*d,.032,.023,.016,[white,'#c0602a','#92b33b'][i%3],a)
    }
    garnish(21,.136,.082)
  }else if(dumpling){
    bowl(x,0,.114,.036,white)
    for(let i=0;i<6;i++){
      const a=i*PI/3,u=x+cos(a)*.065,v=sin(a)*.065
      g.ellipsoid(u,.067,v,.029,.021,.027,'#e2af68',8,5)
      for(const side of [-1,0,1])g.box(u-.012*side*sin(a),.083,v+.012*side*cos(a),.013,.011,.009,white,-a)
    }
    g.pole(x,.048,0,.028,.029,.024,'#43575c',12)
    g.pole(x,.072,0,.024,.024,.002,'#591e0e',12)
  }else if(pasta){
    bowl(x,0,.114,.095,wide?'#ae6022':'#965429')
    const noodle=(t:number,a:number,j:number):P3=>[
      x+(.039+.034*sin(t*1.47+a))*cos(t)+.018*cos(a),.105+.0021*j+.008*sin(t*3.67+a),
      (.048+.027*cos(2.12*t+a))*sin(t)+.011*sin(a)]
    for(let j=0;j<(wide?7:11);j++){
      const a=j*2.39
      for(let i=0;i<16;i++){
        const t=.348*i+a
        const size=wide?.0078:.0038
        g.rod(noodle(t,a,j),noodle(t+.364,a,j),size,size,wide?j%3?'#f5d090':'#ffe9b7':'#cb8c35',4,false)
      }
    }
    for(let j=0;j<4;j++){
      const a=.428*j+1.115
      g.ellipsoid(x+.075*cos(a),.117,.071*sin(a),.016,.007,.022,j%2?'#769933':'#a6562a',7,4)
    }
    if(wide)egg(x-.028,.127,.012)
    else for(let k=0;k<6;k++)g.box(x+.04*cos(k),.126,.036*sin(k),.01,.006,.068,'#547128',k*.37)
    garnish(14,.132,.079)
  }else if(salad){
    bowl(x,0,.116,.074,'#6b9d39')
    for(let k=0;k<26;k++){
      const a=k*2.4,d=.092*Math.sqrt(k/26)
      g.ellipsoid(x+d*cos(a),.094+.012*r(),d*sin(a),.022,.016,.022,
        ['#aaca43','#6fa33e','#fb8b19','#e54a2e','#f2d6a8'][k%5],6,3)
    }
    egg(x+.014,.114,.016)
  }else{
    bowl(x,0,.115,.059,rice)
    g.ellipsoid(x+.032,.074,0,.066,.036,.084,rice,12,6)
    const palette=order===4?['#a4381b','#bf692b','#a3220c']:order===7?['#e44816','#f7bc39','#ef5020']:
      order===9?['#ea9244','#ffd187','#d77523']:['#91451c','#ac5527','#ed9b3c']
    for(let k=0;k<21;k++){
      const a=k*2.391,d=.063*Math.sqrt(k/21)
      const hue=k>14&&order!==9?k%2?'#53862a':'#84b83e':palette[k%3]
      const u=x-.029+d*cos(a),v=.012+d*sin(a)
      g.box(u,.091+.011*r(),v,.029,.025,.024,tint(hue,.836+.36*r()),a)
    }
    if(order===6)egg(x+.027,.107,.011)
    garnish(17,.114,.078,order!==4)
  }
  bowl(.127,.046,.059,.073,hot||salad||order===9?rice:'#d4983e')
  if(hot||salad||order===9)g.ellipsoid(.127,.087,.046,.051,.021,.051,rice,9,4)
  else for(let i=0;i<6;i++)g.box(.127+.034*cos(i),.09,.046+.026*sin(i),.017,.009,.008,i%2?'#659341':white,i)
  g.pole(.134,.015,-.069,.033,.048,.025,ceramic,15)
  g.pole(.134,.04,-.069,.043,.043,.003,'#b65024',15)
  if(utensils)for(let i=0;i<2;i++)g.rod([-.189,.036+i*.004,-.118+i*.012],[.045,.035,-.115+i*.012],.004,.0028,'#75452a',6)
  return g
}

const material=flatMat({emissive:new T.Color(.026,.019,.009)})
const cache=new Map<number,T.BufferGeometry>()
export const trayItem=13
export function trayMesh(order:number,utensils=true){
  const key=utensils?order:-1-order
  let geometry=cache.get(key)
  if(!geometry){
    geometry=servingMesh(order,utensils).geometry()
    cache.set(key,geometry)
  }
  return new T.Mesh(geometry,material)
}
function put(mesh:T.Object3D,seat:DiningChair){
  mesh.position.set(seat.x+seat.reach*sin(seat.yaw),seat.y+floor+.767,seat.z-seat.reach*cos(seat.yaw))
  mesh.rotation.y=PI-seat.yaw
}

export function diningTrays(){
  const root=new T.Group()
  root.name='怡膳堂 · 餐盘'
  // The plate stays on the table while the seated visitor plays an
  // animation. Other diners only draw their food at conversational range.
  const meals=guests.map((chair,index)=>{
    const mesh=trayMesh((index*7+1)%10)
    put(mesh,chair)
    root.add(mesh)
    return mesh
  })
  let dish:T.Mesh|undefined,previous=-1
  return {root,update(cam:T.Vector3,meal:Canteen,light:boolean,show:boolean){
    root.visible=show
    if(!show)return
    for(const tray of meals){
      const d=cam.distanceToSquared(tray.position)
      tray.visible=d<(light?34:88)&&Math.abs(cam.y-tray.position.y)<3.28
    }
    const order=meal.eating?meal.order:-1
    if(previous!==order){
      if(dish)root.remove(dish)
      dish=order<0?undefined:trayMesh(order,false)
      if(dish)root.add(dish)
      previous=order
    }
    if(dish&&meal.place)put(dish,meal.place.chair)
  }}
}
