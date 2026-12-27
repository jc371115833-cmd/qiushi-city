import * as T from 'three'
import {specials,windows} from '../../activities/dining/seasons'
import {Batch,Geo,flatMat,standardMat,canvasMap,type P3} from '../core/mesh'
import {Front} from '../core/front'
import {rng} from '../../math'
import type {Surfaces} from '../core/surfaces'
import {hallPoint,hallRect,inFirst,WIDTH as W,SPAN as D,doors,vault,seating} from '../../world/dining/refectory'

const white='#f2f0e8',ash='#dbd9d3',frame='#b7b8b4',oak='#bc8451',gold='#ffdf9e',light='#fff5d6'
function terrazzo(){
  const r=rng(4579)
  const tex=canvasMap(512,512,c=>{
    c.fillStyle='#716963';c.fillRect(0,0,512,512)
    for(let i=0;i<11400;i++){
      const q=r(),x=r()*512,y=r()*512,w=.25+r()**3*3.1
      c.fillStyle=q<.38?'#514a45':q<.7?'#897c70':q<.89?'#a79c91':'#d1ccbb'
      c.beginPath();c.moveTo(x-w,y-1);c.lineTo(x,y-w*.61);c.lineTo(x+w,y);c.lineTo(x-w*.31,y+w);c.fill()
    }
    c.fillStyle='#27262777'
    for(let i=0;i<4;i++){c.fillRect(i*128,0,.82,512);c.fillRect(0,i*128,512,.82)}
  })
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  return standardMat({map:tex,roughness:.39,metalness:.11,emissive:0x2d2825})
}
// One continuous barrel roof, crossed by three strips of raised daylight glazing.
// The tables, counters, clear entrances and the roof all use the same local coordinates.
export function firstHall(s:Surfaces){
  const root=new T.Group(),near=new T.Group(),fine=new T.Group()
  root.name='玉泉一食堂 · 四季餐厅'
  const outside=new Batch(),inside=new Batch(),bits=new Batch(),panes=new Batch()
  const neutral=outside.get(s.plain),trim=outside.get(s.trim),metal=outside.get(s.metal)
  const glass=panes.get(standardMat({transparent:true,opacity:.293,depthWrite:false,roughness:.21,metalness:.2,side:T.DoubleSide}))
  const bright=panes.get(flatMat({transparent:true,opacity:.47,depthWrite:false,emissive:0x899eb1,side:T.DoubleSide}))
  const wood=flatMat({side:T.DoubleSide})
  wood.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*vec3(.43,.344,.247);
      #include <opaque_fragment>`)
  }
  const wall=inside.get(wood),glow=inside.get(s.lit),tables=bits.get(wood),food=bits.get(s.plain),lit=bits.get(s.lit)
  const front=new Front(hallPoint(0,0),hallPoint(W,0))
  const sign=new Front(hallPoint(0,15.21),hallPoint(W,15.21))
  const at=(u:number,y:number,d:number):P3=>{
    const [x,z]=hallPoint(u,d)
    return [x,y,z]
  }
  const box=(g:Geo,u:number,y:number,d:number,w:number,h:number,l:number,c:string)=>{
    const [x,z]=hallPoint(u,d)
    g.box(x,y,z,w,h,l,c,.052-.025*d/D)
  }
  const rod=(g:Geo,a:P3,b:P3,r:number,c:string)=>g.rod(at(...a),at(...b),r,r,c,5,false)
  const roof=(u:number,d:number,h=0):P3=>at(u,vault(d)+h,d)
  const sections=[0,8.26,11.82,18.38,21.94,28.5,32.06,W]
  for(let i=0;i<sections.length-1;i++){
    const a=sections[i],b=sections[i+1],clear=i%2===1
    const n=clear?3:Math.round((b-a)/.536)
    for(let j=0;j<32;j++){
      const d=D*j/32,e=D*(j+1)/32
      const sky=clear&&j>2&&j<29,height=sky?.484:.12
      const layer=sky?bright:trim
      layer.quad(roof(a,d,height),roof(b,d,height),roof(b,e,height),roof(a,e,height),sky?'#b3d3e6':white)
      if(sky){
        for(const u of [a,b]){
          bright.quad(roof(u,d,.119),roof(u,e,.119),roof(u,e,height),roof(u,d,height),'#a6c6de')
          trim.quad(roof(u,d,-.319),roof(u,e,-.319),roof(u,e,.133),roof(u,d,.133),ash)
          metal.rod(roof(u,d,height),roof(u,e,height),.061,.061,frame,5,false)
          if(j%2)metal.rod(roof(u,d,.12),roof(u,d,height),.045,.045,frame,5,false)
        }
        if(j===3||j===28){
          const v=j===3?d:e
          trim.quad(roof(a,v,.09),roof(b,v,.09),roof(b,v,.52),roof(a,v,.52),ash)
          box(metal,(a+b)*.5,vault(v)+.531,v,b-a+.28,.087,.31,white)
        }
        if(j%2===1)metal.rod(roof(a,d,.478),roof(b,d,.478),.041,.041,frame,5,false)
      }else{
        wall.quad(roof(a,e,-.179),roof(b,e,-.179),roof(b,d,-.179),roof(a,d,-.179),j%2?'#e3ded6':'#ded9d1')
      }
      for(let l=0;l<n;l++){
        const u=a+(b-a)*l/n
        metal.rod(roof(u,d,height),roof(u,e,height),sky?.037:.02,sky?.037:.02,sky?frame:'#c6c8c9',4,false)
      }
    }
  }
  for(const u of [0,8.23,11.85,18.35,21.97,28.47,32.09,W]){
    for(let i=0;i<32;i++){
      const a=i*D/32,b=(i+1)*D/32
      for(const delta of [-1,1]){
        const x=u+delta*.104
        wall.quad(roof(x,a,-.48),roof(x,b,-.48),roof(x,b,-.142),roof(x,a,-.142),ash)
      }
      wall.quad(roof(u-.104,a,-.48),roof(u-.104,b,-.48),roof(u+.104,b,-.48),roof(u+.104,a,-.48),white)
      if(i%3===1){
        const y=vault(a)-.83
        rod(wall,[u,vault(a)-.41,a],[u,y,a],.013,frame)
        box(wall,u,y,a,.128,.21,.128,frame)
        box(glow,u,y-.111,a,.114,.021,.114,'#fffee9')
      }
    }
  }
  // Stucco ends and the timber baffles visible through the long front window.
  for(const u of [0,W]){
    const sign=u?1:-1
    for(let i=0;i<48;i++){
      const a=i*D/48,b=(i+1)*D/48,d=(a+b)/2
      const x=u+sign*.1
      trim.quad(at(x,0,a),at(x,0,b),roof(x,b,.24),roof(x,a,.24),i%2?'#ebe9e6':'#edebe7')
      trim.quad(roof(x,a,.24),roof(x,b,.24),roof(x-.38*sign,b,.24),roof(x-.38*sign,a,.24),white)
      const h=vault(d)-.66
      box(wall,u-.211*sign,h/2,d,.26,h,D/48+.029,oak)
      box(glow,u-.347*sign,h/2,d,.021,h,.081,gold)
      box(wall,u-.37*sign,h/2,d+.098,.124,h,.096,'#d1a471')
      if(i%4===0)metal.rod(roof(x,a,.24),roof(x,b,.24),.029,.029,frame,5,false)
    }
  }
  for(let i=0;i<11;i++){
    const u=(i+.5)*W/11
    box(neutral,u,2.24,D,W/11+.03,4.5,.21,ash)
    box(metal,u,2.394,D+.125,2.84,1.39,.11,'#465559')
    for(const y of [1.73,2.36,3.04])box(metal,u,y,D+.214,2.86,.053,.049,frame)
    for(const dx of [-.699,0,.699])box(metal,u+dx,2.4,D+.211,.056,1.36,.063,frame)
  }
  // Curved eaves turn up at the outer edge. The two open bays are real doorways.
  for(let j=0;j<8;j++){
    const ev=(u:number,t:number):P3=>at(u+(u<1?-1:1)*.74*t,3.62+t*t*.742,.061-t*2.47)
    trim.quad(ev(0,j/8),ev(W,j/8),ev(W,(j+1)/8),ev(0,(j+1)/8),j%2?'#ddd9ce':'#e4dfd6')
  }
  box(neutral,W/2,4.289,-1.116,W+1.31,.132,2.49,white)
  box(metal,W/2,4.43,-2.433,W+1.73,.134,.15,white)
  box(metal,W/2,4.518,-2.481,W+1.97,.06,.1,'#b0aba4')
  for(const [a,b] of [[.28,2.45],[7.31,W-7.31],[W-2.45,W-.28]]){
    const count=Math.round((b-a)/1.54)
    for(let i=0;i<=count;i++){
      const u=a+i*(b-a)/count
      box(metal,u,1.839,.088,.074,3.67,.134,frame)
      if(i===count)break
      const v=u+(b-a)/count
      glass.quad(at(u,.086,.115),at(v,.086,.115),at(v,3.611,.115),at(u,3.611,.115),'#74969d')
      box(metal,(u+v)/2,1.301,.026,v-u,.034,.02,'#b8c3be')
    }
    box(metal,(a+b)/2,.086,.083,b-a,.096,.18,frame)
  }
  for(const u of doors){
    box(metal,u,3.379,.086,4.87,.671,.17,'#53524f')
    for(const dx of [-2.3,2.3])box(metal,u+dx,1.59,.22,.186,3.121,.455,'#c6c4bf')
    front.panel(root,u,3.362,.01,3.236,.519,'一 食 堂',{sub:'YUQUAN   /   DINING HALL   01',color:'#fff8dc',width:480,emissive:.32})
    for(let i=0;i<3;i++)box(neutral,u,.075-.019*i,-.53-.58*i,5.13,.071,.63,ash)
  }
  for(const u of [.3,7.69,15.9,24.42,32.63,W-.3])box(neutral,u,2.22,.44,.478,4.52,.59,ash)
  for(const u of [7.7,W-9.5])for(let j=0;j<7;j++)box(wall,u+j*.31,1.925,.257,.096,3.55,.252,'#c09458')
  const marble=outside.get(terrazzo())
  marble.floor(hallRect(W/2,D/2,W,D),.077,'#ffffff',3.74)
  // Framed service line. Four groups of six lanterns follow the solar terms.
  box(wall,W/2,2.67,20.15,W,5.25,1.62,'#e7dfce')
  box(wall,W/2,3.76,17.13,32.08,.9,5.78,'#443c38')
  box(wall,W/2,3.272,14.38,32.11,1.109,.22,oak)
  box(wall,W/2,2.774,14.29,32.21,.193,.36,'#363534')
  box(glow,W/2,2.847,14.174,31.76,.033,.04,light)
  box(wall,W/2,.568,17.37,30.94,1.06,4.183,'#b38765')
  box(wall,W/2,1.091,17.297,31.21,.102,4.32,'#c4b6a4')
  box(glow,W/2,.958,15.234,30.86,.047,.07,gold)
  box(wall,W/2,1.731,16.21,30.92,.147,1.44,frame)
  box(glow,W/2,1.649,15.639,30.72,.048,.11,light)
  for(const u of [4.89,12.53,20.16,27.79,35.43])box(wall,u,1.96,15.49,.44,3.92,.59,'#8c8379')
  for(let i=0;i<4;i++){
    const u=8.711+i*7.633
    sign.panel(near,u,3.316,1.017,4.36,.72,windows[i].name,{color:'#fff6d6',width:320,emissive:.52})
    for(let j=0;j<6;j++){
      const x=u+(j-2.5)*1.183,y=2.36-(j%2)*.124
      box(tables,x,2.71,14.92,.048,.452,.048,'#886b55')
      box(lit,x,y,14.92,.638,.547,.51,j===i?'#f5ca6e':'#fff6d5')
      box(tables,x,y+.3,14.92,.68,.056,.55,'#81644f')
      box(tables,x,y-.3,14.92,.68,.056,.55,'#81644f')
      sign.panel(fine,x,y,.598,.562,.369,specials[i*6+j][0],{color:'#5a3d23',width:128})
      box(tables,x,1.426,15.566,.029,.6,.029,frame)
      for(const v of [15.87,16.36]){
        box(tables,x,1.194,v,1.11,.093,.436,frame)
        box(food,x,1.246,v,1.033,.026,.371,['#bc5733','#e1ac53','#749742','#af703b'][(i+j)%4])
      }
    }
  }
  const tex=canvasMap(128,128,c=>{
    const a=c.createRadialGradient(64,64,0,64,64,63)
    a.addColorStop(0,'#190e0ae3');a.addColorStop(.68,'#1b130f9f');a.addColorStop(1,'#28130a00')
    c.fillStyle=a;c.fillRect(0,0,128,128)
  })
  const shadows=inside.get(new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:.68}))
  const rand=rng(112)
  for(const {u,d} of seating){
    const [x,z]=hallPoint(u,d)
    shadows.flat(x,.088,z,3.16,3.06,'#ffffff',.041)
    box(wall,u,.835,d,2.059,.093,.933,'#d9c6a9')
    for(const k of [-1,1]){
      box(wall,u+k*.659,.421,d,.096,.76,.161,'#474745')
      box(tables,u+k*.659,.139,d,.38,.076,.76,'#5b544d')
      for(const v of [-1,1]){
        const c=u+k*.514,z=d+v*(.815+rand()*.086)
        box(tables,c,.494,z,.582,.076,.53,'#d4ac7b')
        box(wall,c,.762,z+v*.22,.577,.51,.061,'#d8b080')
        for(const e of [-1,1])rod(tables,[c+e*.199,.497,z],[c+e*.257,.087,z+.073*v],.027,'#4f5354')
        if(rand()>.36)continue
        box(tables,c,.897,d+v*.142,.49,.026,.34,'#87634a')
        const [a,b]=hallPoint(c,.134*v+d)
        food.pole(a,.911,b,.067,.122,.092,white,8)
        food.pole(a,.994,b,.11,.108,.015,rand()>.5?'#efcc73':'#fff7e0',8)
      }
    }
  }
  outside.finish(root)
  inside.finish(near)
  bits.finish(fine)
  panes.finish(root,false)
  root.add(near,fine)
  return {root,update(x:number,z:number){
    near.visible=inFirst(x,z,87)
    fine.visible=inFirst(x,z,29)
  }}
}
