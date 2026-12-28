import * as T from 'three'
import {clockReading,countdown,daysToAnniversary} from '../../world/scenery/anniversary'
import {PI,TAU,sin,cos} from '../../math'
import letters from '../../data/inscription.json'
import {Geo,canvasMap,tint,type P3} from '../core/mesh'
import {clockGarden} from './clockGarden'

// Based on the 21 May unveiling. The metal sign, tilted eagle, helical
// skirt and globe are separate solids. The screen is recessed in the face.
function casting(g:Geo,s:T.Shape,z:number,depth:number,bevel:number,color:string){
  const model=new T.ExtrudeGeometry(s,{depth,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:9})
  const p=model.attributes.position,n=model.attributes.normal
  for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),h=n.getZ(j)
    const c=tint(color,h>.99?1+.112*cos(x*7+y*1.94):h>0?1.22:.742)
    const i=g.vert([x,y,z+p.getZ(j)],[n.getX(j),n.getY(j),h],c,x,y)
    g.idx.push(i)
  }
  model.dispose()
}
const brass='#e2b97d',red='#bf0821',base=.183
function sign(g:Geo){
  const s=new T.Shape()
  s.moveTo(-.246,base);s.bezierCurveTo(-.103,.867,-.134,1.471,-.471,2.097)
  s.bezierCurveTo(-.302,2.194,.024,2.016,.253,1.983)
  s.lineTo(.181,base);s.closePath()
  const cut=new T.Path()
  cut.moveTo(-.126,1.142);cut.lineTo(.126,1.142);cut.lineTo(.126,1.26);cut.lineTo(-.126,1.26);cut.closePath()
  s.holes.push(cut)
  casting(g,s,-.056,.113,.005,'#f6d6aa')
  g.box(0,1.201,.017,.249,.115,.044,'#361c20')
  g.box(0,1.201,.038,.239,.104,.016,'#1a0b11')
  // Scalloped wing tips and the head pointing to the right.
  const eagle=(k:number,depth:number,col:string)=>{
    const bird=new T.Shape()
    const point=(x:number,y:number):[number,number]=>[x*k,2.013+y*k]
    bird.moveTo(...point(0,-.237))
    const wing=[[.053,-.169],[.038,-.171],[.089,-.115],[.064,-.116],[.127,-.056],[.094,-.059],
      [.166,.007],[.128,.004],[.202,.067],[.157,.062],[.241,.127],[.103,.127],[.055,.106],[.025,.058]]
    for(const [x,y] of wing)bird.lineTo(...point(-x,y))
    bird.lineTo(...point(-.023,.114));bird.quadraticCurveTo(...point(-.016,.158),...point(.043,.13))
    bird.lineTo(...point(.059,.105));bird.lineTo(...point(.027,.104))
    for(const [x,y] of wing.reverse())bird.lineTo(...point(x,y))
    bird.closePath()
    casting(g,bird,depth,.015,.003,col)
  }
  eagle(1.063,.067,'#ffe0ae')
  eagle(1,.086,'#e4082b')
  g.rod([.019,2.134,.098],[.019,2.134,.106],.005,.005,brass,7)
  g.box(0,.536,-.108,.314,.694,.123,'#70212b')
  g.pole(-.041,.116,0,.442,.442,.083,brass,48)
  g.pole(-.041,.177,0,.431,.431,.026,'#792224',48)
}

