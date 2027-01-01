import * as T from 'three'
import {Art,painted,pi} from './art'
import {benches,buildings,clock,clockTree,ground,lamps,lawnBed,lawnSign,librarySteps,random,riverside,roads,
  stairs,terrace,terrain,track,trees,walks,type Point} from './campus'
import {buildWoods} from './woods'
import {waterfront} from './waterfront'
import {riverSurface} from './river-surface'
import {oval} from './track'
import {courts} from './courts'
import {boardwalk,pond} from './pond'
import {bridgeGallery} from './gallery'
import {grove} from './grove'
import {heritageTrees} from './heritage-trees'

function groundMesh(a:Art,mobile:boolean){
  // R is grass, G is paving, B is road. Shadows are multiplied into all
  // three channels, so ambient contact survives even on low graphics.
  const scale=mobile?2:4
  const mask=painted(1152*scale,512*scale,c=>{
    c.scale(scale,scale);c.translate(600,272)
    c.fillStyle='#f00';c.fillRect(-600,-272,1152,512)
    function line(paths:number[][][],width:number,color:string){
      c.lineJoin=c.lineCap='round';c.lineWidth=width;c.strokeStyle=color
      for(const points of paths){
        c.beginPath();points.forEach(([x,z])=>c.lineTo(x,z));c.stroke()
      }
    }
    line(roads,8.6,'#0c0');line(roads,7.6,'#00f');line(walks,3.45,'#0f0')
    c.lineWidth=.36;c.strokeStyle='#0d9'
    for(const points of roads){
      c.beginPath();points.forEach(([x,z])=>c.lineTo(x,z));c.setLineDash([2,5]);c.stroke()
    }
    c.setLineDash([])
    line([riverside],19,'#0c0');line([riverside],16,'#00f')
    line([riverside],.55,'#ab0')
    line([[[82,178],[82,137]]],10.3,'#0f0')
    line([[[-23,214],[-23,198]],[[-412,216],[-412,197]]],13,'#0f0')
    c.fillStyle='#0e0'
    c.fillRect(terrace.x-terrace.w/2-.4,terrace.z-terrace.d/2-.2,terrace.w+.8,terrace.d+.6)
    for(const {x,z,w,d} of buildings){
      c.fillStyle='#0d0'
      c.fillRect(x-w/2-1.4,z-d/2-1.4,w+2.8,d+3.5)
    }
    c.fillStyle='#0e0';c.fillRect(54,120,56,16)
    c.fillRect(74,38,16,14);c.fillRect(181,-11,14,15);c.fillRect(120,-31,10,14)
    c.fillRect(-385,115,10,9)
    for(const {x,z,w,d} of [...buildings,clock]){
      c.fillStyle='#0001'
      for(let j=0;j<6;j++)c.fillRect(x-w/2-j,z-d/2-j,w+j*2,d+j*2)
    }
    for(const {x,z,size} of [...trees,{...clockTree,size:clockTree.height/12.6},...grove.map(t=>({...t,size:t.spread/14}))]){
      const r=size*7
      const grad=c.createRadialGradient(x,z,0,x,z,r)
      grad.addColorStop(0,'#0009');grad.addColorStop(.2,'#0005');grad.addColorStop(1,'#0000')
      c.fillStyle=grad;c.fillRect(x-r,z-r,2*r,2*r)
    }
    c.fillStyle='#0003'
    c.beginPath();c.arc(lawnBed.x,lawnBed.z,lawnBed.r+.23,0,2*pi);c.fill()
  })
  mask.colorSpace=T.NoColorSpace
  const mat=new T.MeshLambertMaterial({map:mask})
  mat.onBeforeCompile=s=>{
    s.uniforms.lawn={value:a.maps.grass}
    s.uniforms.tile={value:a.maps.paving}
    s.fragmentShader='uniform sampler2D lawn, tile;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec3 groundColor=texture2D(map,vMapUv).rgb;
      vec2 m=vMapUv*vec2(1152.,512.);
      vec3 grass=texture2D(lawn,m/5.).rgb;
      vec3 pave=texture2D(tile,m/3.6).rgb;
      vec3 street=texture2D(tile,m/1.3).rgb*.16+.115;
      diffuseColor.rgb *= groundColor.r*grass*vec3(.88,1.31,.76) + groundColor.g*pave*1.26 + groundColor.b*street;
    `)
  }
  for(let row=0;row<4;row++)for(let col=0;col<9;col++){
    const geo=new T.PlaneGeometry(128,128,64,64).rotateX(-pi/2)
    const {position,uv}=geo.attributes
    for(let i=0;i<position.count;i++){
      const x=position.getX(i)+col*128-536,z=position.getZ(i)+row*128-208
      position.setXYZ(i,x,terrain(x,z),z)
      uv.setXY(i,(x+600)/1152,1-(z+272)/512)
    }
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true
    a.scene.add(mesh)
  }
}

function water(a:Art,mobile:boolean){
  const lake=pond(a,mobile)
  const river=riverSurface(a,mobile)
  const rand=random(261)
  for(let i=0;i<145;i++){
    const t=rand()*2*pi
    const x=316+Math.cos(t)*28.8,z=55+Math.sin(t)*49.5
    if(Math.abs(z-55)<3)continue
    a.part('rock',x,12+rand()*1.8,z,1+rand()*4,1+rand()*3,3,'#768878',a.stone,t)
  }
  // Distant silhouette of Liuhe Pagoda, eight sides and thirteen eaves.
  for(let i=0;i<13;i++){
    const y=45+i*3.7,r=18-i*.64
    a.part('octagon',570,y,68,r,3.7,r,'#984f2b',undefined,-pi/8)
    a.part('eaves',570,y+1.83,68,r+6,1.71,r+6,'#354543',undefined,-pi/8)
    a.part('octagon',570,y+1.04,68,r+6.5,.34,r+6.5,'#272528',undefined,-pi/8)
    for(let j=0;j<8;j++){
      const t=pi*j/4,s=Math.sin(t),c=Math.cos(t),u=Math.sin(t+pi/8),v=Math.cos(t+pi/8)
      const nose=r/2+3
      a.box(570+s*r*.467,y-.58,68+c*r*.467,1.6,1.76,.45,'#362a27',undefined,t)
      a.rod([570+u*(nose-1.81),y+1.34,68+v*(nose-1.81)],
        [570+u*(nose+.67),y+1.734,68+v*(nose+.67)],.388,'#392c21')
      a.part('post',570+u*(nose-2.66),y-.36,68+v*(nose-2.66),.381,2.886,.381,'#91401f')
    }
  }
  a.part('eaves',570,94,68,10.3,5.7,10.3,'#393128',undefined,-pi/8)
  for(let j=0;j<5;j++)a.part('post',570,97+j,68,4.12-j*.67,.437,4.12-j*.67,'#ac7a33')
  a.rod([570,96,68],[570,103,68],.65,'#ad8542')
  a.part('rock',570,1,68,190,92,202,'#497353')
  boardwalk(a)
  return (time:number,dusk:number,night:number)=>{river(time,dusk,night);lake(time,dusk,night)}
}

function lookout(a:Art){
  const {x,z,w,d}=terrace
  const y=ground(x,z),edge=z+d/2
  const rim='#d4c5a7',wood='#6c3924',trim='#a57944'
  function rail(u:number,v:number,dx:number,dz:number,count:number){
    const bar=(s:number,h:number,width:number,height:number,depth:number,color:string,m?:T.Material)=>
      a.box(u+s*dx,y+h,v+s*dz,width,height,depth,color,m,dz?pi/2:0)
    for(let j=0;j<=count;j++){
      if(dx||j>0){
        bar(j*2,.16,.48,.32,.48,rim,a.stone)
        bar(j*2,.739,.24,1.22,.24,wood)
        bar(j*2,1.36,.29,.07,.29,trim)
        bar(j*2,1.43,.32,.09,.32,wood)
      }
      if(j===count)break
      bar(j*2+1,.045,2,.17,.4,rim,a.stone)
      for(const h of [.27,1.14])bar(j*2+1,h,1.87,.117,.14,wood)
      bar(j*2+1,1.211,1.87,.039,.16,trim)
      for(let k=1;k<=7;k++)bar(j*2+.125+k*.219,.704,.058,.814,.065,wood)
    }
  }
  rail(x-w/2,edge,1,0,8)
  for(const side of [-1,1])rail(x+side*w/2,edge,0,-1,2)
  for(let j=-3;j<=3;j++){
    a.box(x+j*2,y+.022,edge-.45,1.978,.049,.38,rim,a.stone)
    a.box(x+j*2,y+.021,edge-.77,1.97,.045,.16,wood)
  }
}

function details(a:Art){
  for(const {x,z} of lamps){
    const y=ground(x,z)
    a.part('post',x,y+2.1,z,.14,4.45,.14,'#263732')
    a.part('post',x,y+.42,z,.32,.86,.32,'#343832')
    a.part('post',x,y+4.25,z,.53,.19,.53,'#373827')
    a.part('orb',x,y+4.59,z,.63,.68,.63,'#fff1c8',a.lantern)
    a.part('stem',x,y+5,z,.79,.28,.79,'#444236')
  }
  for(const {x,z} of benches){
    for(const n of [-1,0,1]){
      a.box(x,16.52,z+n*.16,2.32,.08,.14,'#985c36')
      a.box(x,16.9+n*.14,z+.26,2.32,.117,.08,'#9e6841')
    }
    for(const s of [-1,1]){
      a.box(x+s*.94,16.28,z,.1,.55,.4,'#2a3631')
      a.box(x+s*.94,16.69,z+.32,.095,.8,.1,'#2a3631')
    }
  }
  const {steps}=stairs
  for(let i=0;i<librarySteps.steps;i++){
    const z=-.75-i*.5,y=ground(188,z)
    a.box(188,y-.16,z,10,.32,.5,'#f8e3ce',a.stone)
    a.box(188,y-.027,z+.245,10,.054,.055,'#b9a491')
    for(const s of [-1,1])a.box(188+s*5.26,y+.16,z,.5,.87,.52,'#dccbb9',a.stone)
  }
  for(let i=0;i<steps;i++){
    const h=(i+1)*16/steps
    a.box(82,h-.21,172.75-i*.5,10,.42,.51,i%12?'#ddd3be':'#c7b79e',a.stone)
  }
  for(const s of [-1,1]){
    const x=82+s*5.3
    for(let k=0;k<=12;k++){
      const z=173-k*3
      a.box(x,terrain(x,z)+.58,z,.52,1.3,.52,'#cec2aa',a.stone)
    }
    a.rod([x,1.2,173],[x,17.2,137],.25,'#837464')
  }
  lookout(a)
  // Both approaches see the post. Keep its foot off the shuttle lane.
  const {x,z,w,d}=lawnSign,y=ground(x,z)
  a.box(x,y+1.19,z,w,2.39,d,'#623c28')
  a.box(x,y+2.12,z,2.41,.74,.19,'#6d4931')
  a.label(x,y+2.12,z+.101,2.32,.66,'小礼堂  ↗',0,true)
  a.label(x,y+2.12,z-.101,2.32,.66,'↖  钟楼',pi,true)
  for(const [x,z,txt] of [[-18,193,'钟楼  ↗'],[113,29,'图书馆  ↗'],[250,14,'情人桥  →'],[-236,134,'←  食堂'],[67,152,'钟楼  ↑']] as const){
    const y=ground(x,z)
    a.box(x,y+1.1,z,.17,2.4,.17,'#6b4528')
    a.label(x,y+2.28,z+.1,2.32,.66,txt,0,true)
  }
}

function sports(a:Art){
  const pitch=(x:number,z:number,w:number,d:number,map:T.Texture,rot=0)=>{
    const mesh=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshLambertMaterial({map}))
    mesh.position.set(x,ground(x,z)+.028,z)
    mesh.rotation.set(-pi/2,rot,0,'YXZ')
    mesh.receiveShadow=true
    a.scene.add(mesh)
  }
  courts(a)
  for(const s of [-1,1]){
    const net=(u:number,y:number,v:number)=>{
      return [track.x+s*(29.4+u),ground(track.x,track.z)+y,track.z+v]
    }
    for(const side of [-1,1]){
      a.rod(net(0,0,3.66*side),net(0,2.44,3.66*side),.13,'#fffbe0')
      a.rod(net(0,2.44,3.66*side),net(1.6,0,3.66*side),.067,'#fffbe0')
    }
    a.rod(net(0,2.44,-3.66),net(0,2.44,3.66),.13,'#fffbe0')
    for(let j=0;j<31;j++){
      const u=-3.66+j*.244
      a.rod(net(1.6,0,u),net(0,2.44,u),.014,'#dddccd')
    }
    for(let j=1;j<=10;j++)a.rod(net(.16*j,2.44-.244*j,-3.66),net(.16*j,2.44-.244*j,3.66),.016,'#dddccd')
  }
  const {width,height,radius,half,lane}=oval
  pitch(track.x,track.z,track.w,track.d,painted(2*width,2*height,c=>{
    c.scale(2,2)
    const loop=(r:number)=>{
      c.beginPath()
      c.roundRect(width/2-half-r,height/2-r,(half+r)*2,r*2,r)
      c.stroke()
    }
    c.fillStyle='#578048';c.fillRect(0,0,width,height)
    for(let j=0;j<12;j++){
      c.fillStyle=j%2?'#648840':'#76964b'
      c.fillRect(230+47*j,112,47,349)
    }
    c.strokeStyle='#b14f3c';c.lineWidth=lane*6+3;loop(radius)
    const rand=random(109)
    for(let i=0;i<37000;i++){
      c.fillStyle=i%2?'#ebe4ae27':'#52342a21'
      c.fillRect(rand()*width,rand()*height,rand()*2,.68)
    }
    c.strokeStyle='#f3d1ab';c.lineWidth=1.6
    for(let i=-3;i<=3;i++)loop(radius+i*lane)
    c.strokeRect(231,132,562,312);c.strokeRect(231,132,281,312)
    c.beginPath();c.arc(512,288,62,0,pi*2);c.stroke()
    for(let i=0;i<2;i++){
      c.strokeRect(231,188,105,200);c.strokeRect(231,235,40,106)
      c.beginPath();c.arc(307,288,51,-.96,.96);c.stroke()
      c.fillStyle='#fff4d9';c.fillRect(304,285,6,6)
      c.translate(1024,576);c.rotate(pi)
    }
    c.lineWidth=3;c.beginPath();c.moveTo(728,466);c.lineTo(728,555);c.stroke()
    c.font='bold 12px sans-serif'
    for(let i=1;i<=6;i++)c.fillText(String(i),708,465+i*14)
  }))
}
export function landscape(a:Art,mobile:boolean,camera:T.PerspectiveCamera){
  groundMesh(a,mobile)
  const {canopy,update}=buildWoods(a,painted),season=heritageTrees(a,canopy)
  details(a);sports(a);bridgeGallery(a)
  const surface=water(a,mobile),traffic=waterfront(a,canopy)
  return (time:number,dusk:number,night:number,climate:string,boats?:Point[])=>{
    update(time,camera);season(climate);surface(time,dusk,night);traffic(time,climate,boats)
  }
}
