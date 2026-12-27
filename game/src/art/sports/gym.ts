import * as T from 'three'
import type {Surfaces} from '../core/surfaces'
import {Batch,canvasMap,flatMat} from '../core/mesh'
import {porcelain} from '../library/readingRoom'
import {Front,fronts} from '../core/front'
import {buildings} from '../../world/campus'
import {GYM,gymEdge} from '../../world/places'
import {rng,sample} from '../../math'

// South end of the athletics hall. The cantilever, clerestory, nine-bay
// brick fascia and stair proportions are interpreted from the 2019 photograph.
function facingTiles(){
  const r=rng(597)
  const atlas=canvasMap(512,512,c=>{
    c.fillStyle='#99948d';c.fillRect(0,0,512,512)
    for(let i=0;i<26;i++)for(let j=0;j<26;j++){
      const k=Math.round(198+r()*56),w=512/26
      c.fillStyle=`rgb(${k},${k},${k-5})`;c.fillRect(i*w,j*w,w-1.12,w-1.31)
      c.fillStyle='rgba(255,255,255,.29)';c.fillRect(i*w,j*w,w-1,1.26)
    }
    for(let j=0;j<240;j++){
      const x=r()*512,y=r()*512,h=r()*90
      c.fillStyle='rgba(73,43,30,.037)';c.fillRect(x,y,r()*7+.93,h)
    }
  })
  atlas.wrapS=atlas.wrapT=T.RepeatWrapping
  return flatMat({map:atlas,side:T.DoubleSide})
}
export function gym(s:Surfaces){
  const root=new T.Group(),b=new Batch(),rand=rng(8831)
  root.name='邵逸夫体育馆'
  const east=new Front(gymEdge[0],gymEdge[1])
  const bld=buildings.find(v=>v.id===GYM)!
  const all=fronts(bld.p)
  const tile=b.get(facingTiles()),walls=b.get(porcelain()),metal=b.get(s.metal),dark=b.get(s.glass),lamp=b.get(s.windowLight),g=b.get(s.plain)
  const warm='#fff2de',pale='#ece3d1',slate='#393d41',silver='#bebab0',ivory='#f1e7ce'
  for(const face of all){
    const wide=face.len>52,front=face.nz<-.9
    const length=face.len,mid=length*.5
    face.box(walls,mid,3.91,-.278,length,7.82,.577,'#c1ad95',4)
    face.box(tile,mid,12.92,-.249,length+.195,10.65,.74,pale,3.37)
    const offset=front?4.36:wide?1.824:1.13
    if(wide){
      face.box(tile,mid-1.6*face.nx,12.69,.78,length+5.344,9.8,1.65,'#f1ead8',3.41)
      for(let i=0;i<13;i++){
        const u=3.72+4.02*i
        face.box(g,u,9.9,1.69,.46,13.64,.54,'#ded7c6')
        for(const y of [4.62,11.35,15.35]){
          const v=y<9?.16:1.702
          face.box(dark,u+1.916,y,v,3.443,2.286,.187,'#334d56')
          for(let k=0;k<4;k++){
            const x=u+.681+k*.847
            face.face(rand()<.4?lamp:dark,x,y,v+.116,.805,2.189,rand()>.39?'#af9e85':'#848888')
          }
          face.box(metal,u+1.916,y+.412,v+.17,3.41,.102,.097,slate)
        }
      }
      face.box(g,mid,7.6,.995,length+.43,.43,2.02,slate)
    }else{
      face.box(tile,mid,13.871,offset*.5,length+.18,8.672,offset,'#f5e9d7',3.75)
      face.box(g,mid,8.617,offset*.5,length+.13,2.173,offset+.079,'#333739')
      face.box(tile,mid,7.687,offset*.5,length+.04,.312,offset+.06,ivory,3)
      for(let k=0;k<9;k++){
        const x=mid+4.267*(k-4)
        face.box(dark,x,12.786,offset+.098,4.213,1.39,.265,'#242d32')
        for(let j=0;j<3;j++)face.face(lamp,x+1.383*(j-1),12.7,offset+.238,1.34,.897,sample(rand,['#8e847d','#625f58','#968672']))
      }
      face.box(tile,mid,15.636,offset+.355,38.224,4.828,.95,'#80604e',3.446)
      face.box(g,mid,13.277,offset+.188,38.04,.138,.989,'#463d31')
      face.box(g,mid,18.172,offset+.074,length+.174,.266,.23,'#865952')
      for(let i=-4;i<=4;i++)face.box(tile,mid+i*4.267-2.12,12.745,offset+.262,.267,1.16,.346,warm,3.41)
      for(const sign of [-1,1]){
        tile.tri(face.at(mid,20.38,offset+.02),face.at(mid+22.8*sign,18.157,offset+.02),face.at(mid,18.157,offset+.02),'#a4b1b6')
        for(let k=1;k<8;k++){
          const x=mid+sign*k*2.51,h=2.301-k*.25
          face.box(g,x,18.123+h*.5,offset+.17,.118,h,.184,'#7a8787')
        }
      }
    }
    face.box(metal,mid,18.30,offset*.5,length+.31,.152,offset+.117,'#6d7274')
  }
  const rear=new Front([280.8,-287.7],[233.9,-288.6]),mid=east.len*.5
  const at=(x:number,y:number,z:number)=>z<0?rear.at(mid+x,y,z+55.8):east.at(mid+x,y,z)
  for(const d of [-1,1]){
    const x=23.78*d
    const roof=b.get(s.trim)
    roof.quad(at(0,20.413,4.56),at(x,18.331,4.56),at(x,18.331,-57.18),at(0,20.413,-57.18),'#99a7ac')
    for(let j=0;j<19;j++){
      const u=(j+1)/19
      const p=at(u*x,20.461-u*2.08,4.58),q=at(u*x,20.461-u*2.08,-57.19)
      g.rod(p,q,.055,.055,'#8897a1',5,false)
    }
  }
  // Broad flight of 22 stone steps and side parapets.
  const f=east
  for(let i=0;i<22;i++){
    const d=11.34-7.34*(i+.5)/22,h=(i+1)*3.81/22
    f.box(walls,mid,h*.5,d,31.07,h,.336,'#bcb3a8',3.68)
    f.box(g,mid,h-.034,d,31.05,.059,.361,'#d1c8be')
    f.box(g,mid,h-.079,d+.174,31.017,.031,.021,'#635956')
    for(const side of [-1,1])f.box(g,mid+15.502*side,(h+.65)*.5,d,.42,h+.65,.358,ivory)
  }
  for(const side of [-1,1]){
    const x=mid+side*15.52
    f.line(metal,[x,.816,11.51],[x,4.637,4.067],.099,slate,7)
    f.box(tile,mid+side*19.45,1.9,1.988,8.244,3.81,4.096,warm,3.32)
    f.box(tile,mid+side*19.48,4.226,3.925,8.024,.994,.49,warm,3.32)
    f.box(g,x,.478,11.343,.583,.923,.69,'#dedacb')
  }
  f.box(tile,mid,1.956,2.01,31.012,3.821,4.08,'#dbd1bf',4)
  for(const u of [-21.27,-18.73,-16.02,-12,-8,-4,0,4,8,12,16.02,18.73,21.27]){
    f.box(tile,mid+u,5.743,2.19,.531,3.677,.542,'#a89a86',3.09)
    f.box(lamp,mid+u+.6,7.492,2.61,.24,.083,.221,'#fff4d3')
  }
  for(let i=-7;i<=7;i++){
    const u=mid+i*1.83
    f.box(dark,u,5.481,.052,1.78,3.12,.31,'#3b5760')
    f.box(metal,u+.88,5.481,.244,.065,3.12,.079,silver)
    f.box(metal,u,6.237,.25,1.79,.073,.076,silver)
    for(const j of [-1,1])f.box(metal,u+j*.098,4.98,.299,.035,.677,.078,'#cbb580')
  }
  f.box(g,mid,15.456,5.281,17.51,1.93,.142,'#573f35')
  f.panel(root,mid,15.431,5.39,16.8,1.832,'邵逸夫体育馆',{color:'#f6d28b',font:'Brush',width:1024,emissive:.36})
  f.box(g,mid,6.899,2.952,21.13,.87,.094,'#893329')
  f.panel(root,mid,6.91,3.022,20.86,.856,'玉 泉 杯　　校 园 运 动 会',{color:'#ffe8bf',bg:'#ab3123',width:1024,emissive:.19})
  b.finish(root)
  return root
}