// The rim rises around the back. Keep the radius a function of y so
// lettering on the curved surface follows the same taper as the metal.
const wrapAt=(a:number,y:number,extra=0):P3=>[
  -.037+(.434-.067*y+extra)*sin(a),y,(.331-.056*y+extra)*cos(a)
]
function skirt(g:Geo){
  const count=72
  function edge(i:number){
    const t=i/count,a=TAU*t-PI/2
    const y=.231+1.279*(t<.55?(1-cos(t*PI/.55))*.5:1)
    return {a,y}
  }
  for(let i=0;i<count;i++){
    const a=edge(i),b=edge(i+1)
    const ll=wrapAt(a.a,base),lr=wrapAt(b.a,base),ul=wrapAt(a.a,a.y),ur=wrapAt(b.a,b.y)
    const insideL=wrapAt(a.a,a.y,-.022),insideR=wrapAt(b.a,b.y,-.022)
    g.quad(ll,lr,ur,ul,tint(red,.88+.088*sin(4*a.a)+.097*cos(8*a.a)))
    g.quad(wrapAt(b.a,base,-.022),wrapAt(a.a,base,-.022),insideL,insideR,'#701020')
    g.quad(ul,ur,insideR,insideL,'#ff6872')
    g.rod(ul,ur,.0044,.0044,'#f94955',5,false)
  }
  const bottom=wrapAt(-PI/2,.221),top=wrapAt(1.5*PI,1.514)
  g.quad(bottom,top,[top[0]+.019,top[1],top[2]],[bottom[0]+.019,bottom[1],bottom[2]],red)
  g.rod(bottom,top,.012,.012,red,7)
}

function globe(g:Geo,lights:Geo){
  const x=-.358,y=1.007,z=.132,r=.146
  g.pole(x,.188,z,.015,.012,1.154,red,12)
  g.pole(x+.012,.207,z-.005,.008,.006,1.117,brass,8)
  const node=(i:number,j:number):P3=>{
    const a=j*TAU/12+i*.256,b=PI*(i/8-.5)
    return [x+sin(a)*cos(b)*r,y+r*sin(b),z+cos(a)*cos(b)*r]
  }
  for(let i=0;i<8;i++)for(let j=0;j<12;j++){
    const p=node(i,j)
    if(i)g.rod(p,node(i,j+1),.0023,.0023,'#ffbca2',4,false)
    for(let k=0;k<(i&&i<7?2:1);k++)g.rod(p,node(i+1,j-k),.0021,.0021,'#ff9872',4,false)
    if(i||j===0)lights.ellipsoid(...p,.0076,.0076,.0076,'#ffe6d4',5,3)
  }
}

function lettering(root:T.Group){
  // Only the ink sits on transparent planes. Relief letters throw a
  // small edge shadow, including the smaller line below the date.
  const panel=canvasMap(768,790,c=>{
    c.fillStyle='#fffef6';c.textAlign='center';c.textBaseline='middle'
    c.shadowColor='#441a10b8';c.shadowOffsetX=1;c.shadowOffsetY=6;c.shadowBlur=7
    letters.forEach(({d,bounds:[x0,y0,x1,y1]},i)=>{
      const scale=166/Math.max(x1-x0,y1-y0)
      c.save();c.translate(114+i*180,128);c.scale(scale,-scale);c.translate(-(x0+x1)/2,-(y0+y1)/2)
      c.fill(new Path2D(d));c.restore()
    })
    c.font='bold 76px "Microsoft YaHei",sans-serif';c.fillText('距2027年5月21日',384,382,733)
    c.font='bold 99px "Microsoft YaHei",sans-serif';c.fillText('建校130周年',384,507,720)
    c.font='bold 24px Arial,sans-serif';c.fillText('THE 130TH ANNIVERSARY OF',384,656)
    c.fillText('ZHEJIANG UNIVERSITY',384,691)
  })
  const ink=(map:T.CanvasTexture)=>new T.MeshLambertMaterial({map,transparent:true,depthWrite:false,emissiveMap:map,emissive:0x272220,alphaTest:.04})
  const plate=new T.Mesh(new T.PlaneGeometry(.383,.395),ink(panel))
  plate.position.set(0,1.483,.064);root.add(plate)
  const motto=canvasMap(618,328,c=>{
    c.shadowColor='#490211';c.shadowBlur=5;c.shadowOffsetY=4
    c.fillStyle='#ffffff';c.font='bold 98px "Microsoft YaHei",sans-serif';c.textAlign='center'
    Array.from('求是启真创新未来').forEach((v,i)=>c.fillText(v,(i<4?198:112)+115*(i%4),i<4?144:286))
  })
  const ribbon=new Geo()
  for(let i=0;i<20;i++){
    const a=i/20,b=(i+1)/20,u=a*1.09-.45,v=b*1.09-.45
    ribbon.quad(wrapAt(u,.234,.003),wrapAt(v,.234,.003),wrapAt(v,.461,.003),wrapAt(u,.461,.003),'white',[a,0,b,1])
  }
  const words=new T.Mesh(ribbon.geometry(),ink(motto))
  root.add(words)
  return [plate.material,words.material]
}

