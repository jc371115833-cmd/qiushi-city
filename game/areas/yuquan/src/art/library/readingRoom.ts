import * as T from 'three'
import {drawingContext} from '../../../../../platform/drawing'
import {Batch,Geo,canvasMap,flatMat,tileTexture} from '../core/mesh'
import {fronts,Front} from '../core/front'
import type {Surfaces} from '../core/surfaces'
import {buildings} from '../../world/campus'
import {libraryCrown,facadeLighting} from './libraryCrown'
import {libraryFace,librarySigns,lobbyBays} from './libraryFront'
import {libraryInterior} from './libraryInterior'
import {bookStacks} from './libraryStacks'
import {LIBRARY} from '../../world/places'
import {padY} from '../../world/grades'
import {clamp,smooth,rng,sample,abs,type Point} from '../../math'

// Small off-white glazed ceramic tiles, with larger expansion joints. Low
// contrast grout avoids the mottling of the plaster on a long sunlit façade.
export function porcelain(){
  const random=rng(32913)
  const map=tileTexture(canvasMap(512,512,c=>{
    c.fillStyle='#aaa7a0';c.fillRect(0,0,512,512)
    for(let j=0;j<32;j++)for(let i=0;i<16;i++){
      const k=227+Math.floor(random()*17)
      c.fillStyle=`rgb(${k+4},${k+3},${k})`
      c.fillRect(32*i,16*j,31,15.16)
      c.fillStyle='#ffffff49';c.fillRect(32*i,16*j,31,1.16)
    }
    for(let k=0;k<2;k++){
      c.fillStyle='#746d655b'
      c.fillRect(0,256*k,512,1.69)
      c.fillRect(256*k,0,1.86,512)
    }
    for(let j=0;j<80;j++){
      c.fillStyle='rgba(55,50,43,.035)'
      c.fillRect(random()*512,random()*512,1+random()*13,6+45*random())
    }
  }))
  return flatMat({map})
}
export function glazing(reading=false){
  const lights=drawingContext(2048,512)
  lights.fillStyle='black';lights.fillRect(0,0,2048,512)
  const r=rng(5125)
  const map=canvasMap(2048,512,c=>{
    for(let j=0;j<2;j++)for(let i=0;i<8;i++){
      const lit=r()>.27,k=lit?r()*.62+.38:.09
      for(const ctx of [c,lights]){ctx.save();ctx.translate(256*i,256*j)}
      const n=j?2:4
      for(let f=0;f<n;f++){
        const w=256/n,u=f*w,light=r()
        const sky=c.createLinearGradient(u,0,u+w*.3,256)
        sky.addColorStop(0,'#38434b')
        sky.addColorStop(.22,light>.55?'#849392':'#627079')
        sky.addColorStop(.78,light>.36?'#68727a':'#778791')
        sky.addColorStop(1,'#374448')
        c.fillStyle=sky;c.fillRect(u,0,w,256)
        lights.fillStyle=`rgba(255,216,149,${k*(.29+r()*.57)})`;lights.fillRect(u,0,w,256)
        const blind=i%4===2||r()>.53
        if(blind){
          const h=r()>.3?253:71+r()*170
          c.fillStyle=light<.4?'#949490a3':'#c0beb075'
          c.fillRect(u+1,22,w-3,h)
          c.fillStyle='rgba(31,36,41,.14)'
          for(let t=0;t<12;t++)c.fillRect(u+r()*w,22,1+r()*4,h)
        }
        if(reading&&blind){
          // Irregularly drawn fabric and a narrow dark reveal behind each sash.
          const gather=w*(.42+.2*((i+f)%3))
          const cloth=c.createLinearGradient(u,36,u,243)
          cloth.addColorStop(0,'#786e6077')
          cloth.addColorStop(.35,'#f3e2c8bd')
          cloth.addColorStop(1,'#c8b8a677')
          c.fillStyle=cloth;c.fillRect(u+4,28,gather,217)
          c.fillStyle='#412f2252'
          for(let x=7;x<gather;x+=9)c.fillRect(u+x,28,3,217)
        }
        if(reading&&!blind&&(i*5+f)%4===1){
          c.fillStyle='#1e2526';c.fillRect(u+4,30,w-4,214)
          c.fillStyle='#596971';c.fillRect(u+w*.54,30,w*.46,214)
          c.fillStyle='#b7bbb6';c.fillRect(u+w*.54,30,4,214)
          lights.fillStyle='#120d08';lights.fillRect(u+4,30,w*.54,214)
        }else if(i===5&&f===1){
          c.fillStyle='#252b2c'
          c.fillRect(u,29,w,203)
          c.fillStyle='#42545a';c.fillRect(u,29,w-10,178)
        }
        for(const ctx of [lights,c]){
          ctx.fillStyle=ctx===c?'#363d3e':'black'
          ctx.fillRect(u,0,5,256)
          ctx.fillRect(u,24,w,4)
          if(j)ctx.fillRect(u,132,w,5)
          ctx.fillRect(u,247,w,9)
        }
        c.fillStyle='#b7b7adde';c.fillRect(u+4,0,2,256)
        if(reading){
          c.fillRect(u,25,w,2);c.fillRect(u,246,w,3)
          c.fillStyle='#141e26aa';c.fillRect(u,28,w,8)
          c.fillRect(u,229,w,16)
          c.fillStyle='#cdc8b791';c.fillRect(u+4,231,w-4,3)
          lights.fillStyle='#060300';lights.fillRect(u,229,w,18)
        }
        if(!blind&&lit){
          c.fillStyle='#fffcdd88';c.fillRect(u+15,47,w*.56,3)
          lights.fillStyle='#ffe6bc';lights.fillRect(u+15,47,w*.56,3)
        }
      }
      for(const ctx of [c,lights])ctx.restore()
    }
  })
  const night=new T.CanvasTexture(lights.canvas)
  night.colorSpace=T.SRGBColorSpace
  return flatMat({map,emissiveMap:night,emissive:0xffffff,emissiveIntensity:0})
}
export function readingRoom(s:Surfaces){
  const root=new T.Group(),b=new Batch(),windows=glazing(true),ceramic=s.facing.glaze,r=rng(34015)
  const clay=b.get(s.facing.clay),ashlar=b.get(s.facing.stone)
  const g=b.get(s.plain),tile=b.get(ceramic),panes=b.get(windows),steel=b.get(s.metal),paving=b.get(s.stone)
  const crownLight=facadeLighting(ceramic,windows,s.sky)
  const white='#fffefa',cap='#d8d6cf',red='#fff6ee'
  const building=buildings.find(b=>b.id===LIBRARY)!
  const p=building.p
  const glass=(face:Front,x:number,y:number,z:number,w:number,h:number,bright=false)=>{
    const idx=Math.floor(r()*8),v=bright?.001:.501
    panes.quad(face.at(x-w*.5,y-h*.5,z),face.at(x+w*.5,y-h*.5,z),face.at(x+w*.5,y+h*.5,z),face.at(x-w*.5,y+h*.5,z),
      bright?'#f7f7f9':sample(r,['#f8f1ed','#e0dde0','#eeedef','#d8dbde']),[idx/8+.0008,v,(idx+1)/8-.0008,v+.498])
  }
  // Retain the actual outer angles and setbacks of both library wings.
  const main:Point[]=[p[0],p[1],p[2],p[9],p[10],p[11]]
  tile.floor(main,23.8,'#a6a097',4.5)
  for(const face of fronts(main)){
    const mid=face.len*.5,n=Math.max(1,Math.round(face.len/4.06))
    if(face.nz>.94&&face.len>60){
      face.box(tile,mid,20.17,-.31,face.len,7.26,.62,white,4.32)
      continue
    }
    face.box(tile,mid,11.9,-.31,face.len,23.8,.62,white,4.32)
    face.box(g,mid,23.86,.01,face.len+.61,.17,.93,cap)
    face.box(g,mid,.33,.082,face.len,.62,.19,'#b2afa8')
    if(face.nz<-.94&&face.len>100){bookStacks(face,g,tile,steel,glass);continue}
    for(let row=0;row<7;row++){
      const center=2.05+3.12*row
      for(let i=0;i<n;i++)glass(face,(i+.5)*face.len/n,center,.049,face.len/n-.365,1.876)
      face.box(row?clay:ashlar,mid,center+1.538,.03,face.len,1.13,.154,row?red:cap,row?2.56:3.61)
      face.box(g,mid,center-.988,.142,face.len,.129,.409,cap)
    }
    for(let i=0;i<=n;i++)face.box(tile,i*face.len/n,11.446,.201,.334,21.56,.499,white,4)
  }
  // A seven-storey screen. The two low rows sit behind the projecting lobby.
  const wall=new Front([-34.63,-516.06],[38.63,-516.06])
  wall.box(g,36.63,20.32,-.643,73.33,7.56,1.29,'#66524b')
  for(const side of [-1,1]){
    wall.box(g,36.63+side*28.759,3.58,-.643,15.795,7.16,1.29,'#66524b')
    wall.box(g,36.63+side*34.431,11.98,-.643,4.47,9.78,1.29,'#66524b')
  }
  for(let row=0;row<7;row++){
    const h=2.16+3.13*row
    const spans=row<2?[[7.98,15.96],[65.28,15.96]]:[[36.63,73.26]]
    for(const [m,w] of spans){
      wall.box(row===0?ashlar:row===6?tile:clay,m,h+1.544,.302,w,1.11,.722,row===0?cap:row===6?'#48484a':red,row===0?3.64:2.56)
      wall.box(g,m,h-.893,.622,w,.066,.398,'#e7ded0')
      wall.box(g,m,h-1.122,.657,w,.057,.151,'#84796d')
      if(row===6){
        for(const y of [.182,.443,.629])
          wall.box(g,m,h+1.101+y,.704,w,.044,.121,'#777778')
      }
      wall.box(g,m,h-1.012,.615,w+.083,.155,.471,white)
      wall.box(g,m,h+1.026,.59,w+.083,.105,.382,'#d4c2b7')
    }
    for(let i=0;i<18;i++){
      const u=(i+.5)*4.07
      if(row<2&&i>=4&&i<=13)continue
      // A front-facing sheet keeps all 18 bays intact from the lawn.
      // From inside the 401 and 501 rooms only the real interior frame is drawn.
      glass(wall,u,h,.48,3.878,2.031)
      for(let k=-1;k<=1;k++)
        wall.box(steel,u+.964*k,h,.511,.041,1.986,.091,k?'#434b51':'#56646e')
      wall.box(g,u,h+.682,.547,3.894,.047,.079,'#737374')
      wall.box(g,u,h+.867,.643,3.942,.117,.346,'#514e4d')
      wall.box(g,u,h+.946,.721,3.946,.086,.436,'#dedcd5')
      for(const side of [-1,1])wall.box(g,u+side*1.748,h+.887,.809,.137,.082,.164,'#767473')
    }
  }
  for(let j=0;j<=18;j++){
    const u=j*4.07
    const inHall=j>3&&j<15,low=inHall?8.204:4.07
    wall.box(tile,u,(low+23.47)*.5,.776,.397,23.47-low,1.576,white,3.47)
    wall.box(g,u+.125,(low+23.47)*.5,1.601,.064,23.45-low,.052,'#bebcb2')
    if(!inHall&&j%2===0)wall.box(g,u,2.24,.856,.501,4.49,.922,cap)
  }
  libraryCrown(g,tile,b.get(s.glass),steel)
  libraryEntry(root,s,b,g,tile,steel,paving,glass)
  b.finish(root,true,true)
  const interior=libraryInterior(),reflection=porchGlass(windows,s.sky,crownLight)
  root.add(interior.root,reflection)
  return {root,update(x:number,y:number,z:number,night:number,dt:number,visitor?:import('../core/doorStrips').Visitor,hour=9.3){
    const blend=Math.max(smooth((z+482)/59),smooth((Math.abs(x-2)-38)/22),
      smooth((y-padY(2,-504)-16.8)/7.41))
    reflection.visible=z> -503.901&&(blend>.001||night<.99)
    reflection.material.opacity=blend
    reflection.material.emissiveIntensity=.312*night
    crownLight.value=night
    windows.emissiveIntensity=.771*night
    interior.update(x,y,z,night,dt,visitor,hour)
  }}
}
// At the lawn and beyond, blend towards a dark glazed lobby before the
// detailed interior is culled. One atlas, one plane per bay, front side only.
function porchGlass(windows:T.MeshLambertMaterial,sky:T.Texture,night:{value:number}){
  const g=new Geo(),face=libraryFace
  for(let i=0;i<12;i++){
    const u=face.len*.5+(i-5.5)*3,cell=(i*3+4)%8
    const h=i===5||i===6?3.573:3.971
    const at=(a:number,y:number)=>face.at(u+a,y,.019)
    g.quad(at(-1.498,.68),at(1.498,.68),at(1.498,h),at(-1.498,h),
      i%4===1?'#797a71':'#67746d',[cell/8+.002,.004,(cell+1)/8-.002,.494])
  }
  const mat=flatMat({map:windows.map,emissiveMap:windows.emissiveMap,emissive:0xfbe2ca,transparent:true,depthWrite:false})
  // Retain a faint sky reflection on the fixed panes close to the lobby.
  // The moving doors have their own glass, so fade out their overlay fully.
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uLibrarySky={value:sky}
    shader.uniforms.uDusk=night
    shader.vertexShader='varying float vPaneX;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vPaneX=position.x;')
    shader.fragmentShader='uniform sampler2D uLibrarySky;uniform float uDusk;varying float vPaneX;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      vec3 ray=normalize(vViewPosition);
      vec3 dir=inverseTransformDirection(reflect(-ray,normal),viewMatrix);
      vec3 cloud=texture2D(uLibrarySky,equirectUv(dir)).rgb;
      vec3 tint=mix(vec3(.025,.045,.04),cloud*.32,smoothstep(-.09,.24,dir.y));
      float edge=1.-max(0.,dot(normal,ray));
      float fixedPane=step(3.05,abs(vPaneX-1.95));
      diffuseColor.a=mix(fixedPane*(.34+.45*edge*edge)*(1.-uDusk),1.,opacity);
      outgoingLight=mix(tint,outgoingLight,opacity);
      #include <opaque_fragment>`)
  }
  const mesh=new T.Mesh(g.geometry(),mat)
  mesh.name='玉泉分馆 · 远景门厅'
  return mesh
}

