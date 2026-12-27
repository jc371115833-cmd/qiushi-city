import {type Building,buildings} from '../../world/campus'
import {dorm31,northBlock,northHeights,towerLevels} from '../../world/streets/north'
import {rng,sample} from '../../math'
import {Front,fronts} from '../core/front'
import {letters,plantTub,ShopKit,type Zone,windowPane} from '../retail/shopfront'

const white='#e6e4d6',slate='#44454a',ash='#83807d',brown='#ae7c70',blush='#be907f'
export function northBlocks(shops:ShopKit){
  for(const b of buildings)if(northHeights[b.id]){
    const faces=fronts(b.p)
    const production=b.id===northBlock
    const main=faces[production?4:b.id===dorm31?0:7]
    shops.zone(main,k=>production?plant(k,b,faces,main):tower(k,b,faces,main),101)
  }
}
function parapets(k:Zone,b:Building,faces:Front[],color:string){
  k.g.floor(b.p,b.h-.914,'#696963',2.32)
  for(const f of faces){
    const m=f.len*.5
    f.box(k.g,m,b.h-.504,-.092,f.len+.035,.89,.212,color)
    f.box(k.g,m,b.h-.057,-.117,f.len+.174,.117,.33,'#726f69')
    f.box(k.g,m,.285,.033,f.len,.557,.083,'#87827a')
  }
}
function plant(k:Zone,b:Building,faces:Front[],main:Front){
  const {g,finish,brick,metal,signs}=k
  const h=b.h-.75,step=h/4
  parapets(k,b,faces,'#733834')
  // Red brick on the production block wraps around the tall recessed
  // stairwell. The last short stretch facing the street is a blind wall.
  for(const [side,f] of faces.entries()){
    const road=f===main,east=side===5
    const len=f.len,m=len*.5
    f.face(brick,m,h*.5,0,len,h,road?'#934f47':'#994f45',2.017)
    f.box(g,m,h-.231,.022,len,.276,.195,'#6b3934')
    const width=road?len-13.15:east?len-7.48:len-1.65
    const bays=Math.max(2,Math.round(width/3.57)),w=width/bays
    const a=east?6.673:.86
    for(let j=0;j<bays;j++){
      const u=a+(j+.5)*w
      for(let i=0;i<4;i++){
        const y=i*step+2.121
        if(road&&j>=3&&j<=4&&!i)continue
        f.box(g,u,y,.033,w-.025,2.69,.138,'#4a3332')
        windowPane(f,k,u,y+.074,.121,w-.299,2.391,i!==0&&j%4!==1)
        f.box(finish,u,y+.517,.171,w-.27,.063,.111,slate)
        for(const v of [-1,0,1])f.box(finish,u+v*w*.235,y+.073,.169,.057,2.412,.092,slate)
        f.box(finish,u,y-1.227,.233,w-.077,.144,.412,'#554744')
      }
    }
    if(east){
      // On the Xixi façade the ribbon windows are set behind piers and
      // brise-soleil. The solid panel turns the corner into the entrance.
      for(let j=0;j<=bays;j++){
        const u=a+j*w
        f.box(brick,u,h*.509,.436,.476,h*1.015,1.006,'#94443b',1.891)
        f.box(g,u,h*1.012,.481,.496,.132,1.032,'#603d36')
      }
      for(let i=0;i<4;i++){
        f.box(brick,a+width*.5,.541+step*i,.424,width,1.015,.922,'#813c30',1.942)
        f.box(g,a+width*.5,1.045+step*i,.533,width,.106,.878,'#4d413b')
        for(let j=0;j<bays;j++){
          const u=a+(j+.5)*w
          if(j%3!==2||i===0){
            for(let n=-6;n<=6;n++){
              f.box(finish,u+n*(w-.548)/13,2.452+step*i,.636,.047,2.652,.135,'#797369')
            }
            for(const y of [1.26,3.466])f.box(finish,u,y+step*i,.679,w-.515,.059,.121,'#675e54')
          }
        }
      }
    }
    if(!road)continue
    const tower=len-9.27
    for(const offset of [-3.049,3.049]){
      f.box(brick,tower+offset,h*.51,.414,2.227,h*1.032,1.043,'#a95443',2.013)
      f.box(g,tower+offset,h*1.026,.417,2.434,.204,1.129,'#663b35')
    }
    f.box(g,tower,h*.508,.146,4.068,h*1.015,.402,'#41363b')
    for(let i=0;i<4;i++){
      const y=i*step+1.727
      windowPane(f,k,tower,y,.361,3.765,3.126,i===1)
      f.box(g,tower,y-.887,.495,1.719,1.383,.41,'#393d3a')
      for(let j=-7;j<=7;j++)f.box(finish,tower+j*.116,y-.934,.716,.056,1.42,.086,'#73716a')
      for(const x of [-1.079,0,1.079])f.box(finish,tower+x,y,.444,.061,3.128,.155,slate)
    }
    const u=a+4*w
    f.box(g,u,1.733,.174,2*w-.114,3.383,.402,'#453533')
    for(const x of [-1.84,-.607,.607,1.84]){
      f.box(g,u+x,1.614,.394,1.19,2.977,.089,'#415050')
      f.box(metal,u+x,1.614,.469,.063,2.988,.093,'#797f7f')
    }
    f.box(g,u,3.487,1.135,2*w+.544,.302,2.526,slate)
    f.box(finish,u,3.681,1.123,2*w+.597,.068,2.54,ash)
    f.box(finish,u,.159,.89,2*w+.548,.279,1.861,'#938d82')
    letters(f,k,u,3.205,2.399,4.317,.581,'电工厂生产楼','#e6d3a3','#554335')
    f.panel(signs,u-3.169,2.071,.433,.421,1.215,'电 气',{color:'#fff7df',bg:'#703933',width:108})
    for(const d of [-1,1])plantTub(f,k,u+3.61*d,1.494,0,1.036)
  }
  for(const x of [811.7,817.44]){
    g.box(x,h+.064,-454.2,3.31,1.661,4.421,'#976e57',.03)
    g.box(x,h+.894,-454.2,3.71,.137,4.794,'#797b76',.03)
  }
}
function tower(k:Zone,b:Building,faces:Front[],main:Front){
  const {wall,g,metal,finish,signs}=k,n=towerLevels[b.id]
  const high=b.id===dorm31,h=b.h-.867,lower=3.741
  const step=(h-lower)/(n-1),r=rng(b.id+31)
  const name=high?'31':'30'
  parapets(k,b,faces,brown)
  for(const f of faces){
    const len=f.len,m=len/2,front=f===main,bayFace=Math.abs(f.nx)>.79
    const dark=bayFace&&f.nx>0
    const tone=dark?'#a5756b':front?'#b98c80':blush
    f.face(wall,m,h/2,0,len,h,tone,2.198)
    f.box(wall,m,lower/2,.053,len,lower,.145,'#9e8271',1.946)
    for(const y of [lower-.375,lower-.153,h-1.36,h-1.128,h-.109]){
      f.box(g,m,y,.047,len+.15,.114,.201,white)
    }
    for(const u of [.247,len-.247])f.box(finish,u,h/2,.075,.126,h,.156,'#846557')
    const bays=Math.max(2,Math.round(len/(front?3.185:3.64))),width=len/bays
    for(let j=0;j<bays;j++){
      const u=width*(j+.5),corner=j===0||j===bays-1
      const projected=bayFace&&!corner&&j%4!==3||front&&j===1
      const stair=bayFace&&bays>=6&&j===Math.floor(bays/2)
      const blank=front&&(corner||j===bays-2)||!bayFace&&len<12
      if(stair){
        f.box(wall,u,h*.5,.191,width-.342,h+.414,.438,'#996457',2.072)
        f.box(g,u,h+.265,.204,width-.202,.158,.583,'#74544a')
      }else if(projected){
        f.box(wall,u,h/2,.235,width-.126,h,.494,brown,2.27)
        for(const s of [-1,1])f.box(g,u+s*(width-.35)/2,h/2,.476,.203,h,.105,'#884e44')
      }
      for(let i=1;i<n;i++){
        const y=lower+(i-1)*step,wy=y+1.632
        if(front||!bayFace&&len>15){
          if(j===0)for(const a of [0,.249])f.box(g,m,y+a,.104,len+.34,.122,.134,white)
        }
        if(blank)continue
        if(front&&!projected){
          if(j%2===0||j===bays-3){
            for(const sign of [-1,1])windowPane(f,k,u+sign*.541,y+.272,.057,.741,.844,false)
          }
          continue
        }
        if(stair){
          windowPane(f,k,u,wy-.831,.435,width*.663,1.918,false)
          f.box(finish,u,wy-.848,.49,.064,2.04,.101,slate)
          continue
        }
        if(projected){
          f.box(g,u,y+.014,.542,width-.118,.196,.511,white)
          f.box(g,u,y+step-.243,.505,width-.144,.109,.465,white)
          windowPane(f,k,u,wy+.056,.497,width-.512,2.115,r()>.394)
          f.box(g,u,y+.411,.679,width-.359,.692,.119,'#849695')
          for(const x of [-1,1])f.box(finish,u+x*(width-.497)*.373,y+.526,.755,.062,.852,.095,'#b3c4be')
          f.box(finish,u,y+.94,.756,width-.337,.061,.066,white)
          if(r()<.21){
            const x=u+(r()-.5)*1.397
            f.box(finish,x,y+1.625,.724,.71,.975,.047,sample(r,['#b6b8cf','#e6e1d3','#7c96a2','#ad8273']))
          }
        }else{
          windowPane(f,k,u,wy,.048,width*.566,1.573,r()>.36)
          if(!corner&&r()>.447){
            f.box(g,u-width*.409,wy-.47,.248,.698,.547,.399,'#c3b5a8')
            f.box(finish,u-width*.409,wy-.481,.462,.372,.381,.037,'#747676')
          }
        }
      }
      if(front&&Math.abs(m-u)<3.291)continue
      if(len>9){
        const d=projected?.514:stair?.424:.134
        windowPane(f,k,u,1.793,d,width*.686,1.94,false)
        if(!corner&&bayFace)for(let i=-3;i<=3;i++)f.box(finish,u+i*width*.092,1.817,d+.115,.033,2.064,.056,'#746c67')
      }
    }
    if(front){
      const u=m
      f.box(g,u,1.768,.242,6.284,3.455,.493,'#504440')
      for(const s of [-1,1]){
        f.box(wall,u+s*2.786,1.761,1.062,.533,3.484,2.218,'#9e806d',2.023)
        f.box(g,u+s*1.187,1.606,.564,2.297,2.798,.101,'#384f58')
        for(const v of [.178,1.159,2.2])f.box(metal,u+s*v,1.685,.632,.073,3.008,.082,'#bebbb4')
      }
      f.box(g,u,.137,1.313,7.156,.228,2.991,'#8a877d')
      f.box(g,u,3.293,1.395,7.447,.582,3.528,'#73564d')
      f.box(g,u,3.644,1.422,7.496,.115,3.629,white)
      f.panel(signs,u,3.281,3.183,3.014,.457,'学生公寓  '+name+' 舍',{color:'#f5e6ba',width:448})
      f.panel(signs,len-1.577,7.957,.243,2.22,1.689,name,{color:'#f4e8d6',bg:'#80463e',border:'#d8bfa1',width:144})
      for(const sign of [-1,1])plantTub(f,k,u+sign*3.496,2.122,0,1.12)
    }
  }
  for(const [x,z] of (high?[[783.44,-363.533],[777.728,-319.184]]:[[771.11,-268.09],[765.52,-243.96]])){
    g.box(x,h+.717,z,7.042,3.594,5.279,brown,.085)
    g.box(x,h+2.51,z,7.342,.205,5.592,white,.085)
    for(const s of [-1,1])g.box(x+1.32*s,h+1.22,z+2.696-.114*s,1.794,.854,.291,'#575e5a',.085)
  }
}
