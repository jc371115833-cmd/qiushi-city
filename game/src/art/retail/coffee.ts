import {contact} from './shopfront'
import {Front} from '../core/front'
import {type Zone,ledStrip,letters,chalk,soot,steel} from './shopfront'
import {cafes} from '../../world/streets/highStreet'
import {roasts} from '../../activities/delivery/errands'

const blue='#124a9b',deep='#14336e',trim='#343b46',ivory='#fff9f0'
// The fit-out behind the two public shopfronts is illustrative. The bar
// and the door are built around the same axis as the interaction volume.
export function coffeeShop(k:Zone,index:number){
  const {f:frame,u,x0:a,x1:b,height:H}=cafes[index]
  const f=new Front(frame.a,frame.b)
  const {g,finish,wall,inside,signs,bright,fixtures,little,metal,pane,tile,slats,clear}=k
  const w=b-a,x=(a+b)*.5
  const pole=(v:number,y:number,d:number,r1:number,r2:number,h:number,c:string,edges=10)=>{
    const [tx,,tz]=f.at(v,y,d)
    fixtures.pole(tx,y,tz,r1,r2,h,c,edges)
  }
  const coffeeCup=(v:number,y:number,d:number,c=blue)=>{
    pole(v,y,d,.051,.067,.188,c)
    pole(v,y+.187,d,.072,.069,.023,'#f4efe3')
    pole(v,y+.207,d,.059,.057,.011,'#dedbd1')
    f.line(little,[v,y+.089,d+.053],[v,y+.081,d+.064],.026,chalk,11)
  }
  f.box(g,x,3.176,-2.677,w,.16,6.362,'#d6d6cd')
  f.box(g,x,1.637,-5.807,w,3.249,.252,'#9a9287')
  f.box(tile,x,.074,-2.791,w,.184,6.351,'#dbd9d1',3.226)
  f.box(g,x,.087,.314,w,.139,.167,'#a29c8c')
  f.box(metal,x,.149,.345,w,.033,.101,steel)
  for(const side of [-1,1]){
    f.box(wall,side<0?a+.089:b-.089,1.684,-2.801,.183,3.094,5.797,'#ece8dc',2.88)
    f.box(g,side<0?a+.169:b-.169,1.645,.064,.341,3.253,.294,trim)
    const lo=side<0?a+.27:u+1.235,hi=side<0?u-1.235:b-.28,span=(hi-lo)/3
    for(let i=0;i<3;i++){
      const q=lo+(i+.5)*span
      f.face(clear,q,1.614,.024,span-.043,2.745,'#bacfe2')
      f.box(finish,q,1.048,.03,span,.058,.022,'#bccddd')
      f.box(g,lo+span*i,1.63,.044,.048,2.972,.102,trim)
      f.box(metal,q,.245,.042,span,.053,.112,soot)
      for(let j=0;j<4;j++)f.face(little,q+(j-1.5)*.27,1.16,.052,.062,.044,'#e7eaed')
    }
    f.box(g,hi,1.633,.045,.081,3.184,.112,trim)
    f.box(g,u+side*1.213,1.643,.061,.102,3.195,.179,trim)
    // Sliding glass doors in their parked (open) position.
    for(const width of [1.266,2.188])f.box(metal,u+side*width,1.361,.12,.044,2.213,.033,'#6e7c8b')
    for(const y of [.263,2.459])f.box(metal,u+side*1.732,y,.12,.985,.056,.033,'#6e7c8b')
    f.face(clear,u+side*1.732,1.363,.148,.922,2.077,'#b1cada')
    f.box(metal,u+side*1.368,1.221,.189,.04,.611,.085,steel)
    f.box(finish,u+side*1.736,1.015,.19,1.017,.123,.063,blue)
  }
  f.box(g,u,2.538,.107,2.414,.121,.234,soot)
  f.face(pane,u,2.78,.015,2.348,.385,'#5a697a')
  f.box(g,x,3.083,.123,w,.214,.455,'#242a30')
  f.box(g,x,(H+3.172)*.5,.052,w,H-3.172,.75,blue)
  f.box(g,x,H-.012,.121,w+.078,.098,.887,'#8598ad')
  f.box(g,x,3.189,.233,w,.089,.579,deep)
  for(let i=1;i<9;i++)f.face(finish,a+w*i/9,(H+3.22)*.5,.43,.011,H-3.29,'#1e4277')
  const h=(H+3.193)/2
  f.panel(signs,x-w*.179,h+.037,.458,w*.483,1.145,'luckin coffee',{width:896,color:'#fefefa',emissive:.72})
  letters(f,k,x+w*.253,h,.461,w*.291,.849,'瑞幸咖啡',ivory,'#203367')
  for(let j=0;j<5;j++)ledStrip(f,k,x+(j-2)*1.846,2.951,.227,1.75,.113)
  f.panel(signs,u,2.783,.135,1.555,.318,index?'玉泉校区店':'新桥门店',{width:332,color:chalk})
  // Counter, ribbed wood front, shadow gaps at the toe and under the top.
  const v=u+.318
  contact(f,k,v,.166,-3.811,7.574,2.284)
  contact(f,k,x,.166,-5.203,w,1.946)
  f.box(slats,v,.713,-3.832,5.878,1.051,.911,'#e6decf',1.77)
  f.box(inside,v,1.253,-3.823,5.986,.097,1.083,'#fff9ee')
  f.box(bright,v,1.178,-3.346,5.791,.032,.033,'#ffe4ae')
  f.box(finish,v,.253,-3.353,5.872,.158,.067,'#494547')
  f.panel(signs,v,.745,-3.325,1.916,.49,'luckin coffee',{width:448,color:ivory,emissive:.34})
  f.box(inside,x,1.617,-5.623,w-.412,2.942,.139,'#c6c8ca')
  f.box(g,x,.68,-5.279,w-.476,1.117,.734,'#4d5663')
  f.box(metal,x,1.233,-5.301,w-.431,.084,.803,steel)
  for(let j=0;j<16;j++){
    const t=x+(j-7.5)*(w-.576)/16
    f.box(finish,t,.719,-4.882,(w-.576)/16-.027,.877,.079,'#a8aeb5')
    f.box(metal,t,1.111,-4.808,.274,.028,.081,'#d2d0cc')
  }
  for(let j=0;j<3;j++){
    const t=u+(j-1)*1.684
    f.box(g,t,2.418,-5.501,1.642,.905,.179,trim)
    f.panel(signs,t-.046,2.453,-5.388,1.475,.7,roasts[j].name,
      {bg:j===1?'#536b7e':'#183c77',sub:['ESPRESSO','COCONUT LATTE','ICED AMERICANO'][j],width:352,emissive:.658})
    const d=-3.609
    for(let i=0;i<3;i++)coffeeCup(t+.474-i*.182,1.308,d,j===1?'#ddd6bb':blue)
  }
  // Espresso machines, portafilters, grinders and takeaway carriers.
  for(const t of [u-1.627,u+.919]){
    f.box(metal,t,1.374,-5.141,1.157,.098,.485,trim)
    f.box(metal,t,1.603,-5.322,1.157,.486,.149,steel)
    f.box(metal,t,1.791,-5.167,1.147,.261,.497,'#515969')
    for(const j of [-1,1]){
      f.box(bright,t+j*.282,1.824,-4.908,.178,.073,.02,'#75c1cc')
      pole(t+j*.282,1.597,-5.034,.044,.07,.092,soot)
      f.line(fixtures,[t+j*.282,1.641,-5.022],[t+j*.435,1.608,-4.89],.017,trim)
    }
    pole(t+.795,1.248,-5.098,.128,.095,.532,steel)
    pole(t+.795,1.769,-5.098,.083,.157,.183,'#5c3e2b')
    pole(t+.795,1.946,-5.098,.172,.172,.048,trim)
    for(let j=0;j<7;j++)coffeeCup(t-.427+j*.144,1.917,-5.193)
  }
  f.box(inside,u-2.22,1.542,-3.631,.571,.479,.176,trim)
  f.face(bright,u-2.22,1.532,-3.531,.463,.351,'#bdd7fd')
  for(let j=0;j<3;j++)f.box(fixtures,u+2.402,1.378+j*.134,-3.559,.54,.132,.321,j===1?'#bb905e':'#cca375')
  f.box(g,b-.485,1.239,-3.771,.686,2.181,1.573,'#333b45')
  for(let j=0;j<5;j++)for(let l=0;l<5;l++){
    f.box(fixtures,b-.844,.5+j*.32,-4.393+l*.307,.11,.222,.126,j%2?'#db9d76':blue)
  }
  const bench=a+.57
  f.box(slats,bench,.401,-2.743,.741,.493,4.086,'#e1d5bf',1.432)
  f.box(inside,bench,.689,-2.74,.813,.117,4.187,'#80736a')
  f.box(slats,a+.267,.917,-2.712,.143,.741,4.191,'#d0bfb1',1.53)
  f.box(slats,a+1.153,.994,-.517,1.887,.091,.499,'#e0ccad',1.145)
  for(const d of [-1.375,-3.491]){
    pole(a+1.463,.153,d,.071,.048,.719,trim)
    pole(a+1.463,.836,d,.379,.379,.073,'#e7d3ba',20)
    coffeeCup(a+1.488,.913,d)
  }
  for(let j=0;j<4;j++){
    const q=u+(j-1.5)*1.917
    ledStrip(f,k,q,3.052,-4.643,1.818,.246)
    ledStrip(f,k,q,3.052,-1.847,1.245,.093)
    pole(q,2.75,-3.131,.013,.013,.394,soot)
    pole(q,2.528,-3.131,.169,.053,.237,trim,12)
    f.box(bright,q,2.537,-3.132,.146,.052,.146,'#ffdfa1')
  }
  const board=a+1.358
  f.box(finish,board,.092,.669,.691,.094,.621,steel)
  f.box(finish,board,.697,.672,.646,1.171,.068,ivory)
  f.panel(signs,board,.706,.713,.589,1.098,'生椰拿铁',{bg:blue,color:ivory,sub:'LATTE',width:178})
}
