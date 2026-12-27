import {buildings,type Building} from '../../world/campus'
import {estateFront,villageEdges} from '../../world/buildings/residence'
import {sample,rng,PI,sin} from '../../math'
import {Front,fronts} from '../core/front'
import {ShopKit,aircon,windowPane,type Zone} from '../retail/shopfront'

const frame='#6b6056',dark='#3a4145',cream='#e5d4b5',oyster='#c2c7be'
export function residences(shops:ShopKit){
  const blocks=buildings.filter(b=>estateFront.has(b.id))
  for(const b of blocks){
    const faces=fronts(b.p)
    shops.zone(faces.find(f=>f.nz<-.85)!,k=>apartment(k,b,faces),65)
  }
  for(const [i,[a,b]] of villageEdges.entries()){
    const f=new Front(b,a)
    shops.zone(f,k=>frontage(f,k,i),i===1?109:68)
  }
}

function apartment(k:Zone,b:Building,faces:Front[]){
  const {g,wall,finish,pane,metal,little}=k
  const h=b.h-.18,n=h<17?5:6,step=(h-.19)/n,r=rng(b.id)
  const paint=sample(r,['#e8d4ad','#e4c497','#eedab9'])
  const accent=sample(r,['#aa6e51','#b37c61','#bc8f73','#af795a'])
  g.floor(b.p,h+.02,'#665c53')
  for(const f of faces){
    const len=f.len,m=len/2,road=f.nz<-.86,north=f.nx>.82,south=f.nx<-.8
    f.face(wall,m,h/2,0,len,h,road?paint:'#eddac1',4.147)
    f.box(g,m,.509,.062,len,1.07,.14,'#90857b')
    f.box(g,m,h-.366,.101,len+.37,.477,.327,paint)
    f.box(g,m,h-.146,.069,len+.976,.268,.984,dark)
    f.box(g,m,h+.081,.095,len+1.152,.152,1.138,'#565550')
    f.box(g,m,h-.16,.672,len+1.221,.302,.136,'#393c3d')
    const bays=Math.max(4,Math.round(len/3.407)),w=len/bays
    for(const dx of [.34,len-.34]){
      f.box(finish,dx,.495*h,.19,.128,h*.977,.128,'#9e8d72')
      for(let i=1;i<n;i++)f.box(little,dx,step*i,.191,.176,.071,.184,frame)
    }
    for(let j=0;j<bays;j++){
      const x=(j+.5)*w
      const end=j===0||j===bays-1
      const stack=south&&!end||road&&(j===1||j===bays-2)
      const stair=north&&(j===Math.floor(bays/2)||len>38&&j===3)
      if(road&&end||north&&end||south&&j===bays-1||stair){
        f.box(wall,x,h*.495,.051,w-.172,.981*h,.21,accent,3.094)
        for(let i=1;i<n;i++)f.box(finish,x,i*step,.184,w-.146,.118,.174,paint)
      }
      for(let i=0;i<n;i++){
        const y=.217+i*step,wy=y+1.651
        if(stair&&!i){
          f.box(g,x,1.414,.173,w-.258,2.771,.256,'#60554e')
          for(const s of [-1,1]){
            f.box(finish,x+s*.471,1.205,.375,.919,2.385,.19,'#465458')
            f.box(metal,x+s*.118,1.256,.505,.029,.57,.047,oyster)
          }
          f.box(g,x,2.832,.538,w+.272,.224,1.679,frame)
          f.box(finish,x,.158,.496,w-.075,.285,1.493,'#a09281')
          continue
        }
        const colour=sample(r,['#b8ada1','#c8b9a7','#e7d5c1'])
        const d=stair||end?.232:.092,ww=stair?1.088:stack?w-.547:end?1.342:1.798
        if(stack){
          const glazed=i===0||r()<.42
          f.box(g,x,y+.031,.426,w-.121,.164,1.129,frame)
          f.box(g,x,y+.455,.431,w-.221,.779,1.057,accent)
          for(const side of [-1,1])f.box(g,x+side*(w*.5-.184),y+1.479,.493,.197,2.969,1.115,paint)
          windowPane(f,k,x,wy,glazed?1.015:.142,ww,1.789,false)
          f.box(finish,x,y+.789,1.055,ww+.21,.125,.174,cream)
          if(!glazed){
            f.box(metal,x,y+1.187,1.044,w-.383,.075,.069,dark)
            for(let v=-5;v<=5;v++)f.box(little,x+v*(ww/11),y+.964,1.051,.026,.427,.037,'#525655')
            if(r()<.675){
              f.box(little,x,y+2.317,.795,w-.383,.033,.036,frame)
              for(let a=0;a<3;a++)f.box(little,x+(a-1)*.61,y+1.915,.797,.505,.831,.021,
                sample(r,['#d0d3c3','#c9b49e','#a5817f','#5e7c8a','#d7e0e4']))
            }
          }else for(let v=-1;v<=1;v++)f.box(metal,x+v*ww*.25,wy,1.046,.052,1.786,.041,colour)
          if(i===n-1)f.box(g,x,h-.474,.596,w+.15,.233,1.409,dark)
          continue
        }
        const outer=r()<.35
        // The crossbars, shutters and individual A/C compressors are close-range.
        const slot=Math.floor(r()*8),v=outer?.5:0
        f.box(g,x,wy,d-.078,ww+.223,1.918,.178,frame)
        pane.quad(f.at(x-ww/2,wy-.868,d+.023),f.at(x+ww/2,wy-.868,d+.023),
          f.at(x+ww/2,wy+.868,d+.023),f.at(x-ww/2,wy+.868,d+.023),'#d4d6cb',[slot/8+.001,v+.004,(slot+1)/8-.001,v+.496])
        f.box(finish,x,wy-.909,d+.092,ww+.359,.135,.314,colour)
        f.box(finish,x,wy+.557,d+.124,ww,.05,.064,colour)
        f.box(finish,x,wy,d+.124,.053,1.769,.061,colour)
        if(r()<.285&&!stair){
          const u=x+(j%2?1:-1)*(w-.94)*.489
          aircon(f,k,u,y+.548,d+.276,.849)
          f.wire(little,u,u+.49,y+.82,d+.595,.168,.015,dark)
        }
        if(i===0||i===1&&r()<.63){
          for(let v=-5;v<=5;v++)f.box(little,x+ww*v*.094,wy,d+.251,.021,1.734,.021,frame)
          for(const sign of [-1,1])f.box(finish,x,wy+sign*.712,d+.248,ww+.102,.032,.034,frame)
        }else if(r()<.2){
          const c=sample(r,['#8e6253','#757367','#698386'])
          f.box(finish,x,wy+.916,d+.367,ww+.26,.092,.841,c)
          f.box(finish,x,wy+.832,d+.795,ww+.26,.138,.083,c)
        }
      }
    }
  }
}

