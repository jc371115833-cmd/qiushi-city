import * as T from 'three'
import {cos,sin,rng} from '../../math'
import {guideposts,inscriptions,type SignFace} from '../../navigation/wayfinding'
import {PLACES} from '../../world/places'
import {Geo,canvasMap,flatMat,type P3} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'

// 2.50 m high, 300 mm square core, eight folded metal slats on
// perpendicular faces. All lettering and the grain are drawn locally.
const english:Record<number,string>={
  0:'Main Gate',2:'Teaching Building 1',3:'Teaching Building 2',4:'Library',5:'Teaching Building 3',
  6:'Teaching Building 4',7:'Shaw Gymnasium',8:'Athletics Ground',9:'Yongqian Center',
  11:'Liangyuan',12:'Canteen 2',13:'Xinqiao Gate',14:'North Gate',15:'South Gate',
  16:'Chao Kuang Piu Building',17:'Teaching Building 7',18:'Library Garden',19:'Canteen 1',
  20:'Teaching Building 5',21:'Teaching Building 6',22:'Xiaoqiao Gate',23:'Teaching Building 9',
  24:'Shaw Science Hall',28:'Biyu Pond',36:'West Gate',37:'Swimming Pool',39:'West Courts',
  42:'Five-a-side Pitch',43:'Qiushi Trail',48:'Academy Stone',49:'Teaching Building 11',
  50:'Teaching Building 12',51:'Zhiquan Building',52:'Science and Engineering',53:'Pumpjack',
  56:'Teaching Building 8',57:'Canteen 4',58:'Campus Hospital',62:'Luckin Coffee',
  64:'Teaching Building 10',65:'Teaching Building 18',67:'Administration',68:'Foreign Trade Building',
  69:'Goodme',71:'Parcel Station',72:'Campus Store',103:'Luckin Coffee',109:'Mail Room',112:'International College'
}
type Row={id:number,arrow:string}
function rows(face:SignFace):Row[]{
  const left=face.first.slice(0,Math.max(4,8-face.second.length))
  const right=face.second.slice(0,8-left.length)
  return left.map((id,i)=>({id,arrow:i?'':'←'})).concat(right.map((id,i)=>({id,arrow:i?'':'→'})))
}
const tileWidth=320,tileHeight=60
const key=({id,arrow}:Row)=>String(id)+arrow
function atlas(){
  const all=guideposts.flatMap(v=>[v.along,v.across])
  const tiles=[...new Map(all.flatMap(rows).map(v=>[key(v),v])).values()]
  const indices=new Map(tiles.map((v,i)=>[key(v),i]))
  const heads=[...new Map(all.map(f=>[f.name,f])).values()]
  const w=1920,h=960+Math.ceil(tiles.length/6)*tileHeight
  const map=canvasMap(w,h,c=>{
    const random=rng(2709)
    const grain=(x:number,y:number,width:number,height:number)=>{
      const base=c.createLinearGradient(x,y,x+width*.88,y+height)
      base.addColorStop(0,'#bc7244');base.addColorStop(.46,'#96512e');base.addColorStop(1,'#60361f')
      c.fillStyle=base;c.fillRect(x,y,width,height)
      for(let i=0;i<width;i++){
        const v=random()
        c.fillStyle=v>.4?'#f4b76b':'#391f14';c.globalAlpha=random()*.118
        c.fillRect(x+i,y,1+random()*3,height)
      }
      c.globalAlpha=1
    }
    c.fillStyle='#4a2e1e';c.fillRect(0,0,w,h)
    const word=(v:string,x:number,y:number,size:number,width:number,weight=600)=>{
      c.font=weight+' '+size+'px "Microsoft YaHei", "PingFang SC", sans-serif'
      c.fillText(v,x,y,width)
    }
    c.textAlign='center'
    heads.forEach((v,i)=>{
      c.save();c.translate((i%6)*320,Math.floor(i/6)*480);grain(0,0,320,480)
      c.fillStyle='#fff1db'
      word(v.name,160,312,v.name.length>4?47:57,286,700)
      word(inscriptions[v.name],160,360,26,267)
      word('← '+v.left+'      '+v.right+' →',160,440,38,280,500)
      c.strokeStyle='#f6d7ac';c.lineWidth=6;c.beginPath()
      c.moveTo(52,217);c.lineTo(52,31);c.lineTo(268,31);c.lineTo(268,217);c.stroke()
      c.strokeStyle='#572a17';c.lineWidth=3
      for(const k of [-1,1])for(let j=0;j<5;j++){
        c.beginPath();c.moveTo(160+k*(76-7*j),66+j*15)
        c.lineTo(160+k*(27-3*j),76+j*16);c.lineTo(160,163+j*8);c.stroke()
      }
      c.restore()
    })
    // Reverse of the column, with the university motto in vertical script.
    grain(960,480,320,480);c.fillStyle='#ffe9ba'
    Array.from('求是创新').forEach((a,i)=>{
      c.font='90px Brush, serif';c.fillText(a,1120,576+i*109)
    })
    grain(1280,480,320,480)
    c.textAlign='left'
    tiles.forEach(({id,arrow},i)=>{
      const x=i%6*tileWidth,y=960+Math.floor(i/6)*tileHeight
      c.fillStyle=arrow?'#c4b7ad':'#302c2b';c.fillRect(x,y,tileWidth,tileHeight)
      c.fillStyle=arrow?'#221e1d':'#fff6ed'
      if(arrow)word(arrow,x+11,y+40,37,38,600)
      const label=PLACES[id].name.split(' · ')[0].replace('玉泉校医院','校医院')
      word(label,x+55,y+27,22,251,700)
      word(english[id]||'Student Residence',x+55,y+48,14,244,500)
    })
  })
  map.anisotropy=8
  const uv=(x:number,y:number,width:number,height:number):[number,number,number,number]=>
    [(x+2)/w,1-(y+height-2)/h,(x+width-2)/w,1-(y+2)/h]
  return {mat:flatMat({map,emissive:0x0b0704}),
    header:(f:SignFace)=>{
      const i=heads.findIndex(v=>v.name===f.name)
      return uv(i%6*320,Math.floor(i/6)*480,320,480)
    },
    ink:(v:Row)=>{
      const i=indices.get(key(v))!
      return uv(i%6*tileWidth,960+Math.floor(i/6)*tileHeight,tileWidth,tileHeight)
    },
    motto:uv(960,480,320,480),wood:uv(1280,480,320,480)}
}
export function streetGuides(s:Surfaces,parent:T.Group){
  const art=atlas()
  for(const v of guideposts){
    const wood=new Geo(),type=new Geo()
    const stand=new T.Group()
    stand.position.set(v.x,.044,v.z);stand.rotation.y=v.angle
    wood.box(0,.016,0,.501,.065,.501,'#746962')
    wood.box(0,.052,0,.394,.026,.394,'#3c342f')
    wood.box(0,1.269,0,.296,2.432,.296,'#7d422a')
    wood.box(0,2.489,0,.31,.032,.31,'#b07753')
    for(const j of [-1,1])for(const k of [-1,1])
      wood.pole(j*.213,.051,k*.213,.014,.014,.015,'#b4afa7',6)
    function panel(rot:number,face:SignFace,extension:number){
      const a=sin(rot),b=cos(rot)
      const p=(u:number,y:number,d:number):P3=>[u*b+d*a,y,-u*a+d*b]
      const decal=(u:number,lo:number,hi:number,d:number,w:number,uv:typeof art.wood)=>
        type.quad(p(u-w*.5,lo,d),p(u+w*.5,lo,d),p(u+w*.5,hi,d),p(u-w*.5,hi,d),'#ffffff',uv)
      decal(0,.063,2.48,.1492,.297,art.wood)
      decal(0,.063,2.48,-.1492,-.297,art.wood)
      decal(0,1.125,1.925,-.151,-.278,art.motto)
      decal(0,2.001,2.481,.151,.298,art.header(face))
      const offset=extension*.126,list=rows(face)
      for(let i=0;i<8;i++){
        const y=1.948-.1025*i,row=list[i]
        wood.box(...p(offset,y,.161),.569,.099,.02,row?.arrow?'#aa9a90':'#342b28',rot)
        if(row)decal(offset,y-.049,y+.049,.172,.566,art.ink(row))
      }
      wood.box(...p(0,1.134,.154),.238,.012,.016,'#341b13',rot)
    }
    panel(Math.PI/2*v.side,v.along,v.side)
    panel(0,v.across,-v.side)
    stand.add(wood.mesh(s.plain),type.mesh(art.mat,false))
    parent.add(stand)
  }
}