type Window=(face:Front,x:number,y:number,z:number,w:number,h:number,bright?:boolean)=>void
function libraryEntry(root:T.Group,s:Surfaces,b:Batch,g:Geo,tile:Geo,steel:Geo,paving:Geo,glass:Window){
  const face=libraryFace
  const w=face.len,mid=w/2,white='#fffdf6',cap='#ebe8df'
  face.box(tile,mid,7.38,-6.39,w+.446,4.38,12.84,white,3.91)
  // This slanted façade passes in front of the orthogonal interior lintel.
  face.box(tile,mid,4.604,.141,w+.446,1.17,.342,white,3.91)
  face.box(g,mid,4.23,.033,w+1.32,.389,1.042,'#cac6bb')
  face.box(g,mid,4.495,.015,w+.69,.064,.896,'#f8f5f0')
  face.box(g,mid,5.081,.24,w+.464,.093,.385,'#d2cec6')
  face.box(g,mid,9.61,.091,w+1.09,.202,.96,'#cfcdc8')
  const count=lobbyBays,pitch=w/count
  for(let i=0;i<count;i++){
    const u=(i+.5)*pitch
    glass(face,u,6.9,.047,pitch-.217,3.54,true)
    face.box(g,u,6.878,.107,pitch-.122,.072,.127,'#3d474c')
    face.box(g,u,5.073,.09,pitch,.098,.264,'#bcbcb4')
    face.box(steel,u,6.869,.127,.051,3.56,.126,'#526168')
    face.box(g,u,8.289,.118,pitch-.236,.053,.103,'#354454')
    face.box(g,u,8.733,.114,pitch,.197,.279,'#e9e9e0')
  }
  for(let i=0;i<=count;i++)face.box(tile,i*pitch,6.781,.268,.231,4.703,.673,white,3.51)
  face.box(tile,mid,9.413,.328,w+1.22,1.137,.878,white,4.36)
  face.box(g,mid,9.988,.242,w+1.252,.126,1.22,'#cfcdc5')
  root.add(librarySigns(steel))
  for(const sign of [-1,1]){
    const side=new Front(sign<0?[-20.5,-517.7]:[24.2,-504.2],sign<0?[-20.3,-503.8]:[24,-516.4])
    side.box(tile,side.len*.5,6.8,0,side.len,5.35,.58,white,4.2)
    for(let i=0;i<4;i++)glass(side,(i+.5)*side.len/4,6.85,.351,side.len/4-.284,3.115,true)
    for(let i=0;i<3;i++){
      const u=mid+sign*(14.66+3.48*i)
      face.box(b.get(s.facing.stone),u,2.23,.077,.728,4.41,.922,cap,3.54)
      face.box(b.get(s.facing.stone),u,.495,.077,.806,.976,1.061,'#968b81',2.49)
      face.box(g,u,.993,.077,.837,.072,1.096,'#c6bbad')
      face.box(steel,u,3.884,.088,.82,.077,1.012,'#625f52')
    }
  }
  for(const side of [-1,1])face.box(tile,mid+side*19.375,2.079,-5.994,5.059,4.11,11.989,'#e5ddd0',3.8)
  for(let j=0;j<14;j++){
    const u=mid+(j-6.5)*3
    if(j===6||j===7)continue
    if(j<=1||j>=12)glass(face,u,2.38,.021,2.944,3.235,true)
    for(const side of [-1,1]){
      face.box(steel,u+side*1.429,2.308,.094,.109,3.429,.114,'#81837e')
      face.box(steel,u,2.181+side*1.36,.088,2.871,.093,.136,'#b2aaa0')
      if(abs(j-6.5)<3)face.box(steel,u+side*.143,1.918,.219,.032,.896,.034,'#eeece5')
    }
    face.box(steel,u,2.288,.114,.075,3.469,.127,'#aba9a3')
    face.box(g,u,1.866,.164,2.901,.07,.03,'#90724a')
  }
  const lamp=b.get(s.windowLight)
  face.box(g,mid,4.018,.282,26.41,.057,.437,'#666660')
  for(let j=-4;j<=4;j++)face.box(lamp,mid+j*2.88,3.984,.312,1.44,.019,.176,'#fff8e1')
  // Ground height and rails are mirrored in survey.ts and campus.ts.
  for(let i=0;i<8;i++){
    const d=5.84-.47*i,y=.011+i*.098
    paving.box(2,y,-504.44+d*.5,28.19,.115,d,i%2?'#c9c7bf':'#bdbdb7',0,3.99)
    g.box(2,y+.05,-504.431+d,28.25,.043,.057,'#d5d1ca')
  }
  for(const dir of [-1,1]){
    const x=2+dir*14.239
    for(let j=0;j<5;j++){
      const q=clamp(j/3)
      steel.pole(x,q*.72,-498.74-j*1.213,.049,.049,.956,'#bbb6ac',8)
    }
    for(const y of [.493,.931]){
      steel.rod([x,y,-498.69],[x,y+.736,-502.41],.044,.044,'#c8c5ba',7)
      steel.rod([x,y+.736,-502.41],[x,y+.736,-503.662],.044,.044,'#c8c5ba',7)
    }
  }
}
