import {type Geo,type Batch} from '../core/mesh'
import type {Finish} from './yishanFinish'
import {length,columns,lines,bay,deck,pass} from '../../world/dining/fourth'

const charcoal='#302f31',dark='#191d1e',plaster='#fff7e8',warm='#e8dcc9',glow='#fff9ef'
function pair(g:Geo,bulb:Geo,x:number,y:number,d:number,pendant:boolean,across=false){
  if(pendant){
    g.pole(x,y+.197,-d,.012,.012,.529,dark,5)
    g.box(x,y+.203,-d,.276,.046,.097,dark)
  }
  for(const s of [-.098,.098]){
    const u=x+(across?0:s),v=d+(across?s:0)
    g.pole(u,y,-v,.074,.074,pendant?.203:.027,pendant?dark:'#bbb9b4',8)
    bulb.pole(u,y-.007,-v,.051,.051,.008,glow,8)
  }
}
function cassette(g:Geo,x:number,y:number,d:number){
  g.box(x,y+.167,-d,1.238,.355,1.238,'#a29c8f')
  g.box(x,y,-d,1.486,.117,1.486,'#dedad0')
  g.box(x,y-.065,-d,1.337,.038,1.337,'#373a3a')
  g.box(x,y-.091,-d,1.181,.048,1.181,'#cdc6b3')
  g.box(x,y-.117,-d,1.022,.013,1.022,'#928e7e')
  for(let j=-4;j<=4;j++)g.box(x+j*.111,y-.13,-d,.077,.027,.98,'#b4b09f')
}

// Two rows of plaster beams separate exposed equipment bays in the
// public dining room. Upstairs the central reveal has continuous linear lamps.
export function ceiling(b:Batch,f:Finish,upper:boolean){
  const g=b.get(f.mat),bulb=b.get(f.lamp),y=upper?deck:0,soffit=y+3.748
  const bar=(d:number,w:number)=>{
    g.box(length/2,soffit+.246,-d,length-.351,.492,w,plaster)
    for(let j=0;j<27;j++)pair(g,bulb,.941+j*1.898,soffit-.016,d,false)
  }
  if(!upper){
    g.box(length/2,4.305,-9.981,length-.339,.118,19.863,charcoal)
    for(const x of columns){
      g.box(x,3.972,-9.929,.856,.448,19.198,plaster)
      for(let j=0;j<10;j++)pair(g,bulb,x,3.734,1.427+1.875*j,false,true)
    }
    bar(.689,.785)
    bar(18.878,1.031)
    for(let j=0;j<8;j++){
      const x=j===0?3.942:j===7?47.216:columns[j-1]+bay*.5
      g.box(x+.428,4.041,-9.862,.392,.342,18.505,'#464343')
      for(const u of [x-1.297,x+1.341]){
        g.box(u,4.117,-9.92,.049,.055,18.306,dark)
        for(let k=0;k<7;k++)pair(g,bulb,u,3.527,1.881+k*2.652,true)
      }
      for(const d of [3.848,10.912,16.324]){
        g.box(x,4.105,-d,5.211,.076,.055,'#1a1c21')
        if(d>15||j%2&&d<5)continue
        cassette(g,x,3.758,d)
      }
    }
    for(const d of [5.643,13.964])for(const i of [0,1])
      g.rod([.39,4.042,-d-.13*i],[length-.41,4.042,-d-.13*i],.047,.047,'#624339',6,false)
    return
  }
  g.box(length/2,soffit+.229,-9.951,length-.37,.264,19.779,dark)
  for(const [l,r] of [[.259,5.43],[15.097,19.381]]){
    g.box(length/2,soffit+.224,-(l+r)*.5,length-.475,.448,r-l,plaster)
    for(const d of [l+.809,r-.842])for(let j=0;j<24;j++)pair(g,bulb,1.124+2.109*j,soffit-.018,d,false)
    for(const x of columns){
      g.box(x,soffit-.003,-(l+r)/2,.076,.015,r-l-.292,'#cfc6ad')
      for(let i=0;i<6;i++)g.box(x+.879,soffit-.012,-(l+r)/2+i*.055,1.118,.028,.039,'#9c9483')
    }
  }
  for(let j=0;j<31;j++){
    const u=.978+j*1.641
    g.box(u,soffit-.012,-10.263,.257,.252,9.552,'#252628')
    bulb.box(u,soffit-.142,-10.261,.081,.017,9.332,'#fffef6')
  }
  for(const d of [5.43,15.097]){
    g.box(length*.5,soffit+.007,-d,length-.417,.266,.259,warm)
    bulb.box(length*.5,soffit-.131,-d,length-.428,.036,.091,'#fff4e3')
  }
  g.box(40.884,soffit+.209,-24.443,20.293,.427,10.464,plaster)
  g.box(18.951,soffit+.213,-(pass+1.39),23.76,.465,3.041,plaster)
}

export function pillars(b:Batch,f:Finish,upper:boolean){
  const g=b.get(f.mat),wood=b.get(f.oak),y=upper?deck:0
  for(const x of columns)for(const d of lines){
    const mat=upper?wood:g
    mat.box(x,y+1.923,-d,.616,3.739,.616,upper?'#e2ad7b':'#fffdf5',0,1.468)
    g.box(x,y+.141,-d,.662,.193,.662,upper?'#827870':'#393633')
    g.box(x,y+3.695,-d,.664,.091,.664,upper?'#574438':'#464344')
    for(const s of [-1,1])for(const t of [-1,1])
      g.box(x+s*.299,y+1.931,-d+t*.299,.042,3.594,.042,upper?'#fbddbd':'#d7d3cd')
    if(!upper)g.flat(x,.08,-d,.957,.925,'#595659')
  }
}
