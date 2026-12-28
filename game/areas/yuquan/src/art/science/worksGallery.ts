import {Front} from '../core/front'
import type {P3} from '../core/mesh'
import type {Zone} from '../retail/shopfront'
import {gallery as g,galleryPosts,works} from '../../world/buildings/instrumentWorks'
import {turn as t,worksDeck,worksRail,worksRiser,worksTread,worksTreads} from '../../world/buildings/worksStair'

const f=new Front(works.a,works.b)
const iron='#453e3a',rust='#815342',edge='#d8d2c1',white='#eae5d4'
function guard(k:Zone,a:P3,b:P3,paint=iron){
  const [x,y,z]=a,[i,j,l]=b,n=Math.ceil(Math.hypot(i-x,l-z)/.159)
  const at=(s:number,h:number):P3=>[x+(i-x)*s,y+(j-y)*s+h,z+(l-z)*s]
  for(const high of [.141,worksRail-.031])f.line(k.steel,at(0,high),at(1,high),high>.5?.039:.021,paint,5)
  for(let m=0;m<=n;m++){
    const post=m===0||m===n||m%6===3
    const p=at(m/n,post?0:.137),q=at(m/n,worksRail-.041)
    f.line(post?k.steel:k.metal,p,q,post?.024:.012,paint,4)
  }
}

function landing(k:Zone,a:number,b:number,c:number,d:number,y:number){
  f.box(k.stone,(a+b)/2,y-t.slab*.5,(c+d)/2,b-a,t.slab,d-c,'#a7a299',1.933)
  for(const x of [a+.061,b-.061])f.box(k.steel,x,y-.206,(c+d)/2,.121,.233,d-c,iron)
  f.box(k.steel,(a+b)*.5,y-.155,d-.028,b-a,.285,.07,iron)
}
function switchback(k:Zone){
  const a=t.outside,b=t.mid,c=t.back,d=t.end,e=t.start,h=g.edge
  const y2=worksDeck(2)
  for(const x of [a+.061,-.07])for(const z of [c+.06,h-.061]){
    f.box(k.steel,x,(y2-.41)/2,z,.128,y2+.41,.122,iron)
    for(let j=0;j<3;j++)f.box(k.metal,x,worksDeck(j)-.193,z,.159,.299,.157,rust)
  }
  for(let level=0;level<=2;level++){
    const start=worksDeck(level)
    landing(k,a,0,e,h,start)
    guard(k,[a,start,e],[a,start,h])
    guard(k,[a,start,h],[-.027,start,h])
    if(level===2)break
    const mid=start+g.rise/2,high=start+g.rise
    landing(k,a,0,c,d,mid)
    guard(k,[a,mid,c],[a,mid,d])
    guard(k,[a,mid,c],[-.084,mid,c])
    for(const s of worksTreads){
      const y=start+s.y,w=s.b-s.a,x=(s.a+s.b)/2
      f.box(k.g,x,y-.055,s.d,w,.11,worksTread+.009,'#96928b')
      const nose=s.d+(s.a===a?1:-1)*(worksTread/2-.017)
      f.box(k.steel,x,y-.047,nose,w+.018,.108,.049,iron)
      for(let i=0;i<2;i++)f.box(k.little,x,y+.003,s.d+(i-.5)*.072,w-.19,.006,.022,'#57544b')
    }
    for(const [x0,x1,y,z] of [[a,b,start,mid],[b,0,high,mid]]){
      for(const x of [x0+.048,x1-.048]){
        f.line(k.steel,[x,y-.123,e],[x,z-.123,d],.126,iron,4)
        f.line(k.metal,[x,y-.045,e],[x,z-.045,d],.032,rust,4)
        if(x<-.1)guard(k,[x,y+worksRiser*.41,e],[x,z,d])
      }
    }
    f.line(k.steel,[a+.074,start-.141,h-.18],[a+.074,mid-.237,c+.18],.036,iron,4)
    f.line(k.metal,[a+.082,mid-.161,c+.18],[a+.082,high-.201,h-.18],.031,rust,4)
  }
  // The top platform opens only towards the third-floor gallery and
  // the descending half of the staircase.
  guard(k,[a,y2,e],[b,y2,e])
  for(let i=0;i<=2;i++){
    const y=worksDeck(i)
    f.box(k.steel,-.017,y+1.637,-.077,.146,.971,.53,'#284557')
    const p=new Front(works.pt(-.105,-.342),works.pt(-.105,.188))
    p.panel(k.signs,.265,y+1.64,.007,.401,.611,String(i+1),{color:'#f7f2e4',width:68})
  }
}

function parade(k:Zone){
  const w=works.w,d=g.edge
  for(const x of galleryPosts){
    f.box(k.stucco,x,worksDeck(3)*.5,d-.168,.268,worksDeck(3)+.041,.272,edge,1.7)
    f.box(k.stone,x,.207,d-.168,.317,.534,.321,'#787a70',.88)
  }
  for(let j=0;j<=3;j++){
    const roof=j===3,y=worksDeck(j)
    f.box(k.stone,w*.5,y-t.slab*.5,d*.5,w,t.slab,d,roof?'#848276':'#b9b6a8',2.14)
    f.box(k.stucco,w*.5,y-.153,d-.012,w+.026,.308,.078,white,2.1)
    if(!j)continue
    for(let i=0;i<g.bays;i++){
      const l=galleryPosts[i],r=galleryPosts[i+1],x=(l+r)/2
      f.box(k.stucco,l,y-.244,d/2,.268,.361,d,edge,1.61)
      f.box(k.finish,x,y-.216,1.04,1.047,.071,.203,'#565852')
      f.box(k.bright,x,y-.264,1.04,.941,.053,.137,'#fff4d9')
      if(!roof){
        f.box(k.stucco,x,y+.264,d-.078,r-l,.541,.143,'#e1dbc8',2.24)
        f.box(k.stone,x,y+.556,d-.084,r-l,.07,.199,'#a39a86',2.71)
        for(const h of [.729,1.034])f.box(k.steel,x,y+h,d-.08,r-l,.047,.055,'#655e52')
        for(let n=1;n<=11;n++)f.box(k.metal,l+n*(r-l)/12,y+.814,d-.081,.025,.446,.025,'#655e52')
        // Six angular drip edges repeat the serrated line on the plan.
        const p=f.at(l,y-.016,d),q=f.at(x,y-.016,d+.443),s=f.at(r,y-.016,d)
        k.g.tri(p,q,s,'#b2ab99')
        for(const [a,b] of [[p,q],[q,s]])k.stucco.quad([a[0],y-.263,a[2]],[b[0],y-.263,b[2]],b,a,white)
      }
    }
    if(!roof)guard(k,[w-.058,y,0],[w-.058,y,d],'#5d574d')
  }
}
export function worksGallery(k:Zone){
  switchback(k)
  parade(k)
}
