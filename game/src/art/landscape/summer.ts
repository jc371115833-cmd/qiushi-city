import * as T from 'three'
import {Batch,textPlate,shadow,tint,canvasMap,type P3} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {summer,summerPosts} from '../../world/scenery/gardenLayout'
import {PI,cos,sin,lerp,rng} from '../../math'

// Mingchun garden: circular granite steps, black inscribed uprights and an
// umbrella roof, based on the photograph in 赵朴初研究 2019/4, p. 78.
export function summerPavilion(s:Surfaces,root:T.Group,b:Batch){
  const trim=b.get(s.trim),stone=b.get(s.stone),brass=b.get(s.metal),g=b.get(s.plain)
  const {x,z}=summer
  const pad=shadow(8.7,8.7);pad.position.set(x,.047,z);root.add(pad)
  stone.pole(x,.004,z,3.43,3.43,.132,'#867a70',48,2.4)
  stone.pole(x,.135,z,3.149,3.149,.13,'#bfad9c',48,2.2)
  stone.disk(x,.272,z,2.85,'#b69a87',48,2.82)
  const ring=(a:number,r:number,h:number):P3=>[x+r*cos(a),h,z+r*sin(a)]
  const dark='#342f2f',gold='#d7b46b',lip='#d9d5c8',tile='#355c62'
  for(let i=0;i<8;i++){
    const a=PI*(i+.5)/4,d=a+PI/4
    const [u,v]=summerPosts[i]
    stone.pole(u,.25,v,.229,.205,.194,'#65665d',12,1.12)
    brass.pole(u,.44,v,.143,.141,2.995,dark,12)
    for(const y of [.486,3.195])brass.pole(u,y,v,.18,.18,.046,'#57403a',12)
    if(i!==1&&i!==5){
      for(const y of [.51,.812,1.093]){
        const r=y===1.093?.071:.034
        brass.rod(ring(a,2.65,y),ring(d,2.65,y),r,r,dark,10)
      }
      const p=ring(a,2.65,.256),q=ring(d,2.65,.256)
      for(let k=1;k<8;k++)brass.pole(lerp(p[0],q[0],k/8),.253,lerp(p[2],q[2],k/8),.02,.02,.84,'#555457',6)
    }
    g.rod(ring(a,2.66,3.241),ring(d,2.66,3.241),.127,.127,lip,8)
    trim.quad(ring(a,3.71,3.23),ring(d,3.71,3.23),ring(d,3.71,3.44),ring(a,3.71,3.44),lip)
    trim.tri(ring(a,3.71,3.23),ring(d,3.71,3.23),[x,3.28,z],'#ab9d87')
    brass.rod(ring(a,3.75,3.467),ring(d,3.75,3.467),.048,.048,'#434340',7)
    const roof=(t:number,r:number):P3=>{
      const v=.186+3.573*t,y=5.015-1.55*t**.653
      const p=ring(a,v,y),q=ring(d,v,y)
      return [lerp(p[0],q[0],r),y,lerp(p[2],q[2],r)]
    }
    for(let j=0;j<6;j++){
      const l=j/6,h=(j+1)/6
      for(let k=0;k<12;k++){
        const p=k/12,q=(k+1)/12
        trim.quad(roof(l,p),roof(l,q),roof(h,q),roof(h,p),tint(tile,k%3?.94:1.07))
        if(k%3===0)brass.rod(roof(l,p),roof(h,p),k?.018:.036,k?.021:.039,'#456974',5,false)
      }
    }
  }
  g.pole(x,4.96,z,.249,.173,.116,'#232e31',12)
  brass.ellipsoid(x,5.16,z,.148,.17,.148,'#404b4f',10,8)
  brass.pole(x,5.25,z,.087,.021,.236,'#2d4448',10)
  // The historic couplet is typeset vertically, with the first line to the
  // viewer's right when approaching from the gym forecourt.
  for(const [i,j] of [5,6].entries()){
    const [u,v]=summerPosts[j]
    brass.box(u,1.84,v-.151,.24,2.592,.075,'#302b29')
    const line=i?'是乃立身之道長為針砭之箴':'願聽逆耳之言不作違心之論'
    const map=canvasMap(128,1280,c=>{
      c.fillStyle=gold;c.font='86px Brush,serif';c.textAlign='center';c.textBaseline='middle'
      for(const [i,ch] of Array.from(line).entries())c.fillText(ch,64,85+i*100)
    })
    const board=new T.Mesh(new T.PlaneGeometry(.249,2.571),new T.MeshLambertMaterial({map,alphaTest:.23,emissive:0x74552b,emissiveMap:map}))
    board.rotation.y=PI;board.position.set(u,1.834,v-.193);root.add(board)
  }
  g.box(x,2.927,z-2.498,1.417,.517,.098,'#302b27')
  const name=textPlate('夏 公 亭',1.368,.482,{color:gold,font:'Brush',border:'#b48d50',bg:'#2a2a27'})
  name.rotation.y=PI;name.position.set(x,2.927,z-2.555);root.add(name)
  const r=rng(728),leaf=b.get(s.bushes)
  for(let j=0;j<34;j++){
    const theta=PI*j/34-1.28,a=j%2?theta:theta+PI
    if(Math.abs(cos(a))<.44)continue
    const q=ring(a,3.72+.36*r(),.23)
    leaf.ellipsoid(...q,.39,.28+r()*.42,.53,tint('#5f8846',.68+.55*r()),7,5)
  }
}
