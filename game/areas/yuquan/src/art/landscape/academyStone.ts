import {cos,sin,PI,rng} from '../../math'
import {boundaryStone,incline,tabletWidth as width,tabletLength as length} from '../../world/scenery/gardens'
import {Geo,canvasMap,flatMat,type P3} from '../core/mesh'

// The original stones stay with the school. Recreate the incised lettering
// with the bundled typeface and generate both stone finishes in one atlas.
function engraving(){
  const random=rng(762)
  return canvasMap(768,768,c=>{
    c.fillStyle='#806158';c.fillRect(0,0,768,768)
    c.fillStyle='#62675c';c.fillRect(0,0,384,768)
    c.fillStyle='#414638';c.fillRect(31,23,322,722)
    c.lineWidth=3;c.strokeStyle='#24261e';c.strokeRect(31,23,322,722)
    c.font='133px Brush,"STKaiti",serif'
    c.textAlign='center';c.textBaseline='middle'
    for(const [i,ch] of Array.from('求是書院界').entries()){
      const x=192+4*sin(4.6*i),y=105+139*i
      c.fillStyle='#21261f';c.fillText(ch,x+2,y+3)
      c.fillStyle='#f2f1e6';c.fillText(ch,x,y)
    }
    c.fillStyle='#995950';c.fillRect(384,0,384,768)
    c.fillStyle='#f1e2cd';c.font='27px "STKaiti","KaiTi",serif'
    // A short historical note, in vertical columns like the carving.
    const columns=['浙江大學前身求是書院','創立於一八九七年','原址在杭州浦場巷','一九九二年移碑於此']
    for(const [j,col] of columns.entries()){
      Array.from(col).forEach((ch,i)=>c.fillText(ch,652-j*49,452+i*28))
    }
    c.fillStyle='#aaa79a';c.fillRect(386,0,130,382)
    for(let i=0;i<77400;i++){
      const x=768*random(),y=768*random()
      const radius=.5+random()**3*(x<384?3:7)
      c.fillStyle=i%5===1?'#ffedda4d':i%3?'#1e1c1c4e':'#f8ffed22'
      if(x>456&&x<710&&y>427)c.globalAlpha=.426
      c.fillRect(x,y,radius,radius*.76)
      c.globalAlpha=1
    }
  })
}

export function academyStone(){
  const g=new Geo()
  // UVs exclude the adjacent inscriptions even in the small mip levels.
  const red=[.682,.518,.992,.991],slate:[number,number,number,number]=[.511,.518,.657,.986]
  function block(u:number,y:number,d:number,w:number,h:number,t:number,shade:string,uv=red){
    const from=g.uv.length
    g.box(u,y,d,w,h,t,shade)
    for(let i=from;i<g.uv.length;i+=2){
      // Box sides (first four faces) and caps have different aspect ratios.
      const j=Math.floor((i-from)/8),span=j>=4?t:h
      const a=Math.min(uv[2]-uv[0],(j%2&&j<4?t:w)*.51)
      const b=Math.min(uv[3]-uv[1],span*.51)
      g.uv[i]=uv[0]+a*g.uv[i];g.uv[i+1]=uv[1]+b*g.uv[i+1]
    }
  }
  block(0,.032,0,1.478,.221,1.468,'#d3cfc3',slate)
  block(0,.132,0,1.44,.059,1.412,'#e2d7d0')
  block(-.521,.304,.08,.347,.302,.872,'#eee2df')
  // The low buttress has a bevel toward the foot of the slab.
  const lip=g.pos.length
  block(-.521,.466,.08,.358,.061,.887,'#fbf9f8')
  for(let i=lip;i<g.pos.length;i+=3)if(g.pos[i+1]>.489&&g.pos[i+2]<0)g.pos[i+1]+=.088
  block(.518,.512,-.148,.365,.727,.552,'#ede6e3')
  block(.518,.887,-.148,.382,.064,.573,'#fcf8f2')
  g.quad([.343,.167,.132],[.697,.167,.132],[.697,.866,.132],[.343,.866,.132],'#ffffff',[.506,.007,.994,.489])
  const cs=cos(incline),sn=sin(incline)
  const face=(u:number,y:number,d:number):P3=>[u,.626+y*cs+d*sn,-y*sn+d*cs]
  const w=width*.5,l=length*.5,k=-.186
  for(const side of [-1,1]){
    const u=side*w,y=-side*l
    if(side>0)g.quad(face(u,-l,0),face(u,-l,k),face(u,l,k),face(u,l,0),'#c1bfae',slate)
    else g.quad(face(u,-l,k),face(u,-l,0),face(u,l,0),face(u,l,k),'#c1bfae',slate)
    g.quad(face(-u,y,0),face(-u,y,k),face(u,y,k),face(u,y,0),'#cac6b5',slate)
  }
  g.quad(face(w,-l,k),face(-w,-l,k),face(-w,l,k),face(w,l,k),'#99998d',slate)
  g.quad(face(-w,-l,0),face(w,-l,0),face(w,l,0),face(-w,l,0),'#ffffff',[.004,.004,.496,.996])
  const map=engraving(),mesh=g.mesh(flatMat({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.099}))
  mesh.position.set(boundaryStone.x,0,boundaryStone.z)
  mesh.rotation.y=-PI/2
  return mesh
}
