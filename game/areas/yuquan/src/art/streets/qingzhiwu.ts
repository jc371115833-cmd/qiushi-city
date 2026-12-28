import {innFronts} from '../../world/streets/south'
import {rng,sample} from '../../math'
import {Front} from '../core/front'
import {type Zone,ShopKit,plantTub,ledStrip,windowPane,aircon} from '../retail/shopfront'

const light='#e9e7dc',zinc='#9e9f9c',dark='#394048',sill='#cecbbf'
type Block=typeof innFronts[number]
// The north-facing alleys behind Qingzhiwu have narrow joined houses. One
// roof line runs over the party walls. Gables only occur at the ends.
export function laneHouses(shops:ShopKit){
  for(const b of innFronts){
    const f=new Front(b.a,b.b)
    shops.zone(f,k=>home(k,b,f),84)
  }
}
function home(k:Zone,b:Block,f:Front){
  const rand=rng(-b.id*3)
  const {g,wall,finish,little,metal,inside}=k
  const h=b.eave,l=b.depth,w=f.len,m=w/2
  const group=Math.floor((-b.id-6300)/10),index=(-b.id-6300)%10
  const rows=innFronts.filter(q=>Math.floor((-q.id-6300)/10)===group)
  const palette=sample(rand,['#e6e1d6','#e9ebe7','#dbdace','#cbc7ba','#e9e5d8'])
  const shade=sample(rand,['#48474a','#504d49','#565553','#5c5a5a','#494f55'])
  const wood=sample(rand,['#6b4533','#60443c','#4c3731','#815737'])
  const traditional=(index+group)%3!==0
  f.box(wall,m,h/2,-l/2,w-.021,h,l,palette,2.531)
  f.box(g,m,.294,-l/2,w-.012,.588,l+.107,'#938b7d')
  for(const j of [0,1]){
    const face=j?new Front(b.pt(w,-l),b.pt(0,-l)):f
    const length=face.len
    face.box(g,m,h-.066,.101,w+.037,.235,.223,sill)
    face.box(g,m,h-.277,.106,w-.012,.112,.366,shade)
    const count=Math.max(2,Math.round(length/3.375)),pitch=(w-.89)/count
    const door=Math.floor((count-1)*.5)
    for(let row=0;row<b.stories;row++){
      const y=.315+row*3.072,lodge=traditional&&row===1&&!j
      face.box(g,m,y+.113,.054,w,.176,.162,row?'#d3cfc7':'#a29e96')
      if(lodge){
        face.box(g,m,y+.122,.49,w-.58,.286,1.163,sill)
        for(const dy of [.42,1.156])face.box(finish,m,y+dy,1.065,w-.74,.099,.099,wood)
        const n=Math.floor(w/.202)
        for(let i=1;i<n;i++)face.box(little,.366+(w-.741)*i/n,y+.813,1.069,.062,.784,.055,wood)
        for(const sign of [-1,1]){
          face.box(g,m+sign*(m-.406),y+1.443,.984,.172,2.766,.166,wood)
          face.box(finish,m+sign*(m-.406),y+.812,.573,.077,.758,.959,wood)
        }
        face.box(g,m,y+2.916,.47,w-.192,.171,1.421,shade)
        for(let i=0;i<=count*4;i++)face.box(finish,.375+i*(w-.754)/(count*4),y+2.772,.486,.085,.154,1.355,wood)
        face.line(metal,[.441,y+2.458,.933],[w-.441,y+2.458,.933],.023,zinc)
        if(rand()<.81)for(let i=0;i<4;i++){
          face.box(finish,w-.998-i*.577,y+2.017,.944,.443,.823,.063,sample(rand,['#d8dbcf','#a4b9be','#914649','#8a867f']))
        }
      }
      for(let i=0;i<count;i++){
        const u=.445+pitch*(i+.5),ww=pitch*(j?.663:lodge?.77:.719),dy=y+1.663
        if(row===0&&i===door&&!j){
          face.box(g,u,1.561,.098,ww+.261,2.653,.195,wood)
          face.box(inside,u,1.566,.198,ww-.035,2.458,.036,'#51493f')
          for(const side of [-1,1]){
            windowPane(face,k,u+side*ww*.239,1.818,.258,ww*.413,1.823,traditional)
            face.box(finish,u+side*.058,1.493,.295,.062,2.426,.077,wood)
            face.box(metal,u+side*.139,1.396,.361,.036,.374,.044,zinc)
            face.box(g,u+side*(ww*.5+.275),1.611,.276,.179,2.931,.444,wood)
          }
          face.box(g,u,.213,.344,ww+.833,.342,.749,'#999181')
          face.box(g,u,.126,.779,ww+.959,.177,.359,sill)
          face.box(g,u,2.965,.459,ww+1.105,.141,1.196,shade)
          for(let i=0;i<18;i++){
            const v=u+(i-8.5)*(ww+1.048)/18
            face.line(little,[v,3.166,.066],[v,2.996,1.176],.079,dark,7)
          }
          ledStrip(face,k,u,2.823,.589,ww*.685,.108)
          if(traditional){
            const [x,,z]=face.at(u+ww*.43,0,.777)
            little.pole(x,2.173,z,.009,.009,.62,dark,6)
            little.ellipsoid(x,2.482,z,.163,.219,.163,'#ac382d',12,7)
            for(const v of [2.286,2.623])little.pole(x,v,z,.131,.124,.06,'#ae873d',8)
          }
          continue
        }
        const sh=traditional&&!j&&row>0
        const height=sh?1.852:1.658
        face.box(g,u,dy,.058,ww+.118,height+.164,.136,sh?wood:'#87867e')
        windowPane(face,k,u,dy,.136,ww-.055,height,rand()>.438)
        face.box(finish,u,dy,.179,.061,height,.064,sh?wood:light)
        face.box(finish,u,dy+.426,.181,ww,.05,.058,sh?wood:light)
        if(row===0&&!j)for(let t=-4;t<=4;t++)face.box(little,u+ww*.097*t,dy,.311,.019,height,.026,zinc)
        if(row&&i===count-1&&!lodge&&rand()<.814)aircon(face,k,u+ww*.12,y+.692,.258,.852)
        if(sh&&!lodge){
          face.box(finish,u,dy-.726,.387,ww+.183,.232,.426,wood)
          for(let n=-3;n<=3;n++){
            const [x,y,z]=face.at(u+n*ww/7,dy-.578+rand()*.128,.482)
            little.ellipsoid(x,y,z,.242,.187,.247,n%2?'#63794c':'#466048',6,4)
          }
        }
      }
    }
    for(const side of [-1,1]){
      const u=m+side*(m-.182)
      face.box(g,u,h*.5,.082,.112,h-.061,.139,'#b4b3a8')
      for(let j=0;j<b.stories;j++)face.box(finish,u,1.662+j*3.074,.086,.137,.071,.166,'#72695e')
    }
    if(j===0){
      plantTub(f,k,.914,.714,.064,.793)
      plantTub(f,k,w-1.205,.716,.081,.637)
      face.wire(metal,.11,w-.11,4.156,.525,.192,.016,dark)
    }
  }
  const west=index===0?-.183:.008,east=index===rows.length-1?w+.183:w-.008
  const roof=(u:number,t:number,side:number)=>f.at(u,h+.067+2.414*t,-l*.5+side*(1-t)*(l*.5+.527))
  for(const side of [-1,1]){
    const a=side>0?west:east,c=side>0?east:west
    g.quad(roof(a,0,side),roof(c,0,side),roof(c,1,side),roof(a,1,side),shade)
    f.box(g,m,h,-l/2+side*(l/2+.512),w+.061,.166,.19,'#393b3e')
    for(let i=0;i<Math.round(w/.193);i++){
      const u=i*.193+.089,shade2=i%4===2?'#646465':'#505053'
      finish.rod(roof(u,0,side),roof(u,.997,side),.067,.071,shade2,5,false)
    }
    for(let row=0;row<19;row++){
      const t=(row+.56)/19
      finish.rod(roof(a,t,side),roof(c,t,side),.036,.038,dark,4,false)
    }
  }
  f.box(g,m,h+2.458,-l*.5,w+.026,.203,.224,'#444241')
  for(const sign of [-1,1]){
    if(sign<0?index>0:index!==rows.length-1)continue
    const u=sign===1?w:0
    g.tri(f.at(u,h,-l/2-sign*l*.5),f.at(u,h+2.442,-l/2),f.at(u,h,-l/2+sign*l*.5),palette)
    const end=new Front(b.pt(u,-l/2+sign*l*.5),b.pt(u,-l/2-sign*l*.5))
    for(let i=0;i<b.stories;i++){
      const y=1.884+i*3.071
      for(const a of [.244,.753])windowPane(end,k,l*a,y,.053,1.29,1.676,false)
      aircon(end,k,l*.451,y+.19,.302)
    }
    for(const d of [-1,1])end.line(finish,[l/2, h+2.387,.044],[l/2+d*(l/2+.51),h+.03,.044],.095,shade)
  }
}
