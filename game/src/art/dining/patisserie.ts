import {cos,sin,rng} from '../../math'
import {dinePoint} from '../../world/dining/dining'
import type {Front} from '../core/front'
import type {Geo,P3} from '../core/mesh'

// Three different shelves instead of repeating one loaf at three heights.
export function pastryCase(f:Front,g:Geo,lit:Geo,glass:Geo){
  const random=rng(7342),dark='#42352d',brass='#bf9b64',cream='#fff3dc'
  f.box(g,8.2,2.017,-12.591,3.631,.069,.886,dark)
  f.box(g,8.2,2.004,-12.133,3.625,.023,.025,brass)
  f.face(glass,8.2,1.604,-12.141,3.55,.781,'#d3e8ed')
  for(const s of [-1,1]){
    const edge=8.2+s*1.792
    f.box(glass,edge,1.617,-12.567,.018,.804,.815,'#b6c7c7')
    for(const z of [12.142,12.998])f.box(g,edge,1.606,-z,.046,.836,.047,'#454849')
  }
  function roll(u:number,d:number,y:number){
    const v=(s:number):P3=>f.at(u+s*.053,y+.046+.034*cos(s*.519),-d+s*s*.009)
    const thick=(s:number)=>.013+.056*cos(s*.468)
    for(let k=-3;k<3;k++){
      g.rod(v(k),v(k+1),thick(k),thick(k+1),'#c47b3c',7,false)
      g.rod(v(k+.11),v(k+.87),thick(k+.11)+.012,thick(k+.87)+.008,k%2?'#edb359':'#dfa248',7,false)
    }
  }
  for(let j=0;j<3;j++){
    const h=1.211+.268*j
    f.box(g,8.2,h,-12.584,3.581,.039,.811,dark)
    f.box(lit,8.2,h+.224,-12.302,3.531,.014,.044,'#fff5d3')
    for(let k=0;k<3;k++){
      const u=7.049+k*1.155
      f.box(g,u,h+.035,-12.55,1.106,.027,.679,'#9d794f')
      f.box(g,u,h+.054,-12.55,1.059,.012,.64,'#f2d8ac')
      f.box(g,u,h+.056,-12.178,.271,.102,.012,'#514437')
      for(let i=0;i<2;i++)f.box(g,u-.021*i,h+.039+i*.037,-12.167,.19-.052*i,.014,.009,cream)
      for(let i=0;i<6;i++){
        if(k===1&&i===1||k===2&&i===5&&j!==1)continue
        const a=u+(i%3-1)*.341,d=12.401+Math.floor(i/3)*.298+.031*random()
        const [x,z]=dinePoint(a,d),base=h+.061
        if(j===0){
          f.box(g,a,base+.059,-d,.242,.118,.214,k===1?'#cca269':'#79422c')
          f.box(g,a,base+.063,-d,.244,.026,.217,cream)
          f.box(g,a,base+.128,-d,.246,.024,.219,k===2?'#45241b':'#fcdfb1')
          g.ellipsoid(x,base+.154,z,.037,.034,.038,k===1?'#864530':'#bf3425',6,3)
        }else if(j===1){
          g.pole(x,base,z,.101,.144,.081,'#c88945',9)
          g.pole(x,base+.079,z,.13,.115,.018,'#ffdf8c',9)
          for(let t=0;t<4;t++)g.ellipsoid(x+.063*cos(t*1.57),base+.108,z+.061*sin(t*1.57),.043,.036,.043,
            ['#ffb735','#bf3328','#739137','#643d4b'][(k+t)%4],5,3)
        }else roll(a,d,base)
      }
    }
  }
}
