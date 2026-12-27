import * as T from 'three'
import {Geo,contactMap,basicMat,type P3} from '../core/mesh'
import {sin,cos,PI} from '../../math'
import {type MealSet,seats,yDeck,floor} from '../../world/dining/yishan'
import {type Finish} from './yishanFinish'

// Dining sets share one geometry per seat style. The individual table
// positions also define the physical obstacles in yishan.ts.
const oak='#d99654',frame='#c78c54',white='#fff9ed'
export function chair(g:Geo,x:number,z:number,a:number,blue:boolean,start=0){
  const sn=sin(a),cs=cos(a),color=blue?'#307397':'#e8ac67'
  const p=(u:number,y:number,v:number):P3=>[x+u*cs+v*sn,y+start,z-u*sn+v*cs]
  const box=(u:number,y:number,v:number,w:number,h:number,d:number,c:string)=>g.box(...p(u,y,v),w,h,d,c,a,.74)
  for(const u of [-1,1]){
    g.rod(p(u*.203,.013,-.2),p(u*.183,.438,-.163),.021,.027,frame,4,false,.63)
    g.rod(p(u*.199,.012,.185),p(u*.187,.455,.173),.021,.029,frame,4,false,.63)
    g.rod(p(u*.187,.413,.173),p(u*.187,.842,.226),.029,.021,oak,4,false,.63)
    box(u*.187,.388,.006,.034,.051,.381,frame)
  }
  box(0,.403,-.161,.373,.048,.039,oak)
  box(0,.45,0,.441,.054,.417,color)
  // Bowed plywood backrest, capped with a narrow end-grain edge.
  for(let j=0;j<3;j++){
    const back=(i:number,h:number)=>p((i-1.5)*.143,.583+.232*h,.232+.029*h-.016*(i-1.5)**2)
    g.quad(back(j,0),back(j+1,0),back(j+1,1),back(j,1),color)
    g.rod(back(j,1),back(j+1,1),.014,.014,color,4,false)
  }
}
function set(style:MealSet['style'],upper:boolean,detail:boolean,ash:boolean){
  const g=new Geo(),round=style==='round',small=style==='pair',blue=style==='blue'
  const w=small?.838:1.468
  if(round){
    g.pole(0,.009,0,.368,.246,.048,frame,16)
    g.pole(0,.052,0,.203,.164,.684,oak,16)
    g.pole(0,.737,0,.666,.666,.056,white,36)
    for(let i=-6;i<6;i++){
      const a=(i+.5)*PI/12,at=(r:number,y:number):P3=>[r*cos(a),y,r*sin(a)]
      g.box(...at(.844,.213),.463,.412,.227,frame,-a,.534)
      g.box(...at(.844,.449),.464,.063,.237,'#b5a380',-a)
      g.box(...at(1.094,.588),.088,1.176,.293,oak,-a,.576)
      g.box(...at(1.018,.814),.092,.636,.269,'#aaa99b',-a)
      if(detail)g.box(...at(1.091,1.187),.135,.038,.311,'#edc693',-a,.401)
    }
    for(const a of [-.663,0,.663])chair(g,.878*cos(a),.878*sin(a),PI/2-a,false)
  }else{
    g.box(0,.74,0,w,.052,.795,ash?upper?'#edc494':'#edbc84':upper?'#f5c084':white,0,1.21)
    for(const a of [-1,1]){
      g.box(0,.683,a*.331,w-.102,.061,.053,frame,0,1.21)
      for(const b of [-1,1]){
        const x=a*(w/2-.072)
        g.rod([x,.014,b*.357],[x,.726,b*.331],.033,.049,oak,4,false,1.3)
      }
      for(const x of small?[0]:[-.355,.355]){
        if(detail)chair(g,x,a*.65,a<0?PI:0,blue)
        else{
          g.box(x,.429,a*.658,.441,.083,.435,blue?'#397697':oak)
          g.box(x,.636,a*.868,.434,.333,.046,blue?'#377494':oak)
        }
      }
    }
  }
  if(detail){
    g.box(.057,.783,.012,.207,.029,.094,'#aa7446')
    g.box(.057,.859,.012,.139,.149,.012,ash&&upper?'#b9332e':'#28a6a1')
    if(ash&&upper){
      g.box(-.118,.816,.008,.142,.095,.108,'#eac7a2')
      g.box(-.118,.867,.008,.083,.039,.024,white)
    }
    g.box(.057,.812,.011,.14,.026,.015,'#ffebc5')
    for(const j of [-1,1])g.box(.057,.887,.012+j*.0067,.083,.013,.003,white)
  }
  return g.geometry()
}
export function furniture(root:T.Group,f:Finish,layout:MealSet[]=seats,levels=[0,yDeck],ash=false){
  const mats=new T.Matrix4()
  const shadows=basicMat({map:contactMap(),transparent:true,opacity:.673,depthWrite:false})
  const rooms=[] as {near:T.Group,far:T.Group,ao:T.Group,y:number}[]
  for(const y of levels){
    const near=new T.Group(),far=new T.Group(),ao=new T.Group()
    const places=layout.filter(t=>t.upper===(y>0))
    const fill=(mesh:T.InstancedMesh,items:MealSet[],scale=false)=>{
      items.forEach(({u,d,style,across},i)=>{
        mats.makeRotationY(across?PI/2:0)
        if(scale)mats.scale(new T.Vector3(style==='round'?3.943:style==='pair'?1.973:2.747,1,style==='round'?3.794:3.151))
        mesh.setMatrixAt(i,mats.setPosition(u,y+floor,-d))
      })
    }
    for(const style of ['pair','round','oak','blue'] as const){
      const items=places.filter(t=>t.style===style)
      if(!items.length)continue
      for(const detailed of [true,false]){
        const mesh=new T.InstancedMesh(set(style,y>0,detailed,ash),f.oak,items.length)
        fill(mesh,items)
        ;(detailed?near:far).add(mesh)
      }
    }
    const shade=new Geo()
    shade.flat(0,.007,0,1,1,'#b09c88')
    const mesh=new T.InstancedMesh(shade.geometry(),shadows,places.length)
    fill(mesh,places,true);ao.add(mesh)
    root.add(near,far,ao);rooms.push({near,far,ao,y})
  }
  return (d2:number,inside:boolean,height:number,d:number)=>{
    for(const {near,far,ao,y} of rooms){
      const deck=levels[1]??yDeck
      const active=!inside||d<.29||d>(ash?19:20.27)||height>=deck-.265&&height<deck+.39||(height>deck+.008)===(y>0)
      near.visible=active&&d2<55**2
      far.visible=active&&!near.visible&&d2<108**2
      ao.visible=active&&d2<72**2
    }
  }
}
