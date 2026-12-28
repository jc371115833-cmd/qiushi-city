import {bio,planters,skyCourt,outerDoor,backDoor,crossing} from '../../world/buildings/bme'
import {cos,sin,TAU,rng} from '../../math'
import {Front} from '../core/front'
import {contact,letters,type Zone} from '../retail/shopfront'
import {framedGlass} from './labGlass'
import type {opticsPrints} from './opticsPosters'
import {helixBase} from '../science/helixDisplay'

const {l,r,back,front}=skyCourt
function canopy(f:Front,k:Zone){
  const n=8,m=11,w=(r-l)/n,len=(front-back)/m
  const v=(i:number,j:number,y:number)=>f.at(l+w*i,y,back+len*j)
  const paint='#dbd9c9',bronze='#86765c'
  for(let i=0;i<=n;i++){
    f.box(k.steel,l+i*w,20.58,(front+back)*.5,.113,.217,front-back,paint)
    for(let j=0;j<m;j++){
      if(i===n)break
      const p=v(i+.5,j+.5,19.668)
      for(const [a,b] of [[0,0],[0,1],[1,1],[1,0]])k.finish.rod(v(i+a,j+b,20.58),p,.038,.039,paint,5,false)
      if(i)k.finish.rod(p,v(i-.5,j+.5,19.668),.045,.045,bronze,5,false)
      if(j)k.finish.rod(p,v(i+.5,j-.5,19.668),.049,.049,bronze,5,false)
      k.finish.ellipsoid(...p,.113,.113,.113,bronze,6,4)
    }
  }
  for(let j=0;j<=m;j++)f.box(k.steel,26,20.581,back+j*len,r-l,.16,.085,paint)
  // A single double-sided, sky-reflecting pane keeps the garden sunlit.
  f.box(k.clear,26,20.71,(front+back)/2,r-l+.04,.026,front-back+.04,'#a9e4eb')
  for(const p of [back,front])f.box(k.steel,26,20.221,p,r-l,.984,.381,paint)
  for(const u of [l,r])f.box(k.steel,u,20.221,(front+back)/2,.357,.95,front-back,paint)
}
function garden(f:Front,k:Zone){
  const random=rng(912)
  for(const [u,d] of planters){
    contact(f,k,u,.088,d,3.45,4.8)
    f.box(k.stone,u,.34,d,2.24,.529,3.634,'#9f9386',4.1)
    f.box(k.finish,u,.53,d,2.247,.088,3.65,'#564a3d')
    f.box(k.slats,u,.626,d,2.42,.117,3.744,'#f8d294',2.59)
    f.box(k.finish,u,.692,d,1.621,.036,2.917,'#423326')
    for(let j=0;j<3;j++){
      const q=d+(j-1)*.84,a=u-.254+random()*.62,y=2.91+random()*1.931
      f.line(k.finish,[a,.647,q],[u,y,q+.056],.059,'#806348')
      for(let i=0;i<19;i++){
        const angle=i/19*TAU+random()*.31,s=.32+random()*.548,t=.423+random()*1.293
        const p=f.at(u+s*cos(angle),y+t-.68,q+s*sin(angle))
        k.green.ellipsoid(...p,.645,.538,.536,i%2?'#9dbe5c':'#7faa64',6,4)
      }
    }
    for(let i=0;i<18;i++){
      const p=f.at(u+random()*1.377-.678,.847,d+random()*2.779-1.371)
      k.finish.ellipsoid(...p,.234,.223,.231,i%2?'#689448':'#a6a947',6,3)
    }
  }
}
function gallery(k:Zone,f:Front,left:number,right:number,portal:number,sign:string){
  const w=f.len
  for(const [a,b] of [[0,left],[right,w]]){
    if(b-a<.12)continue
    f.box(k.inside,(a+b)/2,2.37,.011,b-a,4.72,.06,'#dddbd2')
    f.box(k.metal,(a+b)/2,.24,.081,b-a,.296,.11,'#736957')
    const n=Math.max(1,Math.round((b-a)/3.47))
    for(let j=0;j<n;j++){
      const u=a+(j+.5)*(b-a)/n
      f.box(k.slats,u,1.564,.077,2.139,2.86,.08,'#624a3d',2.82)
      for(const sign of [1,-1]){
        f.box(k.inside,u+.491*sign,1.531,.132,.923,2.746,.09,'#a47f5f')
        f.box(k.inside,u+.491*sign,2.065,.193,.512,.838,.026,'#63767a')
        f.line(k.metal,[u+sign*.133,1.122,.215],[u+sign*.133,1.422,.231],.022,'#e5d895')
      }
      f.box(k.bright,u,3.219,.178,.61,.18,.068,'#a8efd1')
    }
  }
  f.box(k.slats,(left+right)/2,portal-.408,.044,right-left+.02,.72,.127,'#59442d',2.71)
  letters(f,k,(left+right)/2,portal-.412,.121,Math.min(4.36,right-left-.37),.462,sign,'#fff5d4')
  for(let j=0;j<4;j++){
    const y=4.83+j*3.751,n=Math.round(w/3.231)
    f.box(k.inside,w/2,y+1.86,.011,w,3.68,.071,'#d6cabc')
    for(let i=0;i<n;i++){
      const u=(i+.5)*w/n
      framedGlass(f,k,u,y+1.716,.063,w/n-.392,2.725)
      f.box(k.metal,u,y-.234,.919,.811,.099,.172,'#886549')
      f.box(k.bright,u,y-.297,.919,.655,.026,.107,'#fff2ce')
    }
    f.box(k.inside,w/2,y-.101,.582,w,.229,1.292,'#e8dfce')
    f.box(k.slats,w/2,y-.115,1.259,w,.213,.091,'#946b42',1.62)
    f.box(k.clear,w/2,y+.483,1.211,w,.991,.037,'#b7c8c7')
    f.box(k.metal,w/2,y+1.053,1.22,w,.076,.093,'#83786d')
    for(let i=0;i<=n*2;i++)f.box(k.finish,i*w/(n*2),y+.485,1.169,.041,1.106,.062,'#535d61')
  }
  for(let i=0;i<2;i++)f.box(k.wall,i?w-.26:.26,9.97,.487,.626,19.933,1.227,'#fff0d8',3.2)
}
type Prints=ReturnType<typeof opticsPrints>
function walkway(prints:Prints,k:Zone,f:Front,w:number,h:number){
  const length=f.len
  for(const [x,sign] of [[0,1],[w,-1]]){
    f.box(k.inside,length/2,h/2,x,length,h,.097,'#f5f1e3')
    f.box(k.finish,length/2,.209,x+sign*.068,length,.22,.061,'#616765')
    for(let i=0;i<4;i++){
      const u=length*(i+.5)/4
      f.box(k.slats,u,1.93,x+sign*.062,1.708,1.99,.113,'#a17550',2.2)
      f.box(k.inside,u,1.92,x+sign*.126,1.542,1.838,.04,'#efe5ca')
      prints.hang(f,u,x+sign*.158,sign,i+(sign>0?0:4))
    }
  }
  f.box(k.inside,length/2,h-.036,w/2,length,.086,w,'#d3d0c5')
  for(let i=0;i<13;i++)f.box(k.slats,length*(i+.5)/13,h-.127,w/2,.061,.155,w,'#b1885d',2.4)
  for(const d of [.694,w-.694])f.box(k.bright,length*.5,h-.229,d,length-.32,.046,.097,'#ffe8b7')
}
export function bioCourt(f:Front,k:Zone,prints:Prints){
  k.tile.floor(bio.box(-.29,50.56,-45.763,1.26),.059,'#ded6c5',5.621)
  k.tile.floor(bio.box(l,r,back,front),.081,'#fff7e4',4.7)
  for(const u of [l+1.24,r-1.24])f.box(k.metal,u,.084,(back+front)*.5,.138,.011,front-back-.884,'#635746')
  for(const v of [front-1,back+1])f.box(k.metal,26,.084,v,r-l-2.12,.012,.118,'#635746')
  const side=(a:number,d:number,b:number,c:number)=>new Front(bio.pt(a,d),bio.pt(b,c))
  gallery(k,side(l,back,r,back),backDoor.l-l,backDoor.r-l,4.425,'西门    /    教十八')
  gallery(k,side(r,front,l,front),r-outerDoor.r,r-outerDoor.l,4.427,'东门    /    体苑路')
  gallery(k,side(l,front,l,back),front-crossing.start,front-crossing.end,4.465,'南廊    /    创新路')
  gallery(k,side(r,back,r,front),crossing.end-back,crossing.start-back,4.465,'北廊    /    电机楼')
  walkway(prints,k,side(outerDoor.r,front,outerDoor.r,-1.716),outerDoor.r-outerDoor.l,4.64)
  walkway(prints,k,side(backDoor.l,back,backDoor.l,-45.64),backDoor.r-backDoor.l,4.603)
  walkway(prints,k,side(0,crossing.end,l,crossing.end),crossing.start-crossing.end,4.616)
  walkway(prints,k,side(r,crossing.end,50.38,crossing.end),crossing.start-crossing.end,4.616)
  canopy(f,k)
  garden(f,k)
  helixBase(f,k)
}
