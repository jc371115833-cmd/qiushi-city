import * as T from 'three'
import {type Surfaces} from '../core/surfaces'
import {canvasMap,tileTexture,Geo,tint,type P3,flatMat} from '../core/mesh'
import {groundY,interval,treadCount,alongWalk} from '../../world/relief'
import {TAU,cos,sin,sample,rng} from '../../math'

// Leaf mould, small gravel, decomposing twigs. Blend two scales with the
// existing lawn to keep the low campus gardens and forest visually joined.
export function woodland(s:Surfaces){
  const mat=s.lawn.clone()
  mat.color=s.lawn.color
  const r=rng(6420),base=tileTexture(canvasMap(768,768,(c)=>{
    c.fillStyle='#806f59';c.fillRect(0,0,768,768)
    for(let i=0;i<1200;i++){
      const x=768*r(),y=768*r(),w=4+r()*63
      c.fillStyle=sample(r,['#47382b33','#30441947','#8679583d','#dbbc7d1d'])
      c.beginPath();c.ellipse(x,y,w,w*.47,r()*TAU,0,TAU);c.fill()
    }
    const data=c.getImageData(0,0,c.canvas.width,c.canvas.height),d=data.data
    for(let j=0;j<d.length;j+=4){
      const light=r()*.62+.677
      d[j]*=light;d[j+1]*=light;d[j+2]*=light
    }
    c.putImageData(data,0,0)
    for(let i=0;i<10200;i++){
      const w=2+r()*6.2,h=w*(.12+r()*.42)
      c.save();c.translate(r()*768,r()*768);c.rotate(TAU*r())
      if(i%17===3){
        c.strokeStyle=i%2?'#483329':'#75593c';c.lineWidth=.5+r()*2
        c.beginPath();c.moveTo(-w*3,-4);c.lineTo(0,0);c.lineTo(w*2.59,1);c.stroke()
      }
      c.fillStyle='#332b20b0';c.beginPath();c.ellipse(1,1,w,h,0,0,TAU);c.fill()
      c.beginPath();c.moveTo(-w,0);c.quadraticCurveTo(-w*.2,-h*1.74,w,0)
      c.quadraticCurveTo(0,h*2.2,-w,0)
      c.fillStyle=sample(r,['#927350','#a99367','#6f6047','#ac7640','#6d732f','#8c804b','#574b33','#c2ad88']);c.fill()
      c.strokeStyle='#3c342675';c.lineWidth=.85;c.beginPath();c.moveTo(-w,0);c.lineTo(w,0);c.stroke()
      c.restore()
    }
  }))
  mat.onBeforeCompile=shader=>{
    shader.uniforms.duff={value:base}
    shader.fragmentShader='uniform sampler2D duff;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float heightMask=smoothstep(189.,210.,vMapUv.y);
      float pockets=sin(vMapUv.x*1.46+vMapUv.y)+.72*cos(vMapUv.x*2.1-vMapUv.y*2.41);
      vec3 debris=texture2D(duff,vMapUv*.806).rgb;
      vec3 humus=texture2D(duff,vec2(vMapUv.x+vMapUv.y,vMapUv.y-vMapUv.x)*.299).rgb;
      vec3 floorColor=debris*(.67+1.84*humus)*vec3(.87,.95,.75);
      diffuseColor.rgb=mix(diffuseColor.rgb,floorColor,heightMask*clamp(.58+.33*pockets,.07,.96));
    `)
  }
  return mat
}
function fronds(){
  const r=rng(587),t=canvasMap(768,512,c=>{
    for(let j=0;j<2;j++){
      const x=192+j*384
      for(let i=0;i<12;i++){
        c.save();c.translate(x,497);c.scale(i%2?1:-1,1)
        const extent=186-i*13+r()*12,top=127+i*28+r()*33
        const base='#'+(i%4===0?'879556':i%3===1?'79923b':i%3===2?'596b30':'68813b')
        const point=(t:number)=>[extent*t, -top*t*(1+.336*(1-t))]
        c.strokeStyle='#839044';c.lineWidth=2.65;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(extent*.47,-top*.668,extent,-top);c.stroke()
        for(let k=0;k<18;k++)for(const side of [1,-1]){
          const t=(k+r()*.68)/21+.132,[u,v]=point(t)
          const l=(.77+.49*r())*(1-t*t)*43
          c.save();c.translate(u,v);c.rotate(Math.atan2(-top,extent)+side*(1.22-t*.57))
          const w=l*(j?.391:.159)
          c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.5,-w,l,-w*.5)
          c.quadraticCurveTo(l*.48,w,0,0);c.fillStyle=side===1?base:'#8a9c51';c.fill()
          c.restore()
        }
        c.restore()
      }
    }
  })
  t.anisotropy=2
  return t
}
export function bankFerns(){
  const g=new Geo(),r=rng(435)
  for(let i=3;i<treadCount-6;i++){
    const [x,z]=alongWalk(i*interval),[a,b]=alongWalk((i+1)*interval)
    const dir=Math.atan2(a-x,z-b),group=sin(x*.41+z*.73)
    for(const sign of [-1,1]){
      if(r()>.43+group*.346*sign)continue
      const offset=sign*(1.45+r()*2.11),u=x+offset*cos(dir),v=z+offset*sin(dir)
      const y=groundY(u,v)-.032
      const high=.33+.713*r(),w=high*(.33+.21*r())
      const color=tint('#ebf6b4',.65+r()*.71)
      for(let j=0;j<3;j++){
        const th=dir+j*1.047+r()*.456
        const at=(k:number,h:number):P3=>[u+cos(th)*k*w+h*.071,y+high*h,v+sin(th)*k*w+h*.063]
        const uv=r()>.5?.5:0
        g.quad(at(-1,0),at(1,0),at(1,1),at(-1,1),color,[uv+.004,.003,uv+.496,.997],[0,1,0])
      }
    }
  }
  const mat=flatMat({map:fronds(),side:T.DoubleSide,alphaTest:.39})
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
  }
  return g.sectors(mat,72,false,true)
}
