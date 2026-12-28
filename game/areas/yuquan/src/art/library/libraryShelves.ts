import {PI,sample,rng,sin,cos} from '../../math'
import {rangeMark,type Layout} from '../../world/buildings/library'
import {RoomKit as Kit,loc,ink,ash,teak,timber,jade,pale,brass} from './libraryKit'

const covers=['#bc5133','#4f6351','#bc9347','#3b6487','#6b5a81','#56605f','#435053','#a87f5c','#a690aa','#937969']
export function textbook(k:Kit,u:number,y:number,d:number,i:number,angle:number){
  const color=covers[i%covers.length]
  k.box(u,y+.019,d,.225,.046,.292,color,angle)
  k.box(u,y+.021,d,.229,.031,.277,'#ebe5d6',angle)
  k.box(u-.019*sin(angle),y+.045,d+.019*cos(angle),.162,.008,.067,'#fff3d4',angle)
}
function books(k:Kit,v:Layout){
  const {u,d,w,l,base:y,id}=v
  const n=l>4?7:3,len=l/n,front=d-l/2
  const color=id%3?'#b6b8ad':'#c6bfaf',edge='#585950',panel='#dde0da'
  k.box(u,y+1.037,d,.421,2.074,l-.04,'#4d4841')
  for(let i=0;i<=n;i++)k.box(u,y+1.052,front+i*len,w-.02,2.088,.041,color)
  for(let j=0;j<7;j++){
    const base=y+.084+.33*j
    k.box(u,base,d,w,.042,l, j===0?edge:color)
    if(j===6)break
    for(const side of [-1,1]){
      // Recess the book faces, mirror the UV order only on the south bank.
      const a=u+side*(w*.5-.041)
      for(let i=0;i<n;i++){
        const pos=front+len*(i+.5),offset=((i*43+j*13+id*31)%354)/447
        const row=((i+j*3+id)%8)/8,z=side*(len*.5-.023)
        k.books.quad(loc(a,base+.019,pos-z),loc(a,base+.019,pos+z),loc(a,base+.318,pos+z),loc(a,base+.318,pos-z),
          '#ffffff',[offset,row+.002,offset+.184,row+.122])
      }
    }
  }
  for(const side of [-1,1]){
    const at=d+side*(l*.5+.033)
    k.box(u,y+1.066,at,w,2.058,.057,panel)
    k.box(u,y+.117,at,w,.205,.076,edge)
    k.box(u,y+1.647,at,w-.065,.649,.092,ink)
    k.box(u,y+1.612,at,w,.028,.122,brass)
    for(let n=0;n<5;n++)k.box(u-.072*(n%3===1?1:0),y+1.384+n*.036,at,.39-(n%3===1?.145:0),.018,.101,brass)
    k.print(u,y+1.79,at+side*.051,w-.066,.266,rangeMark(id),pale,id<24?jade:id<48?'#964234':ink,side===1?PI:0)
    k.contact(u,y,at,w,.35)
  }
  k.contact(u,y,d,w+.42,l)
}
function chairs(k:Kit,u:number,y:number,d:number,w:number,l:number,sign:number){
  const finish='#b57441'
  for(const side of [-1,1])for(const j of [-1,1]){
    k.box(u+side*w*.425,y+.216,d+j*l*.425,.033,.422,.042,teak)
    k.box(u+sign*w*.425,y+.667,d+j*l*.425,.037,.494,.044,finish)
  }
  k.box(u,y+.424,d,w,.063,l,finish)
  for(let n=0;n<3;n++)k.box(u+sign*(w*.43+n*.009),y+.61+n*.132,d,.026,.093,l*.91,finish)
  k.contact(u,y,d,w,l)
}
function readingDesk(k:Kit,v:Layout){
  const {u,d,base:y}=v
  const r=rng(1374+Math.round(u*d))
  k.box(u,y+.718,d,1.391,.077,3.082,'#b0753e')
  k.box(u,y+.761,d,1.407,.025,3.094,'#e5ad6c')
  for(const side of [-1,1]){
    for(let i=-1;i<=1;i++){
      k.box(u+side*.608,y+.363,d+1.414*i,.083,.728,.078,timber)
      chairs(k,u+side*(1.012+r()*.052),y,d+i*.98,.407,.465,side)
      if(i===0){
        const x=u+side*.39
        for(const kSide of [-1,1]){
          k.box(x,y+.791,d+kSide*.092,.255,.029,.179,'#fffcf3')
          for(let n=0;n<9;n++)k.box(x+side*(n-3.5)*.022,y+.807,d+kSide*.092,.004,.003,.128-(n%5)*.014,'#9d9385')
        }
        k.box(x+side*.079,y+.813,d+.206,.146,.009,.012,ink,-.196)
      }else if(r()>.54)textbook(k,u+side*.331,y+.775,d+i*.987,Math.floor(r()*9),r()*.67-.335)
    }
    k.box(u+side*.622,y+.639,d,.091,.123,3.037,'#ae6938')
    k.box(u,y+.574,d+side*1.448,1.327,.203,.086,timber)
    if(r()>.5){
      const a=u+r()*.292
      k.pole(a,y+.775,d+side*1.32,.034,.19,sample(r,['#d7f1f6','#7199ac','#708170']),.029)
      k.pole(a,y+.963,d+side*1.32,.026,.024,ash)
    }
  }
  k.box(u,y+.83,d,.067,.102,1.597,ash)
  for(const sign of [-1,1])for(const n of [-1,1])k.box(u+sign*.034,y+.843,d+n*.514,.016,.052,.237,'#ddd8c7')
  k.box(u,y+.877,d-1.246,.064,.204,.315,pale)
  for(let i=0;i<3;i++)k.box(u,y+.84+i*.044,d-1.246,.069,.016,.23-i*.028,ink)
  k.contact(u,y,d,1.672,2.9)
}
function discussion(k:Kit,v:Layout){
  const {u,d,base:y}=v
  k.pole(u,y+.012,d,.513,.045,ash,.456,16)
  k.pole(u,y+.052,d,.074,.666,ink)
  k.pole(u,y+.715,d,1.013,.048,ash,1.017,28)
  k.pole(u,y+.762,d,1.014,.016,'#e1c6a1',1.012,28)
  for(let i=0;i<6;i++){
    const a=i*PI/3,dx=sin(a),dd=-cos(a),x=u+dx*1.339,z=d+dd*1.339
    const color=i%2?'#4d4351':'#e1d9c9'
    k.pole(x,y+.429,z,.317,.055,color,.356,11)
    k.pole(x,y+.098,z,.039,.356,'#393537')
    for(let j=-2;j<=2;j++){
      const angle=a+j*.44
      k.box(x+sin(angle)*.326,y+.613,z-cos(angle)*.326,.159,.354-j*j*.024,.059,color,angle)
    }
    for(let j=0;j<4;j++){
      const t=a+j*PI*.5
      k.bar(loc(x,y+.133,z),loc(x+.269*cos(t),y+.082,z-.269*sin(t)),.021,'#473e36')
      k.pole(x+.269*cos(t),y+.01,z-.269*sin(t),.047,.076,ink)
    }
    k.contact(x,y,z,.551,.586)
  }
  textbook(k,u+.328,y+.777,d-.364,1,.45)
  k.pole(u-.13,y+.785,d,.065,.158,'#f1ebd8')
  k.contact(u,y,d,1.4,1.4)
}
export function articles(k:Kit,v:Layout){
  if(v.kind==='shelf'){books(k,v);return}
  if(v.kind==='chairTable'){readingDesk(k,v);return}
  if(v.kind==='group'){discussion(k,v);return}
  const {u,d,w,l,base:y}=v
  k.box(u,y+.047,d,w,.088,l,teak)
  k.box(u,y+.674,d,.271,1.219,l,'#754b38')
  for(const sign of [-1,1])for(let i=0;i<7;i++){
    const z=d+(i-3)*.419
    k.box(u+sign*.188,y+.796,z,.069,.822,.407,'#e7ddd2')
    k.box(u+sign*.233,y+1.101,z,.018,.125,.342,covers[(i+v.id)%9])
    for(let j=0;j<7;j++)k.box(u+sign*.241,y+.5+j*.066,z,.014,.028,.32,'#917b6c')
    k.box(u+sign*.282,y+.417,z,.03,.115,.419,timber)
  }
  k.contact(u,y,d,w,l)
}
