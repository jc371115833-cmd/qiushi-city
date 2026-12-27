import {cornices,decks,maths,mathStairs,pergolaPiers,roofRails,shade,terraceLift} from '../../world/buildings/mathCentre'
import type {Front} from '../core/front'
import {contact,ledStrip,type Zone} from '../retail/shopfront'

const white='#fffdf4',trim='#aca99b',sand='#eee1c7',aluminium='#8e938b'
function trellis(f:Front,k:Zone){
  const {left:a,right:b,front:c,back:d,top}=shade
  for(const {u,d,low} of pergolaPiers){
    const y=top-.932
    f.box(k.wall,u,(low+y)*.5,d,.822,y-low,.822,sand,3.026)
    f.box(k.g,u,y-.121,d,.905,.242,.888,trim)
    f.box(k.g,u,y-.67,d,.878,.91,.872,'#e0dacf')
    f.box(k.g,u,low+.176,d,.853,.352,.86,trim)
    contact(f,k,u,low+.018,d,1.8,1.8)
    for(let h=low+1.116;h<y-.7;h+=1.115)f.box(k.finish,u,h,d,.83,.016,.828,'#b1a596')
  }
  for(const d0 of [c,d]){
    f.box(k.g,(a+b)/2,top-.496,d0,b-a+.651,.992,.62,white)
    f.box(k.g,(a+b)/2,top-.031,d0,b-a+.72,.084,.697,trim)
    f.box(k.g,(a+b)/2,top-.989,d0,b-a+.73,.064,.656,'#d4cdbb')
    for(let j=0;j<14;j++)f.box(k.finish,a+(b-a)*(j+.5)/14,top-.476,d0,.016,.848,.631,'#dbd8cf')
  }
  for(let i=0;i<=14;i++){
    const u=a+(b-a)*i/14,end=i===0||i===14
    if(end){
      f.box(k.g,u,top-.496,(c+d)*.5,.62,.992,c-d,white)
      f.box(k.g,u,top-.031,(c+d)*.5,.708,.084,c-d,trim)
      f.box(k.g,u,top-.989,(c+d)*.5,.667,.067,c-d,'#dad2c3')
    }else{
      f.box(k.g,u,top-.155,(c+d)*.5,.194,.31,c-d,white)
      for(const [j,s] of [[c,-1],[d,1]])f.box(k.finish,u,top-.321,j+s*.41,.241,.322,.22,'#d5d1c5')
    }
  }
  f.box(k.g,(a+b)/2,top-.572,-14.516,b-a,.704,.521,'#f3ede1')
}
function stairs(f:Front,k:Zone){
  for(const {u,w,base,steps,sign} of mathStairs){
    const left=u-w*.5
    for(const [i,{a,b,y}] of steps.entries()){
      f.box(k.stucco,u,(base+y)*.5,(a+b)*.5,w,y-base,b-a,'#b4a79a',2.511)
      f.box(k.g,u,y-.026,(a+b)*.5,w+.019,.052,b-a+.036,'#d6c9b9')
      f.box(k.finish,u,y+.002,sign<0?b-.035:a+.035,w-.12,.005,.025,'#867f72')
      if(i%4===0||b-a>.67)f.line(k.metal,[left,y-.101,(a+b)*.5],[left,y+.895,(a+b)*.5],.038,aluminium)
      const p=steps[i-1],start=sign<0?b:a,end=sign<0?a:b
      for(const v of [.459,.939]){
        const low=p&&b-a<.716?p.y:y
        if(p&&b-a>.716)f.line(k.metal,[left,p.y+v,start-sign*.16],[left,y+v,start],.041,aluminium)
        f.line(k.steel,[left,low+v,start],[left,y+v,end],.038,aluminium)
      }
    }
  }
}
function balconies(f:Front,k:Zone){
  for(const [i,[a,b]] of cornices.entries()){
    if(i===3)continue
    const y=decks[i]+.009
    k.tile.floor(maths.box(a,b,-5.659,-.154),y,'#d0c5b1',5.885)
    k.tile.floor(maths.box(Math.max(4.514,a),b,-25.025,-5.657),y,'#d0c5b1',5.885)
    for(let j=a+.816;j<b;j+=1.371){
      const end=i||j>4.52?-24.956:-5.349
      f.box(k.finish,j,y+.002,(end-.192)/2,.012,.004,-end-.192,'#aca18e')
    }
    f.box(k.finish,b-.647,y+.007,-3.197,.14,.009,5.351,'#90765c')
  }
  for(const [a,b,c,d,i] of roofRails){
    const y=decks[i],u=(a+b)*.5,z=(c+d)*.5,flat=a!==b
    const n=Math.ceil(Math.hypot(b-a,d-c)/1.64)
    f.box(k.wall,u,y+.209,z,b-a+.216,.416,d-c+.216,'#f2ebe0',2.3)
    f.box(k.g,u,y+.435,z,b-a+.267,.071,d-c+.271,'#b4aa95')
    for(let j=0;j<=n;j++){
      const x=a+(b-a)*j/n,t=c+(d-c)*j/n
      f.box(k.steel,x,y+.749,t,.049,.623,.049,aluminium)
    }
    for(const h of [.661,.856,1.05]){
      const r=h<1?.032:.064
      f.box(h<1?k.metal:k.steel,u,y+h,z,(flat?.069:r)+b-a,r,(flat?r:.069)+d-c,aluminium)
    }
  }
}
export function liftDoors(f:Front,k:Zone,tall:boolean){
  const {u,ground,top}=terraceLift,y=tall?decks[2]:.396,d=tall?top:ground
  f.box(k.steel,u,y+1.334,d+.029,2.379,2.62,.176,'#88877e')
  f.box(k.g,u,y+1.135,d+.121,2.131,2.284,.025,'#343d3d')
  for(const s of [-1,1]){
    const a=u+s*.535
    f.box(k.metal,a,y+1.117,d+.152,1.046,2.24,.047,'#c1bdb1')
    f.box(k.metal,a,y+1.161,d+.17,.977,2.114,.027,'#a7a99f')
    f.box(k.metal,a,y+1.116,d+.179,.911,.04,.019,'#bdbeb4')
  }
  f.box(k.inside,u+1.389,y+1.22,d+.103,.194,.553,.113,'#383b39')
  f.box(k.bright,u+1.388,y+1.22,d+.168,.063,.071,.022,'#8bffcf')
  f.panel(k.signs,u,y+2.442,d+.123,1.789,.277,tall?'6F     ↓    返回一楼':'1F     ↑    格架露台',{width:256,color:'#b4ffdc',bg:'#21433d'})
  ledStrip(f,k,u,y+2.871,d+.494,1.276,.161)
  f.box(k.g,u,y+3.021,d+.368,2.642,.143,.998,'#c9bba2')
  const a=maths.pt(u,d+1.572)
  k.finish.disk(a[0],y+.021,a[1],.57,'#3b6860',24)
  k.finish.disk(a[0],y+.023,a[1],.51,'#d5ead3',24)
  for(const s of [-1,1])f.line(k.finish,[u+s*.213,y+.03,d+1.572+(tall?-.113:.113)],[u,y+.03,d+1.572+(tall?.135:-.135)],.031,'#2b716b')
}
export function mathTerraces(f:Front,k:Zone){
  balconies(f,k)
  trellis(f,k)
  stairs(f,k)
  liftDoors(f,k,true)
}
