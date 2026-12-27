import {buildings} from '../../world/campus'
import {MANAGEMENT} from '../../world/streets/south'
import {type Point,PI,cos,sin} from '../../math'
import {Front,fronts} from '../core/front'
import {aircon,windowPane,letters,ledStrip,plantTub,type ShopKit,type Zone} from '../retail/shopfront'

const tile='#e9e5dd',cap='#99948b',sill='#c9c4b8',dark='#3e4347',bronze='#4c4640'
const building=buildings.find(v=>v.id===MANAGEMENT)!
const faces=fronts(building.p)
const street=faces[1],front=faces[3]
const edge=(f:Front,u:number,z:number):Point=>{
  const [x,,v]=f.at(u,0,z)
  return [x,v]
}
// The bow windows sit in a continuous strip of white rectangular porcelain.
// Their individual mullions turn with the arc. Use a separate shade above
// each pane to match the slim, projecting change of level in the photographs.
function ribbon(f:Front,k:Zone,a:number,b:number,bow:number,level:number,windows=true){
  const {g,wall,finish,metal}=k
  const count=Math.max(1,Math.round((b-a)/1.131)),w=(b-a)/count
  const offset=(i:number)=>.116+bow*(1-cos(i*PI*2/count))*.5
  for(let j=0;j<count;j++){
    const v=a+j*w,u=a+(j+1)*w
    const seg=new Front(edge(f,v,offset(j)),edge(f,u,offset(j+1)))
    const m=seg.len*.5,base=level-.443
    seg.box(wall,m,level+.364,-.028,seg.len+.026,1.649,.227,tile,1.736)
    seg.box(g,m,level+1.223,.026,seg.len+.032,.102,.223,sill)
    seg.box(wall,m,level+3.291,-.017,seg.len+.027,.663,.206,tile,1.736)
    if(windows){
      windowPane(seg,k,m,level+2.106,-.022,seg.len+.001,1.741,k.random()>.3)
      seg.box(g,.022,level+2.081,.052,.059,1.796,.086,bronze)
      seg.box(g,m,level+2.99,.241,seg.len+.012,.052,.702,bronze)
      seg.box(finish,m,level+3.021,.24,seg.len-.038,.038,.677,'#cecdb8')
      seg.box(metal,.026,level+2.979,.354,.037,.074,.66,dark)
      seg.line(metal,[0,level+2.746,.058],[0,level+2.966,.553],.018,bronze,5)
    }else seg.box(wall,m,level+2.059,-.027,seg.len+.027,1.872,.219,tile,1.736)
    // Close the underside and roof of the curved projection.
    if(bow){
      const a=f.at(v,base,-.041),b=f.at(u,base,-.041)
      g.quad(a,seg.at(0,base),seg.at(seg.len,base),b,'#868076')
      const h=level+3.61
      g.quad(seg.at(0,h),seg.at(seg.len,h),f.at(u,h,-.022),f.at(v,h,-.022),'#a39e92')
    }
  }
}
function mainEntry(k:Zone){
  const f=front
  const {g,wall,finish,signs,metal,inside}=k
  f.box(g,14.92,1.854,.006,20.072,3.725,.101,'#252f31')
  for(let i=0;i<6;i++){
    const x=11.736+i*1.308
    f.box(inside,x,1.706,.098,1.304,2.794,.067,i%3===0?'#4d5958':'#3c4749')
    f.box(metal,x-.634,1.661,.143,.056,2.803,.063,cap)
    f.box(metal,x,2.644,.141,1.31,.067,.083,cap)
    f.box(metal,x+(i%2?-.47:.47),1.462,.199,.046,.856,.106,sill)
  }
  f.box(wall,8.839,1.852,.158,3.892,3.745,.389,tile,1.647)
  letters(f,k,8.8,2.091,.367,3.216,.393,'逸夫工商管理楼','#382d2b','#453f3a','600',.161)
  f.panel(signs,8.8,1.613,.369,2.918,.216,'SHAW BUSINESS BUILDING',{width:512,color:'#393633'})
  for(let j=0;j<3;j++)f.box(g,15.406,.103+j*.151,1.782-j*.298,8.635,.171,3.324-j*.583,'#888377')
  f.box(wall,14.445,3.672,1.579,13.263,.469,3.309,'#ddd8cb',1.648)
  f.box(g,14.445,3.891,1.601,13.303,.081,3.369,'#8c8782')
  ledStrip(f,k,14.177,3.411,2.099,7.731,.138)
  for(const u of [10.389,20.339]){
    plantTub(f,k,u,2.942,.067,1.257)
    f.box(wall,u,1.768,1.85,.548,3.422,.546,tile,1.797)
  }
  for(const level of [4.142,8.188]){
    ribbon(f,k,0,5.235,0,level)
    ribbon(f,k,5.235,level<5?27.284:23.318,level<5?1.392:1.949,level)
    if(level>=5)ribbon(f,k,23.318,27.284,.016,level,false)
    ribbon(f,k,27.284,front.len,.027,level)
    ribbon(faces[2],k,0,faces[2].len,1.033,level)
  }
  // The high vertical return, paired outdoor units, cable loops and arch.
  f.box(wall,5.284,6.721,.452,1.104,13.427,.994,tile,1.722)
  f.box(wall,6.367,13.209,.264,3.336,.529,.674,tile,1.739)
  f.panel(signs,5.298,1.601,.967,.751,.396,'浙江大学',{bg:'#c9ac63',color:'#3f331a',width:192})
  for(const [u,y,d] of [[12.08,5.302,1.207],[21.396,5.268,.795],[18.176,9.218,1.094]]){
    for(const level of [0,.737])aircon(f,k,u,y+level,d+.31,1.087)
    f.wire(finish,u+.264,u+1.775,y-.153,d+.592,.445,.019,'#493c33')
    f.wire(finish,u+.381,u+1.636,y+.137,d+.586,.476,.021,'#49413b')
  }
  for(let j=0;j<18;j++){
    const h=PI*j/18,v=PI*(j+1)/18
    const p=(t:number,r:number)=>f.at(27.582+r*cos(t),7.226+r*sin(t),.502)
    wall.quad(p(h,1.532),p(h,1.932),p(v,1.932),p(v,1.532),tile)
    g.quad(p(h,1.532),p(v,1.532),f.at(27.582+1.532*cos(v),7.226+1.532*sin(v),.174),
      f.at(27.582+1.532*cos(h),7.226+1.532*sin(h),.174),cap)
  }
  for(let j=0;j<13;j++){
    const l=PI*j/13,r=PI*(j+1)/13
    const v=(a:number)=>edge(f,30.61-2.447*cos(a),2.447*sin(a))
    const seg=new Front(v(l),v(r))
    seg.box(j>=4&&j<=7?k.pane:wall,seg.len/2,10.437,0,seg.len+.024,10.847,.138,j>=4&&j<=7?'#344756':tile,1.824)
    seg.box(wall,seg.len/2,15.166,.045,seg.len+.024,1.723,.223,tile,1.828)
    seg.box(wall,seg.len/2,4.916,.04,seg.len+.011,.354,.22,tile,1.776)
    seg.box(g,seg.len/2,16.021,.063,seg.len+.046,.083,.309,cap)
  }
  // Rounded tower cap and the stairwell top above the roof.
  const [x,,z]=f.at(30.61,0,0)
  g.pole(x,15.78,z,2.455,2.469,.225,'#adaaa3',26)
  f.box(wall,14.238,13.636,-5.252,21.561,4.529,9.338,tile,1.733)
  f.box(g,14.238,15.893,-5.249,21.748,.164,9.535,cap)
  for(const u of [7.62,8.99,10.36,15.081,16.451,17.821])windowPane(f,k,u,13.456,-.569,1.309,.987,false)
}
function build(k:Zone){
  const {g,wall,finish}=k
  const h=11.964
  g.floor(building.p,h-.258,'#86817b')
  for(const [idx,f] of faces.entries()){
    const w=f.len,m=w*.5
    const front=idx===2||idx===3
    f.face(wall,m,h*.5,-.041,w,h,tile,1.846)
    f.box(wall,m,h-.243,-.023,w+.092,.536,.227,tile,1.819)
    f.box(g,m,h+.035,-.018,w+.148,.082,.32,cap)
    f.box(g,m,.341,.039,w,.694,.181,'#aaa69e')
    for(let i=0;i<(front?1:3);i++){
      const y=2.141+4.027*i,wide=idx===1&&i>0
      const n=Math.max(1,Math.round(w/3.594)),bay=(w-.96)/n
      for(let j=0;j<n;j++){
        const u=.478+bay*(j+.5)
        if(idx===3&&u>4&&u<=23.414)continue
        const plain=idx===1&&u<15.7
        if(plain&&i===0)continue
        const ww=plain?bay-.055:wide?bay-.119:bay*.817,wh=plain?.859:1.784
        windowPane(f,k,u,y,.068,ww,wh,j%3!==1)
        f.box(finish,u,y,.164,.058,wh,.126,dark)
        f.box(g,u,y+wh*.5+.127,.331,ww+.16,.073,.761,sill)
        if(wide&&j%2===0)f.box(wall,u-bay*.5,6.394,.474,.556,11.336,1.108,tile,1.916)
      }
    }
    if(idx===1){
      f.box(wall,m,11.637,.37,w,.718,.915,tile,1.666)
      f.box(wall,10.981,12.855,-4.701,12.556,4.627,9.434,tile,1.758)
      f.box(g,10.981,15.217,-4.701,12.737,.151,9.611,cap)
    }
  }
  mainEntry(k)
}
export function shawBusiness(shops:ShopKit){
  shops.zone(street,build,108)
}
