import {type Building,buildings} from '../../world/campus'
import {classicHeights,D3,D4,D5,D6,D12} from '../../world/buildings/studentCourts'
import {type Point} from '../../math'
import {Front,fronts} from '../core/front'
import {type ShopKit,type Zone,aircon,ledStrip} from '../retail/shopfront'
import {Geo} from '../core/mesh'
import {hipped,clayTiles} from '../core/slate'

const milk='#fff5dc',peach='#ffdfab',wood='#603531'
const ridges:Record<number,Point[]>={
  [D3]:[[400.981,-299.85],[407.305,-299.908],[407.305,-299.908],[400.981,-299.85],
    [399.814,-352.774],[407.318,-352.871],[407.318,-352.871],[399.814,-352.774]],
  [D4]:[[507.692,-352.44],[507.539,-355.695],[501.454,-355.581],[501.454,-355.581],
    [507.539,-355.695],[508.715,-330.754],[509.884,-303.535],[502.192,-303.296],
    [502.192,-303.296],[509.884,-303.535]],
  [D12]:[[555.476,-355.421],[555.476,-355.421],[556.638,-304.318],[556.638,-304.318]]
}
const plaques:Record<number,string>={[D3]:'三 舍',[D4]:'四 舍',[D5]:'五 舍',[D6]:'六 舍',[D12]:'十二舍'}
function door(f:Front,k:Zone,x:number,title:string,w:number){
  const {g,finish,metal,signs}=k
  f.box(g,x,1.584,.051,w+.194,2.962,.196,'#594e45')
  f.face(finish,x,1.48,.164,w,2.761,'#303338')
  for(const side of [-1,1]){
    const u=x+side*w*.254
    f.face(finish,u,1.38,.176,w*.465,2.367,'#495151')
    f.face(finish,u,1.893,.19,w*.362,.962,'#475960')
    for(const y of [.23,1.332,2.479])f.box(metal,u,y,.211,w*.47,.067,.047,'#798184')
    f.box(metal,x+side*.092,1.113,.223,.039,.418,.059,'#cccbc0')
    f.line(metal,[u,3.674,.091],[u,3.123,1.423],.023,'#4d5252')
  }
  for(let i=0;i<4;i++)f.face(finish,x+w*(i-1.5)/4,2.746,.176,w*.23,.271,'#384448')
  f.box(g,x,.128,.389,w+.462,.201,.864,'#9b9584')
  f.box(finish,x,.074,.912,w+.658,.108,.362,'#c0b69e')
  f.box(g,x,3.032,.697,w+1.183,.155,1.682,'#514d42')
  f.box(finish,x,3.142,.717,w+1.264,.072,1.706,'#b7b19f')
  ledStrip(f,k,x,2.922,.639,1.128,.137)
  f.panel(signs,x,2.671,.22,1.242,.35,title,{bg:'#284961',color:'#faf7e7',width:252,border:'#c7c7b9'})
}
function casement(f:Front,k:Zone,x:number,y:number,w:number,h:number,old:boolean,ground:boolean){
  const {g,finish,little,pane}=k
  const frame=old?wood:'#dcd5c2',casing=old?'#774840':'#b5babe'
  const j=Math.floor(k.random()*8)
  f.face(g,x,y,.076,w+.178,h+.158,'#413936')
  f.face(g,x,y,.081,w+.059,h+.064,frame)
  pane.quad(f.at(x-w/2,y-h/2,.098),f.at(x+w/2,y-h/2,.098),f.at(x+w/2,y+h/2,.098),
    f.at(x-w/2,y+h/2,.098),'#ebeff4',[j/8+.004,.504,(j+1)/8-.004,.997])
  const n=old?4:3
  for(let i=0;i<=n;i++){
    const u=x+(i/n-.5)*w,centre=i===n/2
    if(centre)f.box(g,u,y,.124,.248,h+.165,.201,milk)
    else f.face(finish,u,y,.116,.042,h,casing)
  }
  f.box(finish,x,y-h/2-.048,.161,w+.25,.099,.314,'#ccbca1')
  f.face(finish,x,y+h*.192,.135,w,.054,casing)
  f.box(finish,x,y+h*.505,.08,w+.125,.079,.196,'#5c493c')
  if(ground){
    for(let i=0;i<14;i++)f.face(little,x+(.5-(i+.5)/14)*w,y,.246,.013,h,'#8a7e6d')
    for(const s of [-1,1])f.face(little,x,y+s*h*.295,.254,w,.033,'#888277')
  }
}
function hall(kit:Zone,b:Building,faces:Front[],tiles:Geo){
  const id=b.id,old=id===D3||id===D4,hip=!!ridges[id],d12=id===D12
  const {g,stucco,wall,finish,metal,signs}=kit
  const high=hip?10.639:10.901,color=old?peach:d12?'#f2e6cb':'#eae4cf'
  const major=id===D3?6:id===D4?1:0
  for(const [index,f] of faces.entries()){
    const m=f.len/2,front=major===index
    const end=old&&f.len>21&&f.len<26
    const entry=id===D3?index===3||index===0:id===D4?front||index===5:front
    const n=end?5:Math.max(1,Math.round(f.len/(d12?3.684:old?4.486:3.964)))
    const gap=Math.min(end?4.122:4.311,(f.len-(end?2.436:1.311))/n),l=m-gap*(n-1)/2
    const doorway=id===D4&&front?1:id===D3&&index===3?4:Math.floor(n*.5)
    f.face(stucco,m,high/2,0,f.len,high,color,4.17)
    f.box(g,m,.308,.047,f.len+.033,.594,.125,'#8e8a79')
    f.box(g,m,high-.1,.038,f.len+.088,.192,.319,milk)
    if(!hip){
      f.box(wall,m,high-.29,.156,f.len+.183,.579,.331,'#eee5d6',2.413)
      f.box(g,m,high+.032,.12,f.len+.25,.111,.481,'#cac6b5')
      f.box(finish,m,high-.562,.259,f.len+.13,.071,.185,'#968d82')
      for(const level of [3.7,7.062])f.face(wall,m,level,.025,f.len,.158,'#b2654d')
    }
    if(f.len<5.51)continue
    for(let i=0;i<n;i++){
      const x=l+i*gap,w=Math.max(1.623,Math.min(gap*.697,end?(i===2&&id===D3?2.139:2.585):old?2.359:2.399)),h=old?1.848:1.906
      if(hip){
        f.face(wall,x,5.35,.032,w+.197,9.432,d12?'#e6b06a':'#faf3de',2.124)
        f.face(g,x,5.354,.048,.177,9.457,milk)
        for(const side of [-1,1])f.face(g,x+side*(w/2+.1),5.366,.042,.07,9.501,'#f6e9cf')
      }
      for(let a=0;a<3;a++){
        const y=2.121+a*(old?3.493:3.392)
        if(!a&&entry&&i===doorway){
          door(f,kit,x,plaques[id],2.079)
          continue
        }
        casement(f,kit,x,y,w,h,hip,!a)
        if(i===0||(!a&&kit.random()<.7))continue
        if(end?(i%2===1||i===4&&a>1):kit.random()<.285){
          const u=x-gap*.5
          aircon(f,kit,u,y+.297,.367,.833)
          if(end&&i===3)aircon(f,kit,u+.389,y-.38,.347,.799)
          f.line(metal,[u-.314,y-.021,.141],[u-.803,y-.831,.156],.024,'#777569',4)
        }
      }
    }
    for(let pos=1;pos<f.len;pos+=19.181){
      f.box(finish,pos,5.445,.138,.105,10.275,.118,'#c9b393')
      for(let j=0;j<6;j++)f.box(metal,pos,.634+j*1.814,.135,.148,.046,.142,'#998e82')
      if(hip)f.line(finish,[pos,10.198,.128],[pos,high-.082,.949],.064,'#b2a285')
    }
    if(front||old&&(index===0||index===8)){
      const u=entry?l+gap*doorway+1.534:l+gap*.493
      f.panel(signs,u,3.604,.218,.544,.452,b.name.replace('舍',''),{bg:'#214c92',color:'#f3f3ef',border:'#c3cfcd',width:144})
    }
  }
  g.floor(b.p,high-.203,'#948f82')
  if(hip)hipped(kit,tiles,faces,ridges[id],high,b.h,.897,'#d5d3cc')
  else{
    const f=faces[0]
    for(let i=1;i<4;i++){
      const x=f.len*.25*i
      f.box(g,x,high-.077,-6.663,3.636,.224,2.41,'#696966')
      f.box(wall,x,high+.181,-6.663,1.876,.381,1.63,'#a7a59a',2.11)
      f.box(finish,x,high+.405,-6.663,1.951,.082,1.79,'#ece4cf')
    }
  }
}
export function classicCourts(kit:ShopKit){
  const tiles=new Geo()
  for(const b of buildings)if(classicHeights[b.id]){
    const sides=fronts(b.p)
    const at=sides.reduce((a,b)=>a.len>b.len?a:b)
    kit.zone(at,k=>hall(k,b,sides,tiles),109)
  }
  kit.root.add(tiles.mesh(clayTiles()))
}
