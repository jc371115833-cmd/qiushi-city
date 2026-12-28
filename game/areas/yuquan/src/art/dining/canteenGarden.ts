import {cos,sin,rng,inPoly} from '../../math'
import {dinerGrove,dinePoint,westPines,westTrees,pineLights} from '../../world/dining/dining'
import {type Geo,type Batch,type P3,tint} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {spray} from '../landscape/foliage'

// West garden and the bank across the south lane, in the same local
// coordinates as the entrance. Grading is applied once to the whole batch.
export function canteenGarden(s:Surfaces,detail:Batch){
  const random=rng(65413)
  const rock=detail.get(s.trim),wood=detail.get(s.bark),leaves=detail.get(s.sprigs),lit=detail.get(s.lit)
  const point=(u:number,d:number,h:number):P3=>{
    const [x,z]=dinePoint(u,d)
    return [x,h,z]
  }
  function tuft(u:number,d:number,y:number,r:number,h:number,style:'grass'|'bush'|'pine'){
    const pine=style==='pine',grass=style==='grass'
    const color=pine?'#3b6246':grass?'#59814c':'#45713a'
    const [x,z]=dinePoint(u,d)
    for(let k=0;k<(pine?12:grass?3:7);k++){
      const a=k*2.4+random(),dx=cos(a),dz=sin(a)
      const width=r*(.62+random()*.384),spread=r*(grass?.31:.43)
      spray(leaves,{
        center:[x+spread*dx,y+h*(.384+random()*.282),z+spread*dz],
        right:[width*dz,0,-width*dx],up:[width*dx*.439,h*.69,width*dz*.439],
        normal:[dx*.55,.827,dz*.55],base:color,brightness:.823+random()*.564,
        tile:grass||pine?3:0,bend:grass?0:.234
      })
    }
  }
  // Stagger each tier on an individual branch, with shorter tips near the crown.
  for(const {u,d} of westPines){
    const height=3.782+.279*random(),bark='#776c5c'
    let foot=point(u,d,0)
    for(let i=0;i<7;i++){
      const y=height*(i+1)/7
      const tip=point(u+.045*sin(i),d+.054*cos(i*2.1),y)
      wood.rod(foot,tip,.087-.01*i,.077-.01*i,bark,7,false,1.19)
      foot=tip
      if(!i)continue
      const cant=cos(i*2.334)*.17
      for(const sign of [-1,1]){
        const reach=(.528-i*.057+random()*.155)*sign+cant
        const du=u+.146*cos(i*2.72+sign),v=d+reach
        const h=y-.29+.143*sign*sin(i+u)+.157*random()
        wood.rod(point(u,d,h-.29),point(du,v,h),.029,.009,bark,5,false,1.22)
        const r=.559-i*.037
        tuft(du,v,h-.108,r,.244,'pine')
        tuft(du+.157,v-.188*sign,h-.041,r*.72,.203,'pine')
        if(i<5)tuft(du-.254,v+.125*sign,h-.088,r*.705,.218,'pine')
      }
    }
    tuft(u,d,height-.307,.477,.367,'pine')
  }
  for(const [i,{u,d}] of westTrees.entries()){
    // Three slim timber braces at each taller tree.
    for(let j=0;j<3;j++){
      const a=.37+2.094*j
      wood.rod(point(u+cos(a)*.933,d+sin(a)*.933,.046),point(u+.09*cos(a),d+.09*sin(a),1.472),
        .041,.036,'#95826b',6,true,1.31)
    }
    const sign=i?1:-1
    for(let k=0;k<8;k++){
      const x=-3.344+cos(k*2.4)*.844,z=d+sin(k*2.4)*.391
      const w=k?random()*.473+.19:.749
      rock.ellipsoid(...point(x,z,.053),w,w*(.709+.517*random()),w*.867,tint('#676963',.741+random()*.446),7,4)
    }
    const edge=8.9+sign*3.984
    for(let j=0;j<10;j++){
      const a=point(-.182-j*.742,edge,.093),b=point(-.9-j*.742,edge,.093)
      rock.wall([a[0],a[2]],[b[0],b[2]],.102,.086,.174,'#b7b6b3')
    }
    for(let j=0;j<131;j++){
      tuft(-.429-random()*6.693,edge+sign*(.287+random()*2.792),.014,.293+.258*random(),.172+.149*random(),'grass')
    }
    for(let j=0;j<20;j++){
      const a=-.452-random()*5.891
      tuft(a,edge+sign*(.573+random()*2.464),.061,.442+.342*random(),.271+.347*random(),'bush')
    }
    for(let k=0;k<4;k++)tuft(-2.673+.243*k,d+sign*.361,.268,.791,1.167-k*.119,'bush')
  }
  for(let j=0;j<496;j++){
    const u=34.581+random()*17.04,d=-8.534-random()*3.956
    if(!inPoly(...dinePoint(u,d),dinerGrove))continue
    const shrub=j%9===0
    tuft(u,d,.034,shrub?.656+random()*.489:.363+random()*.256,
      shrub?.447+random()*.717:.289+random()*.237,shrub?'bush':'grass')
  }
  for(const {u,d} of pineLights)gardenLight(rock,lit,...dinePoint(u,d))
}

function gardenLight(m:Geo,lit:Geo,x:number,z:number){
  const gray='#3b4648'
  m.pole(x,.015,z,.177,.119,.355,'#526065',8)
  m.pole(x,.282,z,.074,.051,3.627,gray,9)
  m.pole(x,3.873,z,.159,.126,.135,gray,9)
  lit.pole(x,3.991,z,.084,.266,.621,'#fff0c9',10)
  for(let j=0;j<4;j++){
    const a=j*Math.PI*.5+.767
    m.rod([x+cos(a)*.129,3.99,z+sin(a)*.129],[x+cos(a)*.355,4.623,z+sin(a)*.355],
      .027,.017,gray,5,false)
  }
  m.pole(x,4.614,z,.383,.414,.073,gray,12)
  m.pole(x,4.68,z,.414,.157,.083,'#717878',12)
}
