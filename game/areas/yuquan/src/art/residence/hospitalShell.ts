import {Front,fronts} from '../core/front'
import {medical,wing,wards,outpatientBlock,inpatientBlock,serviceBlock,clinicRoofGear,wardLobby} from '../../world/buildings/clinic'
import {aircon,windowPane,type Zone} from '../retail/shopfront'

// The side of the porch attached to the public hall and the stair tower
// above the inpatient door have their own elevations.
const edge=(side:Front,i:number,j:number)=>
  side.start===medical.p[i]&&side.end===medical.p[j]||side.start===medical.p[j]&&side.end===medical.p[i]

export function hospitalShell(f:Front,k:Zone){
  const {g,wall,stucco,finish}=k
  for(const building of wards){
    const {h,p,levels}=building,ward=building===inpatientBlock,low=building===serviceBlock
    const cream=ward?'#c5b8ac':low?'#eee7dc':'#ded5c9'
    g.floor(p,h,ward?'#a7a09a':low?'#85898b':'#908d87')
    for(const s of fronts(p)){
      const l=s.len,m=l/2
      const a=medical.toLocal(...s.start),b=medical.toLocal(...s.end)
      if(edge(s,2,8))continue
      if(Math.abs(a.u-wing)<.05&&Math.abs(b.u-wing)<.05){
        if(!low)s.face(wall,m,(h+serviceBlock.h)/2,0,l,h-serviceBlock.h,cream,3.48)
        continue
      }
      const foyer=Math.abs(a.d)+Math.abs(b.d)<.059
      const base=foyer&&!low?4.36:edge(s,6,7)?wardLobby.ceiling:0
      s.face(ward||low?stucco:wall,m,(h+base)/2,0,l,h-base,cream,3.48)
      s.box(g,m,h-.032,.027,l+.064,.159,.286,'#a19b91')
      if((!foyer||low)&&!edge(s,6,7))s.box(g,m,.177,.06,l,.35,.134,'#89857e')
      if(foyer||edge(s,6,7)||l<2.39)continue
      const count=Math.max(1,Math.round(l/(ward?3.7:3.63))),bay=l/count
      // Pale banding continues around the ends but stops at each party wall.
      for(let floor=0;floor<levels;floor++){
        const y=floor===0?2.067:6.451+(floor-1)*3.741
        if(floor)s.box(g,m,y-2.109,.045,l,.151,.145,ward?'#f5efe1':'#c7bfb3')
        for(let i=0;i<count;i++){
          const u=(i+.5)*bay,wide=!low&&l>11&&i%6===2
          const w=bay*(low?.56:wide?.928:.657),height=wide?1.516:1.836
          const t=wide?y+.151:y
          const rail=ward?'#b7aca0':'#e9e5d9'
          windowPane(s,k,u,t,.071,w,height,!low&&(i*3+floor)%4===1)
          s.face(finish,u,t+.384,.103,w,.049,rail)
          const n=wide?4:w>2.36?3:2
          for(let j=1;j<n;j++)s.face(finish,u+w*(j/n-.5),t,.109,.065,height,rail)
          if(wide)s.box(finish,u,t+height*.5+.087,.149,w+.29,.149,.39,'#b0a99e')
          else if(!low&&i%3===1)aircon(s,k,u+w*.49,y-1.331,.245,.901)
        }
      }
      if(l>12.4){
        for(const u of [m*.113,l-.165]){
          s.line(finish,[u,.281,.169],[u,h-.214,.169],.061,'#b4aea3')
          for(let y=.371;y<h;y+=3.735)s.box(finish,u,y,.096,.143,.082,.194,'#99958e')
        }
      }
    }
  }
  roofs(f,k)
}

function roofs(f:Front,k:Zone){
  const {g,finish,little}=k
  const h=outpatientBlock.h
  for(const [l,stop,d,e,y] of [[-12.26,-.61,-57.5,-8.72,h],[.04,38.02,-57.44,-47.59,h],
    [32.14,45.08,-46.98,-.53,h],[.23,10.22,-20.12,-.159,h],[10.69,25.08,-26.61,-.31,serviceBlock.h]]){
    for(let j=d;j<e;j+=3.17)f.box(finish,(l+stop)/2,y+.012,j,stop-l,.021,.052,'#797975')
    for(let j=l;j<stop;j+=3.17)f.box(finish,j,y+.012,(d+e)/2,.048,.022,e-d,'#777875')
    for(let j=0;j<2;j++)f.line(finish,[l+.42+j*.294,y+.261,d+.32],[l+.42+j*.294,y+.261,e-.32],.073,'#a7a6a2')
    for(let j=d+.39;j<e-.21;j+=3.21)f.box(finish,l+.51,y+.156,j,1.06,.214,.135,'#706d67')
  }
  for(const [u,d] of clinicRoofGear){
    f.box(g,u,h+.61,d,4.13,1.27,3.82,'#aaa498')
    f.box(g,u,h+1.35,d,4.34,.262,4.08,'#c1bab2')
    for(const i of [-1,1]){
      f.box(finish,u+i,h+1.75,d,1.64,.778,1.91,'#dad4ca')
      const [x,z]=medical.pt(u+i,d)
      finish.pole(x,h+2.113,z,.688,.688,.067,'#464b49',12)
      for(let m=-4;m<=4;m++)f.box(little,u+i+.157*m,h+2.195,d,.027,.016,1.46,'#bfbeb6')
    }
  }
  f.box(g,2.61,h+.476,-4.436,4.8,1.061,3.679,'#b9b3ac')
  f.box(g,2.61,h+1.018,-4.436,5.10,.18,3.859,'#989489')
}
