import * as T from 'three'
import {type Batch,textPlate} from '../core/mesh'
import {truss,type Finish} from './yishanFinish'
import {stairs as a,turn,limit,deck,eave,mainDepth as depth,lowerLane,upperLane,length} from '../../world/dining/fourth'
import {floor} from '../../world/dining/yishan'

const ivory='#f0eadf',metal='#858b88',rail='#b57842',line='#686256',top='#d8d0bd'
export function decks(b:Batch,f:Finish){
  const slab=b.get(f.floor),g=b.get(f.mat)
  function fill(l:number,r:number,s:number,n:number,y:number){
    slab.box((l+r)/2,y+floor-.181,-(s+n)/2,r-l,.362,n-s,y?'#e2d8cc':'#c5bdb0',0,1.614)
  }
  fill(.041,length-.041,.095,depth-.152,0)
  fill(.197,length-.197,.139,a.d,deck)
  fill(.197,a.u,a.d,limit,deck)
  fill(a.end,length-.197,a.d,limit,deck)
  fill(.197,length-.197,limit,depth-.152,deck)
  g.box(.917,eave/2,-(depth+a.d)*.5,1.62,eave,depth-a.d,ivory)
  g.box(6.734,eave/2,-(depth+18.927)*.5,.934,eave,depth-18.927,ivory)
  g.box(a.mid,eave/2,-(depth+limit)*.5,a.end-a.u,eave,depth-limit,ivory)
  g.box(upperLane,deck/2,-(a.d+.071),a.end-a.mid,deck,.343,ivory)
  g.box(upperLane,.186,-a.d+.104,a.end-a.mid,.219,.021,metal)
  for(const y of [0,deck]){
    g.box(6.733,y+2.168,-19.2,.974,4.257,.567,'#eedecd')
    g.box(6.733,y+.176,-18.898,.974,.217,.064,metal)
    g.box(.915,y+.172,-a.d+.014,1.594,.213,.056,metal)
  }
}

export function fourthStairs(parent:T.Group,b:Batch,f:Finish){
  const g=b.get(f.mat),stone=b.get(f.floor),light=b.get(f.lamp),wood=b.get(f.oak)
  const h=deck/2,p=a.run/a.count,dh=h/a.count,w=a.mid-a.u
  stone.box(a.mid,h+floor-.153,-turn-a.landing/2,2*w,.306,a.landing,top,0,1.879)
  // The two flights share one turning landing and a raised divider.
  for(const asc of [true,false]){
    const u=asc?lowerLane:upperLane,v=asc?a.d:turn,y=floor+(asc?0:h),t=asc?1:-1
    truss(g,[u,y-.117,-v],[u,y+h-.117,-v-t*a.run],w,.275,'#afa999')
    for(let i=0;i<a.count;i++){
      const d=v+(i+.5)*t*p,m=y+(i+1)*dh
      stone.box(u,m-.123,-d,w,.246,p+.003,top,0,1.38)
      for(const k of [0,1])g.flat(u,m+.003,-d+t*(p*.5-.038-.028*k),w-.125,.015,line)
      g.box(u,m-.051,-d+.5*p*t,w-.067,.016,.023,'#e9e4d3')
    }
    for(const side of [-1,1]){
      const x=u+side*(w*.5-.077)
      g.rod([x,y+1.023,-v],[x,y+h+1.023,-v-t*a.run],.041,.041,metal,9)
      wood.rod([x,y+1.069,-v],[x,y+h+1.069,-v-t*a.run],.047,.047,rail,11)
      const inside=asc?side>0:side<0
      if(inside){
        for(const height of [.36,.624,.867])
          g.rod([x,y+height,-v],[x,y+h+height,-v-t*a.run],.013,.013,metal,5)
      }
      for(let j=0;j<=a.count;j+=3){
        const d=v+j*t*p,r=y+j*dh
        if(inside)g.pole(x,r,-d,.026,.026,1.021,metal,7)
        else g.rod([x,r+1.013,-d],[x+side*.113,r+.921,-d],.016,.016,metal,6)
      }
    }
  }
  for(const x of [a.u-.016,a.end+.016]){
    g.box(x,eave/2,-(a.d+limit)*.5,.139,eave,limit-a.d+.231,ivory)
    g.box(x,h+floor+.141,-(turn+limit)/2,.164,.291,a.landing,line)
    g.box(x,deck+1.148,-(turn+limit)/2,.164,.073,a.landing,'#cfb18b')
  }
  g.box(a.mid,eave-.253,-(turn+limit)/2,2*w,.445,a.landing,ivory)
  for(const x of [lowerLane,upperLane]){
    light.box(x,eave-.481,-turn-.637,.518,.034,1.127,'#fff6e5')
  }
  const y=floor+deck
  for(let i=0;i<=8;i++)g.pole(a.u+.051+i*(w-.102)/8,y,-a.d+.039,.019,.019,.969,metal,7)
  wood.rod([a.u,y+.991,-a.d+.039],[a.mid,y+.991,-a.d+.039],.049,.049,rail,11)
  for(const t of [.203,.614])g.box(lowerLane,y+t,-a.d+.039,w,.031,.041,metal)
  // Lit level markers remain readable from the queue side and the landing.
  function plaque(x:number,y:number,d:number,name:string,width:number,height:number){
    wood.box(x,y,-d,width+.126,height+.112,.079,'#99623e')
    const p=textPlate(name,width,height,{color:'#fff6dc',font:'"Microsoft YaHei",sans-serif',emissive:.728,width:512})
    p.position.set(x,y,-d+.042);parent.add(p)
  }
  plaque(upperLane,1.873,a.d-.148,'↖ 2F · 食天一隅',1.885,.317)
  plaque(a.mid,4.415,limit-.106,'玉泉 · 第四食堂',2.181,.414)
  plaque(lowerLane,y+.617,a.d-.14,'1F  大众餐 ↘',1.776,.285)
}
