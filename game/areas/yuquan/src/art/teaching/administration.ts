import {officeEntry,dormEntry,officeWing,officeAnnex,blade,roofRoom,officeBays,officePitch} from '../../world/buildings/administration'
import {Front,fronts} from '../core/front'
import {aircon,type Zone,type ShopKit} from '../retail/shopfront'
import {labGlass} from './labGlass'
import {officePorch,briseSoleil} from './officeEntry'

const stone='#b09c80',ledge='#dedad0',oxide='#8f765d'
function exterior(k:Zone,f:Front,h:number,small:boolean,north=false){
  const mid=f.len/2
  f.face(small?k.brick:k.wall,mid,(h-.719)/2,0,f.len,h+.719,small?'#706f68':north?'#bbb9b5':stone,small?2.71:2.815)
  f.box(k.stone,mid,.05,.052,f.len+.059,.847,.144,small?'#645f57':'#80796d',2.746)
  f.box(k.g,mid,.521,.06,f.len+.093,.085,.185,ledge)
  f.box(k.g,mid,h-.479,.091,f.len+.275,.162,.335,small?'#593f38':'#70645a')
  f.box(k.stucco,mid,h-.21,.089,f.len+.285,.394,.437,small?'#9a583a':ledge,2.584)
  f.box(k.g,mid,h-.026,.103,f.len+.319,.081,.496,small?'#803c2c':'#c2b8a8')
}
function offices(k:Zone,f:Front,left:number,right:number,n:number,block=false){
  const pitch=(right-left)/n
  const height=block?1.776:1.92
  for(let i=0;i<n;i++){
    const x=left+pitch*(i+.5),w=pitch-(block?1.491:.894)
    for(let j=0;j<officeWing.levels;j++){
      const y=j*officePitch+2.139,base=y-height/2
      f.face(k.g,x,y,.031,w+.245,height+.232,'#45443f')
      labGlass(f,k,x,y,.057,w,height,w<2.242,j%2?'#d6e1df':'#d0dade')
      f.box(k.g,x,base-.084,.148,w+.22,.148,.315,'#d8d2c5')
      f.box(k.finish,x,y+height/2+.071,.112,w+.275,.137,.283,oxide)
      f.face(k.finish,x,y+.46,.076,w,.065,ledge)
      f.box(k.finish,x,y,.108,.057,height,.102,ledge)
      if(j>0&&(7*i+13*j+n)%9<2){
        const u=x+(i%2?1:-1)*w*.239
        aircon(f,k,u,base-.648,.333,.947)
        f.line(k.little,[u+.44,base-.659,.352],[u+.652,base-.217,.096],.026,'#d8d4c7')
      }
    }
  }
  for(let j=0;j<officeWing.levels;j++){
    const u=(left+right)/2,y=j*officePitch+3.475
    f.box(k.g,u,y,.061,right-left,.152,.139,oxide)
    f.box(k.finish,u,y+.121,.076,right-left,.057,.165,ledge)
  }
  if(!block)for(let i=0;i<=n;i+=4){
    const x=left+pitch*i
    f.line(k.finish,[x,.327,.147],[x,officeWing.h-.412,.147],.066,'#c6b69f',7)
  }
}
// Across the swimming pool the back of the building has a completely
// different rhythm. Each concrete frame contains two lines of red infill.
function poolFace(k:Zone,f:Front,bays:number){
  const h=officeWing.h,step=(f.len-1.025)/bays,slate='#736f6b'
  const mid=f.len*.5
  f.face(k.wall,mid,(h-.211)/2,.027,f.len-.553,h-1.277,'#d97b68',1.921)
  f.box(k.stucco,mid,h-.467,.244,f.len+.285,.896,.636,'#d6d3cd',2.6)
  f.box(k.g,mid,h-.94,.163,f.len-.896,.184,.337,slate)
  for(let i=0;i<=bays;i++){
    const u=.5125+step*i
    f.box(k.stone,u,h/2,.091,.82,h-.475,.188,'#9a928c',2.311)
    f.box(k.g,u,(h+2.606)/2,.281,.46,h-4.346,.583,'#a6a19d')
    f.face(k.g,u,h/2+.348,.58,.048,h-2.39,slate)
    if(i===bays)break
    const w=step*.5-.771
    for(let j=0;j<officeWing.levels;j++){
      const y=2.11+j*officePitch
      if(bays>2&&i===Math.floor(bays/2)&&!j)continue
      f.face(k.g,u+step/2,y+1.015,.059,step-.796,.305,slate)
      for(const s of [-1,1]){
        const x=u+step/2+s*step*.217
        f.face(k.g,x,y,.056,w+.168,2.019,'#383a3e')
        labGlass(f,k,x,y,.073,w,1.837,false,'#d7e1e6')
        f.face(k.g,x,y+.439,.097,w,.062,'#525758')
        f.face(k.g,x,y,.097,.068,1.856,'#525758')
        f.box(k.finish,x,y-.979,.137,w+.194,.071,.21,'#aba092')
      }
    }
  }
}
// A straight vertical seam divides the pale end walls of the eastern stair.
function tower(k:Zone,f:Front){
  const m=f.len*.531,h=officeWing.h
  f.box(k.wall,m,h/2,.042,2.046,h-.492,.11,'#827565',3.155)
  for(const s of [-1,1]){
    const x=m+s*.923
    f.box(k.g,x,h/2,.127,.144,h-.371,.297,ledge)
    f.face(k.finish,x+s*1.061,h/2,.014,.029,h-.575,oxide)
  }
  for(let i=0;i<6;i++){
    const y=i*officePitch+2
    f.face(k.g,m,y,.122,1.731,3.066,'#3f413e')
    labGlass(f,k,m,y,.137,1.41,2.738,true)
    f.box(k.finish,m,y,.176,.053,2.77,.098,stone)
    f.box(k.g,m,y-1.423,.197,1.81,.102,.343,ledge)
    for(let j=0;j<4;j++)f.box(k.finish,m,y-.572-j*.251,.26,1.78,.037,.051,'#afa697')
  }
}
function main(k:Zone){
  const {p,h}=officeWing
  k.stucco.floor(p,h,'#958d82',3.67)
  for(const f of fronts(p)){
    const edge=p.indexOf(f.end)
    exterior(k,f,h,false,edge>=1&&edge<=4)
    if(edge===7){
      offices(k,f,1.022,blade.edge-.211,7)
      briseSoleil(k,f)
      offices(k,f,blade.edge+7*blade.pitch+.219,f.len-.616,3)
      officePorch(k,f,officeEntry)
    }else if(edge===1){
      poolFace(k,f,9)
      officePorch(k,f,dormEntry)
    }else if(edge===4)tower(k,f)
    else if(edge===0)offices(k,f,1.683,f.len-1.683,3,true)
    else if(edge===3)poolFace(k,f,2)
    else if(edge===5)offices(k,f,1.038,f.len-1.038,4,true)
    else if(edge===6)offices(k,f,.481,f.len-.481,2,true)
  }
  const {f}=officeEntry
  const roof=new Front(f.a,f.b)
  for(let u=1.48;u<f.w-.63;u+=3.747){
    roof.box(k.finish,u,h+.02,-7.996,.047,.019,15.331,'#6d6459')
  }
  for(const level of [-.216,-15.649])roof.box(k.g,f.w/2,h+.057,level,f.w,.109,.242,ledge)
  const o=roofRoom
  roof.box(k.wall,o.u,h+o.h*.5,o.d,o.w,o.h,o.depth,'#ccc6bb',2.79)
  roof.box(k.g,o.u,h+o.h-.043,o.d,o.w+.261,.108,o.depth+.243,ledge)
  roof.box(k.g,o.u,h+o.h+.013,o.d,o.w-.211,.022,o.depth-.169,'#7f7e7b')
  for(const side of [-1,1]){
    const d=o.d+side*(o.depth/2+.061)
    for(const x of [o.u-2,o.u+2]){
      roof.box(k.g,x,h+o.h*.531,d,2.113,1.119,.136,'#474844')
      for(let i=-3;i<=3;i++)roof.box(k.finish,x,h+o.h*.531+.15*i,d+side*.062,2.039,.067,.143,'#a7a498')
    }
  }
  for(const {u,d} of officeBays){
    for(const s of [-1,1])k.finish.stripe(f.pt(u-2.602,d+1.541*s),f.pt(u+2.604,d+1.541*s),.079,.057,'#ece6cf')
    k.finish.stripe(f.pt(u-2.602,d+1.541),f.pt(u-2.602,d-1.541),.092,.058,'#efead2')
  }
}
function annex(k:Zone){
  const {p,h,levels}=officeAnnex
  k.stucco.floor(p,h,'#965749',3.53)
  for(const f of fronts(p)){
    exterior(k,f,h,true)
    const n=Math.floor((f.len-1)/2.985)
    if(!n)continue
    const pitch=(f.len-1.281)/n
    for(let i=0;i<n;i++){
      const u=.64+pitch*(i+.5)
      for(let j=0;j<levels;j++){
        const y=j*3.604+2.134
        const rain=n>2&&j===2
        const width=pitch-(rain?.39:1.15)
        f.face(k.g,u,y,.029,width+.187,rain?1.41:1.98,'#3d3b36')
        labGlass(f,k,u,y,.056,width,rain?1.251:1.789,true,'#dfe6de')
        f.box(k.g,u,y-(rain?.754:1.031),.113,width+.294,.112,.253,'#b8afa1')
        f.face(k.finish,u,y+.334,.075,width,.067,'#c9c4ba')
      }
    }
    for(const y of [3.719,7.375,10.472])f.box(k.g,f.len*.5,y,.058,f.len+.061,.148,.154,'#66514a')
  }
}

export function administration(shops:ShopKit){
  const {f}=officeEntry,a=officeAnnex.p
  shops.zone(new Front(f.a,f.b),main,86)
  shops.zone(new Front(a[2],a[1]),annex,61)
}
