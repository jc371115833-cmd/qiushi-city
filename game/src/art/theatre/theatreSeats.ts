import * as T from 'three'
import {Batch,Geo} from '../core/mesh'
import {seats,pitPitch,pitStep,frontY,rearY,tierY,tierFront,tierStep,tierPitch,rearLevel,rankWidth} from '../../world/buildings/theatre'
import type {TheatreFinish} from './theatreFinish'

const walnut='#703929',end='#cf9156',cushion='#d43246'
function chair(){
  const g=new Geo()
  g.box(0,.216,.001,.352,.069,.46,'#382833')
  g.box(0,.145,.014,.303,.262,.141,'#44303b')
  g.box(0,.379,-.039,.448,.137,.404,'#892135')
  g.box(0,.462,-.059,.432,.071,.39,cushion)
  g.box(0,.663,.168,.456,.706,.133,'#8c1833')
  g.box(0,.763,.109,.431,.555,.126,'#d32139')
  // Soft bullnose on top of the upholstered seat. The rear has a narrow
  // beech trim, a number tag and a fold-down writing tablet below.
  g.rod([-.219,1.004,.147],[.219,1.004,.147],.092,.092,'#eb3441',7)
  g.box(0,.855,.242,.437,.277,.033,'#d21d32')
  g.box(0,.605,.247,.414,.208,.026,'#95202b')
  g.box(0,.689,.268,.363,.04,.018,'#d58853')
  g.box(0,.911,.264,.091,.036,.011,'#fdd9ab')
  for(const side of [-1,1]){
    const x=.241*side
    g.box(x,.32,-.016,.056,.597,.254,walnut)
    g.box(x,.63,-.034,.071,.066,.438,end)
    g.box(x,.909,.158,.041,.291,.168,end)
  }
  return g.geometry()
}
function distantChair(){
  const g=new Geo()
  g.box(0,.635,.133,.451,.844,.22,'#be1b32')
  g.box(0,.391,-.07,.431,.192,.39,cushion)
  for(const side of [-1,1]){
    g.box(side*.242,.377,-.012,.057,.571,.346,walnut)
    g.box(side*.242,.637,-.035,.07,.062,.441,end)
  }
  g.box(0,.736,.256,.365,.048,.017,'#c98250')
  return g.geometry()
}
export function seating(root:T.Group,f:TheatreFinish){
  const b=new Batch(),wood=b.get(f.wood),g=b.get(f.plain),textile=b.get(f.velvet),light=b.get(f.glow)
  // Keep near rows detailed. Far rows retain their silhouettes and colour
  // variation without rendering the undersides, tags and tablet fittings.
  const geo=chair(),far=distantChair(),obj=new T.Object3D()
  const banks:T.InstancedMesh[]=[]
  let index=0
  for(const upper of [false,true])for(const side of [-1,0,1])for(const section of upper?[0]:[0,1]){
    const rows=seats.filter(r=>r.upper===upper&&Math.sign(r.u)===side&&(upper||+(r.d>44)===section))
    const count=rows.reduce((sum,r)=>sum+r.n,0)
    const mesh=new T.InstancedMesh(geo,f.plain,count)
    let k=0
    for(const row of rows){
      const {y,n,u,d,span}=row
      for(let i=0;i<n;i++){
        const x=u+span*((i+.5)/n-.5)
        obj.position.set(x,y,-d)
        obj.rotation.y=Math.atan2(x,88-d)*.607
        obj.updateMatrix()
        mesh.setMatrixAt(k,obj.matrix)
        mesh.setColorAt(k,new T.Color().setScalar(.858+.164*((index++*91)%113)/113))
        k++
      }
      if(row.desk){
        const v=-d-.48
        wood.box(0,y+.763,v,8.642,.075,.411,'#763c29',0,2.45)
        wood.box(0,y+.431,v-.172,8.574,.645,.061,'#773b2f',0,1.82)
        for(const x of [-4,-2,0,2,4])g.box(x,y+.349,v,.077,.681,.361,'#562e22')
        g.box(0,y+.792,v+.2,8.659,.024,.03,'#c48f5f')
      }
      g.box(u,y+.009,-d,span,.026,.545,'#534953')
    }
    mesh.name=upper?'楼座':'池座'
    mesh.computeBoundingSphere()
    banks.push(mesh)
    root.add(mesh)
  }
  function row(start:number,endD:number,h:number,prev:number,upper=false){
    const half=rankWidth(endD)+.15,mid=-(start+endD)/2,depth=start-endD
    const carpet=upper?'#847275':'#a1948c'
    textile.box(0,h-.062,mid,half*2,.124,depth+.003,carpet,0,2.291)
    g.box(0,(h+prev)/2,-start,half*2,h-prev+.007,.036,'#685a58')
    for(const side of [-1,1]){
      const x=5.974*side
      for(const m of [-1,1])g.box(x+m*.868,h+.008,mid,.052,.015,depth,'#d1c4ad')
      g.box(x,h-.018,-start-.009,1.812,.047,.089,'#bfac94')
      light.box(x+.687*side,h-.043,-start-.029,.264,.041,.018,'#ffca87')
    }
  }
  let d=52.321
  for(let i=0;i<18;i++){
    const next=d-pitPitch-(i===7?1.317:0)
    row(d,next,frontY+pitStep*(i+1),frontY+pitStep*i)
    d=next
  }
  textile.box(0,rearY/2,-(31+d)/2,29.773,rearY,d-31+.014,'#a1948c',0,2.291)
  textile.box(0,frontY/2,-54.162,22.722,frontY,3.724,'#a1948c',0,2.291)
  d=tierFront
  for(let i=0;i<8;i++){
    row(d,d-tierPitch,tierY+tierStep*i,tierY+tierStep*(i-1),true)
    d-=tierPitch
  }
  textile.box(0,rearLevel-.127,-(31+d)/2,26.526,.254,d-31,'#847275',0,2.144)
  g.box(0,tierY-.213,-36.612,29.92,.405,11.24,'#ebe3de')
  wood.box(0,tierY+.248,-42.133,26.855,1.436,.243,'#bd8465',0,2.97)
  g.box(0,tierY+.936,-42.126,26.908,.074,.301,'#874737')
  light.box(0,tierY+.874,-42.266,26.816,.021,.021,'#ffce96')
  for(let i=-7;i<=7;i++){
    const x=i*1.74
    g.pole(x,tierY-.432,-40.915,.203,.209,.052,'#4d4549')
    light.pole(x,tierY-.437,-40.915,.132,.132,.011,'#ffe5bf')
  }
  for(let i=0;i<9;i++)wood.box(0,tierY-.518,-32.291-.635*i,28,.134,.103,'#b4947d')
  b.finish(root,false,false)
  const eye=new T.Vector3()
  return (u:number,d:number,y:number)=>{
    eye.set(u,y,-d)
    for(const mesh of banks){
      const gap=mesh.boundingSphere!.distanceToPoint(eye)
      mesh.geometry=gap<(mesh.geometry===far?8.5:9.9)?geo:far
    }
  }
}