function frontage(f:Front,k:Zone,id:number){
  const {g,steel,metal,finish,wall,little,signs}=k
  const n=Math.ceil(f.len/4.681),step=f.len/n
  f.box(wall,f.len/2,.363,0,f.len,.752,.293,'#dac9ac',3.326)
  for(const q of [.735,2.148,2.012])f.box(g,f.len/2,q,0,f.len,.077,.097,dark)
  for(let j=0;j<=n;j++){
    const x=j*step
    f.box(wall,x,1.147,.002,.399,2.294,.416,cream,3.368)
    f.box(g,x,2.276,.001,.449,.153,.464,'#b4a68d')
    if(j<n){
      const cols=Math.round(step/.18)
      for(let m=1;m<cols;m++)f.box(finish,x+step*m/cols,1.458,0,.036,1.589,.044,dark)
    }
  }
  if(id!==0)return
  const booth=new Front([296.56,52.66],[294.32,52.66])
  booth.box(g,1.12,.493,-1.618,2.14,.937,3.152,'#20554f')
  booth.box(g,1.12,1.639,-1.618,2.092,1.453,3.107,'#42616b')
  for(const x of [.095,1.12,2.145])booth.box(metal,x,1.704,-.056,.079,1.636,.085,oyster)
  for(const x of [-.029,2.269])for(let i=0;i<4;i++)booth.box(metal,x,1.698,-i-.079,.058,1.582,.067,'#204d50')
  booth.box(steel,1.12,2.442,-1.596,2.512,.327,3.694,'#316e65')
  for(let i=0;i<8;i++){
    const u=i/8
    booth.box(g,1.12,2.61+.407*sin(PI*u),u*3.526-3.312,2.603,.145,.491,'#347776')
  }
  booth.panel(signs,1.12,2.451,.269,1.948,.301,'浙大求是村',{color:'#ffffea',width:448})
  const back=new Front([310.72,52.531],[304.86,52.692])
  back.box(g,2.93,2.364,.174,5.335,1.087,.162,'#8a4336')
  back.panel(signs,2.93,2.41,.274,5.191,.991,'浙大求是村',{color:'#fff8e0',bg:'#874f3a',border:'#ddc193',sub:'QIUSHI COMMUNITY',width:512})
  for(const x of [297.38,303.29]){
    metal.box(x,.61,53.14,.438,1.22,.528,'#3573a9')
    for(let i=0;i<11;i++)little.box(x,.971+i*.19,53.14,.066,.201,.097,i%2?'#edede0':'#b5514a')
  }
  for(let i=0;i<4;i++){
    const u=304.63-i*.226
    steel.box(u,.743,52.937,.085,1.432,.147,frame)
    steel.rod([u,.213,52.913],[u-.286,1.167,52.913],.026,.026,frame,6)
  }
}