function display(root:T.Group){
  const map=canvasMap(512,208,()=>{})
  const c=(map.image as HTMLCanvasElement).getContext('2d')!
  const led=new T.Mesh(new T.PlaneGeometry(.233,.095),new T.MeshBasicMaterial({map,toneMapped:false}))
  led.name='校庆倒计时 · 北京时间'
  led.position.set(0,1.201,.047);root.add(led)
  let shown=NaN
  function refresh(){
    const days=daysToAnniversary(Date.now())
    if(days===shown)return
    shown=days
    c.fillStyle='#190a12';c.fillRect(0,0,512,208)
    c.save();c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#ff9998';c.shadowColor='#ff2727';c.shadowBlur=18
    if(days>0){
      c.font='bold 159px Consolas,monospace'
      c.fillText(String(days),207,116,291)
      c.font='bold 74px "Microsoft YaHei",sans-serif';c.fillText('天',418,107)
      c.font='bold 27px sans-serif';c.fillText('DAYS',417,165)
      c.font='bold 24px sans-serif';c.fillText('倒  计  时',207,34)
    }else{
      c.font='bold 108px "Microsoft YaHei",sans-serif'
      c.fillText(clockReading(days),256,109,468)
    }
    c.restore()
    c.fillStyle='#280a1540'
    for(let j=0;j<208;j+=6)c.fillRect(0,j,512,1.35)
    for(let i=0;i<512;i+=6)c.fillRect(i,0,1.35,208)
    map.needsUpdate=true
    led.userData.reading=clockReading(days)
  }
  refresh()
  return refresh
}

export function anniversary(gate:T.Group){
  const root=new T.Group(),metal=new Geo(),lights=new Geo()
  const {x,z}=countdown
  root.name='求是启真 · 创新未来'
  root.position.set(x,0,z);gate.add(root)
  sign(metal);skirt(metal);globe(metal,lights)
  const paint=new T.MeshStandardMaterial({vertexColors:true,metalness:.113,roughness:.336})
  // Soft vertical reflections suggest the open sky between the two
  // rows of trees. The colour stays tied to the red enamel at night.
  paint.onBeforeCompile=source=>{
    source.fragmentShader=source.fragmentShader.replace('#include <emissivemap_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 ray=(vec4(reflect(-eye,normal),0.)*viewMatrix).xyz;
      float highlight=.26*pow(max(0.,dot(ray,normalize(vec3(-.51,.22,.82)))),94.)
        +.122*pow(max(0.,dot(ray,normalize(vec3(.69,.057,.79)))),32.);
      float edge=pow(1.-max(0.,dot(eye,normal)),3.);
      float sheen=.21*smoothstep(-.18,.84,ray.y)+.28*edge+highlight;
      totalEmissiveRadiance=diffuseColor.rgb*(totalEmissiveRadiance+vec3(.89,.96,1.)*sheen)
        +vec3(.67,.76,.82)*(.21*highlight+.086*edge);
    `)
  }
  const bulbs=new T.MeshBasicMaterial({vertexColors:true})
  root.add(metal.mesh(paint),lights.mesh(bulbs,false,false))
  const ink=lettering(root),refresh=display(root)
  const garden=clockGarden(gate,root)
  return (night:number,px:number,pz:number)=>{
    const dist=(px-x)**2+(pz-z)**2
    root.visible=dist<184**2
    if(root.visible){
      refresh()
      paint.emissive.setRGB(.266*night,.214*night,.174*night)
      for(const m of ink)m.emissive.setRGB(.114+.614*night,.097+.532*night,.068+.439*night)
    }
    garden(night,dist)
  }
}
